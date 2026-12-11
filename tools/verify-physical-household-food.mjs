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
  for (let i = 0; i < 28; i += 1) {
    current = automation.advancePhysicalWorldWithAutomation(current, ctx, { worldHourOfDay: 8 }).state;
    const job = Object.values(current.haulingJobs ?? {}).find(candidate => candidate.itemId === galetteId);
    if (job?.phase === 'completed') break;
  }
  const deliveryJob = Object.values(current.haulingJobs ?? {}).find(candidate => candidate.itemId === galetteId);
  check(deliveryJob?.phase === 'completed', `meal delivery completes through the courier route (phase ${deliveryJob?.phase ?? 'missing'}; reason ${deliveryJob?.blockedReason ?? 'none'}; worker ${deliveryJob?.workerActorId ?? 'none'}; path ${JSON.stringify(deliveryJob?.destinationPath ?? [])})`);
  check(current.items[galetteId].location.kind === 'container' && current.items[galetteId].location.containerId === targetHousehold.pantryContainerId, 'the exact same item reaches the household pantry');
  check(current.worldTick > startTick, 'physical meal logistics advances with simulation ticks, not render frames');

  // Service the actual pantry at a scheduled meal hour; if the courier arrived after 13:00,
  // call the pure service tick at the next meal window.
  const mealTick = food.advancePhysicalHouseholdFood(current, ctx, 19);
  current = mealTick.state;
  check(mealTick.consumedItemIds.length === 1 && mealTick.consumedItemIds[0] === galetteId, 'a resident consumes the exact delivered ItemEntity');
  check(current.items[galetteId].location.kind === 'consumed', 'consumed meal leaves the pantry and receives a terminal physical location');
  const need = current.householdFood.residents[hungryResidentId];
  check(need.mealsConsumed === 1 && need.hunger < 88, 'resident hunger and meal history update from physical consumption');
  check(current.events.some(event => event.type === 'FoodConsumed' && event.itemId === galetteId), 'FoodConsumed event records the real item and resident meal');
  check(core.validatePhysicalWorldInvariants(current).length === 0, `delivered and consumed meal preserves invariants: ${core.validatePhysicalWorldInvariants(current).join('; ')}`);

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
