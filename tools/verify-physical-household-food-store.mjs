import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-physical-household-food-store-'));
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
try {
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--lib', 'ES2022,DOM', '--outDir', buildDir, stubPath,
    fileURLToPath(new URL('../src/core/store.ts', import.meta.url)),
    fileURLToPath(new URL('../src/systems/save/saveGame.ts', import.meta.url)),
  ], { cwd: root, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`Store/save strict compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const zustandPath = join(buildDir, 'node_modules', 'zustand');
  await mkdir(zustandPath, { recursive: true });
  await writeFile(join(zustandPath, 'index.js'), `
exports.create = function (initializer) {
  let state; const listeners = new Set();
  const get = () => state;
  const set = (partial, replace = false) => { const previous = state; const patch = typeof partial === 'function' ? partial(state) : partial; state = replace ? patch : { ...state, ...patch }; for (const listener of listeners) listener(state, previous); };
  const hook = () => state; hook.getState = get; hook.setState = set; hook.subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
  state = initializer(set, get); return hook;
};
`);
  const require = createRequire(import.meta.url);
  const { useGameStore } = require(join(buildDir, 'core', 'store.js'));
  const factory = require(join(buildDir, 'simulation', 'physicalWorldFactory.js'));
  const industry = require(join(buildDir, 'simulation', 'physicalHempIndustry.js'));
  const core = require(join(buildDir, 'simulation', 'physicalWorldCore.js'));
  let assertions = 0;
  const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };

  let state = useGameStore.getState();
  const foodService = state.physicalWorld.householdFood;
  check(!!foodService && Object.keys(foodService.households).length === 5, 'store initializes five physically-backed Basse-Rive household pantries');
  check(Object.keys(foodService.residents).length === state.economy.community.residents.filter(r => r.village === 'basse_rive').length, 'store registers every Basse-Rive resident, including hosted itinerants');
  check(core.validatePhysicalWorldInvariants(state.physicalWorld).length === 0, 'initial store household world passes physical invariants');

  const household = Object.values(foodService.households).find(value => value.residentIds.length > 0);
  const residentId = household.residentIds[0];
  const pantry = state.physicalWorld.containers[household.pantryContainerId];
  const approach = pantry.interactionPosition ?? pantry.position;
  assert.ok(approach, 'each household pantry exposes a physical interaction point');
  equal(useGameStore.getState().openPhysicalHouseholdPantry('not-a-household-pantry', [approach.x, approach.y, approach.z]), false,
    'the UI command cannot open an arbitrary non-household container');
  equal(useGameStore.getState().openPhysicalHouseholdPantry(pantry.id, [approach.x + 9, approach.y, approach.z]), false,
    'the pantry inspection command enforces physical interaction range');
  equal(useGameStore.getState().openPhysicalHouseholdPantry(pantry.id, [approach.x, approach.y, approach.z]), true,
    'BUD can open the physical pantry when standing at its authored interaction point');
  equal(useGameStore.getState().activePhysicalPantryId, pantry.id, 'the opened UI panel points to the real pantry ContainerEntity');
  equal(useGameStore.getState().physicalWorld.containers[pantry.id].itemIds.length, pantry.itemIds.length,
    'opening and inspecting the pantry never creates or removes food');
  const openingHouseholdBalance = useGameStore.getState().physicalWorld.commerce.walletsMinorUnits[household.walletAccountId];
  check(Number.isSafeInteger(openingHouseholdBalance) && openingHouseholdBalance === 800, 'each household has a shared integer-minor-unit purse funded at world initialization');
  const activeTripWorld = { ...useGameStore.getState().physicalWorld, worldVersion: useGameStore.getState().physicalWorld.worldVersion + 1, householdFood: { ...useGameStore.getState().physicalWorld.householdFood, households: { ...useGameStore.getState().physicalWorld.householdFood.households, [household.id]: { ...useGameStore.getState().physicalWorld.householdFood.households[household.id], shoppingTrip: { status: 'to-market', residentId, listingId: 'test-active-trip', trayContainerId: `resident-meal-tray:${residentId}`, quantity: 1, path: [approach], pathIndex: 0, returnPath: [approach], startedTick: useGameStore.getState().physicalWorld.worldTick } } } } };
  useGameStore.setState({ physicalWorld: activeTripWorld });
  equal(useGameStore.getState().setHouseholdShoppingMode(pantry.id, 'cooperative-ration'), false, 'the provisioning mode cannot change during an active market trip');
  const noTripHouseholdWorld = { ...useGameStore.getState().physicalWorld, worldVersion: useGameStore.getState().physicalWorld.worldVersion + 1, householdFood: { ...useGameStore.getState().physicalWorld.householdFood, households: { ...useGameStore.getState().physicalWorld.householdFood.households, [household.id]: { ...useGameStore.getState().physicalWorld.householdFood.households[household.id], shoppingTrip: undefined } } } };
  useGameStore.setState({ physicalWorld: noTripHouseholdWorld });
  equal(useGameStore.getState().setHouseholdShoppingMode(pantry.id, 'cooperative-ration'), true, 'BUD can switch an idle household to cooperative ration mode');
  equal(useGameStore.getState().physicalWorld.householdFood.households[household.id].shoppingMode, 'cooperative-ration', 'the household provisioning mode is persisted in the physical world');
  equal(useGameStore.getState().setHouseholdShoppingMode(pantry.id, 'paid-market'), true, 'BUD can restore autonomous paid-market purchases');
  equal(useGameStore.getState().physicalWorld.commerce.walletsMinorUnits[household.walletAccountId], openingHouseholdBalance, 'switching the mode never changes or refills the household balance');
  useGameStore.getState().closePhysicalHouseholdPantry();
  equal(useGameStore.getState().activePhysicalPantryId, null, 'closing the pantry panel clears the active container');
  const greenDistrictSource = await readFile(fileURLToPath(new URL('../src/world/GreenDistrict.tsx', import.meta.url)), 'utf8');
  const pantryLayoutSource = await readFile(fileURLToPath(new URL('../src/simulation/physicalHouseholdPantryLayout.ts', import.meta.url)), 'utf8');
  const hudSource = await readFile(fileURLToPath(new URL('../src/ui/HUD.tsx', import.meta.url)), 'utf8');
  const avatarSource = await readFile(fileURLToPath(new URL('../src/entities/npcs/VillagerAvatar.tsx', import.meta.url)), 'utf8');
  check(greenDistrictSource.includes('function PhysicalHouseholdPantries') && greenDistrictSource.includes('entityId: item.id, containerId: pantry.id'),
    'the visible pantry shelf projects real ItemEntity and ContainerEntity IDs');
  check(Object.values(foodService.households).every(home => pantryLayoutSource.includes(`'${home.homeName}'`)),
    'all five persisted household names resolve to a real Basse-Rive cottage through the shared layout authority');
  check(greenDistrictSource.includes('getPhysicalHouseholdPantryLayout(household.homeName)'),
    'the renderer uses the same authoritative pantry layout as physical container initialization');
  check(greenDistrictSource.includes('<RigidBody type="fixed" colliders={false}') && greenDistrictSource.includes('<CuboidCollider args={[.60 * scale, .72 * scale, .27 * scale]}'),
    'the pantry furniture has a fixed physical collider, not only a decorative mesh');
  check(greenDistrictSource.includes("affordances: ['inspect', 'open']") && greenDistrictSource.includes('openPhysicalHouseholdPantry(nearbyPantry.container.id'),
    'the in-world pantry has an inspect/open affordance wired to the store command');
  check(hudSource.includes('activePantryItems.map') && hudSource.includes('item.lotId??item.id'),
    'the pantry dialog displays actual stock lots from its active physical container');
  check(hudSource.includes('activeHouseholdWallet/100') && hudSource.includes('setHouseholdShoppingMode') && hudSource.includes('disabled={!!activePantryHousehold.shoppingTrip}'), 'the pantry HUD exposes the current household purse and disables mode changes while a physical market trip is active');
  check(greenDistrictSource.includes('function CooperativeDiningTable') && greenDistrictSource.includes('PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION'),
    'the dining hall table is a visible 3D prop sourced from the same shared layout as navigation and physics');
  check(greenDistrictSource.includes('mealJourney.status') && greenDistrictSource.includes('mealActor.position'),
    'NPC render projection follows the authoritative physical resident actor during meal travel');
  check(avatarSource.includes('eating?: MutableRefObject<boolean>') && avatarSource.includes('eatingNow ?'),
    'villager rig adds a procedural eating pose rather than an instant meal counter animation');
  state = useGameStore.getState();
  const galetteId = 'store-household:galette';
  const need = state.physicalWorld.householdFood.residents[residentId];
  const residents = { ...state.physicalWorld.householdFood.residents,
    [residentId]: { ...need, hunger: 70, version: need.version + 1 } };
  const item = { id: galetteId, definitionId: industry.HEMP_SEED_GALETTE_ID, quantity: 1,
    location: { kind: 'container', containerId: pantry.id }, condition: 100, quality: 82,
    lotId: 'store-household:galette-lot', foodFreshness: { producedTick: state.physicalWorld.worldTick, expiresAtTick: state.physicalWorld.worldTick + 48 },
    provenance: ['test-fixture:prepared-meal'], version: 0 };
  const physicalWorld = { ...state.physicalWorld, worldVersion: state.physicalWorld.worldVersion + 1,
    items: { ...state.physicalWorld.items, [galetteId]: item },
    containers: { ...state.physicalWorld.containers, [pantry.id]: { ...pantry, itemIds: [...pantry.itemIds, galetteId], version: pantry.version + 1 } },
    householdFood: { ...state.physicalWorld.householdFood, residents }, };
  const otherResident = state.economy.community.residents.find(r => r.village === 'basse_rive' && r.id !== residentId);
  const otherResidentMeals = otherResident?.meals ?? 0;
  useGameStore.setState({ physicalWorld, economy: { ...state.economy, hour: 6 } });
  useGameStore.getState().advanceWorldHour();
  state = useGameStore.getState();
  equal(state.economy.hour, 7, 'world-hour advances to the scheduled breakfast service');
  check(state.physicalWorld.householdFood.residents[residentId].mealJourney?.status === 'to-pantry',
    'scheduled NPC breakfast starts a persisted physical trip instead of consuming in place');
  check(state.physicalWorld.items[galetteId].location.kind === 'container'
    && state.physicalWorld.items[galetteId].location.containerId === pantry.id,
    'food remains in the pantry until the resident reaches the pickup point');
  let storeMealTravelHours = 0;
  while (state.physicalWorld.items[galetteId].location.kind !== 'consumed' && storeMealTravelHours < 12) {
    useGameStore.getState().advanceWorldHour();
    state = useGameStore.getState();
    storeMealTravelHours += 1;
  }
  check(state.physicalWorld.items[galetteId].location.kind === 'consumed',
    'the NPC carries the same galette to the communal table and consumes it only after its route completes');
  const afterNeed = state.physicalWorld.householdFood.residents[residentId];
  equal(afterNeed.mealsConsumed, need.mealsConsumed + 1, 'physical meal increments persisted resident meal count');
  check(afterNeed.hunger < 100, 'resident hunger is reduced from nutrition after the actual meal event');
  equal(state.economy.community.residents.find(r => r.id === residentId).needs.hunger, afterNeed.hunger, 'store projects physical hunger to the community resident record');
  equal(state.economy.community.residents.find(r => r.id === otherResident.id).meals, otherResidentMeals, 'other residents are not magically fed from the old village bread counter');
  check(!state.economy.community.events.some(event => event.text.includes('Basse-Rive : repas partagé')), 'Basse-Rive legacy meal service is skipped while physical pantry service is active');
  check(state.physicalWorld.events.some(event => event.type === 'FoodConsumed' && event.itemId === galetteId), 'store persists FoodConsumed event in the same physical world');
  check(core.validatePhysicalWorldInvariants(state.physicalWorld).length === 0, `scheduled store consumption preserves world invariants: ${core.validatePhysicalWorldInvariants(state.physicalWorld).join('; ')}`);
  check(factory.isValidPhysicalWorldState(JSON.parse(JSON.stringify(state.physicalWorld))), 'store household state survives JSON save boundary validation');
  console.log(`PHYSICAL_HOUSEHOLD_FOOD_STORE_ASSERTIONS=${assertions}`);
  console.log('PHYSICAL_HOUSEHOLD_FOOD_STORE_OK');
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
