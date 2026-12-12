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
  industry.HEMP_YARN_SPINNER_ID,
  industry.HEMP_CORDAGE_TWISTER_ID,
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
assertCount(industry.PHYSICAL_HEMP_SPINNING_RECIPE_IDS.length === 2 && industry.PHYSICAL_HEMP_SPINNING_RECIPE_IDS.every(id => !!world.recipes[id]), 'fine and standard yarn recipes are registered');
assertCount(industry.PHYSICAL_HEMP_CORDAGE_RECIPE_IDS.length === 2 && industry.PHYSICAL_HEMP_CORDAGE_RECIPE_IDS.every(id => !!world.recipes[id]), 'fine and standard cordage recipes are registered');
assertEqual(world.workstations[industry.HEMP_YARN_SPINNER_ID].autoSupply.recipeIds.length, 2, 'spinner controller has grade-constrained alternatives');
assertEqual(world.workstations[industry.HEMP_CORDAGE_TWISTER_ID].autoSupply.recipeIds.length, 2, 'twister controller accepts only spun-yarn routes');
assertEqual(core.isValidPhysicalHempYarnProfile({ yarnClass: 'fine', sourceFiberGrade: 'A', sourceMeanLengthMm: 580, yarnCountTex: 30, twistTurnsPerMetre: 320 }), true, 'fine yarn metadata is constrained to grade A');
assertEqual(core.isValidPhysicalHempYarnProfile({ yarnClass: 'fine', sourceFiberGrade: 'B', sourceMeanLengthMm: 380, yarnCountTex: 30, twistTurnsPerMetre: 320 }), false, 'fine yarn metadata cannot claim grade B provenance');
assertEqual(core.isValidPhysicalHempCordageProfile({ yarnClass: 'standard', sourceFiberGrade: 'B', plyCount: 2, layTwistTurnsPerMetre: 70 }), true, 'standard two-ply cordage metadata is valid');
assertEqual(core.isValidPhysicalHempCordageProfile({ yarnClass: 'fine', sourceFiberGrade: 'B', plyCount: 2, layTwistTurnsPerMetre: 90 }), false, 'fine cordage metadata cannot claim grade B provenance');
assertCount(world.recipes[industry.HEMP_STALK_DECORTICATION_RECIPE_ID]?.outputs.some(output => output.definitionId === industry.HEMP_LONG_BAST_FIBRE_ID),
  'legacy recipe preserves preview.28 output definitions for old work orders');

const marketFiberIds = [industry.HEMP_LONG_BAST_FIBRE_ID, industry.HEMP_TOW_FIBRE_ID,
  industry.HEMP_SCUTCHED_BAST_ID, industry.HEMP_SCUTCH_TOW_ID,
  industry.HEMP_HACKLED_LONG_BAST_FIBRE_ID, industry.HEMP_HACKLED_TOW_FIBRE_ID,
  industry.HEMP_FINE_YARN_ID, industry.HEMP_STANDARD_YARN_ID,
  industry.HEMP_FINE_CORDAGE_ID, industry.HEMP_STANDARD_CORDAGE_ID];
const marketByproductIds = [industry.HEMP_SPINNING_WASTE_ID, industry.HEMP_CORDAGE_WASTE_ID];
for (const definitionId of marketFiberIds) {
  const definition = world.definitions[definitionId];
  assertCount(definition?.tags.includes('material') && definition.tags.includes('fiber'), `${definitionId} is a physical market fibre material`);
  assertEqual(goodsPricing.getPhysicalHouseholdGoodsCategory(definition), 'materials', `${definitionId} routes to the household materials market`);
}
for (const definitionId of marketByproductIds) {
  const definition = world.definitions[definitionId];
  assertCount(definition?.tags.includes('material') && definition.tags.includes('compost-input'), `${definitionId} is a real material by-product`);
  assertEqual(goodsPricing.getPhysicalHouseholdGoodsCategory(definition), 'materials', `${definitionId} routes to household material pricing`);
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
const activeRecipeIds = new Set([
  ...industry.PHYSICAL_HEMP_STALK_RECIPE_IDS,
  industry.HEMP_FINE_SPINNING_RECIPE_ID,
  industry.HEMP_FINE_CORDAGE_RECIPE_ID,
]);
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
  if ([...industry.PHYSICAL_HEMP_STALK_RECIPE_IDS, industry.HEMP_FINE_SPINNING_RECIPE_ID]
      .every(id => (completedRecipeCounts.get(id) ?? 0) >= expectedBatches)
      && (completedRecipeCounts.get(industry.HEMP_FINE_CORDAGE_RECIPE_ID) ?? 0) >= Math.floor(expectedBatches / 2)) break;
}
assertCount(assignedHauls >= 12, `real workers haul stock through retting, drying, hackling, spinning and twisting; hauls=${assignedHauls}; errors=${JSON.stringify(failures.slice(0, 8))}`);
for (const recipeId of [...industry.PHYSICAL_HEMP_STALK_RECIPE_IDS, industry.HEMP_FINE_SPINNING_RECIPE_ID]) {
  assertCount((completedRecipeCounts.get(recipeId) ?? 0) >= expectedBatches, `${recipeId} completes ${expectedBatches} physical batch(es) through the dispatcher; got ${completedRecipeCounts.get(recipeId) ?? 0}; errors=${JSON.stringify(failures.slice(0, 8))}`);
}
assertCount((completedRecipeCounts.get(industry.HEMP_FINE_CORDAGE_RECIPE_ID) ?? 0) >= Math.floor(expectedBatches / 2), 'two actual grade-A yarn lots produce cordage');
assertEqual(completedRecipeCounts.get(industry.HEMP_STANDARD_SPINNING_RECIPE_ID) ?? 0, 0, 'grade-A farm fibres do not enter the standard yarn recipe');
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
  industry.HEMP_HACKLED_TOW_FIBRE_ID, industry.HEMP_HACKLING_FINES_ID,
  industry.HEMP_SPINNING_WASTE_ID, industry.HEMP_FINE_CORDAGE_ID, industry.HEMP_CORDAGE_WASTE_ID,
];
assertEqual(broken.length, expectedBatches, 'breaking creates one traceable broken-bast intermediate per batch');
assertEqual(scutched.length, expectedBatches, 'scutching creates one traceable comb-ready bast intermediate per batch');
assertEqual(broken[0].location.kind, 'consumed', 'the same broken-bast intermediate is consumed by scutching');
assertEqual(scutched[0].location.kind, 'consumed', 'the same scutched-bast intermediate is consumed by hackling');
assertCount(broken[0].provenance.includes(`crop:${cropId}`) && scutched[0].provenance.includes(`crop:${cropId}`),
  'intermediate bast preserves its originating crop lineage');
for (const outputId of outputs) {
  const products = liveItemsFor(outputId);
  const expectedOutputLots = [industry.HEMP_FINE_CORDAGE_ID, industry.HEMP_CORDAGE_WASTE_ID].includes(outputId)
    ? Math.floor(expectedBatches / 2) : expectedBatches;
  assertCount(products.length >= expectedOutputLots && products.every(item => item.provenance.includes(`crop:${cropId}`) && item.lotId && item.quality !== undefined),
    `${outputId} exists as traceable physical output`);
}

const hackledLong = itemsFor(industry.HEMP_HACKLED_LONG_BAST_FIBRE_ID)[0];
const yarnLots = itemsFor(industry.HEMP_FINE_YARN_ID);
assertEqual(yarnLots.length, expectedBatches, 'spinning produces one traceable yarn lot per grade-A fibre batch');
assertCount(yarnLots.every(item => item.location.kind === 'consumed' && item.hempYarnProfile?.yarnClass === 'fine'
  && item.hempYarnProfile.sourceFiberGrade === 'A' && item.provenance.includes(`crop:${cropId}`)),
  'fine yarn carries fibre grade, count, twist and crop lineage into cordage twisting');
assertCount(hackledLong.location.kind === 'consumed' && hackledLong.provenance.includes(`crop:${cropId}`),
  'the exact long-bast ItemEntity is consumed by spinning');
const cordage = liveItemsFor(industry.HEMP_FINE_CORDAGE_ID);
assertEqual(cordage.length, Math.floor(expectedBatches / 2), 'two grade-A yarn lots produce one fine cordage lot');
assertCount(cordage.every(item => item.hempCordageProfile?.yarnClass === 'fine' && item.hempCordageProfile.sourceFiberGrade === 'A'
  && item.hempCordageProfile.plyCount === 2 && item.provenance.includes(`crop:${cropId}`)),
  'fine cordage records its grade, two-ply construction and originating crop');
const finalMaterialIds = outputs;
const finalMaterials = finalMaterialIds.flatMap(liveItemsFor);
const finalMass = finalMaterials.reduce((sum, item) => sum + world.definitions[item.definitionId].unitMassKg * item.quantity, 0);
assertCount(Math.abs(finalMass - (0.36 * expectedBatches)) < 1e-6, `all end-stage products including yarn and cordage waste total ${0.36 * expectedBatches} kg; got ${finalMass}`);

const fiberProfiles = Object.values(world.items).filter(item => item.hempFiberProfile);
assertEqual(fiberProfiles.length, 4 * expectedBatches, 'scutching and hackling produce four profile-bearing fibre lots per batch');
for (const item of fiberProfiles) {
  assertEqual(core.isValidPhysicalHempFiberProfile(item.hempFiberProfile), true, `${item.definitionId} carries a valid length/cleanliness profile`);
  assertCount(item.hempFiberProfile.lengthP10Mm <= item.hempFiberProfile.meanLengthMm
    && item.hempFiberProfile.meanLengthMm <= item.hempFiberProfile.lengthP90Mm, `${item.definitionId} has ordered P10/mean/P90 lengths`);
  assertCount(item.provenance.includes(`crop:${cropId}`), `${item.definitionId} profile remains attached to crop lineage`);
}
const hackledTow = liveItemsFor(industry.HEMP_HACKLED_TOW_FIBRE_ID)[0];
assertEqual(hackledLong.hempFiberProfile.grade, 'A', 'final long bast is graded A by the game-side rubric');
assertEqual(hackledTow.hempFiberProfile.grade, 'C', 'short tow is graded C by the game-side rubric');
assertCount(hackledLong.hempFiberProfile.meanLengthMm > hackledTow.hempFiberProfile.meanLengthMm,
  'hackled long fibre has a longer average length than tow');

// Exercise the separate grade-B route from a physical source chest, never from a machine buffer.
const gradeBWorld = JSON.parse(JSON.stringify(world));
const gradeBChestId = 'preview30-grade-b-fibre-store';
const gradeBItemId = 'preview30-grade-b-long-fibre-lot';
const gradeBProfile = { fiberClass: 'long-bast', grade: 'B', lengthP10Mm: 180, meanLengthMm: 380, lengthP90Mm: 620,
  residualHurdPercent: 2.0, finesPercent: 1.8, moisturePercent: 12 };
assertEqual(core.isValidPhysicalHempFiberProfile(gradeBProfile), true, 'grade-B fixture has a valid game-side long-fibre profile');
gradeBWorld.items[gradeBItemId] = { id: gradeBItemId, definitionId: industry.HEMP_HACKLED_LONG_BAST_FIBRE_ID, quantity: 2,
  location: { kind: 'container', containerId: gradeBChestId }, condition: 100, quality: 82, moisturePercent: 12,
  hempFiberProfile: gradeBProfile, lotId: 'preview30-grade-b-crop-lot', provenance: ['crop:preview30-grade-b-crop-lot', 'test-fixture:grade-b-source'], version: 0 };
gradeBWorld.containers[gradeBChestId] = { id: gradeBChestId, kind: 'chest', itemIds: [gradeBItemId], capacityMassKg: 1,
  capacityVolumeLitres: 2, maxSlots: 4, access: { policy: 'open' }, position: { x: 4.5, y: -0.08, z: -29.8 },
  interactionPosition: { x: 4.5, y: -0.08, z: -29.2 }, version: 0 };
gradeBWorld.worldVersion += 1;
assertEqual(core.validatePhysicalWorldInvariants(gradeBWorld).length, 0, 'grade-B source chest is a valid physical world location');
let gradeBState = gradeBWorld;
let gradeBHauls = 0;
for (let tick = 0; tick < 360; tick++) {
  const result = automation.advancePhysicalWorldWithAutomation(gradeBState, context);
  gradeBState = result.state;
  gradeBHauls += result.assignedHaulJobIds.length;
  if (Object.values(gradeBState.workOrders ?? {}).some(order => order.recipeId === industry.HEMP_STANDARD_CORDAGE_RECIPE_ID && order.status === 'completed')) break;
}
assertCount(gradeBHauls > 0, 'grade-B fibre travels from its source chest through the physical dispatcher');
const gradeBStandardYarn = Object.values(gradeBState.items).filter(item => item.definitionId === industry.HEMP_STANDARD_YARN_ID);
assertEqual(gradeBStandardYarn.length, 2, 'two grade-B fibre units make two standard yarn lots');
assertCount(gradeBStandardYarn.every(item => item.hempYarnProfile?.sourceFiberGrade === 'B' && item.hempYarnProfile.yarnClass === 'standard'
  && item.provenance.includes('crop:preview30-grade-b-crop-lot')), 'standard yarn records its grade-B source crop lineage');
const gradeBStandardCordage = Object.values(gradeBState.items).filter(item => item.definitionId === industry.HEMP_STANDARD_CORDAGE_ID && item.location.kind !== 'consumed');
assertEqual(gradeBStandardCordage.length, 1, 'two standard yarn lots produce one standard cordage lot');
assertCount(gradeBStandardCordage[0].hempCordageProfile?.sourceFiberGrade === 'B' && gradeBStandardCordage[0].provenance.includes('crop:preview30-grade-b-crop-lot'),
  'standard cordage preserves the grade-B lineage');
assertEqual(core.validatePhysicalWorldInvariants(gradeBState).length, 0, 'grade-B spinning and cordage preserve physical-world invariants');

// Grade C can be sold or routed to short-fibre industries but cannot enter long-bast spinning.
const gradeCWorld = JSON.parse(JSON.stringify(world));
const gradeCItemId = 'preview30-grade-c-long-fibre-lot';
const gradeCProfile = { fiberClass: 'long-bast', grade: 'C', lengthP10Mm: 30, meanLengthMm: 85, lengthP90Mm: 180,
  residualHurdPercent: 2.0, finesPercent: 3.2, moisturePercent: 12 };
assertEqual(core.isValidPhysicalHempFiberProfile(gradeCProfile), true, 'grade-C profile is valid but outside spinning specifications');
const gradeCChestId = 'preview30-grade-c-fibre-store';
gradeCWorld.items[gradeCItemId] = { id: gradeCItemId, definitionId: industry.HEMP_HACKLED_LONG_BAST_FIBRE_ID, quantity: 1,
  location: { kind: 'container', containerId: gradeCChestId }, condition: 100, quality: 65, moisturePercent: 12,
  hempFiberProfile: gradeCProfile, lotId: 'preview30-grade-c-lot', provenance: ['crop:preview30-grade-c-lot', 'test-fixture:grade-c-source'], version: 0 };
gradeCWorld.containers[gradeCChestId] = { id: gradeCChestId, kind: 'chest', itemIds: [gradeCItemId], capacityMassKg: 1,
  capacityVolumeLitres: 1, maxSlots: 2, access: { policy: 'open' }, position: { x: 4.5, y: -0.08, z: -29.8 },
  interactionPosition: { x: 4.5, y: -0.08, z: -29.2 }, version: 0 };
gradeCWorld.worldVersion += 1;
const preexistingGradeCBranchOrderIds = new Set(Object.keys(gradeCWorld.workOrders ?? {}));
let rejectedGradeC = gradeCWorld;
for (let tick = 0; tick < 24; tick++) rejectedGradeC = automation.advancePhysicalWorldWithAutomation(rejectedGradeC, context).state;
assertEqual(rejectedGradeC.items[gradeCItemId].location.containerId, gradeCChestId, 'grade-C long fibre stays in storage and is not hauled into the spinner');
assertCount(!Object.values(rejectedGradeC.workOrders ?? {}).some(order => order.workstationId === industry.HEMP_YARN_SPINNER_ID && !preexistingGradeCBranchOrderIds.has(order.id)),
  'grade-C fibre cannot start either long-bast spinning recipe');
assertEqual(core.validatePhysicalWorldInvariants(rejectedGradeC).length, 0, 'grade-C rejection preserves world invariants');

const completedEvents = world.events.filter(event => activeRecipeIds.has(event.recipeId) && event.massBalance?.mode === 'conserved');
for (const recipeId of [industry.HEMP_STALK_BREAKING_RECIPE_ID, industry.HEMP_STALK_SCUTCHING_RECIPE_ID, industry.HEMP_STALK_HACKLING_RECIPE_ID,
  industry.HEMP_FINE_SPINNING_RECIPE_ID, industry.HEMP_FINE_CORDAGE_RECIPE_ID]) {
  assertCount(completedEvents.filter(event => event.recipeId === recipeId).length >= (recipeId === industry.HEMP_FINE_CORDAGE_RECIPE_ID ? Math.floor(expectedBatches / 2) : expectedBatches), `${recipeId} records a conserved processing event for each eligible batch`);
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
  gradeBCompletedWorkOrders: Object.values(gradeBState.workOrders).filter(order => order.status === 'completed' && [industry.HEMP_STANDARD_SPINNING_RECIPE_ID, industry.HEMP_STANDARD_CORDAGE_RECIPE_ID].includes(order.recipeId)).map(order => order.recipeId),
  fibreProfiles: fiberProfiles.map(item => ({ definitionId: item.definitionId, grade: item.hempFiberProfile.grade,
    p10: item.hempFiberProfile.lengthP10Mm, mean: item.hempFiberProfile.meanLengthMm, p90: item.hempFiberProfile.lengthP90Mm })),
  finalProducts: finalMaterials.map(item => ({ id: item.id, definitionId: item.definitionId, quantity: item.quantity, lotId: item.lotId })),
  finalMass, failures: failures.slice(0, 8) }, null, 2));
await rm(buildDir, { recursive: true, force: true });
