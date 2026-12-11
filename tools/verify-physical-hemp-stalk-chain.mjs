import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../src/simulation/', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-hemp-stalk-chain-'));
const files = [
  'physicalWorldCore.ts', 'physicalWorldCommands.ts', 'physicalWorldFactory.ts', 'physicalWorldSpatial.ts',
  'physicalAgriculture.ts', 'physicalHempIndustry.ts', 'physicalHouseholdGoodsPricing.ts', 'physicalHouseholdGoods.ts',
  'localPedestrianNavigation.ts', 'physicalHaulingScheduler.ts', 'physicalWorkstationSupply.ts', 'physicalWorldHauling.ts', 'physicalWorldAutomation.ts',
].map(name => join(root, name));
const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir, ...files], { encoding: 'utf8' });
if (compile.status !== 0) throw new Error(`physical hemp stalk chain compile failed:\n${compile.stdout}\n${compile.stderr}`);
await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
const require = createRequire(import.meta.url);
const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
const agriculture = require(join(buildDir, 'simulation/physicalAgriculture.js'));
const industry = require(join(buildDir, 'simulation/physicalHempIndustry.js'));
const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
const automation = require(join(buildDir, 'simulation/physicalWorldAutomation.js'));
const goodsPricing = require(join(buildDir, 'simulation/physicalHouseholdGoodsPricing.js'));
const context = spatial.createBasseRivePhysicalCommandContext();
let assertions = 0;
let world = factory.createBasseRivePhysicalWorld().state;
const bud = factory.BUD_ACTOR_ID;
const backpack = factory.BUD_BACKPACK_ID;

assert.equal(core.validatePhysicalWorldInvariants(world).length, 0, 'new fibre industry infrastructure is a valid physical world'); assertions++;
assert.equal(industry.PHYSICAL_HEMP_STALK_RECIPE_IDS.length, 3, 'retting, drying and decortication recipes are registered'); assertions++;
for (const stationId of [industry.HEMP_STALK_RETTING_ID, industry.HEMP_STALK_DRYER_ID, industry.HEMP_STALK_DECORTICATOR_ID]) {
  const station = world.workstations[stationId];
  assert.ok(station?.active && station.autoSupply?.enabled && station.autoSupply.autoStart, `${stationId} has an active physical workstation controller`); assertions++;
  assert.equal(world.containers[station.inputContainerId].itemIds.length, 0, `${stationId} starts with an empty input buffer`); assertions++;
  assert.equal(world.containers[station.outputContainerId].itemIds.length, 0, `${stationId} starts with an empty output buffer`); assertions++;
}
assert.ok(industry.PHYSICAL_HEMP_STALK_RECIPE_IDS.every(id => !!world.recipes[id]), 'all stalk recipes are persisted'); assertions++;
assert.equal(world.definitions[industry.HEMP_LONG_BAST_FIBRE_ID].tags.includes('material') && world.definitions[industry.HEMP_LONG_BAST_FIBRE_ID].tags.includes('fiber'), true, 'long bast fibre can enter the household-goods market as a real physical item'); assertions++;
assert.equal(goodsPricing.getPhysicalHouseholdGoodsCategory(world.definitions[industry.HEMP_LONG_BAST_FIBRE_ID]), 'materials', 'long bast fibre is routed to the materials market category'); assertions++;
assert.equal(world.definitions[industry.HEMP_DECORTICATION_HURD_ID].unitMassKg * 1
  + world.definitions[industry.HEMP_LONG_BAST_FIBRE_ID].unitMassKg
  + world.definitions[industry.HEMP_TOW_FIBRE_ID].unitMassKg
  + world.definitions[industry.HEMP_DECORTICATION_DUST_ID].unitMassKg, 0.36, 'decortication coproduct definitions conserve the full dry-stalk input mass'); assertions++;

// Grow and harvest the actual physical fibre crop; no test stock is injected into any factory buffer.
const starter = world.items[agriculture.HEMP_SEED_WORLD_ITEM_ID];
world = { ...world, worldVersion: world.worldVersion + 1,
  actors: { ...world.actors, [bud]: { ...world.actors[bud], position: { ...starter.interactionPosition } } } };
let transfer = core.executeTransferItem(world, {
  type: 'transfer-item', commandId: 'hemp-stalk-chain:collect-seed', actorId: bud, itemId: starter.id,
  quantity: starter.quantity, destinationContainerId: backpack, expectedWorldVersion: world.worldVersion,
}, context);
assert.equal(transfer.ok, true, transfer.ok ? 'starter seed collected' : transfer.error.message); assertions++;
world = transfer.state;
const plot = world.agriculture.plots[agriculture.HEMP_PLOT_ID];
world = { ...world, worldVersion: world.worldVersion + 1,
  actors: { ...world.actors, [bud]: { ...world.actors[bud], position: { ...plot.interactionPosition } } } };
const seedId = world.containers[backpack].itemIds.find(id => world.items[id]?.definitionId === agriculture.HEMP_SEED_DEFINITION_ID);
let planted = agriculture.plantPhysicalCrop(world, {
  type: 'plant-physical-crop', commandId: 'hemp-stalk-chain:plant', actorId: bud, plotId: plot.id,
  seedItemId: seedId, sourceContainerId: backpack, cultivarId: agriculture.HEMP_CULTIVAR_ID, expectedWorldVersion: world.worldVersion,
}, context);
assert.equal(planted.ok, true, planted.ok ? 'crop planted' : planted.error.message); assertions++;
world = planted.state;
const cropId = world.agriculture.plots[plot.id].cropId;
for (let tick = 0; tick < agriculture.HEMP_CROP_MATURITY_TICKS; tick++) world = automation.advancePhysicalWorldWithAutomation(world, context).state;
assert.equal(world.agriculture.crops[cropId].stage, 'mature', 'fibre crop matures on logical world ticks'); assertions++;
world = { ...world, actors: { ...world.actors, [bud]: { ...world.actors[bud], position: { ...plot.interactionPosition } } } };
const harvest = agriculture.harvestPhysicalCrop(world, {
  type: 'harvest-physical-crop', commandId: 'hemp-stalk-chain:harvest', actorId: bud, plotId: plot.id, expectedWorldVersion: world.worldVersion,
}, context);
assert.equal(harvest.ok, true, harvest.ok ? 'fibre crop harvested' : harvest.error.message); assertions++;
world = harvest.state;
const stalks = world.items[world.agriculture.crops[cropId].harvestedItemId];
assert.equal(stalks.definitionId, agriculture.HEMP_FRESH_STALK_DEFINITION_ID, 'harvest creates the actual fresh stalk ItemEntity'); assertions++;
assert.equal(stalks.location.kind, 'world', 'fresh stalks start on the real field floor'); assertions++;
assert.equal(stalks.moisturePercent, 64, 'fresh stalk lot keeps its harvest moisture'); assertions++;
assert.ok(stalks.quantity >= 2 && stalks.provenance.includes(`crop:${cropId}`), 'one traceable harvest lot supplies at least one two-stalk batch'); assertions++;

let rettingComplete = false;
let dryingComplete = false;
let decorticationComplete = false;
let assignedHauls = 0;
let failures = [];
const outputItemsFor = (stationId) => {
  const outputId = world.workstations[stationId].outputContainerId;
  return world.containers[outputId].itemIds.map(id => world.items[id]).filter(Boolean);
};
for (let tick = 0; tick < 520; tick++) {
  const result = automation.advancePhysicalWorldWithAutomation(world, context);
  world = result.state;
  assignedHauls += result.assignedHaulJobIds.length;
  failures.push(...result.failures);
  rettingComplete ||= Object.values(world.workOrders).some(order => order.recipeId === industry.HEMP_STALK_RETTING_RECIPE_ID && order.status === 'completed');
  dryingComplete ||= Object.values(world.workOrders).some(order => order.recipeId === industry.HEMP_STALK_DRYING_RECIPE_ID && order.status === 'completed');
  decorticationComplete ||= Object.values(world.workOrders).some(order => order.recipeId === industry.HEMP_STALK_DECORTICATION_RECIPE_ID && order.status === 'completed');
  if (rettingComplete && dryingComplete && decorticationComplete) break;
}
assert.ok(assignedHauls >= 3, `real workers haul stalks between three workstations; errors=${JSON.stringify(failures.slice(0, 8))}`); assertions++;
assert.equal(rettingComplete, true, `dew-retting recipe completes from field stalks; errors=${JSON.stringify(failures.slice(0, 8))}`); assertions++;
assert.equal(dryingComplete, true, `drying recipe completes after retting; errors=${JSON.stringify(failures.slice(0, 8))}`); assertions++;
assert.equal(decorticationComplete, true, `decortication recipe completes after drying; errors=${JSON.stringify(failures.slice(0, 8))}`); assertions++;
assert.equal(failures.length, 0, `dispatcher/work orders have no hidden failures: ${JSON.stringify(failures.slice(0, 8))}`); assertions++;

const retted = Object.values(world.items).filter(item => item.definitionId === industry.HEMP_RETTED_STALK_ID);
const dried = Object.values(world.items).filter(item => item.definitionId === industry.HEMP_DRY_STALK_ID);
const coproductIds = [industry.HEMP_LONG_BAST_FIBRE_ID, industry.HEMP_TOW_FIBRE_ID, industry.HEMP_DECORTICATION_HURD_ID, industry.HEMP_DECORTICATION_DUST_ID];
const coproducts = outputItemsFor(industry.HEMP_STALK_DECORTICATOR_ID).filter(item => coproductIds.includes(item.definitionId));
assert.ok(retted.length > 0, 'retted stalks exist as physical ItemEntity output'); assertions++;
assert.ok(dried.length > 0 && dried.every(item => item.moisturePercent === 12), 'dry stems are separate physical products at the target moisture'); assertions++;
assert.equal(coproducts.length, 4, 'teillage creates four separate physical coproduct ItemEntities'); assertions++;
assert.deepEqual(new Set(coproducts.map(item => item.definitionId)), new Set(coproductIds), 'long fibre, tow, hurd and dust are all represented separately'); assertions++;
assert.ok(coproducts.every(item => item.provenance.includes(`crop:${cropId}`) && item.lotId && item.quality !== undefined), 'all coproducts preserve crop lineage, lot identity and quality'); assertions++;
assert.ok(Math.abs(coproducts.reduce((sum, item) => sum + world.definitions[item.definitionId].unitMassKg * item.quantity, 0) - 0.36) < 1e-6,
  'decortication outputs conserve the exact 0.36 kg two-stalk dry input batch'); assertions++;
const dryingEvent = world.events.find(event => event.massBalance?.reason === 'drying-evaporation-and-retting-volatiles');
assert.ok(dryingEvent?.massBalance && Math.abs(dryingEvent.massBalance.deltaKg - 0.54) < 1e-6,
  'drying loss is explicitly recorded as 0.54 kg of water and retting volatiles'); assertions++;
const decorticationEvent = world.events.find(event => event.recipeId === industry.HEMP_STALK_DECORTICATION_RECIPE_ID && event.massBalance?.mode === 'conserved');
assert.ok(decorticationEvent, 'teillage event records a conserved input/output mass balance'); assertions++;
assert.equal(world.definitions[industry.HEMP_DECORTICATION_HURD_ID].id !== 'chenevotte', true,
  'physical hurd coproduct does not overwrite the legacy chenevotte stock identifier'); assertions++;
assert.equal(world.definitions[industry.HEMP_DECORTICATION_DUST_ID].id !== 'poussiere_chanvre', true,
  'physical dust coproduct does not overwrite the legacy dust stock identifier'); assertions++;
assert.equal(core.validatePhysicalWorldInvariants(world).length, 0, 'all three workstations and their physical item transfers preserve world invariants'); assertions++;
const saveRoundTrip = JSON.parse(JSON.stringify(world));
assert.equal(factory.isValidPhysicalWorldState(saveRoundTrip), true, 'whole stalk chain and outputs survive JSON save/load'); assertions++;
assert.equal(core.validatePhysicalWorldInvariants(saveRoundTrip).length, 0, 'save/load retains valid item/container identity and reservations'); assertions++;

console.log(JSON.stringify({ assertions, worldTick: world.worldTick, assignedHauls, cropId, harvestedStalkItemId: stalks.id,
  completedWorkOrders: Object.values(world.workOrders).filter(order => order.status === 'completed').map(order => order.recipeId),
  coproducts: coproducts.map(item => ({ id: item.id, definitionId: item.definitionId, quantity: item.quantity, lotId: item.lotId })),
  failures: failures.slice(0, 8) }, null, 2));
await rm(buildDir, { recursive: true, force: true });
