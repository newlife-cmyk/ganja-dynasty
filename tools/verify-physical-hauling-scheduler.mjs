import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const buildDir = await mkdtemp(join(tmpdir(), 'ganja-haul-scheduler-'));
const files = [
  'physicalWorldCore.ts', 'physicalWorldCommands.ts', 'physicalWorldFactory.ts', 'physicalWorldSpatial.ts',
  'localPedestrianNavigation.ts', 'physicalHaulingScheduler.ts', 'villages.ts', 'villageEmployment.ts', 'residentTravel.ts',
].map(name => fileURLToPath(new URL(`../src/simulation/${name}`, import.meta.url)));
const compile = spawnSync('tsc', ['--strict','--target','ES2022','--module','CommonJS','--moduleResolution','Node','--skipLibCheck','--outDir',buildDir,...files], {encoding:'utf8'});
if (compile.status !== 0) throw new Error(`scheduler compile failed:\n${compile.stdout}\n${compile.stderr}`);
await writeFile(join(buildDir,'package.json'),'{"type":"commonjs"}');
const require = createRequire(import.meta.url);
const factory = require(join(buildDir,'simulation/physicalWorldFactory.js'));
const spatial = require(join(buildDir,'simulation/physicalWorldSpatial.js'));
const scheduler = require(join(buildDir,'simulation/physicalHaulingScheduler.js'));
const villages = require(join(buildDir,'simulation/villages.js'));
const recruitment = require(join(buildDir,'simulation/villageEmployment.js'));
const core = require(join(buildDir,'simulation/physicalWorldCore.js'));
const context = spatial.createBasseRivePhysicalCommandContext();
const recruitmentPostId = recruitment.BASSE_RIVE_COURIER_POST_ID;
let community = recruitment.buildRecruitmentOffice(villages.initialVillageWorld(), 'basse_rive', 1).world;
const firstHire = recruitment.hireItinerantForPost(community, 'basse_rive', recruitmentPostId, 1);
assert.equal(firstHire.success, true, 'the first courier must be hired through the public recruitment domain');
community = firstHire.world;
recruitment.advanceRecruitmentArrivals(community, 8, 7);
const secondHire = recruitment.hireItinerantForPost(community, 'basse_rive', recruitmentPostId, 8);
assert.equal(secondHire.success, true, 'the second courier must arrive with the real caravan before hiring');
const secondCourier = secondHire.world.residents.find(resident => resident.id === secondHire.residentId);
assert.ok(secondCourier, 'the second hired courier must remain a resident in the community');
let world = factory.createBasseRivePhysicalWorld().state;
world = factory.provisionBasseRiveCourierCartForResident(world, secondCourier);
assert.ok(world, 'the second courier must receive a physical actor and cart after hiring');
const workerId = `resident:${secondCourier.id}`;
const cartId = `basse-rive-courier-cart:${secondCourier.id}`;
const courierPosition = world.actors[factory.BASSE_RIVE_COURIER_ACTOR_ID].position;
const prioritySource = world.items[factory.SCRAP_WORLD_ITEM_ID];
const prioritySourcePosition = prioritySource.interactionPosition ?? prioritySource.location.position;
const workerPosition = world.actors[workerId].position;
assert.ok(
  Math.hypot(courierPosition.x - prioritySourcePosition.x, courierPosition.z - prioritySourcePosition.z)
    <= Math.hypot(workerPosition.x - prioritySourcePosition.x, workerPosition.z - prioritySourcePosition.z),
  'the original courier is no farther from the scrap than the second courier at the same authored home',
);
const capsule = world.items[factory.GREENHOUSE_CAPSULE_WORLD_ITEM_ID];
const capsulePosition = capsule.location.position;
assert.equal(world.containers[cartId].kind, 'cart', 'the second courier has a distinct cart provisioned by recruitment');
assert.equal(world.containers[cartId].access.ownerId, workerId, 'the second physical cart belongs to the recruited resident');
const scrap = world.items[factory.SCRAP_WORLD_ITEM_ID];
const secondScrapId = 'scheduler-second-scrap-stack';
world = { ...world, items: { ...world.items, [secondScrapId]: { ...scrap, id: secondScrapId, quantity: 1, location: { ...scrap.location, position: { x: scrap.location.position.x + 0.2, y: scrap.location.position.y, z: scrap.location.position.z + 0.1 } }, provenance: [...scrap.provenance, 'test:second-worker'], version: 0 } } };
const requests = [
  { id: 'deliver-scrap-priority', itemId: factory.SCRAP_WORLD_ITEM_ID, quantity: 1, destinationContainerId: factory.REPAIR_BENCH_INPUT_ID, priority: 100, createdTick: 0, sourceApproach: [5, 1.85], destinationApproach: [3.5, 2] },
  { id: 'deliver-second-scrap', itemId: secondScrapId, quantity: 1, destinationContainerId: factory.REPAIR_BENCH_INPUT_ID, priority: 20, createdTick: 0, sourceApproach: [5, 1.85], destinationApproach: [3.5, 2] },
];
const result = scheduler.dispatchPhysicalHaulingRequests(world, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, requests, context);
assert.equal(result.assigned.length, 2, `expected two dispatches; failures: ${JSON.stringify(result.failures)}`);
assert.equal(result.assigned[0].requestId, 'deliver-scrap-priority', 'highest priority request dispatches first');
const scrapSourcePosition = world.items[factory.SCRAP_WORLD_ITEM_ID].location.position;
const courierDistance = Math.hypot(
  world.actors[factory.BASSE_RIVE_COURIER_ACTOR_ID].position.x - scrapSourcePosition.x,
  world.actors[factory.BASSE_RIVE_COURIER_ACTOR_ID].position.z - scrapSourcePosition.z,
);
const secondWorkerDistance = Math.hypot(
  world.actors[workerId].position.x - scrapSourcePosition.x,
  world.actors[workerId].position.z - scrapSourcePosition.z,
);
const expectedFirstWorkerId = courierDistance <= secondWorkerDistance ? factory.BASSE_RIVE_COURIER_ACTOR_ID : workerId;
const expectedFirstCartId = expectedFirstWorkerId === factory.BASSE_RIVE_COURIER_ACTOR_ID ? factory.BASSE_RIVE_COURIER_CART_ID : cartId;
const expectedSecondCartId = expectedFirstWorkerId === factory.BASSE_RIVE_COURIER_ACTOR_ID ? cartId : factory.BASSE_RIVE_COURIER_CART_ID;
assert.equal(result.assigned[0].workerActorId, expectedFirstWorkerId, 'priority request goes to the closest available worker');
assert.equal(result.state.haulingJobs['haul:deliver-scrap-priority'].workerContainerId, expectedFirstCartId, 'the selected worker uses its cart before its basket');
assert.equal(result.state.haulingJobs['haul:deliver-second-scrap'].workerContainerId, expectedSecondCartId, 'the second worker also uses its cart before its basket');
assert.notEqual(result.assigned[0].workerActorId, result.assigned[1].workerActorId, 'one worker cannot receive concurrent active jobs');
assert.equal(result.state.haulingJobs['haul:deliver-scrap-priority'].reservedDestinationSlots, 1, 'first job reserves one destination slot');
assert.equal(result.state.haulingJobs['haul:deliver-second-scrap'].reservedDestinationSlots, 1, 'second job reserves one destination slot');
const reserved = core.getReservedHaulCapacity(result.state, factory.REPAIR_BENCH_INPUT_ID);
assert.equal(reserved.slots, 2, 'destination capacity accounts for all active inbound cargo');
assert.equal(core.validatePhysicalWorldInvariants(result.state).length, 0, 'multi-worker dispatch preserves physical-world invariants');
const capped = scheduler.dispatchPhysicalHaulingRequests(result.state, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, requests, context);
assert.equal(capped.assigned.length, 0, 'replayed requests do not create duplicate jobs');
assert.equal(capped.state.worldVersion, result.state.worldVersion, 'duplicate dispatch does not mutate world version');
const oneSlotWorld = { ...world, containers: { ...world.containers, [factory.REPAIR_BENCH_INPUT_ID]: { ...world.containers[factory.REPAIR_BENCH_INPUT_ID], maxSlots: 1 } } };
const oneSlot = scheduler.dispatchPhysicalHaulingRequests(oneSlotWorld, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, [
  { ...requests[0], id: 'capacity-slot-a' }, { ...requests[1], id: 'capacity-slot-b' },
], context);
assert.equal(oneSlot.assigned.length, 1, 'only one incoming load can reserve a one-slot destination');
assert.equal(oneSlot.failures.length, 1, 'second incoming load is rejected instead of overbooking');
assert.equal(core.getReservedHaulCapacity(oneSlot.state, factory.REPAIR_BENCH_INPUT_ID).slots, 1, 'reserved destination capacity never exceeds one slot');

const fallbackBase = factory.createBasseRivePhysicalWorld().state;
const fallbackCartId = factory.BASSE_RIVE_COURIER_CART_ID;
const fillerId = 'scheduler-cart-capacity-filler';
const fallbackCart = { ...fallbackBase.containers[fallbackCartId], maxSlots: 1, itemIds: [fillerId] };
const fallbackWorld = {
  ...fallbackBase,
  items: { ...fallbackBase.items, [fillerId]: {
    id: fillerId, definitionId: 'ferraille', quantity: 1,
    location: { kind: 'container', containerId: fallbackCartId }, condition: 100,
    provenance: ['test:occupy-cart-capacity'], version: 0,
  } },
  containers: { ...fallbackBase.containers, [fallbackCartId]: fallbackCart },
};
const fallback = scheduler.dispatchPhysicalHaulingRequests(fallbackWorld, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, [
  { id: 'cart-full-fallback', itemId: factory.SCRAP_WORLD_ITEM_ID, quantity: 1,
    destinationContainerId: factory.REPAIR_BENCH_INPUT_ID, priority: 10, createdTick: 0,
    sourceApproach: [5, 1.85], destinationApproach: [3.5, 2] },
], context);
assert.equal(fallback.assigned.length, 1, 'a full cart does not make its worker unavailable');
assert.equal(fallback.state.haulingJobs['haul:cart-full-fallback'].workerContainerId, factory.BASSE_RIVE_COURIER_BASKET_ID, 'the dispatcher falls back to the legacy basket when cart capacity is exhausted');
console.log(JSON.stringify({ assertions: 20, realCouriers: [factory.BASSE_RIVE_COURIER_ACTOR_ID, workerId], assigned: result.assigned, reservedDestinationCapacity: reserved, capacityRace: { assigned: oneSlot.assigned.length, rejected: oneSlot.failures.length }, failures: result.failures }, null, 2));
await rm(buildDir, { recursive: true, force: true });
