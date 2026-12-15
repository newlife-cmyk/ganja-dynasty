import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-courier-store-flow-'));
const stubPath = join(buildDir, 'zustand-stub.d.ts');
await writeFile(stubPath, `
declare module 'zustand' {
  export type SetState<T> = (partial: Partial<T> | T | ((state: T) => Partial<T> | T), replace?: boolean) => void;
  export type GetState<T> = () => T;
  export function create<T>(initializer: (set: SetState<T>, get: GetState<T>) => T): {
    (selector?: (state: T) => unknown): unknown;
    getState(): T;
    setState(partial: Partial<T> | T | ((state: T) => Partial<T> | T), replace?: boolean): void;
    subscribe(listener: (state: T, previous: T) => void): () => void;
  };
}
`);
const compile = spawnSync('tsc', [
  '--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node',
  '--skipLibCheck', '--lib', 'ES2022,DOM', '--outDir', buildDir, stubPath,
  fileURLToPath(new URL('../src/core/store.ts', import.meta.url)),
  fileURLToPath(new URL('../src/systems/save/saveGame.ts', import.meta.url)),
], { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' });
if (compile.status !== 0) {
  await rm(buildDir, { recursive: true, force: true });
  throw new Error(`Store/save strict compile failed:\n${compile.stdout}\n${compile.stderr}`);
}
await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
const zustandPath = join(buildDir, 'node_modules', 'zustand');
await mkdir(zustandPath, { recursive: true });
await writeFile(join(zustandPath, 'index.js'), `
exports.create = function (initializer) {
  let state;
  const listeners = new Set();
  const get = () => state;
  const set = (partial, replace = false) => {
    const previous = state;
    const patch = typeof partial === 'function' ? partial(state) : partial;
    state = replace ? patch : { ...state, ...patch };
    for (const listener of listeners) listener(state, previous);
  };
  const hook = () => state;
  hook.getState = get;
  hook.setState = set;
  hook.subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
  state = initializer(set, get);
  return hook;
};
`);
const require = createRequire(import.meta.url);
const { useGameStore } = require(join(buildDir, 'core', 'store.js'));
const factory = require(join(buildDir, 'simulation', 'physicalWorldFactory.js'));
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }
function count(state, containerId, definitionId) {
  return (state.physicalWorld.containers[containerId]?.itemIds ?? []).reduce((total, id) => {
    const item = state.physicalWorld.items[id];
    return total + (item?.definitionId === definitionId && item.location.kind === 'container'
      && item.location.containerId === containerId ? item.quantity : 0);
  }, 0);
}

try {
  let state = useGameStore.getState();
  check(state.collectGreenhouseCapsule([2.8, 0.65, -3.8]), 'BUD physically collects the Serre 7 capsule');
  state = useGameStore.getState();
  equal(count(state, factory.BUD_BACKPACK_ID, 'capsule_graines'), 2, 'the real seed stack is in BUD backpack');

  state.startQuest('district_relay');
  state = useGameStore.getState();
  equal(state.quests.district_relay, 'active', 'Nora activates the relay quest');
  equal(state.physicalWorld.haulingJobs[factory.BASSE_RIVE_SCRAP_HAUL_JOB_ID].phase, 'to-source', 'quest dispatch creates Mireille physical courier job');
  const resident = state.economy.community.residents.find(value => value.id === factory.BASSE_RIVE_COURIER_RESIDENT_ID);
  check(resident?.workforceState === 'hauling', 'Mireille workforce board reflects the active delivery');

  for (let tick = 0; tick < 8 && useGameStore.getState().physicalWorld.haulingJobs[factory.BASSE_RIVE_SCRAP_HAUL_JOB_ID].phase !== 'completed'; tick += 1) {
    useGameStore.getState().advanceWorldHour();
  }
  state = useGameStore.getState();
  equal(state.physicalWorld.haulingJobs[factory.BASSE_RIVE_SCRAP_HAUL_JOB_ID].phase, 'completed', 'world-hour simulation makes Mireille complete the delivery without player control');
  equal(count(state, factory.REPAIR_BENCH_INPUT_ID, 'ferraille'), 2, 'same physical scrap stack is delivered to the repair bench');
  equal(state.physicalWorld.items[factory.SCRAP_WORLD_ITEM_ID].location.containerId, factory.REPAIR_BENCH_INPUT_ID, 'courier never teleports scrap into abstract village stock');
  const courierCart = state.physicalWorld.containers[state.physicalWorld.haulingJobs[factory.BASSE_RIVE_SCRAP_HAUL_JOB_ID].workerContainerId];
  const courierActor = state.physicalWorld.actors[state.physicalWorld.haulingJobs[factory.BASSE_RIVE_SCRAP_HAUL_JOB_ID].workerActorId];
  equal(courierCart.kind, 'cart', 'the world-hour courier uses Mireille’s physical cart');
  equal(Math.hypot(courierCart.interactionPosition.x - courierActor.position.x, courierCart.interactionPosition.y - courierActor.position.y,
    courierCart.interactionPosition.z - courierActor.position.z), 0, 'the cart interaction point follows the courier');
  const cartTrailDistance = Math.hypot(courierCart.position.x - courierActor.position.x, courierCart.position.z - courierActor.position.z);
  check(Math.abs(cartTrailDistance - 0.85) < 0.02, 'the physical cart trails 0.85 metres behind its carrier');

  check(state.craftRepairKit([2, 0.65, 2]), 'BUD can start the bench recipe with courier scrap and player-delivered seed');
  state = useGameStore.getState();
  const runningOrder = Object.values(state.physicalWorld.workOrders).find(order => order.workstationId === factory.REPAIR_BENCH_ID && order.status === 'running');
  check(!!runningOrder, 'real bench work order is running');
  equal(count(state, factory.REPAIR_BENCH_INPUT_ID, 'ferraille'), 2, 'courier scrap is still physically reserved as input');
  equal(count(state, factory.BUD_BACKPACK_ID, 'capsule_graines'), 1, 'only one of the two physical seed capsules was used');
  equal(count(state, factory.REPAIR_BENCH_INPUT_ID, 'capsule_graines'), 1, 'BUD physically delivered one seed capsule');

  useGameStore.getState().advanceWorldHour();
  state = useGameStore.getState();
  equal(state.physicalWorld.workOrders[runningOrder.id].status, 'running', 'the workbench cannot finish before its due tick');
  useGameStore.getState().advanceWorldHour();
  state = useGameStore.getState();
  equal(state.physicalWorld.workOrders[runningOrder.id].status, 'completed', 'workbench auto-completes on its due world tick');
  equal(count(state, factory.REPAIR_BENCH_OUTPUT_ID, 'kit_reparation'), 1, 'the finished kit physically exists on the output tray');

  check(useGameStore.getState().craftRepairKit([2, 0.65, 2]), 'BUD collects the actual kit from the tray');
  state = useGameStore.getState();
  const kitId = state.physicalWorld.containers[factory.BUD_BACKPACK_ID].itemIds.find(id => state.physicalWorld.items[id]?.definitionId === 'kit_reparation');
  check(!!kitId, 'the same finished component is in BUD backpack');
  check(useGameStore.getState().repairRelay([9, 0.65, 0]), 'BUD installs the actual kit into the relay socket');
  state = useGameStore.getState();
  equal(state.physicalWorld.installSockets[factory.REPAIR_RELAY_SOCKET_ID].installedItemId, kitId, 'relay socket references the exact kit item identity');
  equal(state.quests.district_relay, 'complete', 'relay quest completes only after physical installation');
  equal(state.physicalWorld.items[kitId].location.kind, 'installed', 'installed kit is no longer in any inventory');

  const { isValidPhysicalWorldState } = factory;
  check(isValidPhysicalWorldState(JSON.parse(JSON.stringify(state.physicalWorld))), 'full gameplay chain survives physical-world JSON serialization');
  console.log(`Physical courier store flow: ${assertions} assertions passed.`);
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
