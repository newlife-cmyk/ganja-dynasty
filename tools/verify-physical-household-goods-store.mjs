import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-physical-household-goods-store-'));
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
try {
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--lib', 'ES2022,DOM', '--outDir', buildDir, stubPath,
    fileURLToPath(new URL('../src/core/store.ts', import.meta.url)),
    fileURLToPath(new URL('../src/systems/save/saveGame.ts', import.meta.url)),
  ], { cwd: root, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`Store/save strict compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const zustandPath = join(buildDir, 'node_modules', 'zustand');
  await mkdir(zustandPath, { recursive: true });
  await writeFile(join(zustandPath, 'index.js'), `
exports.create = function (initializer) {
  let state; const listeners = new Set();
  const get = () => state;
  const set = (partial, replace = false) => { const previous = state; const patch = typeof partial === 'function' ? partial(state) : partial; state = replace ? patch : { ...state, ...patch }; for (const listener of listeners) listener(state, previous); };
  const hook = () => state; hook.getState = get; hook.setState = set; hook.subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
  state = initializer(set, get); return hook;
};
`);
  const require = createRequire(import.meta.url);
  const { useGameStore } = require(join(buildDir, 'core', 'store.js'));
  const goods = require(join(buildDir, 'simulation', 'physicalHouseholdGoods.js'));
  const core = require(join(buildDir, 'simulation', 'physicalWorldCore.js'));
  const factory = require(join(buildDir, 'simulation', 'physicalWorldFactory.js'));
  let assertions = 0;
  const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };

  const store = useGameStore.getState();
  let world = store.physicalWorld;
  const market = world.commerce.markets[goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID];
  const stock = world.containers[goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID];
  const homes = Object.values(world.householdGoods.households);
  check(!!market && market.marketKind === 'household-goods' && market.pricingPolicy === 'quality-seasonal', 'the application store initializes a dedicated seasonally priced household goods market');
  check(!!stock && stock.kind === 'market' && stock.itemIds.length === 0, 'the new household goods market is a real but initially empty stock container');
  check(market.treasuryMinorUnits === 50_000, 'the goods market starts with the exact 500-token treasury allocation');
  check(homes.length === 5 && homes.every(home => world.containers[home.storageContainerId]?.kind === 'chest'), 'all five households have persisted physical goods chests');
  check(homes.every(home => world.householdFood.households[home.householdId]?.residentIds.every(id => world.containers[goods.physicalResidentGoodsBagId(id)]?.kind === 'basket')), 'each resident receives a private basket for carrying purchased goods');
  check(core.validatePhysicalWorldInvariants(world).length === 0, `the store's initial goods infrastructure passes world invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);
  const idempotent = goods.ensurePhysicalHouseholdGoodsInfrastructure(world);
  check(idempotent === world, 'reopening a save or rebuilding the store does not recreate chests, baskets or treasury funding');
  equal(world.schemaVersion, 1, 'the household goods addition does not bump the physical-world schema');

  const backpack = world.containers[factory.BUD_BACKPACK_ID];
  const marketPosition = market.position;
  const itemId = 'goods-store-integration-hammer';
  world = {
    ...world, worldVersion: world.worldVersion + 1,
    items: { ...world.items, [itemId]: {
      id: itemId, definitionId: 'marteau_charpentier', quantity: 1,
      location: { kind: 'container', containerId: backpack.id }, ownerId: factory.BUD_ACTOR_ID,
      condition: 94, quality: 92, provenance: ['test-fixture:goods-store-integration'], version: 0,
    } },
    containers: { ...world.containers, [backpack.id]: { ...backpack, itemIds: [...backpack.itemIds, itemId], version: backpack.version + 1 } },
  };
  useGameStore.setState({ physicalWorld: world });
  equal(useGameStore.getState().sellPhysicalHempItem(itemId, 1, [marketPosition.x, marketPosition.y, marketPosition.z]), true,
    'the existing player sale action routes a tagged tool into the household goods market');
  world = useGameStore.getState().physicalWorld;
  const sale = Object.values(world.commerce.transactions).find(transaction => transaction.itemId === itemId && transaction.kind === 'producer-sale');
  check(!!sale && sale.marketId === goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID && sale.category === 'tools', 'the item sale audit records the dedicated goods market and tools category');
  check(world.items[itemId].location.kind === 'container' && world.items[itemId].location.containerId === goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID,
    'the exact item sold through the store UI is physically present in the new market stock container');
  check(core.validatePhysicalWorldInvariants(world).length === 0, `selling through the live store action preserves physical invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);

  const hempSpinner = require(join(buildDir, 'simulation/physicalHempIndustry.js'));
  const spinner = world.workstations[hempSpinner.HEMP_YARN_SPINNER_ID];
  const spinnerInput = world.containers[spinner.inputContainerId];
  const playerBag = world.containers[factory.BUD_BACKPACK_ID];
  const gradeCId = 'goods-store-grade-c-fibre';
  world = { ...world, worldVersion: world.worldVersion + 1,
    items: { ...world.items, [gradeCId]: { id: gradeCId, definitionId: hempSpinner.HEMP_HACKLED_LONG_BAST_FIBRE_ID,
      quantity: 1, location: { kind: 'container', containerId: playerBag.id }, ownerId: factory.BUD_ACTOR_ID,
      condition: 100, quality: 65, moisturePercent: 12,
      hempFiberProfile: { fiberClass: 'long-bast', grade: 'C', lengthP10Mm: 30, meanLengthMm: 85, lengthP90Mm: 180,
        residualHurdPercent: 2, finesPercent: 3.2, moisturePercent: 12 },
      lotId: 'lot:goods-store-grade-c', provenance: ['test-fixture:grade-c-fibre'], version: 0 } },
    containers: { ...world.containers, [playerBag.id]: { ...playerBag, itemIds: [...playerBag.itemIds, gradeCId], version: playerBag.version + 1 } },
  };
  useGameStore.setState({ physicalWorld: world });
  equal(useGameStore.getState().depositHempIndustryInput(hempSpinner.HEMP_YARN_SPINNER_ID,
    [spinnerInput.interactionPosition.x, spinnerInput.interactionPosition.y, spinnerInput.interactionPosition.z]), false,
    'manual spinner deposit rejects grade-C fibre rather than bypassing the recipe requirement');
  world = useGameStore.getState().physicalWorld;
  check(world.items[gradeCId].location.kind === 'container' && world.items[gradeCId].location.containerId === factory.BUD_BACKPACK_ID,
    'rejected grade-C fibre remains in the player backpack');

  const gradeBId = 'goods-store-grade-b-fibre';
  const gradeBProfile = { fiberClass: 'long-bast', grade: 'B', lengthP10Mm: 180, meanLengthMm: 380, lengthP90Mm: 600,
    residualHurdPercent: 2.2, finesPercent: 1.5, moisturePercent: 12 };
  const currentBag = world.containers[factory.BUD_BACKPACK_ID];
  world = { ...world, worldVersion: world.worldVersion + 1,
    items: { ...world.items, [gradeBId]: { id: gradeBId, definitionId: hempSpinner.HEMP_HACKLED_LONG_BAST_FIBRE_ID,
      quantity: 1, location: { kind: 'container', containerId: currentBag.id }, ownerId: factory.BUD_ACTOR_ID,
      condition: 100, quality: 82, moisturePercent: 12, hempFiberProfile: gradeBProfile,
      lotId: 'lot:goods-store-grade-b', provenance: ['test-fixture:grade-b-fibre'], version: 0 } },
    containers: { ...world.containers, [currentBag.id]: { ...currentBag, itemIds: [...currentBag.itemIds, gradeBId], version: currentBag.version + 1 } },
  };
  useGameStore.setState({ physicalWorld: world });
  equal(useGameStore.getState().depositHempIndustryInput(hempSpinner.HEMP_YARN_SPINNER_ID,
    [spinnerInput.interactionPosition.x, spinnerInput.interactionPosition.y, spinnerInput.interactionPosition.z]), true,
    'manual spinner deposit accepts grade-B fibre through the standard-yarn alternative');
  world = useGameStore.getState().physicalWorld;
  check(world.items[gradeBId].location.kind === 'container' && world.items[gradeBId].location.containerId === spinner.inputContainerId,
    'manual accepted deposit moves the same grade-B ItemEntity into the spinner input buffer');
  check(core.validatePhysicalWorldInvariants(world).length === 0, `grade-aware manual deposits preserve physical invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);

  const greenDistrict = await readFile(fileURLToPath(new URL('../src/world/GreenDistrict.tsx', import.meta.url)), 'utf8');
  const hud = await readFile(fileURLToPath(new URL('../src/ui/HUD.tsx', import.meta.url)), 'utf8');
  check(greenDistrict.includes('<PhysicalHouseholdGoodsMarketStall world={physicalWorld} />') && greenDistrict.includes('<PhysicalHouseholdGoodsChests world={physicalWorld} />'), 'the world renderer includes a visible goods stall and household storage chests');
  check(greenDistrict.includes("setFlag('physical_household_goods_market_open', true)") && greenDistrict.includes("containerId: BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID"), 'the goods store has a dedicated E interaction and real stock-container affordance');
  check(hud.includes('MAGASIN DES FOYERS · OUTILS, TEXTILES & CHANVRE') && hud.includes('physicalGoodsTransactions') && hud.includes('quotePhysicalHouseholdGoods'), 'the HUD displays the dedicated market, quality/season quotes and transaction history');
  check(hud.includes('physicalWorld.householdGoods?.households') && hud.includes('COFFRES PHYSIQUES'), 'the market terminal projects each household chest and active resident shopping journey');

  console.log(`Physical household goods store checks passed: ${assertions} assertions.`);
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
