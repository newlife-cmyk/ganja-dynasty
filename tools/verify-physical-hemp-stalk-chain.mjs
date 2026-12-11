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

const assertCount = (condition, message) => { assert.ok(condition, message); assertions++; };
const assertEqual = (actual, expected, message) => { assert.equal(actual, expected, message); assertions++; };

assertEqual(core.validatePhysicalWorldInvariants(world).length, 0, 'new fibre industry infrastructure is a valid physical world');
assertEqual(industry.PHYSICAL_HEMP_STALK_RECIPE_IDS.length, 5, 'retting, drying, breaking, scutching and hackling are registered');
assertEqual(industry.PHYSICAL_HEMP_LEGACY_STALK_RECIPE_IDS.length, 1, 'legacy preview.28 decortication recipe remains registered for in-flight saves');
assertEqual(industry.PHYSICAL_HEMP_LEGACY_STALK_RECIPE_IDS[0], industry.HEMP_STALK_DECORTICATION_RECIPE_ID, 'legacy recipe keeps its stable ID');

const stations = [
  industry.HEMP_STALK_RETTING_ID,
  industry.HEMP_STALK_DRYER_ID,
  industry.HEMP_STALK_DECORTICATOR_ID,
  industry.HEMP_STALK_SCUTCHER_ID,
  industry.HEMP_STALK_HACKLER_ID,
];
for (const stationId of stations) {
  const station = world.workstations[stationId];
  assertCount(station?.active && station.autoSupply?.enabled && station.autoSupply.autoStart, `${stationId} has an active physical workstation controller`);
  assertEqual(world.containers[station.inputContainerId].itemIds.length, 0, `${stationId} starts with an empty input buffer`);
  assertEqual(world.containers[station.outputContainerId].itemIds.length, 0, `${stationId} starts with an empty output buffer`);
  assertCount(world.containers[station.inputContainerId].maxSlots > 0 && world.containers[station.outputContainerId].maxSlots > 0,
    `${stationId} has finite physical buffer capacity`);
}
assertEqual(world.workstations[industry.HEMP_STALK_DECORTICATOR_ID].autoSupply.recipeId,
  industry.HEMP_STALK_BREAKING_RECIPE_ID, 'the legacy decorticator actor now runs the breaking-roller recipe');
for (const stationId of [industry.HEMP_STALK_DECORTICATOR_ID, industry.HEMP_STALK_SCUTCHER_ID, industry.HEMP_STALK_HACKLER_ID]) {
  const station = world.workstations[stationId];
  assertCount(world.containers[station.inputContainerId].maxSlots <= 6 && world.containers[station.outputContainerId].maxSlots <= 6,
    `${stationId} has tightly bounded downstream buffers`);
}
assertCount(world.workstations[industry.HEMP_STALK_DECORTICATOR_ID].tags.includes('hemp-stalk-decortication')
  && world.workstations[industry.HEMP_STALK_DECORTICATOR_ID].tags.includes('hemp-stalk-breaking'),
  'breaker station retains its old tag and adds the breaking tag');
assertCount(industry.PHYSICAL_HEMP_STALK_RECIPE_IDS.every(id => !!world.recipes[id]), 'all five active stalk recipes are persisted');
assertCount(world.recipes[industry.HEMP_STALK_DECORTICATION_RECIPE_ID]?.outputs.some(output => output.definitionId === industry.HEMP_LONG_BAST_FIBRE_ID),
  'legacy recipe preserves preview.28 output definitions for old work orders');

const marketFiberIds = [industry.HEMP_LONG_BAST_FIBRE_ID, industry.HEMP_TOW_FIBRE_ID,
  industry.HEMP_SCUTCHED_BAST_ID, industry.HEMP_SCUTCH_TOW_ID,
  industry.HEMP_HACKLED_LONG_BAST_FIBRE_ID, industry.HEMP_HACKLED_TOW_FIBRE_ID];
for (const definitionId of marketFiberIds) {
  const definition = world.definitions[definitionId];
  assertCount(definition?.tags.includes('material') && definition.tags.includes('fiber'), `${definitionId} is a physical market material`);
  assertEqual(goodsPricing.getPhysicalHouseholdGoodsCategory(definition), 'materials', `${definitionId} routes to the household materials market`);
}
assertCount(Math.abs(world.definitions[industry.HEMP_DECORTICATION_HURD_ID].unitMassKg
  + world.definitions[industry.HEMP_DECORTICATION_DUST_ID].unitMassKg
  + world.definitions[industry.HEMP_BROKEN_BAST_ID].unitMassKg - 0.36) < 1e-9,
  'breaking-stage coproduct definitions conserve the two-stalk dry input batch');
assertCount(Math.abs(world.definitions[industry.HEMP_SCUTCHED_BAST_ID].unitMassKg
  + world.definitions[industry.HEMP_SCUTCH_TOW_ID].unitMassKg
  + world.definitions[industry.HEMP_SCUTCHING_DUST_ID].unitMassKg - 0.105) < 1e-9,
  'scutching-stage coproduct definitions conserve the broken bast input');
assertCount(Math.abs(world.definitions[industry.HEMP_HACKLED_LONG_BAST_FIBRE_ID].unitMassKg
  + world.definitions[industry.HEMP_HACKLED_TOW_FIBRE_ID].unitMassKg
  + world.definitions[industry.HEMP_HACKLING_FINES_ID].unitMassKg - 0.077) < 1e-9,
  'hackling-stage coproduct definitions conserve the scutched bast input');

// Grow and harvest the actual physical fibre crop; no test stock is injected into any factory buffer.
const starter = world.items[agriculture.HEMP_SEED_WORLD_ITEM_ID];
world = { ...world, worldVersion: world.worldVersion + 1,
  actors: { ...world.actors, [bud]: { ...world.actors[bud], position: { ...starter.interactionPosition } } } };
let transfer = core.executeTransferItem(world, {
  type: 'transfer-item', commandId: 'hemp-stalk-chain:collect-seed', actorId: bud, itemId: starter.id,
  quantity: starter.quantity, destinationContainerId: backpack, expectedWorldVersion: world.worldVersion,
}, context);
assertEqual(transfer.ok, true, transfer.ok ? 'starter seed collected' : transfer.error.message);
world = transfer.state;
const plot = world.agriculture.plots[agriculture.HEMP_PLOT_ID];
world = { ...world, worldVersion: world.worldVersion + 1,
  actors: { ...world.actors, [bud]: { ...world.actors[bud], position: { ...plot.interactionPosition } } } };
const seedId = world.containers[backpack].itemIds.find(id => world.items[id]?.definitionId === agriculture.HEMP_SEED_DEFINITION_ID);
let planted = agriculture.plantPhysicalCrop(world, {
  type: 'plant-physical-crop', commandId: 'hemp-stalk-chain:plant', actorId: bud, plotId: plot.id,
  seedItemId: seedId, sourceContainerId: backpack, cultivarId: agriculture.HEMP_CULTIVAR_ID, expectedWorldVersion: world.worldVersion,
}, context);
assertEqual(planted.ok, true, planted.ok ? 'crop planted' : planted.error.message);
world = planted.state;
const cropId = world.agriculture.plots[plot.id].cropId;
for (let tick = 0; tick < agriculture.HEMP_CROP_MATURITY_TICKS; tick++) world = automation.advancePhysicalWorldWithAutomation(world, context).state;
assertEqual(world.agriculture.crops[cropId].stage, 'mature', 'fibre crop matures on logical world ticks');
world = { ...world, actors: { ...world.actors, [bud]: { ...world.actors[bud], position: { ...plot.interactionPosition } } } };
const harvest = agriculture.harvestPhysicalCrop(world, {
  type: 'harvest-physical-crop', commandId: 'hemp-stalk-chain:harvest', actorId: bud, plotId: plot.id, expectedWorldVersion: world.worldVersion,
}, context);
assertEqual(harvest.ok, true, harvest.ok ? 'fibre crop harvested' : harvest.error.message);
world = harvest.state;
const stalks = world.items[world.agriculture.crops[cropId].harvestedItemId];
assertEqual(stalks.definitionId, agriculture.HEMP_FRESH_STALK_DEFINITION_ID, 'harvest creates the actual fresh stalk ItemEntity');
assertEqual(stalks.location.kind, 'world', 'fresh stalks start on the real field floor');
assertEqual(stalks.moisturePercent, 64, 'fresh stalk lot keeps its harvest moisture');
assertCount(stalks.quantity >= 2 && stalks.provenance.includes(`crop:${cropId}`), 'one traceable harvest lot supplies a two-stalk batch');

const expectedBatches = Math.floor(stalks.quantity / 2);
assertCount(expectedBatches >= 1 && stalks.quantity % 2 === 0, 'harvest batch is an even count of physical stalks');
const completedRecipeCounts = new Map();
let assignedHauls = 0;
const failures = [];
const activeRecipeIds = new Set(industry.PHYSICAL_HEMP_STALK_RECIPE_IDS);
for (let tick = 0; tick < 900; tick++) {
  const result = automation.advancePhysicalWorldWithAutomation(world, context);
  world = result.state;
  assignedHauls += result.assignedHaulJobIds.length;
  failures.push(...result.failures);
  completedRecipeCounts.clear();
  for (const order of Object.values(world.workOrders)) {
    if (order.status === 'completed' && activeRecipeIds.has(order.recipeId)) {
      completedRecipeCounts.set(order.recipeId, (completedRecipeCounts.get(order.recipeId) ?? 0) + 1);
    }
  }
  if (industry.PHYSICAL_HEMP_STALK_RECIPE_IDS.every(id => (completedRecipeCounts.get(id) ?? 0) >= expectedBatches)) break;
}
assertCount(assignedHauls >= 8, `real workers haul stock between all five processing stages; hauls=${assignedHauls}; errors=${JSON.stringify(failures.slice(0, 8))}`);
for (const recipeId of industry.PHYSICAL_HEMP_STALK_RECIPE_IDS) {
  assertCount((completedRecipeCounts.get(recipeId) ?? 0) >= expectedBatches, `${recipeId} completes ${expectedBatches} physical batch(es) through the dispatcher; got ${completedRecipeCounts.get(recipeId) ?? 0}; errors=${JSON.stringify(failures.slice(0, 8))}`);
}
assertEqual(failures.length, 0, `dispatcher/work orders have no hidden failures: ${JSON.stringify(failures.slice(0, 8))}`);

const itemsFor = definitionId => Object.values(world.items).filter(item => item.definitionId === definitionId);
const liveItemsFor = definitionId => itemsFor(definitionId).filter(item => item.location.kind !== 'consumed' && item.location.kind !== 'destroyed');
const retted = itemsFor(industry.HEMP_RETTED_STALK_ID);
const dried = itemsFor(industry.HEMP_DRY_STALK_ID);
assertCount(retted.length > 0 && retted.every(item => item.provenance.includes(`crop:${cropId}`)), 'retted stalk ItemEntities preserve crop provenance');
assertCount(dried.length > 0 && dried.every(item => item.moisturePercent === 12), 'dry stems are separate physical products at target moisture');

const broken = itemsFor(industry.HEMP_BROKEN_BAST_ID);
const scutched = itemsFor(industry.HEMP_SCUTCHED_BAST_ID);
const outputs = [
  industry.HEMP_DECORTICATION_HURD_ID, industry.HEMP_DECORTICATION_DUST_ID,
  industry.HEMP_SCUTCH_TOW_ID, industry.HEMP_SCUTCHING_DUST_ID,
  industry.HEMP_HACKLED_LONG_BAST_FIBRE_ID, industry.HEMP_HACKLED_TOW_FIBRE_ID, industry.HEMP_HACKLING_FINES_ID,
];
assertEqual(broken.length, expectedBatches, 'breaking creates one traceable broken-bast intermediate per batch');
assertEqual(scutched.length, expectedBatches, 'scutching creates one traceable comb-ready bast intermediate per batch');
assertEqual(broken[0].location.kind, 'consumed', 'the same broken-bast intermediate is consumed by scutching');
assertEqual(scutched[0].location.kind, 'consumed', 'the same scutched-bast intermediate is consumed by hackling');
assertCount(broken[0].provenance.includes(`crop:${cropId}`) && scutched[0].provenance.includes(`crop:${cropId}`),
  'intermediate bast preserves its originating crop lineage');
for (const outputId of outputs) {
  const products = liveItemsFor(outputId);
  assertCount(products.length >= expectedBatches && products.every(item => item.provenance.includes(`crop:${cropId}`) && item.lotId && item.quality !== undefined),
    `${outputId} exists as traceable physical output`);
}

const finalMaterialIds = outputs;
const finalMaterials = finalMaterialIds.flatMap(liveItemsFor);
const finalMass = finalMaterials.reduce((sum, item) => sum + world.definitions[item.definitionId].unitMassKg * item.quantity, 0);
assertCount(Math.abs(finalMass - (0.36 * expectedBatches)) < 1e-6, `all end-stage co-products total ${0.36 * expectedBatches} kg; got ${finalMass}`);

const fiberProfiles = Object.values(world.items).filter(item => item.hempFiberProfile);
assertEqual(fiberProfiles.length, 4 * expectedBatches, 'scutching and hackling produce four profile-bearing fibre lots per batch');
for (const item of fiberProfiles) {
  assertEqual(core.isValidPhysicalHempFiberProfile(item.hempFiberProfile), true, `${item.definitionId} carries a valid length/cleanliness profile`);
  assertCount(item.hempFiberProfile.lengthP10Mm <= item.hempFiberProfile.meanLengthMm
    && item.hempFiberProfile.meanLengthMm <= item.hempFiberProfile.lengthP90Mm, `${item.definitionId} has ordered P10/mean/P90 lengths`);
  assertCount(item.provenance.includes(`crop:${cropId}`), `${item.definitionId} profile remains attached to crop lineage`);
}
const hackledLong = liveItemsFor(industry.HEMP_HACKLED_LONG_BAST_FIBRE_ID)[0];
const hackledTow = liveItemsFor(industry.HEMP_HACKLED_TOW_FIBRE_ID)[0];
assertEqual(hackledLong.hempFiberProfile.grade, 'A', 'final long bast is graded A by the game-side rubric');
assertEqual(hackledTow.hempFiberProfile.grade, 'C', 'short tow is graded C by the game-side rubric');
assertCount(hackledLong.hempFiberProfile.meanLengthMm > hackledTow.hempFiberProfile.meanLengthMm,
  'hackled long fibre has a longer average length than tow');

const completedEvents = world.events.filter(event => activeRecipeIds.has(event.recipeId) && event.massBalance?.mode === 'conserved');
for (const recipeId of [industry.HEMP_STALK_BREAKING_RECIPE_ID, industry.HEMP_STALK_SCUTCHING_RECIPE_ID, industry.HEMP_STALK_HACKLING_RECIPE_ID]) {
  assertCount(completedEvents.filter(event => event.recipeId === recipeId).length >= expectedBatches, `${recipeId} records a conserved processing event for each batch`);
}
const dryingEvent = world.events.find(event => event.massBalance?.reason === 'drying-evaporation-and-retting-volatiles');
assertCount(dryingEvent?.massBalance && Math.abs(dryingEvent.massBalance.deltaKg - 0.54) < 1e-6,
  'drying loss is explicitly recorded as 0.54 kg of water and retting volatiles');
assertCount(!liveItemsFor(industry.HEMP_LONG_BAST_FIBRE_ID).length && !liveItemsFor(industry.HEMP_TOW_FIBRE_ID).length,
  'new production no longer emits the old unsorted preview.28 fibre products');
assertCount(world.definitions[industry.HEMP_DECORTICATION_HURD_ID].id !== 'chenevotte'
  && world.definitions[industry.HEMP_DECORTICATION_DUST_ID].id !== 'poussiere_chanvre',
  'physical hurd and dust keep their IDs separate from the legacy ledger stocks');
assertEqual(core.validatePhysicalWorldInvariants(world).length, 0, 'all five workstations and transfers preserve world invariants');
const saveRoundTrip = JSON.parse(JSON.stringify(world));
assertEqual(factory.isValidPhysicalWorldState(saveRoundTrip), true, 'whole stalk chain and fibre profiles survive JSON save/load');
assertEqual(core.validatePhysicalWorldInvariants(saveRoundTrip).length, 0, 'save/load retains valid item/container identity and reservations');

console.log(JSON.stringify({ assertions, worldTick: world.worldTick, assignedHauls, cropId, harvestedStalkItemId: stalks.id,
  expectedBatches, completedWorkOrders: Object.values(world.workOrders).filter(order => order.status === 'completed').map(order => order.recipeId),
  fibreProfiles: fiberProfiles.map(item => ({ definitionId: item.definitionId, grade: item.hempFiberProfile.grade,
    p10: item.hempFiberProfile.lengthP10Mm, mean: item.hempFiberProfile.meanLengthMm, p90: item.hempFiberProfile.lengthP90Mm })),
  finalProducts: finalMaterials.map(item => ({ id: item.id, definitionId: item.definitionId, quantity: item.quantity, lotId: item.lotId })),
  finalMass, failures: failures.slice(0, 8) }, null, 2));
await rm(buildDir, { recursive: true, force: true });
