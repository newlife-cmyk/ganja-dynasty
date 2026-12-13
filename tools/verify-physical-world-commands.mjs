import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const buildDir = await mkdtemp(join(tmpdir(), 'ganja-physical-world-commands-'));
const sources = [
  fileURLToPath(new URL('../src/simulation/physicalWorldCore.ts', import.meta.url)),
  fileURLToPath(new URL('../src/simulation/physicalWorldCommands.ts', import.meta.url)),
];
const compile = spawnSync('tsc', [
  '--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node',
  '--skipLibCheck', '--outDir', buildDir, ...sources,
], { encoding: 'utf8', shell: process.platform === 'win32' });
if (compile.status !== 0) {
  await rm(buildDir, { recursive: true, force: true });
  throw new Error(`Physical world commands compile failed:\n${compile.stdout}\n${compile.stderr}`);
}
await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
const require = createRequire(import.meta.url);
const core = require(join(buildDir, 'physicalWorldCore.js'));
const commands = require(join(buildDir, 'physicalWorldCommands.js'));

let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }
function valid(result, message) { if (!result.ok) throw new Error(`${message}: ${result.error.code} ${result.error.message}`); assertions += 1; return result; }
function rejected(result, code, message) {
  check(!result.ok, message);
  if (!result.ok) equal(result.error.code, code, `${message} code`);
}

const spatial = {
  hasLineOfSight: () => true,
  hasLineOfSightToContainer: () => true,
  hasLineOfSightToPosition: () => true,
  hasLineOfSightToSocket: () => true,
  hasLineOfSightToWorkstation: () => true,
  canPlaceItem: () => true,
};
function fixture(patch = {}) {
  const state = {
    worldVersion: 1,
    worldTick: 50,
    definitions: {
      scrap: { id: 'scrap', maxStack: 99, unitMassKg: 0.5, unitVolumeLitres: 0.2, tags: ['material', 'metal'] },
      seed: { id: 'seed', maxStack: 99, unitMassKg: 0.2, unitVolumeLitres: 0.1, tags: ['ingredient', 'seed'] },
      repair_kit: { id: 'repair_kit', maxStack: 1, unitMassKg: 1.2, unitVolumeLitres: 0.5, tags: ['repair-component'] },
      hammer: { id: 'hammer', maxStack: 1, unitMassKg: 1, unitVolumeLitres: 1, tags: ['tool', 'hammer'] },
    },
    actors: {
      bud: { id: 'bud', position: { x: 0, y: 0, z: 0 }, interactionRangeMetres: 3 },
      worker: { id: 'worker', position: { x: 0, y: 0, z: 0 }, interactionRangeMetres: 3 },
    },
    items: {
      scrap_input: { id: 'scrap_input', definitionId: 'scrap', quantity: 6, location: { kind: 'container', containerId: 'bench_input' }, condition: 100, ownerId: 'bud', provenance: ['world-node:scrap-yard'], version: 0 },
      seed_input: { id: 'seed_input', definitionId: 'seed', quantity: 2, location: { kind: 'container', containerId: 'bench_input' }, condition: 100, ownerId: 'bud', provenance: ['quest:greenhouse'], version: 0 },
      hammer: { id: 'hammer', definitionId: 'hammer', quantity: 1, location: { kind: 'container', containerId: 'toolbox' }, condition: 50, ownerId: 'bud', provenance: ['starter-kit'], version: 0 },
      drop_scrap: { id: 'drop_scrap', definitionId: 'scrap', quantity: 8, location: { kind: 'container', containerId: 'backpack' }, condition: 100, ownerId: 'bud', provenance: ['resource:salvage'], version: 0 },
      install_kit: { id: 'install_kit', definitionId: 'repair_kit', quantity: 1, location: { kind: 'container', containerId: 'backpack' }, condition: 100, ownerId: 'bud', provenance: ['quest:repair-relay'], version: 0 },
    },
    containers: {
      backpack: { id: 'backpack', kind: 'backpack', itemIds: ['drop_scrap', 'install_kit'], capacityMassKg: 50, capacityVolumeLitres: 50, maxSlots: 20, access: { policy: 'owner', ownerId: 'bud' }, version: 0 },
      bench_input: { id: 'bench_input', kind: 'workbench-input', itemIds: ['scrap_input', 'seed_input'], capacityMassKg: 50, capacityVolumeLitres: 50, maxSlots: 20, access: { policy: 'owner', ownerId: 'bud' }, version: 0 },
      bench_output: { id: 'bench_output', kind: 'workbench-output', itemIds: [], capacityMassKg: 50, capacityVolumeLitres: 50, maxSlots: 20, access: { policy: 'owner', ownerId: 'bud' }, version: 0 },
      toolbox: { id: 'toolbox', kind: 'chest', itemIds: ['hammer'], capacityMassKg: 50, capacityVolumeLitres: 50, maxSlots: 20, access: { policy: 'owner', ownerId: 'bud' }, version: 0 },
    },
    installSockets: {
      relay_power: { id: 'relay_power', targetEntityId: 'relay', slotId: 'power', position: { x: 1, y: 0, z: 0 }, requiredTags: ['repair-component'], access: { policy: 'owner', ownerId: 'bud' }, version: 0 },
    },
    workstations: {
      repair_bench: { id: 'repair_bench', tags: ['repair'], position: { x: 0, y: 0, z: 1 }, inputContainerId: 'bench_input', outputContainerId: 'bench_output', toolContainerId: 'toolbox', access: { policy: 'owner', ownerId: 'bud' }, active: true, condition: 100, version: 0 },
    },
    recipes: {
      repair_kit: { id: 'repair_kit', stationTags: ['repair'], inputs: [{ definitionId: 'scrap', quantity: 2 }, { definitionId: 'seed', quantity: 1 }], outputs: [{ definitionId: 'repair_kit', quantity: 1 }], requiredToolTags: ['hammer'], toolWearPerBatch: 10, durationTicks: 10, massBalance: { mode: 'conserved' } },
    },
    receipts: {},
    events: [],
    workOrders: {
      'repair-job-01': { id: 'repair-job-01', status: 'running', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', batchCount: 1, startedTick: 40, dueTick: 50, inputReservationIds: [], toolReservationIds: [], outputContainerId: 'bench_output', reservedOutputMassKg: 1.2, reservedOutputVolumeLitres: .5, reservedOutputSlots: 1, version: 0 },
      'repair-job-02': { id: 'repair-job-02', status: 'running', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', batchCount: 1, startedTick: 41, dueTick: 51, inputReservationIds: [], toolReservationIds: [], outputContainerId: 'bench_output', reservedOutputMassKg: 1.2, reservedOutputVolumeLitres: .5, reservedOutputSlots: 1, version: 0 },
      'repair-job-reserved': { id: 'repair-job-reserved', status: 'running', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', batchCount: 1, startedTick: 40, dueTick: 50, inputReservationIds: [], toolReservationIds: [], outputContainerId: 'bench_output', reservedOutputMassKg: 1.2, reservedOutputVolumeLitres: .5, reservedOutputSlots: 1, version: 0 },
    },
  };
  const merged = { ...state, ...patch };
  // Test fixtures automatically attach any explicit job reservation to the matching work order.
  const workOrders = { ...merged.workOrders };
  for (const reservation of Object.values(merged.reservations ?? {})) {
    if (!reservation.jobId || !workOrders[reservation.jobId]) continue;
    const job = workOrders[reservation.jobId];
    const key = reservation.purpose.includes(':tool') ? 'toolReservationIds' : 'inputReservationIds';
    if (!job[key].includes(reservation.id)) workOrders[reservation.jobId] = { ...job, [key]: [...job[key], reservation.id] };
  }
  return { ...merged, workOrders };
}
// Preview.34 extends transfer fingerprints only for builder-specific commands.
// Old saves must still replay receipts written by the pre-builder fingerprint shape.
{
  const state = fixture();
  const command = {
    type: 'transfer-item', commandId: 'legacy-transfer-replay', actorId: 'bud',
    itemId: 'drop_scrap', quantity: 1, destinationContainerId: 'bench_input',
    expectedWorldVersion: state.worldVersion,
  };
  const legacyFingerprint = JSON.stringify([
    command.type, command.actorId, command.itemId, command.quantity, command.destinationContainerId,
    command.expectedWorldVersion, null, null,
  ]);
  const priorReceipt = {
    commandId: command.commandId, success: true, eventIds: ['event:legacy-transfer-replay'],
    resultingWorldVersion: state.worldVersion + 1, commandFingerprint: legacyFingerprint,
    movedItemId: command.itemId, movedQuantity: command.quantity,
  };
  const savedWithPriorReceipt = { ...state, receipts: { [command.commandId]: priorReceipt } };
  const replay = core.executeTransferItem(savedWithPriorReceipt, command, spatial);
  check(replay.ok && replay.receipt.replayed === true,
    'ordinary transfer command replay remains compatible with receipt fingerprints saved before preview.34');
}

function run(state, command, overrides = {}) {
  return commands.executePhysicalWorldDomainCommand(state, command, { canCommitWorkOrder: () => true, ...spatial, ...overrides });
}

// Drop: full ID transfer, partial split, position authority and idempotent retry.
{
  const state = fixture();
  const cmd = { type: 'drop-item', commandId: 'drop-part', actorId: 'bud', itemId: 'drop_scrap', sourceContainerId: 'backpack', quantity: 3, zoneId: 'basse-rive', position: { x: 1, y: 0, z: 0 }, expectedWorldVersion: 1 };
  const result = valid(run(state, cmd), 'partial drop succeeds');
  const droppedId = result.receipt.movedItemId;
  equal(result.state.items.drop_scrap.quantity, 5, 'source stack retains remainder');
  equal(result.state.items[droppedId].quantity, 3, 'dropped child has requested quantity');
  equal(result.state.items[droppedId].location.kind, 'world', 'dropped child becomes a world entity');
  equal(result.state.items[droppedId].location.zoneId, 'basse-rive', 'drop stores target region');
  equal(result.state.items[droppedId].parentStackId, 'drop_scrap', 'drop split links to parent stack');
  equal(result.state.containers.backpack.itemIds.includes('drop_scrap'), true, 'source remains indexed');
  const retry = run(result.state, cmd);
  valid(retry, 'drop retry returns receipt');
  equal(retry.receipt.replayed, true, 'drop retry is idempotent');
  equal(retry.state.events.length, 1, 'drop retry emits no duplicate event');
  rejected(run(result.state, { ...cmd, position: { x: 2, y: 0, z: 0 } }), 'COMMAND_ID_REUSED', 'same command ID cannot be replayed with another target');
  rejected(run(state, { ...cmd, commandId: 'drop-stale', expectedWorldVersion: 0 }), 'STALE_WORLD_VERSION', 'stale world snapshot cannot commit a drop');
  rejected(run(state, { ...cmd, commandId: 'drop-blocked', position: { x: 1, y: 0, z: 0 } }, { canPlaceItem: () => false }), 'ITEM_NOT_TRANSFERABLE', 'invalid ground placement is rejected');
  rejected(run(state, { ...cmd, commandId: 'drop-no-los' }, { hasLineOfSightToPosition: () => false }), 'NO_LINE_OF_SIGHT', 'blocked drop placement is rejected');
}

// Consume: material is removed from its real container and recorded as consumed.
{
  const state = fixture();
  const result = valid(run(state, { type: 'consume-item', commandId: 'consume-seed', actorId: 'bud', itemId: 'seed_input', sourceContainerId: 'bench_input', quantity: 1, reason: 'meal:porridge', expectedWorldVersion: 1 }), 'partial consumption succeeds');
  equal(result.state.items.seed_input.quantity, 1, 'unconsumed seed remains in source stack');
  const consumed = result.state.items[result.receipt.movedItemId];
  equal(consumed.location.kind, 'consumed', 'consumed portion has terminal state');
  equal(consumed.location.reason, 'meal:porridge', 'consumption reason is recorded');
  equal(consumed.parentStackId, 'seed_input', 'consumed split retains parent identity');
  equal(result.state.events[0].type, 'ItemConsumed', 'consumption emits a domain event');
  rejected(run(state, { type: 'consume-item', commandId: 'consume-bad', actorId: 'bud', itemId: 'seed_input', sourceContainerId: 'backpack', quantity: 1, reason: 'test', expectedWorldVersion: 1 }), 'WORLD_INVARIANT_FAILED', 'wrong source container is rejected');
}

// Reservations: quantities are locked but remain physically in the container.
{
  const state = fixture();
  const reserveCmd = { type: 'reserve-item', commandId: 'reserve-scrap', actorId: 'bud', itemId: 'scrap_input', sourceContainerId: 'bench_input', reservationId: 'job-42-scrap', quantity: 4, purpose: 'repair job', jobId: 'job-42', expectedWorldVersion: 1 };
  const reserved = valid(run(state, reserveCmd), 'item reservation succeeds');
  equal(reserved.state.items.scrap_input.location.containerId, 'bench_input', 'reserved item stays physically in source');
  equal(core.getReservedItemQuantity(reserved.state, 'scrap_input'), 4, 'reserved quantity is locked');
  equal(reserved.state.events[0].type, 'ItemReserved', 'reservation emits event');
  rejected(run(reserved.state, { ...reserveCmd, commandId: 'reserve-too-much', reservationId: 'job-43-scrap', quantity: 3, expectedWorldVersion: reserved.state.worldVersion }), 'ITEM_RESERVED', 'overlapping reservation is rejected');
  rejected(run(reserved.state, { type: 'release-item-reservation', commandId: 'release-other', actorId: 'worker', reservationId: 'job-42-scrap', expectedWorldVersion: reserved.state.worldVersion }), 'NO_ACCESS', 'another worker cannot release reservation without delegation');
  const released = valid(run(reserved.state, { type: 'release-item-reservation', commandId: 'release-owner', actorId: 'bud', reservationId: 'job-42-scrap', expectedWorldVersion: reserved.state.worldVersion }), 'owner can release reservation');
  equal(core.getReservedItemQuantity(released.state, 'scrap_input'), 0, 'released quantity becomes available');
  equal(released.state.events.at(-1).type, 'ItemReservationReleased', 'release emits event');
}

// Recipe: real inputs, tools, wear, capacity, mass balance and provenance.
{
  const state = fixture();
  const command = { type: 'complete-recipe', commandId: 'craft-repair-kit', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', jobId: 'repair-job-01', batchCount: 1, expectedWorldVersion: 1 };
  const crafted = valid(run(state, command), 'recipe completes at an eligible workstation');
  const inputConsumed = Object.values(crafted.state.items).filter(item => item.location.kind === 'consumed' && item.location.reason === 'recipe:repair_kit');
  equal(inputConsumed.reduce((sum, item) => sum + item.quantity, 0), 3, 'recipe consumes exact declared units');
  equal(crafted.state.items.scrap_input.quantity, 4, 'partial scrap remainder stays in input buffer');
  equal(crafted.state.items.seed_input.quantity, 1, 'partial seed remainder stays in input buffer');
  const outputId = crafted.state.containers.bench_output.itemIds[0];
  equal(crafted.state.items[outputId].definitionId, 'repair_kit', 'recipe creates declared output definition');
  equal(crafted.state.items[outputId].provenance.some(value => value.startsWith('input:')), true, 'output records consumed input provenance');
  equal(crafted.state.items.hammer.condition, 40, 'recipe consumes tool durability');
  equal(crafted.state.events[0].type, 'RecipeCompleted', 'recipe emits completion event');
  const retry = run(crafted.state, command);
  valid(retry, 'recipe retry returns first receipt');
  equal(retry.receipt.replayed, true, 'recipe retry is idempotent');
  equal(retry.state.containers.bench_output.itemIds.length, 1, 'recipe retry creates no duplicate output');
  rejected(run(state, { ...command, commandId: 'craft-no-los' }, { hasLineOfSightToWorkstation: () => false }), 'NO_LINE_OF_SIGHT', 'blocked workstation cannot be used');
  const positionedToolbox = { ...state, containers: { ...state.containers, toolbox: { ...state.containers.toolbox, position: { x: 1, y: 0, z: 0 } } } };
  rejected(run(positionedToolbox, { ...command, commandId: 'craft-tool-no-los' }, { hasLineOfSightToContainer: () => false }), 'NO_LINE_OF_SIGHT', 'blocked tool container is reported as occluded, not out of range');
  const missingToolState = { ...state, containers: { ...state.containers, toolbox: { ...state.containers.toolbox, itemIds: [] } }, items: { scrap_input: state.items.scrap_input, seed_input: state.items.seed_input, drop_scrap: state.items.drop_scrap, install_kit: state.items.install_kit } };
  rejected(run(missingToolState, { ...command, commandId: 'craft-no-tool' }), 'MISSING_TOOL', 'missing physical tool blocks recipe');
  const noCapacity = { ...state, containers: { ...state.containers, bench_output: { ...state.containers.bench_output, maxSlots: 0 } } };
  rejected(run(noCapacity, { ...command, commandId: 'craft-no-capacity' }), 'OUTPUT_CAPACITY_EXCEEDED', 'full output buffer blocks recipe atomically');
  equal(state.items.scrap_input.quantity, 6, 'failed recipe leaves input unchanged');
  // Use a different physical output mass to force a real unexplained imbalance.
  const wrongOutputMass = { ...state, definitions: { ...state.definitions, repair_kit: { ...state.definitions.repair_kit, unitMassKg: 2 } } };
  rejected(run(wrongOutputMass, { ...command, commandId: 'craft-bad-balance' }), 'MASS_BALANCE_FAILED', 'unexplained material imbalance blocks recipe');
  const invalidStackRule = { ...state, definitions: { ...state.definitions, repair_kit: { ...state.definitions.repair_kit, maxStack: 0 } } };
  rejected(run(invalidStackRule, { ...command, commandId: 'craft-invalid-output-stack' }), 'INVALID_COMMAND', 'invalid output stack definition is rejected before planning stacks');
}

// A work order consumes its own reservations while preserving other jobs' locks.
{
  const state = fixture({ reservations: {
    own: { id: 'own', itemId: 'scrap_input', quantity: 3, actorId: 'bud', purpose: 'repair', createdTick: 10, jobId: 'repair-job-reserved' },
    other: { id: 'other', itemId: 'scrap_input', quantity: 2, actorId: 'worker', purpose: 'other order', createdTick: 11, jobId: 'other-job' },
  } });
  const command = { type: 'complete-recipe', commandId: 'craft-reserved-repair', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', jobId: 'repair-job-reserved', batchCount: 1, expectedWorldVersion: 1 };
  const crafted = valid(run(state, command), 'recipe can consume its own job reservation');
  equal(crafted.state.reservations.own, undefined, 'unused remainder of own job reservation is released on completion');
  equal(crafted.state.reservations.other.quantity, 2, 'other job reservation remains untouched');
  equal(crafted.state.items.scrap_input.quantity, 4, 'reserved recipe consumes real quantity from the input stack');
  const blockedState = fixture({ reservations: {
    other: { id: 'other', itemId: 'scrap_input', quantity: 5, actorId: 'worker', purpose: 'other order', createdTick: 11, jobId: 'other-job' },
  } });
  rejected(run(blockedState, { ...command, commandId: 'craft-other-reserved' }), 'MISSING_INPUTS', 'recipe cannot steal another job reservation');
  equal(blockedState.items.scrap_input.quantity, 6, 'failed reserved allocation leaves item quantity unchanged');
}

// The transaction gateway cannot bypass the persisted work-order duration gate.
{
  const state = fixture();
  const command = { type: 'complete-recipe', commandId: 'craft-too-early', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', jobId: 'repair-job-02', batchCount: 1, expectedWorldVersion: 1 };
  rejected(run(state, command, { canCommitWorkOrder: () => false }), 'WORK_ORDER_NOT_READY', 'recipe cannot complete before its work order is ready');
  equal(state.items.scrap_input.quantity, 6, 'premature completion leaves all physical inputs untouched');
}

// Installation: the same unique component leaves the backpack and occupies a world socket.
{
  const state = fixture();
  const command = { type: 'install-item', commandId: 'install-relay-kit', actorId: 'bud', itemId: 'install_kit', sourceContainerId: 'backpack', socketId: 'relay_power', expectedWorldVersion: 1 };
  const installed = valid(run(state, command), 'valid component installs into world socket');
  equal(installed.state.items.install_kit.location.kind, 'installed', 'same item becomes installed');
  equal(installed.state.installSockets.relay_power.installedItemId, 'install_kit', 'socket references same item ID');
  equal(installed.state.containers.backpack.itemIds.includes('install_kit'), false, 'installed item leaves backpack');
  equal(installed.state.events[0].type, 'ItemInstalled', 'installation emits event');
  rejected(run(installed.state, { ...command, commandId: 'install-again', expectedWorldVersion: installed.state.worldVersion }), 'SOCKET_OCCUPIED', 'occupied socket rejects another component');
  rejected(run(state, { ...command, commandId: 'install-no-los' }, { hasLineOfSightToSocket: () => false }), 'NO_LINE_OF_SIGHT', 'blocked socket cannot be installed');
  const wrongComponent = { ...state, definitions: { ...state.definitions, repair_kit: { ...state.definitions.repair_kit, tags: ['food'] } } };
  rejected(run(wrongComponent, { ...command, commandId: 'install-wrong-tag' }), 'TAG_NOT_ACCEPTED', 'socket rejects incompatible component tags');
}

// Work orders reserve ingredients, tools and output room before their timer starts.
{
  const state = fixture();
  const command = { type: 'start-work-order', commandId: 'start-job-01', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', jobId: 'job-01', batchCount: 1, expectedWorldVersion: 1 };
  const started = valid(run(state, command), 'work order starts with complete reservations');
  const job = started.state.workOrders['job-01'];
  equal(job.status, 'running', 'new job is persisted as running');
  equal(job.dueTick, 60, 'job due tick comes from recipe duration');
  equal(job.inputReservationIds.length, 2, 'all recipe input stacks are reserved');
  equal(job.toolReservationIds.length, 1, 'required physical tool is reserved');
  equal(job.reservedOutputSlots, 1, 'output buffer capacity is reserved before production');
  equal(core.getReservedItemQuantity(started.state, 'scrap_input'), 2, 'input stock is locked for this job');
  equal(core.validatePhysicalWorldInvariants(started.state).length, 0, 'started order preserves all physical-world invariants');
  rejected(run(started.state, { type: 'reserve-item', commandId: 'steal-job-scrap', actorId: 'bud', itemId: 'scrap_input', sourceContainerId: 'bench_input', reservationId: 'other-job-scrap', quantity: 5, purpose: 'steal', jobId: 'other-job', expectedWorldVersion: started.state.worldVersion }), 'ITEM_RESERVED', 'other jobs cannot reserve ingredients already assigned');
  const reservedInput = job.inputReservationIds[0];
  const moveReserved = core.executeTransferItem(started.state, {
    type: 'transfer-item', commandId: 'move-reserved-job-input', actorId: 'bud', itemId: 'scrap_input', quantity: 1,
    destinationContainerId: 'backpack', reservationId: reservedInput, expectedWorldVersion: started.state.worldVersion,
  }, spatial);
  rejected(moveReserved, 'ITEM_RESERVED', 'reservation token cannot move an item locked by an active work order');
  rejected(run(started.state, { type: 'drop-item', commandId: 'drop-reserved-input', actorId: 'bud', itemId: 'scrap_input', sourceContainerId: 'bench_input', quantity: 1, reservationId: reservedInput, zoneId: 'basse-rive', position: { x: 1, y: 0, z: 0 }, expectedWorldVersion: started.state.worldVersion }), 'ITEM_RESERVED', 'drop command cannot remove an active job input');
  rejected(run(started.state, { type: 'release-item-reservation', commandId: 'release-job-input', actorId: 'bud', reservationId: reservedInput, expectedWorldVersion: started.state.worldVersion }), 'ITEM_RESERVED', 'generic release cannot dismantle a running work order reservation');
  rejected(run(started.state, { type: 'reserve-item', commandId: 'add-manual-job-lock', actorId: 'bud', itemId: 'seed_input', sourceContainerId: 'bench_input', reservationId: 'extra-job-seed', quantity: 1, purpose: 'extra', jobId: 'job-01', expectedWorldVersion: started.state.worldVersion }), 'ITEM_RESERVED', 'generic reserve command cannot alter a running work order lock set');
  rejected(run(started.state, { ...command, commandId: 'duplicate-job-command', jobId: 'job-01', expectedWorldVersion: started.state.worldVersion }), 'WORK_ORDER_ID_CONFLICT', 'work order ID cannot be claimed twice');

  const notReadyState = core.advancePhysicalWorldTick(started.state, 9);
  const tooEarly = run(notReadyState, { type: 'complete-recipe', commandId: 'finish-too-early', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', jobId: 'job-01', batchCount: 1, expectedWorldVersion: notReadyState.worldVersion });
  rejected(tooEarly, 'WORK_ORDER_NOT_READY', 'job cannot complete before duration expires');
  equal(notReadyState.items.scrap_input.quantity, 6, 'early completion does not consume any input');

  const readyState = core.advancePhysicalWorldTick(started.state, 10);
  const finished = valid(run(readyState, { type: 'complete-recipe', commandId: 'finish-job-01', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', jobId: 'job-01', batchCount: 1, expectedWorldVersion: readyState.worldVersion }), 'ready work order completes');
  equal(finished.state.workOrders['job-01'].status, 'completed', 'job becomes completed after output commit');
  equal(finished.state.workOrders['job-01'].reservedOutputSlots, 0, 'completion releases reserved output capacity');
  equal(Object.keys(finished.state.reservations).length, 0, 'completion releases input and tool reservations');
  equal(finished.state.containers.bench_output.itemIds.length, 1, 'completed job places physical output in output buffer');
  equal(finished.state.items.hammer.condition, 40, 'reserved physical tool takes its declared wear');
}

// Ingredients cannot double as a single physical tool in the same order.
{
  const base = fixture({ workOrders: {} });
  const state = {
    ...base,
    containers: {
      ...base.containers,
      bench_input: { ...base.containers.bench_input, itemIds: ['hammer'], maxSlots: 20 },
      toolbox: { ...base.containers.toolbox, itemIds: [] },
    },
    items: { ...base.items, hammer: { ...base.items.hammer, location: { kind: 'container', containerId: 'bench_input' } } },
    workstations: { ...base.workstations, repair_bench: { ...base.workstations.repair_bench, toolContainerId: 'bench_input' } },
    recipes: { ...base.recipes, repair_kit: { ...base.recipes.repair_kit, inputs: [{ definitionId: 'hammer', quantity: 1 }], massBalance: undefined } },
  };
  const result = run(state, { type: 'start-work-order', commandId: 'reserve-one-item-as-input-and-tool', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', jobId: 'overlap-job', batchCount: 1, expectedWorldVersion: state.worldVersion });
  rejected(result, 'MISSING_TOOL', 'a single physical object cannot be both consumed input and reserved tool');
  equal(state.items.hammer.location.kind, 'container', 'failed overlap reservation leaves tool in its physical buffer');
}

// Batch size changes reserved quantities, physical output and the due tick.
{
  const state = fixture({ workOrders: {} });
  const started = valid(run(state, { type: 'start-work-order', commandId: 'start-double-batch', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', jobId: 'double-batch', batchCount: 2, expectedWorldVersion: state.worldVersion }), 'two-batch order starts');
  equal(started.state.workOrders['double-batch'].dueTick, state.worldTick + 20, 'work duration scales by batch count');
  equal(core.getReservedItemQuantity(started.state, 'scrap_input'), 4, 'two batches reserve four scrap units');
  const early = run(core.advancePhysicalWorldTick(started.state, 19), { type: 'complete-recipe', commandId: 'finish-double-early', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', jobId: 'double-batch', batchCount: 2, expectedWorldVersion: started.state.worldVersion + 1 });
  rejected(early, 'WORK_ORDER_NOT_READY', 'double batch cannot finish one tick early');
  const finished = valid(run(core.advancePhysicalWorldTick(started.state, 20), { type: 'complete-recipe', commandId: 'finish-double-ready', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', jobId: 'double-batch', batchCount: 2, expectedWorldVersion: started.state.worldVersion + 1 }), 'double batch completes when ready');
  equal(finished.state.containers.bench_output.itemIds.length, 2, 'double batch creates two physical output stacks');
  equal(finished.state.items.hammer.condition, 30, 'tool wear scales with batch count');
}

// A real transfer cannot occupy capacity promised to a running work order.
{
  const base = fixture({ workOrders: {} });
  const state = { ...base, containers: { ...base.containers, bench_output: { ...base.containers.bench_output, maxSlots: 1 } } };
  const started = valid(run(state, { type: 'start-work-order', commandId: 'reserve-output-slot', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', jobId: 'output-slot-job', batchCount: 1, expectedWorldVersion: state.worldVersion }), 'work order reserves its one output slot');
  const stealSlot = core.executeTransferItem(started.state, {
    type: 'transfer-item', commandId: 'steal-output-slot', actorId: 'bud', itemId: 'drop_scrap', quantity: 1,
    destinationContainerId: 'bench_output', expectedWorldVersion: started.state.worldVersion,
  }, spatial);
  rejected(stealSlot, 'CAPACITY_SLOTS_EXCEEDED', 'manual transfer cannot consume output slot promised to a production');
}

// Cancellation releases job locks without destroying or moving the physical stock.
{
  const started = valid(run(fixture(), { type: 'start-work-order', commandId: 'start-cancel-job', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', jobId: 'cancel-job', batchCount: 1, expectedWorldVersion: 1 }), 'cancel test job starts');
  const stranger = run(started.state, { type: 'cancel-work-order', commandId: 'stranger-cancel', actorId: 'worker', jobId: 'cancel-job', expectedWorldVersion: started.state.worldVersion });
  rejected(stranger, 'NO_ACCESS', 'unassigned worker cannot cancel another actor work order');
  const cancelled = valid(run(started.state, { type: 'cancel-work-order', commandId: 'owner-cancel', actorId: 'bud', jobId: 'cancel-job', expectedWorldVersion: started.state.worldVersion }), 'job owner cancels work order');
  equal(cancelled.state.workOrders['cancel-job'].status, 'cancelled', 'cancelled state persists');
  equal(Object.keys(cancelled.state.reservations).length, 0, 'cancel releases every material and tool lock');
  equal(cancelled.state.items.scrap_input.quantity, 6, 'cancellation does not consume material');
  equal(cancelled.state.containers.bench_input.itemIds.includes('scrap_input'), true, 'material remains in its real input buffer');
  equal(cancelled.state.workOrders['cancel-job'].reservedOutputSlots, 0, 'cancellation releases promised output slots');
  const closedCancel = run(cancelled.state, { type: 'cancel-work-order', commandId: 'cancel-again', actorId: 'bud', jobId: 'cancel-job', expectedWorldVersion: cancelled.state.worldVersion });
  rejected(closedCancel, 'WORK_ORDER_CLOSED', 'closed work order cannot be cancelled twice with a new command');
}

// Output capacity is reserved at start; a blocked queue cannot consume the ingredients.
{
  const state = fixture({ containers: { ...fixture().containers, bench_output: { ...fixture().containers.bench_output, maxSlots: 0 } } });
  const result = run(state, { type: 'start-work-order', commandId: 'start-no-output-space', actorId: 'bud', workstationId: 'repair_bench', recipeId: 'repair_kit', jobId: 'blocked-output-job', batchCount: 1, expectedWorldVersion: 1 });
  rejected(result, 'OUTPUT_CAPACITY_EXCEEDED', 'full output buffer refuses job before reserving inputs');
  equal(Object.keys(state.reservations ?? {}).length, 0, 'failed job start leaves reservations unchanged');
  equal(state.items.scrap_input.quantity, 6, 'failed job start leaves ingredients unchanged');
}

// Dispatcher rejects unknown operations without mutating state.
{
  const state = fixture();
  const unknown = run(state, { type: 'unknown-command', commandId: 'unknown', actorId: 'bud', expectedWorldVersion: 1 });
  check(!unknown.ok || unknown.error?.code === 'INVALID_COMMAND', 'unknown command is not silently accepted');
  equal(state.worldVersion, 1, 'unknown command leaves world version unchanged');
}

console.log(`Physical World Commands: ${assertions} assertions passed.`);
await rm(buildDir, { recursive: true, force: true });
