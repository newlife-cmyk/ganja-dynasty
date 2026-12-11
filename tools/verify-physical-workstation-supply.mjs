import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../src/simulation/', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-workstation-supply-'));
const compile = spawnSync('tsc', ['--strict','--target','ES2022','--module','CommonJS','--moduleResolution','Node','--skipLibCheck','--outDir',buildDir,
  ...['physicalWorldCore.ts','physicalWorldCommands.ts','physicalWorldFactory.ts','physicalWorldSpatial.ts','localPedestrianNavigation.ts','physicalHaulingScheduler.ts','physicalWorkstationSupply.ts','physicalWorldHauling.ts','physicalWorldAutomation.ts'].map(name => join(root,name))], { encoding:'utf8' });
if (compile.status !== 0) throw new Error(`workstation supply compile failed:\n${compile.stdout}\n${compile.stderr}`);
await writeFile(join(buildDir,'package.json'),'{"type":"commonjs"}');
const require = createRequire(import.meta.url);
const factory = require(join(buildDir,'simulation/physicalWorldFactory.js'));
const spatial = require(join(buildDir,'simulation/physicalWorldSpatial.js'));
const core = require(join(buildDir,'simulation/physicalWorldCore.js'));
const commands = require(join(buildDir,'simulation/physicalWorldCommands.js'));
const supply = require(join(buildDir,'simulation/physicalWorkstationSupply.js'));
const automation = require(join(buildDir,'simulation/physicalWorldAutomation.js'));
const context = spatial.createBasseRivePhysicalCommandContext();
let world = factory.createBasseRivePhysicalWorld().state;
const scrapId = factory.SCRAP_WORLD_ITEM_ID;
const item = world.items[scrapId];
const stockId = 'basse-rive-salvage-stockpile';
const storage = {
  id: stockId, kind: 'chest', itemIds: [scrapId], capacityMassKg: 80, capacityVolumeLitres: 80, maxSlots: 24,
  access: { policy:'open' }, position: { x:5, y:-0.08, z:1 }, interactionPosition: { x:5, y:-0.08, z:1.85 }, version:0,
};
world = {
  ...world,
  worldVersion: world.worldVersion + 1,
  items: { ...world.items, [scrapId]: { ...item, location: { kind:'container', containerId:stockId }, interactionPosition: undefined, version:item.version+1 } },
  containers: { ...world.containers, [stockId]: storage },
};
assert.equal(core.validatePhysicalWorldInvariants(world).length, 0, 'stockpile fixture is physically valid');
const inactivePlan = supply.buildPhysicalWorkstationSupplyPlan(world, new Set());
assert.equal(inactivePlan.requests.length, 0, 'quest-gated workstation does not dispatch before its quest is active');
const plan = supply.buildPhysicalWorkstationSupplyPlan(world, new Set(['district_relay']));
assert.equal(plan.requests.length, 1, 'recipe deficit creates one physical supply request');
assert.equal(plan.requests[0].sourceContainerId, stockId, 'request names the real stockpile source');
assert.equal(plan.requests[0].itemId, scrapId, 'request reuses the existing physical item identity');
const noSourceItems = { ...world.items }; delete noSourceItems[scrapId];
const noSourceWorld = { ...world, items:noSourceItems, containers:{ ...world.containers, [stockId]:{ ...storage, itemIds:[] } } };
const shortagePlan = supply.buildPhysicalWorkstationSupplyPlan(noSourceWorld, new Set(['district_relay']));
assert.equal(shortagePlan.requests.length, 0, 'missing physical material never creates a supply request for a nonexistent item');
const repairShortage = shortagePlan.shortages.find(shortage => shortage.workstationId === factory.REPAIR_BENCH_ID);
assert.equal(repairShortage?.missingQuantity, 2, 'unavailable repair input is reported as an explicit two-unit shortage despite other idle hemp stations');

let tick = automation.advancePhysicalWorldWithAutomation(world, context, { activeQuestIds:['district_relay'] });
world = tick.state;
const haulJobId = tick.assignedHaulJobIds[0];
assert.ok(haulJobId, `dispatcher assigned a stockpile courier; errors: ${JSON.stringify(tick.failures)}`);
assert.equal(world.haulingJobs[haulJobId].sourceContainerId, stockId, 'persisted job remembers its storage source');
assert.equal(world.items[scrapId].location.containerId, stockId, 'assignment does not teleport the item out of storage');
const inTransitSave = JSON.parse(JSON.stringify(world));
assert.equal(core.validatePhysicalWorldInvariants(inTransitSave).length, 0, 'save/load preserves the source-container reservation before pickup');
assert.equal(inTransitSave.haulingJobs[haulJobId].sourceContainerId, stockId, 'save/load preserves the source stockpile identity');
assert.equal(supply.buildPhysicalWorkstationSupplyPlan(world, new Set(['district_relay'])).requests.length, 0, 'inbound reservation prevents duplicate supply orders');

let delivered = false;
for (let index = 0; index < 20 && !delivered; index += 1) {
  tick = automation.advancePhysicalWorldWithAutomation(world, context, { activeQuestIds:['district_relay'] });
  world = tick.state;
  delivered = world.haulingJobs[haulJobId].phase === 'completed';
}
assert.ok(delivered, 'worker physically retrieves a stockpile item and delivers it to the workstation');
assert.equal(world.items[scrapId].location.containerId, factory.REPAIR_BENCH_INPUT_ID, 'same item identity arrives in the actual input buffer');
assert.ok(world.events.some(event => event.haulingJobId === haulJobId && event.from?.kind === 'container' && event.from.containerId === stockId), 'event log records the actual stockpile source');
assert.equal(core.validatePhysicalWorldInvariants(world).length, 0, 'stockpile delivery preserves world invariants');

// Bud physically collects and deposits the second recipe input; the station starts itself.
const capsuleId = factory.GREENHOUSE_CAPSULE_WORLD_ITEM_ID;
world = { ...world, actors: { ...world.actors, [factory.BUD_ACTOR_ID]: { ...world.actors[factory.BUD_ACTOR_ID], position: { ...world.items[capsuleId].location.position } } } };
let transfer = core.executeTransferItem(world, {
  type:'transfer-item', commandId:'test:bud-pickup-capsule', actorId:factory.BUD_ACTOR_ID, itemId:capsuleId,
  quantity:1, destinationContainerId:factory.BUD_BACKPACK_ID, expectedWorldVersion:world.worldVersion,
}, context);
assert.equal(transfer.ok, true, `BUD picks up the world capsule: ${transfer.ok ? '' : transfer.error.message}`);
world = transfer.state;
const carriedCapsuleId = transfer.receipt.movedItemId;
assert.ok(carriedCapsuleId && world.items[carriedCapsuleId].location.containerId === factory.BUD_BACKPACK_ID, 'partial pickup creates one deterministic child stack in Bud backpack');
world = { ...world, actors: { ...world.actors, [factory.BUD_ACTOR_ID]: { ...world.actors[factory.BUD_ACTOR_ID], position: { ...world.containers[factory.REPAIR_BENCH_INPUT_ID].position } } } };
transfer = core.executeTransferItem(world, {
  type:'transfer-item', commandId:'test:bud-deliver-capsule', actorId:factory.BUD_ACTOR_ID, itemId:carriedCapsuleId,
  quantity:1, destinationContainerId:factory.REPAIR_BENCH_INPUT_ID, expectedWorldVersion:world.worldVersion,
}, context);
assert.equal(transfer.ok, true, `BUD deposits capsule into the real buffer: ${transfer.ok ? '' : transfer.error.message}`);
world = transfer.state;

tick = automation.advancePhysicalWorldWithAutomation(world, context, { activeQuestIds:['district_relay'] });
world = tick.state;
assert.equal(tick.startedWorkOrderIds.length, 1, 'workstation starts a recipe automatically after physical inputs are present');
const autoOrderId = tick.startedWorkOrderIds[0];
assert.equal(world.workOrders[autoOrderId].actorId, `automation:${factory.REPAIR_BENCH_ID}`, 'machine actor owns the automated work order');
assert.equal(world.workOrders[autoOrderId].status, 'running', 'automated work order holds real input/tool/output reservations');

for (let index = 0; index < 3 && world.workOrders[autoOrderId].status === 'running'; index += 1) {
  tick = automation.advancePhysicalWorldWithAutomation(world, context, { activeQuestIds:['district_relay'] });
  world = tick.state;
}
assert.equal(world.workOrders[autoOrderId].status, 'completed', 'machine completes its work order at the due simulation tick');
const kitIds = world.containers[factory.REPAIR_BENCH_OUTPUT_ID].itemIds.filter(id => world.items[id]?.definitionId === 'kit_reparation');
assert.equal(kitIds.length, 1, 'one real output kit appears in the workstation output buffer');
assert.equal(core.validatePhysicalWorldInvariants(world).length, 0, 'automated supply and production preserve all physical invariants');

const saveRoundTrip = JSON.parse(JSON.stringify(world));
assert.equal(core.validatePhysicalWorldInvariants(saveRoundTrip).length, 0, 'JSON save/load preserves stockpile source and automation state');
console.log(JSON.stringify({ assertions: 27, haulJobId, samePhysicalItemId: scrapId, carriedCapsuleId, sourceContainerId: stockId, autoOrderId, outputKitId: kitIds[0], worldTick: world.worldTick, events: world.events.length }, null, 2));
await rm(buildDir, { recursive:true, force:true });
