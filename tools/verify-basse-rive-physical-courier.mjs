import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const buildDir = await mkdtemp(join(tmpdir(), 'ganja-physical-courier-'));
const sources = [
  'physicalWorldCore.ts', 'physicalWorldCommands.ts', 'physicalWorldFactory.ts', 'physicalWorldSpatial.ts',
  'physicalWorldHauling.ts', 'physicalWorldAutomation.ts',
].map(name => fileURLToPath(new URL(`../src/simulation/${name}`, import.meta.url)));
const compile = spawnSync('tsc', [
  '--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node',
  '--skipLibCheck', '--outDir', buildDir, ...sources,
], { encoding: 'utf8', shell: process.platform === 'win32' });
if (compile.status !== 0) {
  await rm(buildDir, { recursive: true, force: true });
  throw new Error(`Physical courier compile failed:\n${compile.stdout}\n${compile.stderr}`);
}
await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
const require = createRequire(import.meta.url);
const core = require(join(buildDir, 'simulation', 'physicalWorldCore.js'));
const commands = require(join(buildDir, 'simulation', 'physicalWorldCommands.js'));
const factory = require(join(buildDir, 'simulation', 'physicalWorldFactory.js'));
const spatial = require(join(buildDir, 'simulation', 'physicalWorldSpatial.js'));
const hauling = require(join(buildDir, 'simulation', 'physicalWorldHauling.js'));
const automation = require(join(buildDir, 'simulation', 'physicalWorldAutomation.js'));
const context = spatial.createBasseRivePhysicalCommandContext();
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }
function valid(value, message) { assert.deepEqual(value, [], `${message}: ${value.join('; ')}`); assertions += 1; }
function count(world, containerId, definitionId) { return (world.containers[containerId]?.itemIds ?? []).reduce((total, id) => { const item = world.items[id]; return total + (item?.definitionId === definitionId && item.location.kind === 'container' && item.location.containerId === containerId ? item.quantity : 0); }, 0); }
function advance(world) { return automation.advancePhysicalWorldWithAutomation(world, context); }

let world = factory.createBasseRivePhysicalWorld().state;
const workerId = factory.BASSE_RIVE_COURIER_ACTOR_ID;
const workerCartId = factory.BASSE_RIVE_COURIER_CART_ID;
const workerBasketId = factory.BASSE_RIVE_COURIER_BASKET_ID;
const jobId = factory.BASSE_RIVE_SCRAP_HAUL_JOB_ID;
const scrapId = factory.SCRAP_WORLD_ITEM_ID;
const inputId = factory.REPAIR_BENCH_INPUT_ID;
const workerStart = world.actors[workerId].position;
check(Math.abs(workerStart.x + 2.8196) < 0.02 && Math.abs(workerStart.z - 5.5) < 0.02, 'Mireille spawns at the actual Maison du Moulin doorstep');
equal(world.containers[workerCartId].access.ownerId, workerId, 'the physical cart is owned by Mireille');
equal(world.containers[workerCartId].kind, 'cart', 'Mireille owns a wheeled physical container');
equal(world.containers[workerCartId].capacityMassKg, 80, 'the physical cart has an 80 kg mass capacity');
equal(world.containers[workerCartId].capacityVolumeLitres, 160, 'the physical cart has a 160 L volume capacity');
equal(world.containers[workerCartId].maxSlots, 16, 'the physical cart exposes sixteen real item slots');
valid(core.validatePhysicalWorldInvariants(world), 'fresh courier world preserves invariants');

const assigned = hauling.assignBasseRiveScrapCourier(world, context);
check(assigned.ok, `dispatcher assigns a safe A* courier route: ${assigned.error ?? ''}`);
world = assigned.state;
const job = world.haulingJobs[jobId];
equal(job.phase, 'to-source', 'assigned job starts travelling to the world item');
equal(job.itemId, scrapId, 'job references the existing world scrap item identity');
equal(world.reservations[factory.BASSE_RIVE_SCRAP_HAUL_RESERVATION_ID].actorId, workerId, 'source reservation is owned by the assigned worker');
equal(world.reservations[factory.BASSE_RIVE_SCRAP_HAUL_RESERVATION_ID].jobId, jobId, 'source reservation is linked to the haul job');
equal(world.events.at(-1).type, 'HaulJobAssigned', 'assignment creates an auditable domain event');
valid(core.validatePhysicalWorldInvariants(world), 'assigned job preserves invariants');

const replay = hauling.assignBasseRiveScrapCourier(world, context);
check(replay.ok && replay.alreadyAssigned, 'restarting the same quest does not create a duplicate courier job');
equal(replay.state.worldVersion, world.worldVersion, 'duplicate assignment does not mutate world version');
const manualSteal = core.executeTransferItem(world, {
  type: 'transfer-item', commandId: 'test-bud-steal-reserved-scrap', actorId: factory.BUD_ACTOR_ID,
  itemId: scrapId, quantity: 2, destinationContainerId: factory.BUD_BACKPACK_ID,
  expectedWorldVersion: world.worldVersion,
}, context);
check(!manualSteal.ok && manualSteal.error.code === 'ITEM_RESERVED', 'BUD cannot steal cargo reserved for the courier');
const releaseAttempt = commands.executePhysicalWorldDomainCommand(world, {
  type: 'release-item-reservation', commandId: 'test-release-courier-reservation', actorId: workerId,
  reservationId: factory.BASSE_RIVE_SCRAP_HAUL_RESERVATION_ID, expectedWorldVersion: world.worldVersion,
}, context);
check(!releaseAttempt.ok && releaseAttempt.error.code === 'ITEM_RESERVED', 'generic release cannot break an active courier reservation');

// A JSON round-trip in the middle of travel must retain the same worker, route, reservation and item identity.
world = advance(world).state;
equal(world.haulingJobs[jobId].phase, 'to-source', 'first tick keeps the job on the source leg');
const jsonReloaded = JSON.parse(JSON.stringify(world));
check(factory.isValidPhysicalWorldState(jsonReloaded), 'courier state survives JSON save shape validation');
valid(core.validatePhysicalWorldInvariants(jsonReloaded), 'JSON reloaded courier state preserves invariants');
world = factory.ensureBasseRiveCourierInfrastructure(jsonReloaded);

let pickedUp = false;
for (let tick = 0; tick < 8 && !pickedUp; tick += 1) {
  const result = advance(world);
  world = result.state;
  const item = world.items[scrapId];
  if (item.location.kind === 'container' && item.location.containerId === workerCartId) pickedUp = true;
  valid(core.validatePhysicalWorldInvariants(world), `invariants after courier movement tick ${tick + 2}`);
}
check(pickedUp, 'Mireille reaches the pallet and physically picks up the existing scrap stack');
equal(world.haulingJobs[jobId].phase, 'to-destination', 'pickup atomically switches the job to its delivery leg');
const cartAfterPickup = world.containers[workerCartId];
const workerAfterPickup = world.actors[workerId];
check(Math.abs(Math.hypot(cartAfterPickup.position.x - workerAfterPickup.position.x,
  cartAfterPickup.position.z - workerAfterPickup.position.z) - 0.85) < 0.02,
  'the cart trails the moving courier by the persisted 0.85 metre offset');
check(Math.hypot(cartAfterPickup.interactionPosition.x - workerAfterPickup.position.x,
  cartAfterPickup.interactionPosition.z - workerAfterPickup.position.z) < 0.02,
  'the cart interaction point remains at the worker loading point');
check(!world.reservations[factory.BASSE_RIVE_SCRAP_HAUL_RESERVATION_ID], 'source reservation is consumed when the item enters the worker cart');
equal(world.containers[workerCartId].itemIds.filter(id => id === scrapId).length, 1, 'one item identity is present in the cart');

// Force a late destination-capacity conflict: the courier must retain its cargo and retry, never drop it.
const fillers = Array.from({ length: 12 }, (_, index) => `courier-buffer-filler-${index}`);
const nextItems = { ...world.items };
for (const id of fillers) nextItems[id] = {
  id, definitionId: 'ferraille', quantity: 1, location: { kind: 'container', containerId: inputId },
  condition: 100, provenance: ['test:temporary-buffer-pressure'], version: 0,
};
world = {
  ...world,
  worldVersion: world.worldVersion + 1,
  items: nextItems,
  containers: { ...world.containers, [inputId]: { ...world.containers[inputId], itemIds: [...world.containers[inputId].itemIds, ...fillers], version: world.containers[inputId].version + 1 } },
};
valid(core.validatePhysicalWorldInvariants(world), 'buffer pressure setup remains a valid physical state');
let reachedBlocked = false;
for (let tick = 0; tick < 4 && !reachedBlocked; tick += 1) {
  const result = advance(world);
  world = result.state;
  reachedBlocked = world.haulingJobs[jobId].phase === 'blocked';
}
check(reachedBlocked, 'courier blocks when the real destination buffer fills after dispatch');
equal(world.items[scrapId].location.containerId, workerCartId, 'blocked delivery keeps the actual item in Mireille’s cart');
check(!!world.haulingJobs[jobId].blockedReason, 'blocked job stores an actionable reason');

// Clear only the temporary test cargo, then let the same job resume automatically.
const clearedItems = { ...world.items };
for (const id of fillers) clearedItems[id] = { ...clearedItems[id], location: { kind: 'destroyed', reason: 'test:clear-buffer' }, version: clearedItems[id].version + 1 };
world = {
  ...world,
  worldVersion: world.worldVersion + 1,
  items: clearedItems,
  containers: { ...world.containers, [inputId]: { ...world.containers[inputId], itemIds: world.containers[inputId].itemIds.filter(id => !fillers.includes(id)), version: world.containers[inputId].version + 1 } },
};
valid(core.validatePhysicalWorldInvariants(world), 'buffer clear leaves a valid physical state');
let delivered = false;
for (let tick = 0; tick < 3 && !delivered; tick += 1) {
  const result = advance(world);
  world = result.state;
  delivered = world.haulingJobs[jobId].phase === 'completed';
}
check(delivered, 'blocked courier resumes automatically after destination capacity becomes available');
equal(world.items[scrapId].location.kind, 'container', 'the scrap remains a container item after delivery');
equal(world.items[scrapId].location.containerId, inputId, 'the same scrap identity is delivered into the real repair-bench input');
equal(world.containers[workerCartId].itemIds.includes(scrapId), false, 'the worker cart no longer contains the delivered item');
equal(world.containers[inputId].itemIds.filter(id => id === scrapId).length, 1, 'the destination contains exactly one reference to the real item');
check(world.events.some(event => event.haulingJobId === jobId && event.type === 'ItemTransferred'), 'delivery event references the physical hauling job');
valid(core.validatePhysicalWorldInvariants(world), 'completed courier delivery preserves all physical invariants');

// The same BUD actor retrieves one real seed capsule, delivers it to the bench,
// and starts production using the courier-delivered scrap already in the input buffer.
const budId = factory.BUD_ACTOR_ID;
const backpackId = factory.BUD_BACKPACK_ID;
const capsuleId = factory.GREENHOUSE_CAPSULE_WORLD_ITEM_ID;
const setActorPosition = (state, actorId, position) => ({
  ...state, worldVersion: state.worldVersion + 1,
  actors: { ...state.actors, [actorId]: { ...state.actors[actorId], position } },
});
world = setActorPosition(world, budId, { x: 2.8, y: 0.65, z: -3.8 });
let capsulePickup = core.executeTransferItem(world, {
  type: 'transfer-item', commandId: 'courier-test:bud-pick-capsule', actorId: budId,
  itemId: capsuleId, quantity: 1, destinationContainerId: backpackId,
  expectedWorldVersion: world.worldVersion,
}, context);
check(capsulePickup.ok, `BUD can collect the actual Serre 7 capsule: ${capsulePickup.ok ? '' : capsulePickup.error.message}`);
world = capsulePickup.state;
check(world.containers[backpackId].itemIds.some(id => world.items[id]?.definitionId === 'capsule_graines'), 'one seed capsule is physically in BUD backpack');
equal(count(world, inputId, 'ferraille'), 2, 'courier-delivered scrap is already waiting on the repair bench');
world = setActorPosition(world, budId, { x: 2, y: 0.65, z: 2 });
const capsuleInBackpackId = world.containers[backpackId].itemIds.find(id => world.items[id]?.definitionId === 'capsule_graines');
const capsuleFeed = core.executeTransferItem(world, {
  type: 'transfer-item', commandId: 'courier-test:bud-feed-capsule', actorId: budId,
  itemId: capsuleInBackpackId, quantity: 1, destinationContainerId: inputId,
  expectedWorldVersion: world.worldVersion,
}, context);
check(capsuleFeed.ok, `BUD can deposit the real capsule at the same bench: ${capsuleFeed.ok ? '' : capsuleFeed.error.message}`);
world = capsuleFeed.state;
equal(count(world, inputId, 'capsule_graines'), 1, 'bench receives exactly one real seed capsule');
const repairJobId = `${factory.REPAIR_WORK_ORDER_ID}-courier-integrated`;
const startRepair = commands.executePhysicalWorldDomainCommand(world, {
  type: 'start-work-order', commandId: 'courier-test:start-repair', actorId: budId,
  workstationId: factory.REPAIR_BENCH_ID, recipeId: factory.REPAIR_RECIPE_ID,
  jobId: repairJobId, batchCount: 1, expectedWorldVersion: world.worldVersion,
}, context);
check(startRepair.ok, `bench can reserve Mireille's delivery plus BUD's capsule: ${startRepair.ok ? '' : startRepair.error.message}`);
world = startRepair.state;
equal(world.workOrders[repairJobId].status, 'running', 'integrated repair order starts with courier and player-delivered physical inputs');
for (let tick = 0; tick < 2; tick += 1) world = advance(world).state;
equal(world.workOrders[repairJobId].status, 'completed', 'bench automatically completes the integrated physical recipe after two ticks');
equal(count(world, factory.REPAIR_BENCH_OUTPUT_ID, 'kit_reparation'), 1, 'the integrated chain creates one real repair kit on the output tray');
equal(world.items[scrapId].location.kind, 'consumed', 'the exact courier-delivered scrap entity is consumed by the recipe without losing its identity or history');
check(world.events.some(event => event.haulingJobId === jobId && event.itemId === scrapId && event.to?.kind === 'container' && event.to.containerId === inputId), 'the completed haul job retains an auditable delivery event after downstream consumption');
valid(core.validatePhysicalWorldInvariants(world), 'the complete courier-to-recipe chain preserves physical invariants');

// A partial-stack dispatch creates a child stack with its own identity; the
// hauling job must follow the moved child, not the source remainder.
let partialWorld = factory.createBasseRivePhysicalWorld().state;
partialWorld = {
  ...partialWorld,
  items: { ...partialWorld.items, [scrapId]: { ...partialWorld.items[scrapId], quantity: 4 } },
};
const routeTemplate = hauling.assignBasseRiveScrapCourier(partialWorld, context);
check(routeTemplate.ok, 'partial-stack route can be planned from the same pedestrian A* corridor');
const route = routeTemplate.state.haulingJobs[jobId];
const partialJobId = 'basse-rive-partial-stack-courier-test';
const partialAssignment = commands.executePhysicalWorldDomainCommand(partialWorld, {
  type: 'assign-haul-job', commandId: 'courier-test:assign-partial-stack', actorId: factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID,
  jobId: partialJobId, workerActorId: workerId, workerContainerId: workerCartId,
  itemId: scrapId, quantity: 2, reservationId: 'basse-rive-partial-stack-reservation',
  destinationContainerId: inputId, sourcePath: route.sourcePath, destinationPath: route.destinationPath,
  speedMetresPerTick: 4.2, expectedWorldVersion: partialWorld.worldVersion,
}, context);
check(partialAssignment.ok, `dispatcher can reserve only part of a world stack: ${partialAssignment.ok ? '' : partialAssignment.error.message}`);
partialWorld = partialAssignment.state;
valid(core.validatePhysicalWorldInvariants(partialWorld), 'partial dispatch setup is internally consistent');
let partialPickedUp = false;
for (let tick = 0; tick < 8 && !partialPickedUp; tick += 1) {
  partialWorld = advance(partialWorld).state;
  partialPickedUp = partialWorld.haulingJobs[partialJobId].phase === 'to-destination';
}
check(partialPickedUp, 'courier picks up the reserved partial quantity');
const childItemId = partialWorld.haulingJobs[partialJobId].itemId;
check(childItemId !== scrapId, 'partial pickup assigns a distinct child item identity to the job');
equal(partialWorld.items[scrapId].quantity, 2, 'unreserved remainder stays at the source pallet');
equal(partialWorld.items[childItemId].quantity, 2, 'child stack contains only the reserved shipment quantity');
equal(partialWorld.items[childItemId].location.containerId, workerCartId, 'child stack physically occupies the worker cart');
let partialDelivered = false;
for (let tick = 0; tick < 4 && !partialDelivered; tick += 1) {
  partialWorld = advance(partialWorld).state;
  partialDelivered = partialWorld.haulingJobs[partialJobId].phase === 'completed';
}
check(partialDelivered, 'partial child stack reaches the destination');
equal(partialWorld.items[childItemId].location.containerId, inputId, 'partial shipment child identity remains the same at destination');
valid(core.validatePhysicalWorldInvariants(partialWorld), 'partial delivery keeps reservation and identity invariants');

// An old preview.15 save receives courier actors/container/job map additively without changing SAVE_VERSION.
const oldPreview = { ...factory.createBasseRivePhysicalWorld().state };
const oldActors = { ...oldPreview.actors }; delete oldActors[workerId]; delete oldActors[factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID];
const oldContainers = { ...oldPreview.containers }; delete oldContainers[workerBasketId]; delete oldContainers[workerCartId];
const { haulingJobs: _haulingJobs, ...legacyWorld } = oldPreview;
const migrated = factory.ensureBasseRiveCourierInfrastructure({ ...legacyWorld, actors: oldActors, containers: oldContainers });
check(!!migrated.actors[workerId] && !!migrated.containers[workerBasketId] && migrated.containers[workerCartId]?.kind === 'cart' && !!migrated.haulingJobs, 'old physical-world save receives courier basket and cart infrastructure additively');
equal(factory.ensureBasseRiveCourierInfrastructure(migrated), migrated, 'courier save migration is idempotent');
valid(core.validatePhysicalWorldInvariants(migrated), 'migrated old save preserves physical invariants');

console.log(`Basse-Rive physical courier: ${assertions} assertions passed.`);
await rm(buildDir, { recursive: true, force: true });
