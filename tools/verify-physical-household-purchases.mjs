import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-household-purchases-'));
try {
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir,
    ...['src/simulation/*.ts'].flatMap(pattern => {
      const glob = spawnSync('bash', ['-lc', `printf '%s\\n' ${pattern}`], { cwd: project, encoding: 'utf8' });
      return glob.stdout.trim().split('\n').filter(Boolean);
    })], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`household purchase TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
  const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
  const villages = require(join(buildDir, 'simulation/villages.js'));
  const food = require(join(buildDir, 'simulation/physicalHouseholdFood.js'));
  const commerce = require(join(buildDir, 'simulation/physicalHempCommerce.js'));
  const industry = require(join(buildDir, 'simulation/physicalHempIndustry.js'));
  const automation = require(join(buildDir, 'simulation/physicalWorldAutomation.js'));
  const scheduler = require(join(buildDir, 'simulation/physicalHaulingScheduler.js'));
  const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
  const ctx = spatial.createBasseRivePhysicalCommandContext();
  let assertions = 0;
  const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };

  const community = villages.initialVillageWorld();
  const baseWorld = factory.createBasseRivePhysicalWorld().state;
  const openingCooperativeTreasury = baseWorld.commerce.markets[commerce.BASSE_RIVE_HEMP_MARKET_ID].treasuryMinorUnits;
  let world = food.ensurePhysicalHouseholdFoodInfrastructure(baseWorld, community.residents);
  const households = Object.values(world.householdFood.households).sort((a, b) => a.id.localeCompare(b.id));
  const market = world.commerce.markets[commerce.BASSE_RIVE_HEMP_MARKET_ID];
  check(households.length === 5, 'five households are represented by persisted pantry and wallet records');
  check(households.every(household => household.shoppingMode === 'paid-market' && household.walletAccountId), 'new households default to autonomous paid market purchases');
  check(households.every(household => Number.isSafeInteger(world.commerce.walletsMinorUnits[household.walletAccountId]) && world.commerce.walletsMinorUnits[household.walletAccountId] === 800), 'each household receives an explicit 8-token opening purse');
  check(households.every(household => world.actors[household.walletAccountId]), 'every household wallet has a persisted account actor');
  check(world.commerce.markets[market.id].treasuryMinorUnits === openingCooperativeTreasury - households.length * 800, 'opening household purses are funded from and debited against the cooperative treasury');
  check(world.events.filter(event => event.type === 'HouseholdWalletFunded').length === 5, 'every opening purse has an auditable funding event');
  const treasuryAfterFunding = world.commerce.markets[market.id].treasuryMinorUnits;
  const idempotent = food.ensurePhysicalHouseholdFoodInfrastructure(world, community.residents);
  check(idempotent === world && idempotent.commerce.markets[market.id].treasuryMinorUnits === treasuryAfterFunding, 'save migration does not fund wallets or debit the cooperative twice');
  check(core.validatePhysicalWorldInvariants(world).length === 0, `funded household wallets preserve physical invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);
  const lowTreasuryBase = { ...baseWorld, commerce: { ...baseWorld.commerce, markets: {
    ...baseWorld.commerce.markets, [market.id]: { ...baseWorld.commerce.markets[market.id], treasuryMinorUnits: 100 },
  } } };
  const partiallyFunded = food.ensurePhysicalHouseholdFoodInfrastructure(lowTreasuryBase, community.residents);
  const partialWalletTotal = Object.values(partiallyFunded.householdFood.households).reduce((sum, home) => sum + partiallyFunded.commerce.walletsMinorUnits[home.walletAccountId], 0);
  check(partialWalletTotal === 100 && partiallyFunded.commerce.markets[market.id].treasuryMinorUnits === 0, 'insufficient opening treasury funds only the amount that actually exists');
  const replenishedTreasury = { ...partiallyFunded, worldVersion: partiallyFunded.worldVersion + 1, commerce: {
    ...partiallyFunded.commerce, markets: { ...partiallyFunded.commerce.markets, [market.id]: { ...partiallyFunded.commerce.markets[market.id], treasuryMinorUnits: 900 } },
  } };
  const noFreeRefill = food.ensurePhysicalHouseholdFoodInfrastructure(replenishedTreasury, community.residents);
  check(Object.values(noFreeRefill.householdFood.households).reduce((sum, home) => sum + noFreeRefill.commerce.walletsMinorUnits[home.walletAccountId], 0) === 100
    && noFreeRefill.commerce.markets[market.id].treasuryMinorUnits === 900, 'a later treasury top-up does not silently refill previously initialized household wallets');

  const household = households[0];
  const shopperId = household.residentIds[0];
  const shopperActorId = `resident:${shopperId}`;
  const walletAccountId = household.walletAccountId;
  const pantry = world.containers[household.pantryContainerId];
  const marketStock = world.containers[market.stockContainerId];
  const galetteDefinition = world.definitions[industry.HEMP_SEED_GALETTE_ID];
  assert.ok(galetteDefinition && marketStock, 'real galette definition and market container exist');
  const listingItemId = 'household-paid-galette-lot';
  const listingId = 'household-paid-galette-listing';
  const listingUnitPrice = 145;
  world = {
    ...world,
    worldVersion: world.worldVersion + 1,
    items: { ...world.items, [listingItemId]: {
      id: listingItemId, definitionId: industry.HEMP_SEED_GALETTE_ID, quantity: 3,
      location: { kind: 'container', containerId: marketStock.id }, ownerId: market.ownerActorId,
      condition: 100, quality: 88, lotId: 'lot:household-paid-galette',
      foodFreshness: { producedTick: world.worldTick, expiresAtTick: world.worldTick + 72 },
      provenance: ['test-fixture:paid-household-market', 'recipe:hemp-seed-galette-cooking'], version: 0,
    } },
    containers: { ...world.containers, [marketStock.id]: { ...marketStock, itemIds: [...marketStock.itemIds, listingItemId], version: marketStock.version + 1 } },
    commerce: { ...world.commerce, listings: { ...world.commerce.listings, [listingId]: {
      id: listingId, marketId: market.id, itemId: listingItemId, sellerActorId: market.ownerActorId,
      quantity: 3, unitPriceMinorUnits: listingUnitPrice, createdTick: world.worldTick, version: 0,
    } } },
    householdFood: { ...world.householdFood, residents: { ...world.householdFood.residents,
      [shopperId]: { ...world.householdFood.residents[shopperId], hunger: 82, version: world.householdFood.residents[shopperId].version + 1 } } },
  };
  check(core.validatePhysicalWorldInvariants(world).length === 0, `listed test food is a valid market lot: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);
  const plan = food.buildPhysicalHouseholdFoodPlan(world);
  check(!plan.requests.some(request => request.destinationContainerId === pantry.id), 'an affordable listed meal is not diverted into an unpaid cooperative haul');

  let tick = automation.advancePhysicalWorldWithAutomation(world, ctx, { worldHourOfDay: 8, unavailableResidentIds: household.residentIds.filter(id => id !== shopperId) });
  world = tick.state;
  let trip = world.householdFood.households[household.id].shoppingTrip;
  check(!!trip && trip.status === 'to-market' && household.residentIds.includes(trip.residentId), `hungry household sends an available household resident on a real market trip (${trip?.status ?? 'no trip'})`);
  check(trip?.residentId === shopperId, 'the shopping dispatcher excludes residents reported as on-shift or otherwise unavailable');
  const actualShopperId = trip?.residentId ?? shopperId;
  const actualShopperActorId = `resident:${actualShopperId}`;
  check(world.actors[actualShopperActorId].position.x !== commerce.BASSE_RIVE_HEMP_MARKET_INTERACTION.x
    || world.actors[actualShopperActorId].position.z !== commerce.BASSE_RIVE_HEMP_MARKET_INTERACTION.z, 'the shopper begins from home; the purchase is not teleported to the checkout');
  const dispatchProbe = scheduler.dispatchPhysicalHaulingRequests(world, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, [{
    id: 'probe-do-not-steal-shopping-resident', itemId: listingItemId, quantity: 1, sourceContainerId: marketStock.id,
    destinationContainerId: households[1].pantryContainerId, dispatcherActorId: factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID,
    priority: 1, createdTick: world.worldTick,
  }], ctx, 1);
  check(!dispatchProbe.assigned.some(assignment => assignment.workerActorId === actualShopperActorId), 'the physical haul dispatcher will not assign a resident already on a household shopping trip');
  world = JSON.parse(JSON.stringify(world));
  check(factory.isValidPhysicalWorldState(world), 'an outbound household market journey survives JSON save/load validation');

  for (let index = 0; index < 12 && world.householdFood.households[household.id].shoppingTrip?.status === 'to-market'; index += 1) {
    world = automation.advancePhysicalWorldWithAutomation(world, ctx, { worldHourOfDay: 9 }).state;
  }
  trip = world.householdFood.households[household.id].shoppingTrip;
  check(!!trip && trip.status === 'returning-home' && trip.itemId, `resident completes checkout and carries the bought item home (${trip?.status ?? 'no trip'})`);
  const purchasedItemId = trip?.itemId;
  const transactionId = `household-food-order:${household.id}:${trip?.startedTick}:${listingId}`;
  const transaction = world.commerce.transactions[transactionId];
  check(!!transaction && transaction.actorId === actualShopperActorId && transaction.walletAccountId === walletAccountId, 'the transaction records the physical shopper and the household purse separately');
  check(transaction?.totalPriceMinorUnits === listingUnitPrice && world.commerce.walletsMinorUnits[walletAccountId] === 800 - listingUnitPrice, 'the exact item price is debited from the household wallet');
  const replayedPurchase = commerce.buyPhysicalHempListing(world, JSON.parse(transaction.commandFingerprint), ctx);
  check(replayedPurchase.ok && replayedPurchase.receipt.replayed, 'replaying the exact household purchase command is idempotent after the world has advanced');
  check(replayedPurchase.state.commerce.walletsMinorUnits[walletAccountId] === 800 - listingUnitPrice, 'idempotent household replay cannot debit the shared purse twice');
  check(world.commerce.markets[market.id].treasuryMinorUnits === treasuryAfterFunding + listingUnitPrice, 'the cooperative treasury receives the exact household payment');
  check(world.items[purchasedItemId].location.kind === 'container' && world.items[purchasedItemId].location.containerId === trip.trayContainerId
    && world.items[purchasedItemId].ownerId === household.id, 'the same purchased ItemEntity is physically carried and owned by the household');
  check(world.commerce.listings[listingId]?.quantity === 3 - trip.quantity, 'market listing quantity is decremented by the purchased amount');
  world = JSON.parse(JSON.stringify(world));
  check(factory.isValidPhysicalWorldState(world), 'a purchased item carried on the return journey survives JSON save/load validation');

  for (let index = 0; index < 12 && world.householdFood.households[household.id].shoppingTrip; index += 1) {
    world = automation.advancePhysicalWorldWithAutomation(world, ctx, { worldHourOfDay: 10 }).state;
  }
  check(!world.householdFood.households[household.id].shoppingTrip, 'the shopping trip clears after the shopper reaches home');
  check(world.items[purchasedItemId].location.kind === 'container' && world.items[purchasedItemId].location.containerId === pantry.id,
    'the purchased physical lot is delivered into the real household pantry');
  check(world.containers[pantry.id].itemIds.includes(purchasedItemId), 'the pantry container indexes the delivered paid lot');
  check(world.events.some(event => event.type === 'HouseholdFoodDelivered' && event.itemId === purchasedItemId), 'household delivery is recorded after physical arrival, not at checkout');
  const otherHousehold = world.householdFood.households[households[1].id];
  const crossHouseholdAttempt = commerce.buyPhysicalHempListing(world, {
    transactionId: 'cross-household-wallet-forbidden', actorId: actualShopperActorId,
    walletAccountId: otherHousehold.walletAccountId, itemOwnerId: otherHousehold.id,
    listingId, quantity: 1, destinationContainerId: trip.trayContainerId, expectedWorldVersion: world.worldVersion,
  }, ctx);
  check(!crossHouseholdAttempt.ok && crossHouseholdAttempt.error.code === 'NO_ACCESS', 'a resident cannot spend or acquire food against another household wallet');
  check(world.commerce.walletsMinorUnits[otherHousehold.walletAccountId] === 800, 'a rejected cross-household checkout cannot debit another family purse');
  check(core.validatePhysicalWorldInvariants(world).length === 0, `completed household purchase preserves all physical invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);
  check(factory.isValidPhysicalWorldState(JSON.parse(JSON.stringify(world))), 'a delivered household purchase and its wallet survive the save JSON boundary');
  const familyEaterId = household.residentIds.find(id => id !== actualShopperId);
  if (familyEaterId) {
    const familyNeed = world.householdFood.residents[familyEaterId];
    world = { ...world, worldVersion: world.worldVersion + 1,
      householdFood: { ...world.householdFood, residents: { ...world.householdFood.residents,
        [familyEaterId]: { ...familyNeed, hunger: 98, version: familyNeed.version + 1 } } } };
    world = automation.advancePhysicalWorldWithAutomation(world, ctx, { worldHourOfDay: 13 }).state;
    check(world.householdFood.residents[familyEaterId].mealJourney?.itemId === purchasedItemId,
      'another resident of the same household can reserve the household-owned purchased ItemEntity');
    for (let index = 0; index < 12 && world.items[purchasedItemId].location.kind !== 'consumed'; index += 1) {
      world = automation.advancePhysicalWorldWithAutomation(world, ctx, { worldHourOfDay: 14 }).state;
    }
    check(world.items[purchasedItemId].location.kind === 'consumed', 'a different family member can carry and consume the paid meal through the physical tray flow');
  }

  const fallbackHousehold = world.householdFood.households[households[1].id];
  world = { ...world, worldVersion: world.worldVersion + 1,
    commerce: { ...world.commerce, walletsMinorUnits: { ...world.commerce.walletsMinorUnits, [fallbackHousehold.walletAccountId]: 0 } },
    householdFood: { ...world.householdFood, residents: { ...world.householdFood.residents,
      [fallbackHousehold.residentIds[0]]: { ...world.householdFood.residents[fallbackHousehold.residentIds[0]], hunger: 80, version: world.householdFood.residents[fallbackHousehold.residentIds[0]].version + 1 } } } };
  const kitchenOutputId = industry.HEMP_SEED_KITCHEN_OUTPUT_ID;
  const kitchenOutput = world.containers[kitchenOutputId];
  const rationItemId = 'household-cooperative-ration-fallback';
  world = { ...world, worldVersion: world.worldVersion + 1,
    items: { ...world.items, [rationItemId]: { id: rationItemId, definitionId: industry.HEMP_SEED_GALETTE_ID, quantity: 1,
      location: { kind: 'container', containerId: kitchenOutput.id }, ownerId: undefined, condition: 100, quality: 75,
      foodFreshness: { producedTick: world.worldTick, expiresAtTick: world.worldTick + 72 },
      provenance: ['test-fixture:cooperative-ration'], version: 0 } },
    containers: { ...world.containers, [kitchenOutput.id]: { ...kitchenOutput, itemIds: [...kitchenOutput.itemIds, rationItemId], version: kitchenOutput.version + 1 } },
  };
  const fallbackPlan = food.buildPhysicalHouseholdFoodPlan(world);
  check(fallbackPlan.requests.some(request => request.itemId === rationItemId && request.destinationContainerId === fallbackHousehold.pantryContainerId), 'a household with no affordable offer can use a real cooperative ration from the kitchen buffer');
  world = { ...world, worldVersion: world.worldVersion + 1,
    householdFood: { ...world.householdFood, households: { ...world.householdFood.households,
      [fallbackHousehold.id]: { ...fallbackHousehold, allowCooperativeRations: false, version: fallbackHousehold.version + 1 } } } };
  const noFallbackPlan = food.buildPhysicalHouseholdFoodPlan(world);
  check(!noFallbackPlan.requests.some(request => request.destinationContainerId === fallbackHousehold.pantryContainerId), 'a household can disable cooperative ration fallback and refuse free deliveries');
  check(core.validatePhysicalWorldInvariants(world).length === 0, `fallback policy keeps the physical world valid: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);
  console.log(`PHYSICAL_HOUSEHOLD_PURCHASE_ASSERTIONS=${assertions}`);
  console.log('PHYSICAL_HOUSEHOLD_PURCHASES_OK');
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
