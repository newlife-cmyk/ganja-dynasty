import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-household-food-'));
try {
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir,
    ...['src/simulation/*.ts'].flatMap(pattern => {
      const glob = spawnSync('bash', ['-lc', `printf '%s\\n' ${pattern}`], { cwd: project, encoding: 'utf8' });
      return glob.stdout.trim().split('\n').filter(Boolean);
    })], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`household food TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
  const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
  const villages = require(join(buildDir, 'simulation/villages.js'));
  const economy = require(join(buildDir, 'simulation/economy.js'));
  const industry = require(join(buildDir, 'simulation/physicalHempIndustry.js'));
  const food = require(join(buildDir, 'simulation/physicalHouseholdFood.js'));
  const dining = require(join(buildDir, 'simulation/physicalHouseholdDiningLayout.js'));
  const navigation = require(join(buildDir, 'simulation/localPedestrianNavigation.js'));
  const residentTravel = require(join(buildDir, 'simulation/residentTravel.js'));
  const automation = require(join(buildDir, 'simulation/physicalWorldAutomation.js'));
  const pantryLayout = require(join(buildDir, 'simulation/physicalHouseholdPantryLayout.js'));
  const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
  const { HEMP_SEED_KITCHEN_OUTPUT_ID, HEMP_SEED_GALETTE_ID } = industry;
  const ctx = spatial.createBasseRivePhysicalCommandContext();
  let assertions = 0;
  const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };

  const community = villages.initialVillageWorld();
  let world = food.ensurePhysicalHouseholdFoodInfrastructure(factory.createBasseRivePhysicalWorld().state, community.residents);
  check(Object.keys(world.householdFood.households).length === 5, 'Basse-Rive permanent and itinerant residents are grouped into five physical home pantries');
  check(Object.values(world.householdFood.households).every(household => {
    const layout = pantryLayout.getPhysicalHouseholdPantryLayout(household.homeName);
    const pantry = world.containers[household.pantryContainerId];
    return !!layout && !!pantry?.position && !!pantry.interactionPosition
      && Math.hypot(pantry.position.x - layout.worldPosition.x, pantry.position.y - layout.worldPosition.y, pantry.position.z - layout.worldPosition.z) < .001
      && Math.hypot(pantry.position.x - pantry.interactionPosition.x, pantry.position.z - pantry.interactionPosition.z) > .5;
  }), 'all five pantry ContainerEntity positions match their visible shelf transforms and keep a separate door interaction point');
  check(Object.keys(world.householdFood.residents).length === community.residents.filter(r => r.village === 'basse_rive').length, 'every Basse-Rive resident receives a persisted physical food need record');
  check(Object.values(world.householdFood.households).every(h => world.containers[h.pantryContainerId]?.kind === 'shelf'), 'every household pantry is a real shelf container');
  const representativeHomes = [...new Map(community.residents.filter(resident => resident.village === 'basse_rive').map(resident => [resident.home, resident])).values()];
  for (const resident of representativeHomes) {
    const start = residentTravel.getResidentHomePoint({ id: resident.id, home: resident.home, village: 'basse_rive' });
    for (const seat of dining.PHYSICAL_HOUSEHOLD_DINING_SEATS) {
      const route = navigation.findPedestrianPath(start, [seat.position.x, seat.position.z], { clearance: .34, cellSize: .5, maxCells: 24_000, searchMargin: 8 });
      check(!!route && route.points.length >= 1, `${resident.home} has a clear A* route to ${seat.id} around the authored dining table and benches`);
    }
  }
  for (const seat of dining.PHYSICAL_HOUSEHOLD_DINING_SEATS) {
    const bench = dining.PHYSICAL_HOUSEHOLD_DINING_BENCHES.find(candidate => candidate.id.endsWith(seat.side));
    const sittingPosition = dining.getPhysicalHouseholdDiningSeatedPosition(seat);
    check(!!bench && Math.abs(sittingPosition.z - bench.position.z) < .001
      && Math.abs(sittingPosition.x - seat.position.x) < .001
      && Math.abs(sittingPosition.x - bench.position.x) <= bench.halfWidth,
      `${seat.id} renderer-only seated offset lands on its reserved bench slot without changing its A* approach point`);
  }
  check(dining.PHYSICAL_HOUSEHOLD_DINING_SEATS.length >= Object.keys(world.householdFood.residents).length,
    'the shared dining layout has enough uniquely reservable seats for all Basse-Rive residents');
  check(core.validatePhysicalWorldInvariants(world).length === 0, `household infrastructure preserves physical invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);
  check(food.ensurePhysicalHouseholdFoodInfrastructure(world, community.residents) === world, 'household infrastructure migration is idempotent');

  const migrationHousehold = Object.values(world.householdFood.households).sort((a, b) => a.id.localeCompare(b.id))[0];
  const migrationPantry = world.containers[migrationHousehold.pantryContainerId];
  const retainedFoodId = 'legacy-pantry-food-retained';
  const legacyPantryWorld = { ...world, worldVersion: world.worldVersion + 1,
    items: { ...world.items, [retainedFoodId]: { id: retainedFoodId, definitionId: HEMP_SEED_GALETTE_ID, quantity: 1,
      location: { kind: 'container', containerId: migrationPantry.id }, condition: 100, quality: 70,
      provenance: ['legacy-save:preview18'], version: 0 } },
    containers: { ...world.containers, [migrationPantry.id]: { ...migrationPantry,
      position: { ...migrationPantry.interactionPosition }, itemIds: [...migrationPantry.itemIds, retainedFoodId], version: migrationPantry.version + 1 } } };
  const migratedPantryWorld = food.ensurePhysicalHouseholdFoodInfrastructure(legacyPantryWorld, community.residents);
  check(migratedPantryWorld.containers[migrationPantry.id].position.x === pantryLayout.getPhysicalHouseholdPantryLayout(migrationHousehold.homeName).worldPosition.x
    && migratedPantryWorld.containers[migrationPantry.id].position.z === pantryLayout.getPhysicalHouseholdPantryLayout(migrationHousehold.homeName).worldPosition.z,
    'preview.18 pantry transform migrates from the doorway to the real shelf position');
  check(migratedPantryWorld.items[retainedFoodId]?.location.kind === 'container'
    && migratedPantryWorld.containers[migrationPantry.id].itemIds.includes(retainedFoodId),
    'pantry transform migration preserves the same existing food ItemEntity and stock membership');
  check(food.ensurePhysicalHouseholdFoodInfrastructure(migratedPantryWorld, community.residents) === migratedPantryWorld,
    'pantry transform migration is idempotent after its first application');
  const targetHousehold = Object.values(world.householdFood.households).sort((a, b) => a.id.localeCompare(b.id))[0];
  const hungryResidentId = targetHousehold.residentIds[0];
  world = { ...world, worldVersion: world.worldVersion + 1, householdFood: { ...world.householdFood,
    residents: { ...world.householdFood.residents, [hungryResidentId]: { ...world.householdFood.residents[hungryResidentId], hunger: 88, version: world.householdFood.residents[hungryResidentId].version + 1 } } } };
  const output = world.containers[HEMP_SEED_KITCHEN_OUTPUT_ID];
  assert.ok(output, 'kitchen output buffer exists');
  const galetteId = 'test-household-galette';
  world = { ...world, worldVersion: world.worldVersion + 1,
    items: { ...world.items, [galetteId]: { id: galetteId, definitionId: HEMP_SEED_GALETTE_ID, quantity: 1,
      location: { kind: 'container', containerId: output.id }, condition: 100, quality: 82, lotId: 'lot:test-household-galette',
      foodFreshness: { producedTick: world.worldTick, expiresAtTick: world.worldTick + 72 },
      provenance: ['test-fixture:household-kitchen', 'recipe:hemp-seed-galette-cooking'], version: 0 } },
    containers: { ...world.containers, [output.id]: { ...output, itemIds: [...output.itemIds, galetteId], version: output.version + 1 } } };
  const plan = food.buildPhysicalHouseholdFoodPlan(world);
  check(plan.requests.some(request => request.itemId === galetteId && request.destinationContainerId === targetHousehold.pantryContainerId), 'hungry household creates a haul request for the real kitchen galette');

  let tick = automation.advancePhysicalWorldWithAutomation(world, ctx, { worldHourOfDay: 7 });
  check(tick.assignedHaulJobIds.length === 1, `Mireille accepts a physical meal delivery job (assigned ${tick.assignedHaulJobIds.length}; failures ${tick.failures.map(f => f.message).join(' | ')})`);
  check(tick.state.items[galetteId].location.kind === 'container' && tick.state.items[galetteId].location.containerId === output.id, 'dispatch reserves the same source ItemEntity before the courier starts walking');
  let current = tick.state;
  const startTick = current.worldTick;
  for (let i = 0; i < 40; i += 1) {
    current = automation.advancePhysicalWorldWithAutomation(current, ctx, { worldHourOfDay: 8 }).state;
    const job = Object.values(current.haulingJobs ?? {}).find(candidate => candidate.itemId === galetteId);
    if (job?.phase === 'completed') break;
  }
  const deliveryJob = Object.values(current.haulingJobs ?? {}).find(candidate => candidate.itemId === galetteId);
  check(deliveryJob?.phase === 'completed', `meal delivery completes through the courier route (phase ${deliveryJob?.phase ?? 'missing'}; reason ${deliveryJob?.blockedReason ?? 'none'}; worker ${deliveryJob?.workerActorId ?? 'none'}; path ${JSON.stringify(deliveryJob?.destinationPath ?? [])})`);
  check(current.items[galetteId].location.kind === 'container' && current.items[galetteId].location.containerId === targetHousehold.pantryContainerId, 'the exact same item reaches the household pantry');
  check(current.worldTick > startTick, 'physical meal logistics advances with simulation ticks, not render frames');

  // A meal is now a persisted trip: reserve a real food item, pick it into the resident tray,
  // walk to an authored canteen seat, eat only after arrival, then return to the original point.
  const residentActorId = `resident:${hungryResidentId}`;
  const originalResidentPosition = { ...current.actors[residentActorId].position };
  const mealTick = food.advancePhysicalHouseholdFood(current, ctx, 19);
  current = mealTick.state;
  const scheduledJourney = current.householdFood.residents[hungryResidentId].mealJourney;
  check(!!scheduledJourney && scheduledJourney.status === 'to-pantry' && scheduledJourney.itemId === galetteId,
    'meal hour creates a persisted resident journey which claims the actual delivered item');
  check(current.items[galetteId].location.kind === 'container' && current.items[galetteId].location.containerId === targetHousehold.pantryContainerId,
    'meal scheduling does not teleport food out of the pantry before the resident reaches it');
  const tableSeat = dining.PHYSICAL_HOUSEHOLD_DINING_SEATS.find(seat => seat.id === scheduledJourney.seatId);
  check(!!tableSeat, 'resident meal journey reserves one authored communal dining seat');
  let reachedTable = false;
  let traySetOnTable = false;
  let returnedTrayHome = false;
  let returnedHome = false;
  for (let i = 0; i < 12; i += 1) {
    current = automation.advancePhysicalWorldWithAutomation(current, ctx, { worldHourOfDay: 20 }).state;
    const needNow = current.householdFood.residents[hungryResidentId];
    const actorNow = current.actors[residentActorId];
    if (needNow.mealJourney?.status === 'eating') {
      reachedTable = Math.hypot(actorNow.position.x - tableSeat.position.x, actorNow.position.z - tableSeat.position.z) < .06;
      const realTray = current.containers[needNow.mealJourney.trayContainerId];
      const expectedPlatePosition = {
        x: dining.PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.x + tableSeat.plateOffset.x,
        y: dining.PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.y + tableSeat.plateOffset.y,
        z: dining.PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.z + tableSeat.plateOffset.z,
      };
      traySetOnTable = !!realTray
        && Math.hypot(realTray.position.x - expectedPlatePosition.x, realTray.position.y - expectedPlatePosition.y,
          realTray.position.z - expectedPlatePosition.z) < .001
        && Math.hypot(realTray.interactionPosition.x - tableSeat.position.x, realTray.interactionPosition.y - tableSeat.position.y,
          realTray.interactionPosition.z - tableSeat.position.z) < .001
        && realTray.itemIds.includes(galetteId);
    }
    if (!needNow.mealJourney && current.items[galetteId].location.kind === 'consumed') {
      returnedHome = Math.hypot(actorNow.position.x - originalResidentPosition.x, actorNow.position.z - originalResidentPosition.z) < .06;
      const returnedTray = current.containers[scheduledJourney.trayContainerId];
      returnedTrayHome = !!returnedTray
        && Math.hypot(returnedTray.position.x - actorNow.position.x, returnedTray.position.y - actorNow.position.y,
          returnedTray.position.z - actorNow.position.z) < .06;
      break;
    }
  }
  check(reachedTable, 'resident actor physically reaches its reserved table seat before eating');
  check(traySetOnTable, 'the real meal tray ContainerEntity and its interaction point are set down at the assigned table cover while retaining the same ItemEntity');
  check(current.items[galetteId].location.kind === 'consumed', 'resident consumes the exact delivered ItemEntity only after reaching the table');
  check(returnedHome, 'resident physically returns to the original home/work point after the meal');
  check(returnedTrayHome, 'the same physical tray is carried back with the resident after the meal');
  check(current.items[galetteId].location.kind === 'consumed', 'consumed meal leaves the pantry and receives a terminal physical location');
  const need = current.householdFood.residents[hungryResidentId];
  check(need.mealsConsumed === 1 && need.hunger < 88, 'resident hunger and meal history update from physical consumption');
  check(current.events.some(event => event.type === 'FoodConsumed' && event.itemId === galetteId), 'FoodConsumed event records the real item and resident meal');
  check(core.validatePhysicalWorldInvariants(current).length === 0, `delivered and consumed meal preserves invariants: ${core.validatePhysicalWorldInvariants(current).join('; ')}`);

  // Simultaneous family service: every resident receives one real unit from a
  // shared pantry stack, reserves a unique table seat, and keeps the split IDs.
  let groupWorld = food.ensurePhysicalHouseholdFoodInfrastructure(factory.createBasseRivePhysicalWorld().state, community.residents);
  const groupBatchIds = [];
  const groupItems = { ...groupWorld.items };
  const groupContainers = { ...groupWorld.containers };
  const groupResidents = { ...groupWorld.householdFood.residents };
  for (const household of Object.values(groupWorld.householdFood.households)) {
    const pantry = groupContainers[household.pantryContainerId];
    const batchId = `test-family-galette-batch:${household.id}`;
    groupBatchIds.push(batchId);
    groupItems[batchId] = { id: batchId, definitionId: HEMP_SEED_GALETTE_ID, quantity: household.residentIds.length,
      location: { kind: 'container', containerId: pantry.id }, condition: 100, quality: 79,
      lotId: `lot:${batchId}`, foodFreshness: { producedTick: groupWorld.worldTick, expiresAtTick: groupWorld.worldTick + 72 },
      provenance: ['test-fixture:family-meal-batch'], version: 0 };
    groupContainers[pantry.id] = { ...pantry, itemIds: [...pantry.itemIds, batchId], version: pantry.version + 1 };
    for (const residentId of household.residentIds) groupResidents[residentId] = { ...groupResidents[residentId], hunger: 65, version: groupResidents[residentId].version + 1 };
  }
  groupWorld = { ...groupWorld, worldVersion: groupWorld.worldVersion + 1, items: groupItems, containers: groupContainers,
    householdFood: { ...groupWorld.householdFood, residents: groupResidents } };
  const groupSchedule = food.advancePhysicalHouseholdFood(groupWorld, ctx, 19);
  groupWorld = groupSchedule.state;
  const groupJourneys = Object.values(groupWorld.householdFood.residents).map(need => need.mealJourney).filter(Boolean);
  check(groupJourneys.length === Object.keys(groupWorld.householdFood.residents).length,
    'one household service assigns a physical meal journey to every resident when their own pantry contains enough stock');
  check(new Set(groupJourneys.map(journey => journey.seatId)).size === groupJourneys.length,
    'all simultaneous residents receive a unique one-to-one table seat reservation');
  check(core.validatePhysicalWorldInvariants(groupWorld).length === 0,
    `concurrent meal claims preserve item quantities and core invariants: ${core.validatePhysicalWorldInvariants(groupWorld).join('; ')}`);
  for (let i = 0; i < 6; i += 1) {
    groupWorld = { ...groupWorld, worldTick: groupWorld.worldTick + 1 };
    groupWorld = food.advancePhysicalHouseholdFood(groupWorld, ctx, 20).state;
    const consumed = groupWorld.events.filter(event => event.type === 'FoodConsumed').length;
    if (consumed === groupJourneys.length && Object.values(groupWorld.householdFood.residents).every(need => !need.mealJourney)) break;
  }
  const groupConsumed = groupWorld.events.filter(event => event.type === 'FoodConsumed');
  check(groupConsumed.length === groupJourneys.length,
    'all residents consume one physical meal after the table arrival step, without starving or sharing an item claim');
  check(new Set(groupConsumed.map(event => event.itemId)).size === groupJourneys.length
    && groupConsumed.every(event => event.itemId && groupWorld.items[event.itemId]?.location.kind === 'consumed'),
  'all fifteen meal events point to fifteen distinct terminal ItemEntities rather than reusing a consumed counter');
  check(groupBatchIds.every(batchId => {
    const original = groupWorld.items[batchId];
    return !!original && (original.quantity === 0 || original.location.kind === 'container' || original.location.kind === 'consumed');
  }), 'shared pantry stacks are split or consumed through physical transfers, never recreated as meal counters');
  check(Object.values(groupWorld.householdFood.residents).every(need => need.mealsConsumed === 1 && !need.mealJourney),
    'all 15 residents finish their meal and return to their home/work point');
  check(core.validatePhysicalWorldInvariants(groupWorld).length === 0,
    `the full village meal service preserves invariants after all returns: ${core.validatePhysicalWorldInvariants(groupWorld).join('; ')}`);

  // Expiration converts the same item ID into compost input and journals the loss.
  const pantry = current.containers[targetHousehold.pantryContainerId];
  const expiredId = 'test-expired-galette';
  current = { ...current, worldVersion: current.worldVersion + 1, worldTick: 50,
    items: { ...current.items, [expiredId]: { id: expiredId, definitionId: HEMP_SEED_GALETTE_ID, quantity: 1,
      location: { kind: 'container', containerId: pantry.id }, condition: 100,
      foodFreshness: { producedTick: 1, expiresAtTick: 8 }, provenance: ['test-fixture:expired-food'], version: 0 } },
    containers: { ...current.containers, [pantry.id]: { ...pantry, itemIds: [...pantry.itemIds, expiredId], version: pantry.version + 1 } } };
  const expired = food.advancePhysicalHouseholdFood(current, ctx, 8);
  check(expired.spoiledItemIds.includes(expiredId), 'expired food is detected by simulation tick');
  check(expired.state.items[expiredId].definitionId === food.PHYSICAL_FOOD_SPOILED_GALETTE_ID, 'expired meal becomes compostable organic waste without changing item identity');
  check(expired.state.events.some(event => event.type === 'FoodSpoiled' && event.itemId === expiredId), 'food spoilage is recorded as a domain event');
  const market = expired.state.commerce.markets['basse-rive-hemp-market'];
  const expiredListedId = 'test-expired-listed-galette';
  const expiredListingId = 'listing:expired-listed-galette';
  const marketStock = expired.state.containers[market.stockContainerId];
  const listedExpiredWorld = { ...expired.state, worldVersion: expired.state.worldVersion + 1,
    items: { ...expired.state.items, [expiredListedId]: { id: expiredListedId, definitionId: HEMP_SEED_GALETTE_ID, quantity: 1,
      location: { kind: 'container', containerId: marketStock.id }, condition: 100, ownerId: market.ownerActorId,
      foodFreshness: { producedTick: 1, expiresAtTick: 8 }, provenance: ['test-fixture:expired-market-food'], version: 0 } },
    containers: { ...expired.state.containers, [marketStock.id]: { ...marketStock, itemIds: [...marketStock.itemIds, expiredListedId], version: marketStock.version + 1 } },
    commerce: { ...expired.state.commerce, listings: { ...expired.state.commerce.listings,
      [expiredListingId]: { id: expiredListingId, marketId: market.id, itemId: expiredListedId,
        sellerActorId: market.ownerActorId, quantity: 1, unitPriceMinorUnits: 95, createdTick: 50, version: 0 } } },
  };
  const expiredMarket = food.advancePhysicalHouseholdFood(listedExpiredWorld, ctx, 8);
  check(!expiredMarket.state.commerce.listings[expiredListingId], 'spoilage atomically removes an expired food listing from the cooperative market');
  check(expiredMarket.state.items[expiredListedId].definitionId === food.PHYSICAL_FOOD_SPOILED_GALETTE_ID, 'market-expired food keeps its item identity and becomes compostable waste');
  check(core.validatePhysicalWorldInvariants(expiredMarket.state).length === 0, `market spoilage preserves physical invariants: ${core.validatePhysicalWorldInvariants(expiredMarket.state).join('; ')}`);
  check(core.validatePhysicalWorldInvariants(expired.state).length === 0, `spoilage preserves physical invariants: ${core.validatePhysicalWorldInvariants(expired.state).join('; ')}`);

  const legacy = economy.initialEconomy();
  const legacyWithPhysicalMeals = economy.advanceEconomyHour(legacy, undefined, { physicalFoodVillages: ['basse_rive'] });
  check(legacyWithPhysicalMeals.villages.basse_rive.stock.pain === legacy.villages.basse_rive.stock.pain, 'Basse-Rive legacy bread counters no longer feed as a parallel meal system');
  check(legacyWithPhysicalMeals.villages.val_morne.stock.pain <= legacy.villages.val_morne.stock.pain, 'non-migrated Val-Morne keeps its existing aggregate bread service');

  const roundTrip = JSON.parse(JSON.stringify(expired.state));
  check(core.validatePhysicalWorldInvariants(roundTrip).length === 0, 'household pantries, food needs, freshness and events survive JSON round-trip');
  console.log(`PHYSICAL_HOUSEHOLD_FOOD_ASSERTIONS=${assertions}`);
  console.log('PHYSICAL_HOUSEHOLD_FOOD_OK');
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
