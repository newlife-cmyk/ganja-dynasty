import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const buildDir = await mkdtemp(join(tmpdir(), 'ganja-basse-rive-loop-'));
const sources = [
  'physicalWorldCore.ts', 'physicalWorldCommands.ts', 'physicalWorldFactory.ts', 'physicalWorldSpatial.ts', 'physicalWorldAutomation.ts',
].map(name => fileURLToPath(new URL(`../src/simulation/${name}`, import.meta.url)));
const compile = spawnSync('tsc', [
  '--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node',
  '--skipLibCheck', '--outDir', buildDir, ...sources,
], { encoding: 'utf8', shell: process.platform === 'win32' });
if (compile.status !== 0) {
  await rm(buildDir, { recursive: true, force: true });
  throw new Error(`Basse-Rive physical loop compile failed:\n${compile.stdout}\n${compile.stderr}`);
}
await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
const require = createRequire(import.meta.url);
const core = require(join(buildDir, 'simulation', 'physicalWorldCore.js'));
const commands = require(join(buildDir, 'simulation', 'physicalWorldCommands.js'));
const factory = require(join(buildDir, 'simulation', 'physicalWorldFactory.js'));
const spatial = require(join(buildDir, 'simulation', 'physicalWorldSpatial.js'));
const automation = require(join(buildDir, 'simulation', 'physicalWorldAutomation.js'));
const context = spatial.createBasseRivePhysicalCommandContext();
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }
function valid(result, message) {
  if (!result.ok) throw new Error(`${message}: ${result.error.code} ${result.error.message}`);
  assertions += 1;
  return result;
}
function at(world, x, y, z) {
  const actor = world.actors.bud;
  return { ...world, worldVersion: world.worldVersion + 1,
    actors: { ...world.actors, bud: { ...actor, position: { x, y, z } } } };
}
function transfer(world, itemId, quantity, destinationContainerId, commandId) {
  return core.executeTransferItem(world, {
    type: 'transfer-item', commandId, actorId: 'bud', itemId, quantity, destinationContainerId,
    expectedWorldVersion: world.worldVersion,
  }, context);
}
function count(world, containerId, definitionId) {
  return (world.containers[containerId]?.itemIds ?? []).reduce((total, id) => {
    const item = world.items[id];
    return total + (item?.definitionId === definitionId && item.location.kind === 'container'
      && item.location.containerId === containerId ? item.quantity : 0);
  }, 0);
}
function checkInvariants(world, label) {
  const errors = core.validatePhysicalWorldInvariants(world);
  assert.deepEqual(errors, [], `${label}: ${errors.join('; ')}`);
  assertions += 1;
}

let world = factory.createBasseRivePhysicalWorld().state;
check(factory.isValidPhysicalWorldState(world), 'new physical world passes the strict save shape check');
checkInvariants(world, 'fresh world');
equal(world.items[factory.GREENHOUSE_CAPSULE_WORLD_ITEM_ID].quantity, 2, 'greenhouse node contains two individually tracked seed capsules');

// An item cannot be vacuumed up from across the map.
const outOfRange = transfer(world, factory.SCRAP_WORLD_ITEM_ID, 2, factory.BUD_BACKPACK_ID, 'test-too-far');
check(!outOfRange.ok && outOfRange.error.code === 'OUT_OF_RANGE', 'scrap pickup is rejected outside interaction range');

// Pick the actual greenhouse capsule into BUD's physical backpack.
world = at(world, 2.8, 0.65, -3.8);
let result = valid(transfer(world, factory.GREENHOUSE_CAPSULE_WORLD_ITEM_ID, 2, factory.BUD_BACKPACK_ID, 'test-pick-capsules'), 'pickup greenhouse capsules');
world = result.state;
equal(world.items[factory.GREENHOUSE_CAPSULE_WORLD_ITEM_ID].location.containerId, factory.BUD_BACKPACK_ID, 'capsule changes world location into backpack');
equal(count(world, factory.BUD_BACKPACK_ID, 'capsule_graines'), 2, 'both capsules are present in backpack');
const replay = core.executeTransferItem(world, {
  type: 'transfer-item', commandId: 'test-pick-capsules', actorId: 'bud', itemId: factory.GREENHOUSE_CAPSULE_WORLD_ITEM_ID,
  quantity: 2, destinationContainerId: factory.BUD_BACKPACK_ID, expectedWorldVersion: result.state.worldVersion - 1,
}, context);
valid(replay, 'pickup retry returns stored receipt');
equal(replay.receipt.replayed, true, 'pickup command is idempotent');

// Plant one capsule: it becomes a consumed event with a retained provenance trail.
world = at(world, -2.8, 0.65, -2.2);
const capsuleId = world.containers[factory.BUD_BACKPACK_ID].itemIds.find(id => world.items[id].definitionId === 'capsule_graines');
result = valid(commands.executePhysicalWorldDomainCommand(world, {
  type: 'consume-item', commandId: 'test-plant-one-capsule', actorId: 'bud', itemId: capsuleId,
  sourceContainerId: factory.BUD_BACKPACK_ID, quantity: 1, reason: 'planted:serre7-grow-tray',
  expectedWorldVersion: world.worldVersion,
}, context), 'plant one capsule');
world = result.state;
equal(count(world, factory.BUD_BACKPACK_ID, 'capsule_graines'), 1, 'one capsule remains after planting');
equal(Object.values(world.items).filter(item => item.location.kind === 'consumed' && item.location.reason === 'planted:serre7-grow-tray').length, 1, 'planted capsule has a terminal consumed record');

// Salvage the actual Basse-Rive world object.
world = at(world, 5, 0.65, 1);
result = valid(transfer(world, factory.SCRAP_WORLD_ITEM_ID, 2, factory.BUD_BACKPACK_ID, 'test-pick-scrap'), 'pick up Basse-Rive scrap');
world = result.state;
equal(count(world, factory.BUD_BACKPACK_ID, 'ferraille'), 2, 'salvaged scrap reaches BUD backpack');
equal(world.items[factory.SCRAP_WORLD_ITEM_ID].location.kind, 'container', 'scrap pallet item is no longer in world after pickup');

// Place both inputs on the real bench, then atomically reserve input, wrench and output capacity.
world = at(world, 2, 0.65, 2);
const backpackIds = [...world.containers[factory.BUD_BACKPACK_ID].itemIds];
for (const definitionId of ['ferraille', 'capsule_graines']) {
  const itemId = backpackIds.find(id => world.items[id]?.definitionId === definitionId && world.items[id].location.kind === 'container' && world.items[id].location.containerId === factory.BUD_BACKPACK_ID);
  assert.ok(itemId, `backpack contains ${definitionId}`); assertions += 1;
  const quantity = definitionId === 'ferraille' ? 2 : 1;
  result = valid(transfer(world, itemId, quantity, factory.REPAIR_BENCH_INPUT_ID, `test-feed-${definitionId}`), `feed bench with ${definitionId}`);
  world = result.state;
}
equal(count(world, factory.REPAIR_BENCH_INPUT_ID, 'ferraille'), 2, 'bench input physically contains two scrap');
equal(count(world, factory.REPAIR_BENCH_INPUT_ID, 'capsule_graines'), 1, 'bench input physically contains one capsule');
const jobId = `${factory.REPAIR_WORK_ORDER_ID}-test`;
result = valid(commands.executePhysicalWorldDomainCommand(world, {
  type: 'start-work-order', commandId: 'test-start-repair-work-order', actorId: 'bud',
  workstationId: factory.REPAIR_BENCH_ID, recipeId: factory.REPAIR_RECIPE_ID, jobId, batchCount: 1,
  expectedWorldVersion: world.worldVersion,
}, context), 'start repair work order');
world = result.state;
check(!!world.workOrders[jobId], 'work order persisted in physical world');
equal(world.workOrders[jobId].status, 'running', 'work order starts in running state');
equal(world.workOrders[jobId].dueTick, world.worldTick + 2, 'production uses two logical world ticks');
check(Object.keys(world.reservations).length >= 3, 'inputs and tool are reserved');
checkInvariants(world, 'running work order');

// The work order cannot complete early. Two logical ticks make the recipe due.
const early = commands.executePhysicalWorldDomainCommand(world, {
  type: 'complete-recipe', commandId: 'test-complete-too-early', actorId: 'bud',
  workstationId: factory.REPAIR_BENCH_ID, recipeId: factory.REPAIR_RECIPE_ID, jobId, batchCount: 1,
  expectedWorldVersion: world.worldVersion,
}, context);
check(!early.ok && early.error.code === 'WORK_ORDER_NOT_READY', 'recipe cannot complete before due tick');
world = core.advancePhysicalWorldTick(world, 2);
result = valid(commands.executePhysicalWorldDomainCommand(world, {
  type: 'complete-recipe', commandId: 'test-complete-repair', actorId: 'bud',
  workstationId: factory.REPAIR_BENCH_ID, recipeId: factory.REPAIR_RECIPE_ID, jobId, batchCount: 1,
  expectedWorldVersion: world.worldVersion,
}, context), 'complete due repair recipe');
world = result.state;
equal(world.workOrders[jobId].status, 'completed', 'work order transitions to completed');
equal(count(world, factory.REPAIR_BENCH_OUTPUT_ID, 'kit_reparation'), 1, 'one repair kit appears in output buffer');
equal(world.items[factory.REPAIR_WRENCH_ITEM_ID].condition, 99, 'physical wrench wears down by one condition point');
checkInvariants(world, 'completed production');

// Pick up the produced kit from the output buffer and install that exact entity in the relay socket.
world = at(world, 2, 0.65, 2);
const kitId = world.containers[factory.REPAIR_BENCH_OUTPUT_ID].itemIds.find(id => world.items[id].definitionId === 'kit_reparation');
result = valid(transfer(world, kitId, 1, factory.BUD_BACKPACK_ID, 'test-pick-repair-kit'), 'pick up finished repair kit');
world = result.state;
equal(world.items[kitId].location.containerId, factory.BUD_BACKPACK_ID, 'finished kit moves to backpack');
world = at(world, 9, 0.65, 0);
result = valid(commands.executePhysicalWorldDomainCommand(world, {
  type: 'install-item', commandId: 'test-install-relay-kit', actorId: 'bud', itemId: kitId,
  sourceContainerId: factory.BUD_BACKPACK_ID, socketId: factory.REPAIR_RELAY_SOCKET_ID,
  expectedWorldVersion: world.worldVersion,
}, context), 'install physical relay kit');
world = result.state;
equal(world.installSockets[factory.REPAIR_RELAY_SOCKET_ID].installedItemId, kitId, 'relay socket references the exact kit item');
equal(world.items[kitId].location.kind, 'installed', 'kit leaves backpack and becomes installed component');
equal(count(world, factory.BUD_BACKPACK_ID, 'kit_reparation'), 0, 'installed component is no longer in backpack');
checkInvariants(world, 'repaired relay');

// JSON save/load retains physical identities, locations, work order, socket and command receipts.
const restored = JSON.parse(JSON.stringify(world));
check(factory.isValidPhysicalWorldState(restored), 'serialized physical world passes save shape validation');
checkInvariants(restored, 'JSON reload');
equal(restored.items[kitId].id, kitId, 'item ID survives save/reload');
equal(restored.installSockets[factory.REPAIR_RELAY_SOCKET_ID].installedItemId, kitId, 'installed socket survives save/reload');
equal(restored.workOrders[jobId].status, 'completed', 'work order status survives save/reload');
equal(restored.receipts['test-install-relay-kit'].success, true, 'command receipt survives save/reload');


// A workstation finishes a due order without requiring BUD to stay nearby or return.
let automatedWorld = factory.createBasseRivePhysicalWorld().state;
automatedWorld = at(automatedWorld, 5, 0.65, 1);
let autoTransfer = transfer(automatedWorld, factory.SCRAP_WORLD_ITEM_ID, 2, factory.BUD_BACKPACK_ID, 'auto-pick-scrap');
valid(autoTransfer, 'automated slice picks scrap');
automatedWorld = autoTransfer.state;
automatedWorld = at(automatedWorld, 2.8, 0.65, -3.8);
autoTransfer = transfer(automatedWorld, factory.GREENHOUSE_CAPSULE_WORLD_ITEM_ID, 2, factory.BUD_BACKPACK_ID, 'auto-pick-capsules');
valid(autoTransfer, 'automated slice picks capsules');
automatedWorld = autoTransfer.state;
automatedWorld = at(automatedWorld, 2, 0.65, 2);
for (const [definitionId, quantity] of [['ferraille', 2], ['capsule_graines', 1]]) {
  const itemId = automatedWorld.containers[factory.BUD_BACKPACK_ID].itemIds.find(id => automatedWorld.items[id]?.definitionId === definitionId);
  const moved = transfer(automatedWorld, itemId, quantity, factory.REPAIR_BENCH_INPUT_ID, `auto-feed-${definitionId}`);
  valid(moved, `automated slice feeds ${definitionId}`);
  automatedWorld = moved.state;
}
const autoJobId = `${factory.REPAIR_WORK_ORDER_ID}-automatic`;
const autoStart = commands.executePhysicalWorldDomainCommand(automatedWorld, {
  type: 'start-work-order', commandId: 'auto-start-repair-order', actorId: 'bud',
  workstationId: factory.REPAIR_BENCH_ID, recipeId: factory.REPAIR_RECIPE_ID, jobId: autoJobId,
  batchCount: 1, expectedWorldVersion: automatedWorld.worldVersion,
}, context);
valid(autoStart, 'automatic repair order starts');
automatedWorld = autoStart.state;
// Save/reload while the job is running; BUD leaves the area and the machine remains autonomous.
automatedWorld = JSON.parse(JSON.stringify(automatedWorld));
check(factory.isValidPhysicalWorldState(automatedWorld), 'running automated order survives the save/reload shape');
equal(automatedWorld.workOrders[autoJobId].status, 'running', 'running order remains active after reload');
automatedWorld = at(automatedWorld, -20, 0.65, -20);
let autoTick = automation.advancePhysicalWorldWithAutomation(automatedWorld, context);
equal(autoTick.completedJobIds.length, 0, 'machine does not finish before the due tick');
automatedWorld = autoTick.state;
autoTick = automation.advancePhysicalWorldWithAutomation(automatedWorld, context);
equal(autoTick.failures.length, 0, 'registered machine completes without blocked automation diagnostics');
equal(autoTick.completedJobIds[0], autoJobId, 'machine automatically completes the due work order');
automatedWorld = autoTick.state;
equal(automatedWorld.workOrders[autoJobId].status, 'completed', 'automated work order is persisted as completed');
equal(count(automatedWorld, factory.REPAIR_BENCH_OUTPUT_ID, 'kit_reparation'), 1, 'machine places the physical kit in the output buffer');
equal(automatedWorld.events.at(-1).actorId, factory.REPAIR_BENCH_AUTOMATION_ACTOR_ID, 'completion event is attributed to the workstation automation actor');
checkInvariants(automatedWorld, 'autonomous machine completion');
const missingMachineState = { ...automatedWorld, workOrders: { ...automatedWorld.workOrders, [autoJobId]: { ...automatedWorld.workOrders[autoJobId], status: 'running', dueTick: automatedWorld.worldTick } }, actors: { bud: automatedWorld.actors.bud } };
const missingMachineTick = automation.advancePhysicalWorldWithAutomation(missingMachineState, context);
equal(missingMachineTick.failures[0]?.code, 'AUTOMATION_ACTOR_MISSING', 'missing machine actor reports an explicit blocked reason');
equal(missingMachineTick.state.workOrders[autoJobId].status, 'running', 'missing machine actor does not silently complete or consume the job');

console.log(`Basse-Rive physical repair loop: ${assertions} assertions passed.`);
await rm(buildDir, { recursive: true, force: true });
