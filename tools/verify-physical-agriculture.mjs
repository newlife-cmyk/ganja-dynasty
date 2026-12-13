import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const buildDir = await mkdtemp(join(tmpdir(), 'ganja-physical-agriculture-'));
const files = [
  'physicalWorldCore.ts', 'physicalWorldCommands.ts', 'physicalWorldFactory.ts', 'physicalWorldSpatial.ts',
  'physicalAgriculture.ts', 'localPedestrianNavigation.ts', 'physicalHaulingScheduler.ts',
  'physicalWorldHauling.ts', 'physicalWorldAutomation.ts', 'physicalWorkstationSupply.ts',
].map(name => fileURLToPath(new URL(`../src/simulation/${name}`, import.meta.url)));
const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir, ...files], { encoding: 'utf8' });
if (compile.status !== 0) throw new Error(`agriculture compile failed:\n${compile.stdout}\n${compile.stderr}`);
await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
const require = createRequire(import.meta.url);
const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
const agriculture = require(join(buildDir, 'simulation/physicalAgriculture.js'));
const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
const automation = require(join(buildDir, 'simulation/physicalWorldAutomation.js'));
const context = spatial.createBasseRivePhysicalCommandContext();
const bud = factory.BUD_ACTOR_ID;
const backpack = factory.BUD_BACKPACK_ID;
let assertions = 0;
let world = factory.createBasseRivePhysicalWorld().state;

assert.equal(core.validatePhysicalWorldInvariants(world).length, 0, 'initial physical agriculture state is valid'); assertions++;
assert.equal(world.agriculture.plots[agriculture.HEMP_PLOT_ID].cropId, undefined, 'starter parcel begins unplanted'); assertions++;
const seed = world.items[agriculture.HEMP_SEED_WORLD_ITEM_ID];
assert.equal(seed.definitionId, agriculture.HEMP_SEED_DEFINITION_ID, 'starter seed supply is an actual item'); assertions++;

// A legacy physical save missing the agriculture sub-schema receives one additive parcel and seed cache.
const legacyDefinitions = { ...world.definitions };
delete legacyDefinitions[agriculture.HEMP_SEED_DEFINITION_ID];
delete legacyDefinitions[agriculture.HEMP_FRESH_STALK_DEFINITION_ID];
const legacyItems = { ...world.items };
delete legacyItems[agriculture.HEMP_SEED_WORLD_ITEM_ID];
const legacyWorld = { ...world, worldVersion: world.worldVersion + 1, definitions: legacyDefinitions, items: legacyItems, agriculture: undefined };
const migrated = factory.ensureBasseRiveCourierInfrastructure(legacyWorld);
assert.ok(migrated.agriculture?.plots[agriculture.HEMP_PLOT_ID], 'old v14 physical saves gain the pilot parcel'); assertions++;
assert.ok(migrated.items[agriculture.HEMP_SEED_WORLD_ITEM_ID], 'old v14 physical saves gain the authored seed cache once'); assertions++;
assert.equal(core.validatePhysicalWorldInvariants(migrated).length, 0, 'additive agriculture migration preserves world invariants'); assertions++;
const missingSeedSourceItems = { ...world.items };
delete missingSeedSourceItems[agriculture.HEMP_SEED_WORLD_ITEM_ID];
const damagedExistingAgriculture = { ...world, items: missingSeedSourceItems };
const noRespawn = factory.ensureBasseRiveCourierInfrastructure(damagedExistingAgriculture);
assert.equal(noRespawn.items[agriculture.HEMP_SEED_WORLD_ITEM_ID], undefined, 'an already migrated save never respawns a missing seed source'); assertions++;
assert.ok(core.validatePhysicalWorldInvariants(noRespawn).some(error => error.includes('agriculture seed source item missing')), 'missing physical seed source is surfaced as corruption'); assertions++;

// Collect the seed sack with a normal world->backpack transfer.
world = {
  ...world,
  worldVersion: world.worldVersion + 1,
  actors: { ...world.actors, [bud]: { ...world.actors[bud], position: { ...seed.interactionPosition } } },
};
const seedPickup = core.executeTransferItem(world, {
  type: 'transfer-item', commandId: 'test:collect-hemp-seed-sack', actorId: bud,
  itemId: seed.id, quantity: seed.quantity, destinationContainerId: backpack, expectedWorldVersion: world.worldVersion,
}, context);
assert.equal(seedPickup.ok, true, 'BUD picks up the physical seed stack'); assertions++;
world = seedPickup.state;
assert.equal(world.items[seed.id].location.containerId, backpack, 'same seed item identity enters the backpack'); assertions++;

// Planting consumes one unit, creates one persistent crop entity and keeps the rest in the bag.
const plot = world.agriculture.plots[agriculture.HEMP_PLOT_ID];
world = {
  ...world,
  worldVersion: world.worldVersion + 1,
  actors: { ...world.actors, [bud]: { ...world.actors[bud], position: { ...plot.interactionPosition } } },
};
const plantCommand = {
  type: 'plant-physical-crop', commandId: 'test:plant-hemp-plot-01', actorId: bud,
  plotId: plot.id, seedItemId: seed.id, sourceContainerId: backpack,
  cultivarId: agriculture.HEMP_CULTIVAR_ID, expectedWorldVersion: world.worldVersion,
};
const planted = agriculture.plantPhysicalCrop(world, plantCommand, context);
assert.equal(planted.ok, true, planted.ok ? 'crop planted' : planted.error.message); assertions++;
world = planted.state;
const cropId = world.agriculture.plots[plot.id].cropId;
const crop = world.agriculture.crops[cropId];
assert.ok(crop, 'plant action creates a persistent crop entity'); assertions++;
assert.equal(world.items[crop.seedItemId].location.kind, 'consumed', 'one seed is consumed as the crop source'); assertions++;
assert.equal(world.items[seed.id].quantity, 5, 'unplanted seed remainder stays in the same stack'); assertions++;
assert.equal(world.agriculture.plots[plot.id].cropId, crop.id, 'plot references the living crop'); assertions++;
assert.equal(world.events.filter(event => event.type === 'CropPlanted').length, 1, 'plant event is appended to the world event log'); assertions++;
const replayPlant = agriculture.plantPhysicalCrop(world, plantCommand, context);
assert.equal(replayPlant.ok, true, 'same planting command is idempotent'); assertions++;
assert.equal(replayPlant.receipt.replayed, true, 'plant replay returns the stored receipt'); assertions++;
assert.equal(Object.keys(replayPlant.state.agriculture.crops).length, 1, 'plant replay does not create a second crop'); assertions++;

const immature = agriculture.harvestPhysicalCrop(world, {
  type: 'harvest-physical-crop', commandId: 'test:premature-harvest', actorId: bud,
  plotId: plot.id, expectedWorldVersion: world.worldVersion,
}, context);
assert.equal(immature.ok, false, 'immature crop cannot be harvested'); assertions++;
assert.equal(immature.state.worldVersion, world.worldVersion, 'failed harvest leaves world untouched'); assertions++;

// Growth is advanced by the same logical-tick pipeline as workstation/haul automation.
for (let tick = 0; tick < agriculture.HEMP_CROP_MATURITY_TICKS; tick += 1) {
  const advanced = automation.advancePhysicalWorldWithAutomation(world, context, { activeQuestIds: [] });
  assert.equal(advanced.advanced, true, 'logical world tick advances');
  world = advanced.state;
}
const matureCrop = world.agriculture.crops[cropId];
assert.equal(matureCrop.stage, 'mature', 'crop reaches maturity after its defined growing ticks'); assertions++;
assert.equal(matureCrop.growthTicks, agriculture.HEMP_CROP_MATURITY_TICKS, 'growth uses logical ticks rather than render frames'); assertions++;
assert.ok(world.agriculture.plots[plot.id].moisturePercent > 25, 'soil moisture is consumed gradually during growth'); assertions++;

const harvestCommand = {
  type: 'harvest-physical-crop', commandId: 'test:harvest-hemp-plot-01', actorId: bud,
  plotId: plot.id, expectedWorldVersion: world.worldVersion,
};
const harvested = agriculture.harvestPhysicalCrop(world, harvestCommand, context);
assert.equal(harvested.ok, true, harvested.ok ? 'crop harvested' : harvested.error.message); assertions++;
world = harvested.state;
const stalkItem = world.items[harvested.receipt.movedItemId];
assert.equal(stalkItem.definitionId, agriculture.HEMP_FRESH_STALK_DEFINITION_ID, 'harvest creates fresh stalk material'); assertions++;
assert.equal(stalkItem.quantity, matureCrop.yieldQuantity, 'harvest quantity comes from the crop yield'); assertions++;
assert.equal(stalkItem.location.kind, 'world', 'harvest output is physically placed in the field, not an abstract stock'); assertions++;
assert.equal(stalkItem.quality, matureCrop.quality, 'harvest preserves crop quality'); assertions++;
assert.equal(stalkItem.moisturePercent, 64, 'fresh harvest records moisture content'); assertions++;
assert.ok(stalkItem.lotId && stalkItem.provenance.includes(`crop:${cropId}`) && stalkItem.provenance.includes(`seed:${matureCrop.seedItemId}`), 'harvest lot retains plot, crop and seed lineage'); assertions++;
assert.equal(world.agriculture.crops[cropId].stage, 'harvested', 'crop is marked harvested exactly once'); assertions++;
assert.equal(world.agriculture.plots[plot.id].cropId, undefined, 'harvest frees the parcel for replanting'); assertions++;
assert.equal(core.validatePhysicalWorldInvariants(world).length, 0, 'harvested world satisfies all physical invariants'); assertions++;
const replayHarvest = agriculture.harvestPhysicalCrop(world, harvestCommand, context);
assert.equal(replayHarvest.ok, true, 'same harvest command is idempotent'); assertions++;
assert.equal(replayHarvest.receipt.replayed, true, 'harvest replay returns receipt'); assertions++;
assert.equal(Object.values(replayHarvest.state.items).filter(item => item.definitionId === agriculture.HEMP_FRESH_STALK_DEFINITION_ID).length, 1, 'harvest replay does not duplicate its lot'); assertions++;

// Harvested items remain ordinary physical items and can be picked up without changing identity.
const itemPosition = stalkItem.interactionPosition;
world = {
  ...world,
  worldVersion: world.worldVersion + 1,
  actors: { ...world.actors, [bud]: { ...world.actors[bud], position: { ...itemPosition } } },
};
const stalkPickup = core.executeTransferItem(world, {
  type: 'transfer-item', commandId: 'test:pickup-hemp-stalk-bundle', actorId: bud,
  itemId: stalkItem.id, quantity: stalkItem.quantity, destinationContainerId: backpack, expectedWorldVersion: world.worldVersion,
}, context);
assert.equal(stalkPickup.ok, true, 'harvested stalks can be picked up as a normal item'); assertions++;
assert.equal(stalkPickup.state.items[stalkItem.id].location.containerId, backpack, 'same harvest lot moves into the backpack'); assertions++;
assert.equal(stalkPickup.state.items[stalkItem.id].lotId, stalkItem.lotId, 'lot identity survives pickup'); assertions++;
world = stalkPickup.state;

// A dry plot pauses growth and eventually withers; no output item is fabricated.
const seedRemainder = world.containers[backpack].itemIds.find(id => world.items[id]?.definitionId === agriculture.HEMP_SEED_DEFINITION_ID);
const secondPlot = world.agriculture.plots[plot.id];
world = {
  ...world,
  worldVersion: world.worldVersion + 1,
  actors: { ...world.actors, [bud]: { ...world.actors[bud], position: { ...secondPlot.interactionPosition } } },
};
const secondPlant = agriculture.plantPhysicalCrop(world, {
  type: 'plant-physical-crop', commandId: 'test:plant-drought-crop', actorId: bud,
  plotId: plot.id, seedItemId: seedRemainder, sourceContainerId: backpack,
  cultivarId: agriculture.HEMP_CULTIVAR_ID, expectedWorldVersion: world.worldVersion,
}, context);
assert.equal(secondPlant.ok, true, 'parcel can be replanted after harvest'); assertions++;
world = secondPlant.state;
const droughtCropId = world.agriculture.plots[plot.id].cropId;
world = {
  ...world,
  worldVersion: world.worldVersion + 1,
  agriculture: { ...world.agriculture, plots: { ...world.agriculture.plots, [plot.id]: { ...world.agriculture.plots[plot.id], moisturePercent: 0, version: world.agriculture.plots[plot.id].version + 1 } } },
};
for (let tick = 0; tick < 36; tick += 1) {
  const advanced = automation.advancePhysicalWorldWithAutomation(world, context, { activeQuestIds: [] });
  world = advanced.state;
}
assert.equal(world.agriculture.crops[droughtCropId].stage, 'withered', 'sustained drought withers the crop'); assertions++;
assert.equal(world.agriculture.plots[plot.id].cropId, undefined, 'withered crop releases the plot'); assertions++;
assert.equal(Object.values(world.items).filter(item => item.provenance.includes(`crop:${droughtCropId}`) && item.definitionId === agriculture.HEMP_FRESH_STALK_DEFINITION_ID).length, 0, 'withered crop creates no harvest stock'); assertions++;
assert.ok(world.events.some(event => event.type === 'CropWithered' && event.entityIds?.includes(droughtCropId)), 'withered crop is recorded in the world event log'); assertions++;

const roundTrip = JSON.parse(JSON.stringify(world));
assert.equal(factory.isValidPhysicalWorldState(roundTrip), true, 'agriculture save survives JSON round-trip validation'); assertions++;
assert.equal(core.validatePhysicalWorldInvariants(roundTrip).length, 0, 'round-trip keeps physical and crop invariants'); assertions++;
console.log(JSON.stringify({ assertions, worldTick: world.worldTick, crops: Object.values(world.agriculture.crops).map(entry => ({ id: entry.id, stage: entry.stage, growthTicks: entry.growthTicks, quality: entry.quality })), harvestLotId: stalkItem.lotId, seedRemainder: roundTrip.items[seedRemainder]?.quantity, events: world.events.length }, null, 2));
await rm(buildDir, { recursive: true, force: true });
