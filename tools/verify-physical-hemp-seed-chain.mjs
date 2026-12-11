import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../src/simulation/', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-hemp-seed-chain-'));
const files = [
  'physicalWorldCore.ts', 'physicalWorldCommands.ts', 'physicalWorldFactory.ts', 'physicalWorldSpatial.ts',
  'physicalAgriculture.ts', 'physicalHempIndustry.ts', 'localPedestrianNavigation.ts',
  'physicalHaulingScheduler.ts', 'physicalWorkstationSupply.ts', 'physicalWorldHauling.ts', 'physicalWorldAutomation.ts',
].map(name => join(root, name));
const compile = spawnSync('tsc', ['--strict','--target','ES2022','--module','CommonJS','--moduleResolution','Node','--skipLibCheck','--outDir',buildDir,...files], { encoding:'utf8' });
if (compile.status !== 0) throw new Error(`physical hemp chain compile failed:\n${compile.stdout}\n${compile.stderr}`);
await writeFile(join(buildDir,'package.json'),'{"type":"commonjs"}');
const require = createRequire(import.meta.url);
const factory = require(join(buildDir,'simulation/physicalWorldFactory.js'));
const agriculture = require(join(buildDir,'simulation/physicalAgriculture.js'));
const industry = require(join(buildDir,'simulation/physicalHempIndustry.js'));
const core = require(join(buildDir,'simulation/physicalWorldCore.js'));
const spatial = require(join(buildDir,'simulation/physicalWorldSpatial.js'));
const automation = require(join(buildDir,'simulation/physicalWorldAutomation.js'));
const supply = require(join(buildDir,'simulation/physicalWorkstationSupply.js'));
const context = spatial.createBasseRivePhysicalCommandContext();
let assertions = 0;
let world = factory.createBasseRivePhysicalWorld().state;
const bud = factory.BUD_ACTOR_ID;
const backpack = factory.BUD_BACKPACK_ID;

assert.equal(core.validatePhysicalWorldInvariants(world).length, 0, 'fresh seed industry is a valid physical world'); assertions++;
assert.equal(Object.keys(world.workstations).filter(id => id.startsWith('basse-rive-hemp-seed-')).length, 7, 'seven real seed/food processing stations are registered'); assertions++;
assert.equal(industry.PHYSICAL_HEMP_SEED_RECIPE_IDS.every(id => !!world.recipes[id]), true, 'all seed processing recipes are persisted'); assertions++;
assert.equal(world.workstations[industry.HEMP_SEED_DEHULLER_ID].autoSupply.sourceReserveByDefinitionId[agriculture.HEMP_CLEANED_SEED_DEFINITION_ID], 1, 'one cleaned seed remains protected for replanting'); assertions++;
const migrated = factory.ensureBasseRiveCourierInfrastructure(world);
assert.equal(migrated, world, 'fully provisioned current world migration is idempotent'); assertions++;

// Pick up the authored seed packet, plant one seed, and grow a real crop.
const starter = world.items[agriculture.HEMP_SEED_WORLD_ITEM_ID];
world = { ...world, worldVersion: world.worldVersion + 1,
  actors: { ...world.actors, [bud]: { ...world.actors[bud], position: { ...starter.interactionPosition } } } };
let transfer = core.executeTransferItem(world, {
  type:'transfer-item', commandId:'hemp-chain:collect-starter-seed', actorId:bud, itemId:starter.id,
  quantity:starter.quantity, destinationContainerId:backpack, expectedWorldVersion:world.worldVersion,
}, context);
assert.equal(transfer.ok, true, transfer.ok ? 'starter seed collected' : transfer.error.message); assertions++;
world = transfer.state;
const plot = world.agriculture.plots[agriculture.HEMP_PLOT_ID];
world = { ...world, worldVersion:world.worldVersion+1, actors:{ ...world.actors, [bud]:{ ...world.actors[bud], position:{ ...plot.interactionPosition } } } };
const seedId = world.containers[backpack].itemIds.find(id => world.items[id]?.definitionId === agriculture.HEMP_SEED_DEFINITION_ID);
let planted = agriculture.plantPhysicalCrop(world, {
  type:'plant-physical-crop', commandId:'hemp-chain:plant-crop', actorId:bud, plotId:plot.id,
  seedItemId:seedId, sourceContainerId:backpack, cultivarId:agriculture.HEMP_CULTIVAR_ID, expectedWorldVersion:world.worldVersion,
}, context);
assert.equal(planted.ok, true, planted.ok ? 'crop planted' : planted.error.message); assertions++;
world = planted.state;
const cropId = world.agriculture.plots[plot.id].cropId;
for (let tick = 0; tick < agriculture.HEMP_CROP_MATURITY_TICKS; tick++) world = automation.advancePhysicalWorldWithAutomation(world, context).state;
assert.equal(world.agriculture.crops[cropId].stage, 'mature', 'crop matures on simulation ticks'); assertions++;
world = { ...world, actors:{ ...world.actors, [bud]:{ ...world.actors[bud], position:{ ...plot.interactionPosition } } } };
const harvested = agriculture.harvestPhysicalCrop(world, {
  type:'harvest-physical-crop', commandId:'hemp-chain:harvest-crop', actorId:bud, plotId:plot.id, expectedWorldVersion:world.worldVersion,
}, context);
assert.equal(harvested.ok, true, harvested.ok ? 'dual-purpose crop harvested' : harvested.error.message); assertions++;
world = harvested.state;
const crop = world.agriculture.crops[cropId];
const rawSeeds = world.items[crop.harvestedSeedItemId];
const freshStalks = world.items[crop.harvestedItemId];
assert.equal(rawSeeds.definitionId, agriculture.HEMP_RAW_SEED_DEFINITION_ID, 'harvest produces a distinct raw seed item'); assertions++;
assert.equal(rawSeeds.quantity, crop.seedYieldQuantity, 'seed surplus is a real harvest quantity'); assertions++;
assert.equal(rawSeeds.location.kind, 'world', 'raw seed lot appears physically in the field'); assertions++;
assert.equal(rawSeeds.moisturePercent, 24, 'fresh seed lot has its own moisture state'); assertions++;
assert.equal(freshStalks.location.kind, 'world', 'stalks remain a separate physical output stream'); assertions++;
assert.ok(rawSeeds.lotId && rawSeeds.provenance.includes(`crop:${cropId}`) && rawSeeds.provenance.includes(`cultivar:${agriculture.HEMP_CULTIVAR_ID}`), 'seed lot carries cultivar and crop traceability'); assertions++;

// The courier must fetch raw seeds from the field, then the linked seed-processing stations transform the same lineage.
let oilProduced = false;
let butterProduced = false;
let proteinFlourProduced = false;
let hullFlourProduced = false;
let assignedCourierJobs = 0;
let deferredCourierRequests = 0;
const failureLog = [];
for (let tick = 0; tick < 260; tick++) {
  const result = automation.advancePhysicalWorldWithAutomation(world, context);
  world = result.state;
  assignedCourierJobs += result.assignedHaulJobIds.length;
  deferredCourierRequests += result.deferredHaulRequestIds.length;
  failureLog.push(...result.failures.slice(0, 2));
  const getOutput = (stationId, definitionId) => {
    const outputId = world.workstations[stationId].outputContainerId;
    return world.containers[outputId].itemIds.map(id => world.items[id]).filter(item => item?.definitionId === definitionId);
  };
  oilProduced ||= getOutput(industry.HEMP_SEED_OIL_PRESS_ID, industry.HEMP_SEED_OIL_ID).length > 0;
  butterProduced ||= getOutput(industry.HEMP_SEED_BUTTER_MILL_ID, industry.HEMP_SEED_BUTTER_ID).length > 0;
  proteinFlourProduced ||= getOutput(industry.HEMP_SEED_PROTEIN_MILL_ID, industry.HEMP_SEED_PROTEIN_FLOUR_ID).length > 0;
  hullFlourProduced ||= getOutput(industry.HEMP_SEED_HULL_MILL_ID, industry.HEMP_SEED_HULL_FLOUR_ID).length > 0;
  if (oilProduced && butterProduced && proteinFlourProduced && hullFlourProduced) break;
}
assert.ok(assignedCourierJobs >= 4, `courier performs real sequential hauling jobs; failures=${JSON.stringify(failureLog.slice(0,8))}`); assertions++;
assert.equal(oilProduced, true, `physical oil press produces oil; failures=${JSON.stringify(failureLog.slice(0,8))}`); assertions++;
assert.equal(butterProduced, true, `food mill produces hemp seed butter; failures=${JSON.stringify(failureLog.slice(0,8))}`); assertions++;
assert.ok(Number.isSafeInteger(world.workstations[industry.HEMP_SEED_OIL_PRESS_ID].lastSupplyRequestedTick)
  && Number.isSafeInteger(world.workstations[industry.HEMP_SEED_BUTTER_MILL_ID].lastSupplyRequestedTick), 'oil and butter stations both receive fair-rotation supply assignments'); assertions++;
assert.equal(proteinFlourProduced, true, `press cake is milled into protein flour; failures=${JSON.stringify(failureLog.slice(0,8))}`); assertions++;
assert.equal(hullFlourProduced, true, `dehulling shells are milled into high-fibre flour; failures=${JSON.stringify(failureLog.slice(0,8))}`); assertions++;
assert.equal(failureLog.length, 0, `no item reservation or dispatcher failures are hidden; failures=${JSON.stringify(failureLog.slice(0,8))}`); assertions++;
const cleaningEvent = world.events.find(event => event.massBalance?.reason === 'drying-evaporation');
assert.ok(cleaningEvent?.massBalance && Math.abs(cleaningEvent.massBalance.deltaKg - 0.005) < 1e-6 && cleaningEvent.massBalance.reason === 'drying-evaporation', 'drying records the exact water-mass loss and reason in the event journal'); assertions++;

const allSeedProducts = [industry.HEMP_SEED_OIL_ID, industry.HEMP_SEED_CAKE_ID, industry.HEMP_SEED_BUTTER_ID, industry.HEMP_SEED_PROTEIN_FLOUR_ID, industry.HEMP_SEED_HULL_FLOUR_ID];
const productItems = Object.values(world.items).filter(item => allSeedProducts.includes(item.definitionId));
assert.ok(productItems.length >= 5, 'all major seed branch products and byproducts exist as ItemEntity stacks'); assertions++;
assert.ok(productItems.every(item => item.lotId && item.quality !== undefined && item.provenance.some(entry => entry === `crop:${cropId}`)), 'quality, lots and crop traceability survive every transformation'); assertions++;
assert.equal(core.validatePhysicalWorldInvariants(world).length, 0, 'entire multi-station production graph preserves physical invariants'); assertions++;
const roundTrip = JSON.parse(JSON.stringify(world));
assert.equal(factory.isValidPhysicalWorldState(roundTrip), true, 'seed industry is save/load serializable'); assertions++;
assert.equal(core.validatePhysicalWorldInvariants(roundTrip).length, 0, 'save/load preserves all seed products and work orders'); assertions++;
const retainedCleanSeeds = Object.values(world.items).filter(item => item.definitionId === agriculture.HEMP_CLEANED_SEED_DEFINITION_ID
  && item.location.kind === 'container' && core.getReservedItemQuantity(world, item.id) === 0);
assert.ok(retainedCleanSeeds.reduce((sum, item) => sum + item.quantity, 0) >= 1, 'at least one cleaned seed remains protected for next planting'); assertions++;
// Use the retained cleaned seed for the next crop cycle: the same product can re-enter agriculture.
const retainedSeed = retainedCleanSeeds[0];
const retainedSeedContainer = world.containers[retainedSeed.location.containerId];
world = { ...world, worldVersion: world.worldVersion + 1,
  actors: { ...world.actors, [bud]: { ...world.actors[bud], position: { ...(retainedSeedContainer.interactionPosition ?? retainedSeedContainer.position) } } } };
transfer = core.executeTransferItem(world, {
  type:'transfer-item', commandId:'hemp-chain:collect-retained-seed', actorId:bud, itemId:retainedSeed.id,
  quantity:1, destinationContainerId:backpack, expectedWorldVersion:world.worldVersion,
}, context);
assert.equal(transfer.ok, true, transfer.ok ? 'retained cleaned seed can be collected' : transfer.error.message); assertions++;
world = transfer.state;
const playerSeedId = world.containers[backpack].itemIds.find(id => world.items[id]?.definitionId === agriculture.HEMP_CLEANED_SEED_DEFINITION_ID);
world = { ...world, worldVersion:world.worldVersion + 1, actors:{ ...world.actors, [bud]:{ ...world.actors[bud], position:{ ...plot.interactionPosition } } } };
const replanted = agriculture.plantPhysicalCrop(world, {
  type:'plant-physical-crop', commandId:'hemp-chain:replant-from-cleaned-seed', actorId:bud, plotId:plot.id,
  seedItemId:playerSeedId, sourceContainerId:backpack, cultivarId:agriculture.HEMP_CULTIVAR_ID, expectedWorldVersion:world.worldVersion,
}, context);
assert.equal(replanted.ok, true, replanted.ok ? 'cleaned harvested seed replants the field' : replanted.error.message); assertions++;
world = replanted.state;
assert.ok(Object.values(world.agriculture.crops).some(c => c.seedItemId === playerSeedId), 'next crop records the cleaned physical seed as its parent'); assertions++;
assert.equal(core.validatePhysicalWorldInvariants(world).length, 0, 'seed-to-seed production loop remains physically valid'); assertions++;

console.log(JSON.stringify({ assertions, worldTick:world.worldTick, courierHauls:assignedCourierJobs, deferredCourierRequests,
  products:productItems.map(item=>({ definitionId:item.definitionId, quantity:item.quantity, lotId:item.lotId })),
  deferredCourierRequests,
  workOrders:Object.values(world.workOrders).filter(order=>order.status==='completed').length,
  outstandingHauls:Object.values(world.haulingJobs).filter(job=>['to-source','to-destination','blocked'].includes(job.phase)).length,
  initialSeedLot:rawSeeds.lotId, cropId, failures:failureLog.slice(0,8) }, null, 2));
await rm(buildDir,{recursive:true,force:true});
