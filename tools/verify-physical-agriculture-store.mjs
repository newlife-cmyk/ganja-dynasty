import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-physical-agriculture-store-'));
const stubPath = join(buildDir, 'zustand-stub.d.ts');
await writeFile(stubPath, `
declare module 'zustand' {
  export type SetState<T> = (partial: Partial<T> | T | ((state: T) => Partial<T> | T), replace?: boolean) => void;
  export type GetState<T> = () => T;
  export function create<T>(initializer: (set: SetState<T>, get: GetState<T>) => T): {
    (selector?: (state: T) => unknown): unknown;
    getState(): T;
    setState(partial: Partial<T> | T | ((state: T) => Partial<T> | T), replace?: boolean): void;
    subscribe(listener: (state: T, previous: T) => void): () => void;
  };
}
`);
const compile = spawnSync('tsc', [
  '--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node',
  '--skipLibCheck', '--lib', 'ES2022,DOM', '--outDir', buildDir, stubPath,
  fileURLToPath(new URL('../src/core/store.ts', import.meta.url)),
  fileURLToPath(new URL('../src/systems/save/saveGame.ts', import.meta.url)),
], { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' });
if (compile.status !== 0) {
  await rm(buildDir, { recursive: true, force: true });
  throw new Error(`Store/save strict compile failed:\n${compile.stdout}\n${compile.stderr}`);
}
await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
const zustandPath = join(buildDir, 'node_modules', 'zustand');
await mkdir(zustandPath, { recursive: true });
await writeFile(join(zustandPath, 'index.js'), `
exports.create = function (initializer) {
  let state;
  const listeners = new Set();
  const get = () => state;
  const set = (partial, replace = false) => {
    const previous = state;
    const patch = typeof partial === 'function' ? partial(state) : partial;
    state = replace ? patch : { ...state, ...patch };
    for (const listener of listeners) listener(state, previous);
  };
  const hook = () => state;
  hook.getState = get;
  hook.setState = set;
  hook.subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
  state = initializer(set, get);
  return hook;
};
`);
const require = createRequire(import.meta.url);
const { useGameStore } = require(join(buildDir, 'core', 'store.js'));
const agriculture = require(join(buildDir, 'simulation', 'physicalAgriculture.js'));
const factory = require(join(buildDir, 'simulation', 'physicalWorldFactory.js'));
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }
function backpackCount(state, definitionId) {
  return (state.physicalWorld.containers[factory.BUD_BACKPACK_ID]?.itemIds ?? []).reduce((total, id) => {
    const item = state.physicalWorld.items[id];
    return total + (item?.definitionId === definitionId && item.location.kind === 'container'
      && item.location.containerId === factory.BUD_BACKPACK_ID ? item.quantity : 0);
  }, 0);
}

try {
  let state = useGameStore.getState();
  check(state.collectHempSeeds([agriculture.HEMP_SEED_POSITION.x, agriculture.HEMP_SEED_POSITION.y, agriculture.HEMP_SEED_POSITION.z]), 'BUD can collect the authored seed sack from the field');
  state = useGameStore.getState();
  equal(backpackCount(state, agriculture.HEMP_SEED_DEFINITION_ID), 6, 'six distinct sowing seeds are now in BUD backpack');
  equal(state.economy.community.settlements.val_morne.stock.chanvre_graine, 20, 'selected sowing packet does not duplicate or debit legacy market seed stock');

  check(state.plantHempSeed([agriculture.HEMP_PLOT_INTERACTION_POSITION.x, agriculture.HEMP_PLOT_INTERACTION_POSITION.y, agriculture.HEMP_PLOT_INTERACTION_POSITION.z]), 'BUD plants one seed at the physical parcel');
  state = useGameStore.getState();
  equal(backpackCount(state, agriculture.HEMP_SEED_DEFINITION_ID), 5, 'planting consumes exactly one physical seed');
  const cropId = state.physicalWorld.agriculture.plots[agriculture.HEMP_PLOT_ID].cropId;
  check(!!cropId, 'plot is linked to a persistent crop entity');
  equal(state.physicalWorld.items[state.physicalWorld.agriculture.crops[cropId].seedItemId].location.kind, 'consumed', 'crop records the consumed seed instance');

  for (let tick = 0; tick < agriculture.HEMP_CROP_MATURITY_TICKS; tick += 1) useGameStore.getState().advanceWorldHour();
  state = useGameStore.getState();
  equal(state.physicalWorld.agriculture.crops[cropId].stage, 'mature', 'normal world-hour advancement grows the plant to maturity');
  equal(state.physicalWorld.agriculture.crops[cropId].growthTicks, agriculture.HEMP_CROP_MATURITY_TICKS, 'render FPS does not control crop growth');
  check(state.harvestHempCrop([agriculture.HEMP_PLOT_INTERACTION_POSITION.x, agriculture.HEMP_PLOT_INTERACTION_POSITION.y, agriculture.HEMP_PLOT_INTERACTION_POSITION.z]), 'BUD harvests only after maturity');
  state = useGameStore.getState();
  const harvested = Object.values(state.physicalWorld.items).find(item => item.definitionId === agriculture.HEMP_FRESH_STALK_DEFINITION_ID && item.location.kind === 'world');
  check(!!harvested, 'harvest creates a visible world item');
  equal(state.physicalWorld.agriculture.crops[cropId].stage, 'harvested', 'crop is marked harvested');
  const rawSeedItem = state.physicalWorld.items[state.physicalWorld.agriculture.crops[cropId].harvestedSeedItemId];
  check(!!rawSeedItem && rawSeedItem.definitionId === agriculture.HEMP_RAW_SEED_DEFINITION_ID && rawSeedItem.location.kind === 'world', 'harvest creates a separate physical raw-seed lot on the field');
  equal(rawSeedItem.quantity, state.physicalWorld.agriculture.crops[cropId].seedYieldQuantity, 'raw seed yield is quantity-bearing, not a ledger counter');
  check(state.collectHarvestedHempSeeds([agriculture.HEMP_PLOT_INTERACTION_POSITION.x, agriculture.HEMP_PLOT_INTERACTION_POSITION.y, agriculture.HEMP_PLOT_INTERACTION_POSITION.z]), 'BUD can pick up the real harvested seed lot');
  state = useGameStore.getState();
  equal(backpackCount(state, agriculture.HEMP_RAW_SEED_DEFINITION_ID), rawSeedItem.quantity, 'the same raw seed lot moves into the player backpack');
  const industry = require(join(buildDir, 'simulation', 'physicalHempIndustry.js'));
  const cleanerPosition = industry.HEMP_SEED_PROCESSING_POSITIONS[industry.HEMP_SEED_CLEANER_ID];
  check(state.depositHempIndustryInput(industry.HEMP_SEED_CLEANER_ID, [cleanerPosition.x, cleanerPosition.y, cleanerPosition.z + .85]), 'BUD can manually deliver a physical seed stack to the cleaner');
  state = useGameStore.getState();
  const cleanerInput = state.physicalWorld.containers[state.physicalWorld.workstations[industry.HEMP_SEED_CLEANER_ID].inputContainerId];
  const depositedSeedQuantity = cleanerInput.itemIds.reduce((sum, id) => sum + (state.physicalWorld.items[id]?.definitionId === agriculture.HEMP_RAW_SEED_DEFINITION_ID ? state.physicalWorld.items[id].quantity : 0), 0);
  equal(depositedSeedQuantity, 4, 'manual deposit moves only the physical batch required by the cleaner');
  equal(backpackCount(state, agriculture.HEMP_RAW_SEED_DEFINITION_ID) + depositedSeedQuantity, rawSeedItem.quantity, 'partial transfer conserves the complete seed stack');
  const remainingSeedCount = backpackCount(state, agriculture.HEMP_RAW_SEED_DEFINITION_ID);
  check(!state.depositHempIndustryInput(industry.HEMP_SEED_CLEANER_ID, [cleanerPosition.x, cleanerPosition.y, cleanerPosition.z + .85]), 'BUD cannot overfill a recipe input buffer beyond its batch requirement');
  equal(backpackCount(useGameStore.getState(), agriculture.HEMP_RAW_SEED_DEFINITION_ID), remainingSeedCount, 'a rejected excess deposit leaves the backpack unchanged');
  check(state.collectHempStalks([agriculture.HEMP_PLOT_INTERACTION_POSITION.x, agriculture.HEMP_PLOT_INTERACTION_POSITION.y, agriculture.HEMP_PLOT_INTERACTION_POSITION.z]), 'BUD can pick up the harvested bundle');
  state = useGameStore.getState();
  equal(state.physicalWorld.items[harvested.id].location.containerId, factory.BUD_BACKPACK_ID, 'same harvested item moves into the backpack');
  equal(backpackCount(state, agriculture.HEMP_FRESH_STALK_DEFINITION_ID), 4, 'harvest yield is a physical stack with the crop-calculated quantity');
  check(state.physicalWorld.items[harvested.id].provenance.includes(`crop:${cropId}`), 'harvest provenance remains connected to the crop');

  const oilStation = state.physicalWorld.workstations[industry.HEMP_SEED_OIL_PRESS_ID];
  const oilOutput = state.physicalWorld.containers[oilStation.outputContainerId];
  const oilItemId = 'store-test:physical-hemp-oil';
  state.physicalWorld.items[oilItemId] = { id: oilItemId, definitionId: industry.HEMP_SEED_OIL_ID, quantity: 1,
    location: { kind: 'container', containerId: oilOutput.id }, condition: 100, quality: 76, lotId: 'store-test:oil-lot',
    provenance: [`crop:${cropId}`, 'recipe:hemp-seed-cold-press'], version: 0 };
  oilOutput.itemIds.push(oilItemId);
  useGameStore.setState({ physicalWorld: state.physicalWorld });
  const oilPosition = industry.HEMP_SEED_PROCESSING_POSITIONS[industry.HEMP_SEED_OIL_PRESS_ID];
  check(useGameStore.getState().collectHempIndustryProduct(industry.HEMP_SEED_OIL_PRESS_ID, [oilPosition.x, oilPosition.y, oilPosition.z + .85]), 'BUD can collect a physically buffered oil product from the press');
  state = useGameStore.getState();
  equal(backpackCount(state, industry.HEMP_SEED_OIL_ID), 1, 'the press oil item moves into the backpack without creating a duplicate');
  equal(state.physicalWorld.items[oilItemId].location.containerId, factory.BUD_BACKPACK_ID, 'oil keeps its exact item ID through collection');

  const galetteId = 'store-test:physical-hemp-galette';
  const playerBag = state.physicalWorld.containers[factory.BUD_BACKPACK_ID];
  state.physicalWorld.items[galetteId] = { id: galetteId, definitionId: industry.HEMP_SEED_GALETTE_ID, quantity: 1,
    location: { kind: 'container', containerId: factory.BUD_BACKPACK_ID }, condition: 100, ownerId: factory.BUD_ACTOR_ID,
    quality: 82, lotId: `store-test:galette:${cropId}`, provenance: [`crop:${cropId}`, 'recipe:hemp-seed-galette-cooking'], version: 0 };
  playerBag.itemIds.push(galetteId);
  useGameStore.setState({ physicalWorld: state.physicalWorld, satiety: 45 });
  check(useGameStore.getState().eatPhysicalHempFood(galetteId), 'BUD can consume one real galette from the backpack');
  state = useGameStore.getState();
  equal(state.satiety, 73, 'galette gives a persisted +28 satiety effect');
  equal(state.physicalWorld.items[galetteId].location.kind, 'consumed', 'eaten galette leaves the bag as a terminal consumed ItemEntity');
  check(state.physicalWorld.events.some(event => event.type === 'FoodConsumed' && event.itemId === galetteId), 'the world journal records a FoodConsumed event');
  useGameStore.getState().advanceWorldHour();
  state = useGameStore.getState();
  equal(state.satiety, 71.75, 'satiety decays with simulation hours rather than render frames');

  const market = require(join(buildDir, 'simulation', 'physicalHouseholdGoods.js'));
  check(state.sellPhysicalHempItem(oilItemId, 1, [market.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_INTERACTION.x, market.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_INTERACTION.y, market.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_INTERACTION.z]),
    'BUD can sell the same press oil ItemEntity at the physical household-goods stand');
  state = useGameStore.getState();
  equal(state.physicalWorld.items[oilItemId].location.containerId, market.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID, 'market sale moves the real oil lot into the household-goods stall stock');
  equal(state.currency, state.physicalWorld.commerce.walletsMinorUnits[factory.BUD_ACTOR_ID] / 100, 'legacy display currency mirrors the authoritative physical purse');
  check(Object.values(state.physicalWorld.commerce.listings).some(listing => listing.itemId === oilItemId), 'market sale creates an offer for the exact physical lot');

  const save = require(join(buildDir, 'systems', 'save', 'saveGame.js'));
  const saved = save.createSave([0, 0.65, 0]);
  const restored = save.migrateSave(JSON.parse(JSON.stringify(saved)));
  check(!!restored?.physicalWorld?.agriculture?.crops[cropId], 'crop and harvest survive the real save migration path');
  equal(restored.physicalWorld.items[harvested.id].location.containerId, factory.BUD_BACKPACK_ID, 'harvested lot stays in the bag after save/reload');
  equal(restored.player.satiety, state.satiety, 'satiety survives a JSON save/load round-trip');
  equal(restored.physicalWorld.commerce.walletsMinorUnits[factory.BUD_ACTOR_ID], state.physicalWorld.commerce.walletsMinorUnits[factory.BUD_ACTOR_ID], 'physical purse survives save/load without being reset to legacy defaults');
  console.log(`Physical agriculture store flow: ${assertions} assertions passed.`);
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
