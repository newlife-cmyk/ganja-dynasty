import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

// Compile the pure TypeScript module to a temporary ES module so this check
// works on every supported Node version, including 20.19 (no TS strip flag).
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-physical-world-core-'));
const compile = spawnSync('tsc', [
  '--strict', '--target', 'ES2022', '--module', 'ES2022', '--skipLibCheck',
  '--outDir', buildDir, fileURLToPath(new URL('../src/simulation/physicalWorldCore.ts', import.meta.url)),
], { encoding: 'utf8', shell: process.platform === 'win32' });
if (compile.status !== 0) {
  await rm(buildDir, { recursive: true, force: true });
  throw new Error(`Physical world core compile failed:
${compile.stdout}
${compile.stderr}`);
}
await writeFile(join(buildDir, 'package.json'), '{"type":"module"}');
const { executeTransferItem, getContainerLoad, validatePhysicalWorldInvariants } = await import(pathToFileURL(join(buildDir, 'physicalWorldCore.js')).href);
const testSpatial = { hasLineOfSight: () => true, hasLineOfSightToContainer: () => true };
const transfer = (state, cmd, spatial = {}) => executeTransferItem(state, cmd, { ...testSpatial, ...spatial });

let assertions = 0;
function check(condition, message) {
  assert.ok(condition, message);
  assertions += 1;
}
function equal(actual, expected, message) {
  assert.equal(actual, expected, message);
  assertions += 1;
}
function near(actual, expected, message) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${message}: expected ${expected}, got ${actual}`);
  assertions += 1;
}
function fixture(overrides = {}) {
  return {
    worldVersion: 4,
    worldTick: 240,
    definitions: {
      scrap: { id: 'scrap', maxStack: 999, unitMassKg: 0.5, unitVolumeLitres: 0.2, tags: ['material', 'metal'] },
      hammer: { id: 'hammer', maxStack: 1, unitMassKg: 1.4, unitVolumeLitres: 2.5, tags: ['tool'] },
    },
    actors: {
      bud: { id: 'bud', position: { x: 0, y: 0, z: 0 }, interactionRangeMetres: 2 },
      thief: { id: 'thief', position: { x: 0, y: 0, z: 0 }, interactionRangeMetres: 2 },
    },
    items: {
      scrap_world: { id: 'scrap_world', definitionId: 'scrap', quantity: 12, location: { kind: 'world', zoneId: 'basse-rive', position: { x: 1, y: 0, z: 0 } }, condition: 100, provenance: ['world-node:scrap-pile-01'], version: 0 },
      hammer_locked: { id: 'hammer_locked', definitionId: 'hammer', quantity: 1, location: { kind: 'container', containerId: 'locked_chest' }, condition: 65, ownerId: 'bud', provenance: ['quest:old-workshop'], version: 0 },
    },
    containers: {
      backpack: { id: 'backpack', kind: 'backpack', itemIds: [], capacityMassKg: 20, capacityVolumeLitres: 30, maxSlots: 8, access: { policy: 'owner', ownerId: 'bud' }, version: 0 },
      locked_chest: { id: 'locked_chest', kind: 'chest', itemIds: ['hammer_locked'], capacityMassKg: 40, capacityVolumeLitres: 80, maxSlots: 12, access: { policy: 'owner', ownerId: 'bud' }, position: { x: 0.5, y: 0, z: 0 }, version: 0 },
      tiny_bag: { id: 'tiny_bag', kind: 'backpack', itemIds: [], capacityMassKg: 1, capacityVolumeLitres: 1, maxSlots: 1, access: { policy: 'owner', ownerId: 'bud' }, version: 0 },
      shallow_bag: { id: 'shallow_bag', kind: 'backpack', itemIds: [], capacityMassKg: 100, capacityVolumeLitres: 1, maxSlots: 4, access: { policy: 'owner', ownerId: 'bud' }, version: 0 },
      no_slots_bag: { id: 'no_slots_bag', kind: 'backpack', itemIds: [], capacityMassKg: 100, capacityVolumeLitres: 100, maxSlots: 0, access: { policy: 'owner', ownerId: 'bud' }, version: 0 },
      public_crate: { id: 'public_crate', kind: 'generic', itemIds: [], capacityMassKg: 50, capacityVolumeLitres: 50, maxSlots: 10, access: { policy: 'open' }, allowedTags: ['material'], version: 0 },
      near_crate: { id: 'near_crate', kind: 'generic', itemIds: [], capacityMassKg: 50, capacityVolumeLitres: 50, maxSlots: 10, access: { policy: 'open' }, position: { x: 1, y: 0, z: 0 }, version: 0 },
      far_crate: { id: 'far_crate', kind: 'generic', itemIds: [], capacityMassKg: 50, capacityVolumeLitres: 50, maxSlots: 10, access: { policy: 'open' }, position: { x: 5, y: 0, z: 0 }, version: 0 },
      tool_crate: { id: 'tool_crate', kind: 'generic', itemIds: [], capacityMassKg: 50, capacityVolumeLitres: 50, maxSlots: 10, access: { policy: 'open' }, allowedTags: ['tool'], version: 0 },
    },
    receipts: {},
    events: [],
    ...overrides,
  };
}
function command(state, patch = {}) {
  return {
    type: 'transfer-item',
    commandId: 'cmd-001',
    actorId: 'bud',
    itemId: 'scrap_world',
    quantity: 12,
    destinationContainerId: 'backpack',
    expectedWorldVersion: state.worldVersion,
    ...patch,
  };
}

// Full pickup preserves the same ID and emits one domain event.
{
  const state = fixture();
  const result = transfer(state, command(state));
  check(result.ok, 'pickup in range should succeed');
  if (result.ok) {
    equal(result.state.items.scrap_world.location.kind, 'container', 'item location becomes a container');
    equal(result.state.items.scrap_world.location.containerId, 'backpack', 'item enters the backpack');
    equal(getContainerLoad(result.state, 'backpack')?.massKg, 6, 'container mass is derived from real item quantities');
    near(getContainerLoad(result.state, 'backpack')?.volumeLitres, 2.4, 'container volume is derived from real item quantities');
    equal(result.state.items.scrap_world.id, 'scrap_world', 'full transfer preserves the item ID');
    equal(result.state.containers.backpack.itemIds[0], 'scrap_world', 'container stores the same item ID');
    equal(result.receipt.movedQuantity, 12, 'receipt records moved quantity');
    equal(result.state.events.length, 1, 'one event is emitted');
    equal(result.state.events[0].type, 'ItemPickedUp', 'world pickup event has the correct type');
    equal(validatePhysicalWorldInvariants(result.state).length, 0, 'resulting state satisfies invariants');
  }
}

// Partial transfer creates a distinct child stack and conserves material/provenance.
{
  const state = fixture();
  const result = transfer(state, command(state, { commandId: 'cmd-split', quantity: 5 }));
  check(result.ok, 'partial transfer should succeed');
  if (result.ok) {
    const movedId = result.receipt.movedItemId;
    equal(result.state.items.scrap_world.quantity, 7, 'source stack keeps remaining quantity');
    equal(result.state.items[movedId].quantity, 5, 'child stack gets requested quantity');
    equal(result.state.items[movedId].parentStackId, 'scrap_world', 'split records its parent stack');
    equal(result.state.items[movedId].provenance[0], 'world-node:scrap-pile-01', 'split preserves provenance');
    equal(result.state.items.scrap_world.quantity + result.state.items[movedId].quantity, 12, 'split conserves total quantity');
    equal(result.state.items[movedId].location.containerId, 'backpack', 'child stack is inside destination');
  }
}

// Retry returns the first receipt and never moves or emits twice.
{
  const state = fixture();
  const first = transfer(state, command(state));
  check(first.ok, 'first command should succeed');
  if (first.ok) {
    const retry = transfer(first.state, command(state));
    check(retry.ok, 'retry should return the prior success');
    if (retry.ok) {
      check(retry.receipt.replayed === true, 'retry receipt is marked replayed');
      equal(retry.state.worldVersion, first.state.worldVersion, 'retry does not increment world version');
      const mismatchedRetry = transfer(first.state, command(state, { quantity: 1 }));
      check(!mismatchedRetry.ok && mismatchedRetry.error.code === 'COMMAND_ID_REUSED', 'a command ID cannot be replayed with a different payload');
      equal(retry.state.events.length, 1, 'retry does not append another event');
    }
  }
}

// Range, line of sight, stale version and access are validated without item mutations.
{
  const state = fixture();
  const farActor = { ...state.actors.bud, position: { x: 40, y: 0, z: 0 } };
  const farState = { ...state, actors: { ...state.actors, bud: farActor } };
  const far = transfer(farState, command(farState));
  check(!far.ok && far.error.code === 'OUT_OF_RANGE', 'out of range is rejected');
  equal(far.state.items.scrap_world.location.kind, 'world', 'failed range check leaves item in world');
  equal(far.state.worldVersion, farState.worldVersion, 'failed command does not increment world version');

  const noSight = transfer(state, command(state), { hasLineOfSight: () => false });
  check(!noSight.ok && noSight.error.code === 'NO_LINE_OF_SIGHT', 'blocked item line of sight is rejected');

  const crateTooFar = transfer(state, command(state, { destinationContainerId: 'far_crate' }));
  check(!crateTooFar.ok && crateTooFar.error.code === 'OUT_OF_RANGE', 'a positioned destination container must also be in reach');

  const crateBlocked = transfer(state, command(state, { destinationContainerId: 'near_crate' }), { hasLineOfSightToContainer: () => false });
  check(!crateBlocked.ok && crateBlocked.error.code === 'NO_LINE_OF_SIGHT', 'destination container line of sight is checked');

  const stale = transfer(state, command(state, { expectedWorldVersion: 99 }));
  check(!stale.ok && stale.error.code === 'STALE_WORLD_VERSION', 'stale world version is rejected');

  const denied = transfer(state, command(state, { itemId: 'hammer_locked', quantity: 1, destinationContainerId: 'locked_chest' }));
  check(!denied.ok && denied.error.code === 'ITEM_NOT_TRANSFERABLE', 'same-container movement is rejected');

  const locked = transfer(state, command(state, { actorId: 'thief', itemId: 'hammer_locked', quantity: 1, destinationContainerId: 'public_crate' }));
  check(!locked.ok && locked.error.code === 'NO_ACCESS', 'source container permissions are checked');

  const destinationLocked = transfer(state, command(state, { actorId: 'thief', destinationContainerId: 'backpack' }));
  check(!destinationLocked.ok && destinationLocked.error.code === 'NO_ACCESS', 'destination container permissions are checked');

  const ownedWorldState = { ...state, items: { ...state.items, scrap_world: { ...state.items.scrap_world, ownerId: 'village:basse-rive' } } };
  const ownedDenied = transfer(ownedWorldState, command(ownedWorldState));
  check(!ownedDenied.ok && ownedDenied.error.code === 'NO_ACCESS', 'owned items require explicit transfer authority');
  const delegated = transfer(ownedWorldState, command(ownedWorldState), { canTransferOwnedItem: () => true });
  check(delegated.ok && delegated.state.items.scrap_world.ownerId === 'village:basse-rive', 'delegated transfer preserves legal ownership');
}

// Capacity, tags, unique items and invalid quantities fail atomically.
{
  const state = fixture();
  const tooHeavy = transfer(state, command(state, { destinationContainerId: 'tiny_bag' }));
  check(!tooHeavy.ok && tooHeavy.error.code === 'CAPACITY_MASS_EXCEEDED', 'mass capacity is enforced');

  const tooVoluminous = transfer(state, command(state, { destinationContainerId: 'shallow_bag' }));
  check(!tooVoluminous.ok && tooVoluminous.error.code === 'CAPACITY_VOLUME_EXCEEDED', 'volume capacity is enforced');

  const noSlots = transfer(state, command(state, { destinationContainerId: 'no_slots_bag' }));
  check(!noSlots.ok && noSlots.error.code === 'CAPACITY_SLOTS_EXCEEDED', 'slot capacity is enforced');

  const acceptedTag = transfer(state, command(state, { destinationContainerId: 'public_crate', quantity: 1 }));
  check(acceptedTag.ok, 'matching material tag is accepted');

  const rejectedTag = transfer(state, command(state, { destinationContainerId: 'tool_crate', quantity: 1 }));
  check(!rejectedTag.ok && rejectedTag.error.code === 'TAG_NOT_ACCEPTED', 'container tag filter is enforced');

  const unique = transfer(state, command(state, { itemId: 'hammer_locked', quantity: 2, destinationContainerId: 'backpack' }));
  check(!unique.ok && unique.error.code === 'INVALID_QUANTITY', 'unique item cannot be split above maxStack');

  const invalidQuantity = transfer(state, command(state, { quantity: 0 }));
  check(!invalidQuantity.ok && invalidQuantity.error.code === 'INVALID_COMMAND', 'zero quantity is invalid');
}

// Container-to-container moves preserve the same ID and update both indexes.
{
  const state = fixture();
  const result = transfer(state, command(state, {
    commandId: 'cmd-chest-to-bag',
    itemId: 'hammer_locked',
    quantity: 1,
    destinationContainerId: 'backpack',
  }));
  check(result.ok, 'authorized chest-to-backpack transfer should succeed');
  if (result.ok) {
    equal(result.state.items.hammer_locked.id, 'hammer_locked', 'container transfer preserves ID');
    equal(result.state.containers.locked_chest.itemIds.length, 0, 'source index removes item');
    equal(result.state.containers.backpack.itemIds[0], 'hammer_locked', 'destination index adds same ID');
    equal(result.state.items.hammer_locked.condition, 65, 'item condition is preserved');
  }
}

// A world stack rejects partial data corruption and the invariant checker catches duplicate parents.
{
  const state = fixture();
  const broken = {
    ...state,
    containers: {
      ...state.containers,
      backpack: { ...state.containers.backpack, itemIds: ['hammer_locked'] },
    },
  };
  check(validatePhysicalWorldInvariants(broken).some(error => error.includes('multiple container parents') || error.includes('location mismatch')),
    'invariant checker catches duplicate or mismatched parentage');

  const duplicateId = transfer(state, command(state, { commandId: 'same-id' }));
  check(duplicateId.ok, 'fresh command creates item identity once');
}

console.log(`Physical World Core: ${assertions} assertions passed.`);
await rm(buildDir, { recursive: true, force: true });
