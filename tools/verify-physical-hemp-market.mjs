import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../src/simulation/', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-hemp-market-'));
const files = [
  'physicalWorldCore.ts', 'physicalWorldCommands.ts', 'physicalWorldFactory.ts', 'physicalWorldSpatial.ts',
  'physicalWorldAutomation.ts', 'physicalWorldHauling.ts', 'physicalHaulingScheduler.ts',
  'physicalWorkstationSupply.ts', 'physicalAgriculture.ts', 'physicalHempIndustry.ts',
  'physicalHempIndustryLayout.ts', 'physicalHempCommerce.ts', 'localPedestrianNavigation.ts',
  'villageLayout.ts', 'residentTravel.ts', 'roadNetwork.ts', 'roadRouting.ts', 'worldRegions.ts',
].map(name => join(root, name));
const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir, ...files], { encoding: 'utf8' });
if (compile.status !== 0) throw new Error(`physical hemp market compile failed:\n${compile.stdout}\n${compile.stderr}`);
await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
const require = createRequire(import.meta.url);
const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
const commands = require(join(buildDir, 'simulation/physicalWorldCommands.js'));
const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
const commerce = require(join(buildDir, 'simulation/physicalHempCommerce.js'));
const industry = require(join(buildDir, 'simulation/physicalHempIndustry.js'));
const automation = require(join(buildDir, 'simulation/physicalWorldAutomation.js'));

const context = spatial.createBasseRivePhysicalCommandContext();
const assertCount = { value: 0 };
const check = (condition, message) => { assert.ok(condition, message); assertCount.value += 1; };
let world = factory.createBasseRivePhysicalWorld().state;
const market = world.commerce.markets[commerce.BASSE_RIVE_HEMP_MARKET_ID];
check(!!market && world.containers[market.stockContainerId].kind === 'market', 'the cooperative market is a real, persisted market container');
check(world.workstations[industry.HEMP_SEED_KITCHEN_ID]?.autoSupply?.sourceContainerKinds?.includes('market'), 'the hemp kitchen can source real inputs from market shelves');
check(world.recipes[industry.HEMP_SEED_KITCHEN_RECIPE_ID]?.outputs.some(output => output.definitionId === industry.HEMP_SEED_GALETTE_ID), 'the kitchen recipe creates a real hemp galette');
check(world.recipes[industry.HEMP_SEED_KITCHEN_RECIPE_ID]?.outputs.some(output => output.definitionId === industry.HEMP_SEED_KITCHEN_SCRAPS_ID), 'the kitchen preserves its organic by-product');
check(core.validatePhysicalWorldInvariants(world).length === 0, 'new market and kitchen infrastructure preserve world invariants');
const migrated = factory.ensureBasseRiveCourierInfrastructure(world);
check(migrated === world, 'commerce and kitchen infrastructure migration is idempotent');

const budId = factory.BUD_ACTOR_ID;
const backpackId = factory.BUD_BACKPACK_ID;
const itemId = (name) => `market-test-${name}`;
function addBagItem(definitionId, id, quantity = 1) {
  const backpack = world.containers[backpackId];
  const definition = world.definitions[definitionId];
  assert.ok(backpack && definition, `test fixture definition and player bag exist for ${definitionId}`);
  world = {
    ...world,
    worldVersion: world.worldVersion + 1,
    items: { ...world.items, [id]: {
      id, definitionId, quantity, location: { kind: 'container', containerId: backpackId },
      condition: 100, ownerId: budId, quality: 82, lotId: `lot:${id}`,
      provenance: ['test-fixture:physical-hemp-product', 'crop:test-crop'], version: 0,
    } },
    containers: { ...world.containers, [backpackId]: { ...backpack, itemIds: [...backpack.itemIds, id], version: backpack.version + 1 } },
  };
}
function moveBudToMarket() {
  const actor = world.actors[budId];
  world = { ...world, worldVersion: world.worldVersion + 1,
    actors: { ...world.actors, [budId]: { ...actor, position: { ...commerce.BASSE_RIVE_HEMP_MARKET_INTERACTION } } } };
}

addBagItem(industry.HEMP_SEED_OIL_ID, itemId('oil'), 3);
addBagItem(industry.HEMP_SEED_PROTEIN_FLOUR_ID, itemId('protein-flour'), 1);
addBagItem(industry.HEMP_SEED_HULL_FLOUR_ID, itemId('hull-flour'), 1);
moveBudToMarket();
const firstSaleCommand = {
  transactionId: 'test-market-sale-oil', actorId: budId, itemId: itemId('oil'), quantity: 2,
  sourceContainerId: backpackId, marketId: commerce.BASSE_RIVE_HEMP_MARKET_ID, expectedWorldVersion: world.worldVersion,
};
let sale = commerce.sellPhysicalHempItem(world, firstSaleCommand, context);
check(sale.ok, sale.ok ? 'producer can sell a real stack to the cooperative' : sale.error.message);
world = sale.state;
const soldOilId = sale.receipt.movedItemId;
const oilListing = Object.values(world.commerce.listings).find(listing => listing.itemId === soldOilId);
check(!!oilListing && oilListing.quantity === 2, 'market listing references the exact split ItemEntity and sold quantity');
check(world.items[soldOilId].location.containerId === market.stockContainerId, 'sold oil stack is physically located in the market shelf container');
check(world.items[soldOilId].ownerId === market.ownerActorId, 'ownership moves to the cooperative while lot provenance is preserved');
check(world.commerce.walletsMinorUnits[budId] === 1480, 'producer receives exact integer-minor-unit payment');
check(world.items[soldOilId].provenance.includes('seller:bud'), 'seller provenance is recorded on the physical lot');
const replay = commerce.sellPhysicalHempItem(world, firstSaleCommand, context);
check(replay.ok && replay.receipt.replayed, 'retrying the exact sale is idempotent even with the old expected world version');
check(replay.state.commerce.walletsMinorUnits[budId] === 1480, 'idempotent sale retry does not pay twice');
const tamperedReplay = commerce.sellPhysicalHempItem(world, { ...firstSaleCommand, quantity: 1 }, context);
check(!tamperedReplay.ok && tamperedReplay.error.code === 'COMMAND_ID_REUSED', 'reusing a transaction ID for a different sale is rejected');

// Add an autonomous customer with a real owned backpack and a funded purse.
const customerId = 'resident:market-customer-test';
const customerBagId = 'market-customer-test-backpack';
world = {
  ...world,
  worldVersion: world.worldVersion + 1,
  actors: { ...world.actors, [customerId]: { id: customerId, position: { ...commerce.BASSE_RIVE_HEMP_MARKET_INTERACTION }, interactionRangeMetres: 2 } },
  containers: { ...world.containers, [customerBagId]: {
    id: customerBagId, kind: 'backpack', itemIds: [], capacityMassKg: 18, capacityVolumeLitres: 24,
    maxSlots: 24, access: { policy: 'owner', ownerId: customerId }, version: 0,
  } },
  commerce: { ...world.commerce, walletsMinorUnits: { ...world.commerce.walletsMinorUnits, [customerId]: 1000 } },
};
const buyCommand = {
  transactionId: 'test-market-buy-oil', actorId: customerId, listingId: oilListing.id,
  quantity: 1, destinationContainerId: customerBagId, expectedWorldVersion: world.worldVersion,
};
let purchase = commerce.buyPhysicalHempListing(world, buyCommand, context);
check(purchase.ok, purchase.ok ? 'customer can purchase a physical market listing' : purchase.error.message);
world = purchase.state;
const boughtOilId = purchase.receipt.movedItemId;
check(world.items[boughtOilId].location.containerId === customerBagId, 'purchased oil enters the customer backpack through a real transfer');
check(world.items[boughtOilId].ownerId === customerId, 'purchased item ownership is assigned to its customer');
check(world.commerce.walletsMinorUnits[customerId] === 545, 'customer purse is debited exactly once');
check(world.commerce.listings[oilListing.id]?.quantity === 1, 'partial purchase leaves the unsold remainder listed');
const buyReplay = commerce.buyPhysicalHempListing(world, buyCommand, context);
check(buyReplay.ok && buyReplay.receipt.replayed, 'exact purchase retry is idempotent');
check(buyReplay.state.commerce.walletsMinorUnits[customerId] === 545, 'purchase retry does not double debit the customer');
const poorCustomerId = 'resident:poor-market-customer';
const poorBagId = 'poor-market-customer-backpack';
world = {
  ...world,
  worldVersion: world.worldVersion + 1,
  actors: { ...world.actors, [poorCustomerId]: { id: poorCustomerId, position: { ...commerce.BASSE_RIVE_HEMP_MARKET_INTERACTION }, interactionRangeMetres: 2 } },
  containers: { ...world.containers, [poorBagId]: {
    id: poorBagId, kind: 'backpack', itemIds: [], capacityMassKg: 18, capacityVolumeLitres: 24,
    maxSlots: 24, access: { policy: 'owner', ownerId: poorCustomerId }, version: 0,
  } },
  commerce: { ...world.commerce, walletsMinorUnits: { ...world.commerce.walletsMinorUnits, [poorCustomerId]: 0 } },
};
const poorPurchase = commerce.buyPhysicalHempListing(world, {
  transactionId: 'test-market-poor-buy', actorId: poorCustomerId, listingId: oilListing.id,
  quantity: 1, destinationContainerId: poorBagId, expectedWorldVersion: world.worldVersion,
}, context);
check(!poorPurchase.ok && poorPurchase.error.code === 'INSUFFICIENT_FUNDS', 'market refuses a purchase when the customer has insufficient funds');
check(core.validatePhysicalWorldInvariants(world).length === 0, 'partially sold and purchased market stock preserves invariants');

// Sell real ingredients to the shelves. Mireille must haul them into the kitchen.
for (const id of [itemId('protein-flour'), itemId('hull-flour')]) {
  const product = world.items[id];
  const result = commerce.sellPhysicalHempItem(world, {
    transactionId: `test-market-${id}-sale`, actorId: budId, itemId: id, quantity: product.quantity,
    sourceContainerId: backpackId, marketId: commerce.BASSE_RIVE_HEMP_MARKET_ID, expectedWorldVersion: world.worldVersion,
  }, context);
  check(result.ok, result.ok ? `${product.definitionId} is sold to the cooperative` : result.error.message);
  world = result.state;
}
let assigned = 0;
let delivered = 0;
let prepared = false;
const failures = [];
for (let tick = 0; tick < 220; tick += 1) {
  const result = automation.advancePhysicalWorldWithAutomation(world, context);
  world = result.state;
  assigned += result.assignedHaulJobIds.length;
  delivered += result.completedHaulJobIds.length;
  failures.push(...result.failures);
  const output = world.containers[industry.HEMP_SEED_KITCHEN_OUTPUT_ID];
  prepared = (output?.itemIds ?? []).some(id => world.items[id]?.definitionId === industry.HEMP_SEED_GALETTE_ID);
  if (prepared) break;
}
check(assigned >= 3, `courier dispatcher supplies the physical kitchen from the market shelf; failures=${JSON.stringify(failures.slice(0, 5))}`);
check(delivered >= 3, 'all three food ingredients are physically delivered by the courier');
check(prepared, `kitchen cooks a real hemp galette from market-sourced items; failures=${JSON.stringify(failures.slice(0, 5))}`);
const kitchenOutput = world.containers[industry.HEMP_SEED_KITCHEN_OUTPUT_ID];
const kitchenItems = kitchenOutput.itemIds.map(id => world.items[id]);
check(kitchenItems.some(item => item.definitionId === industry.HEMP_SEED_GALETTE_ID), 'galette exists as a physical ItemEntity in the kitchen output buffer');
check(kitchenItems.find(item => item.definitionId === industry.HEMP_SEED_GALETTE_ID)?.foodFreshness?.expiresAtTick > world.worldTick, 'prepared galette receives persisted freshness metadata from its recipe definition');
check(kitchenItems.some(item => item.definitionId === industry.HEMP_SEED_KITCHEN_SCRAPS_ID), 'organic kitchen scraps remain as a physical co-product');
check(kitchenItems.every(item => item.lotId && item.provenance.some(entry => entry.startsWith('crop:'))), 'food and scraps preserve agricultural lot traceability');
const galette = kitchenItems.find(item => item.definitionId === industry.HEMP_SEED_GALETTE_ID);
const bud = world.actors[budId];
world = { ...world, worldVersion: world.worldVersion + 1, actors: { ...world.actors, [budId]: {
  ...bud, position: { ...world.containers[industry.HEMP_SEED_KITCHEN_OUTPUT_ID].interactionPosition },
} } };
const collectedMeal = core.executeTransferItem(world, {
  type: 'transfer-item', commandId: 'test-market-collect-galette', actorId: budId,
  itemId: galette.id, quantity: 1, destinationContainerId: backpackId, expectedWorldVersion: world.worldVersion,
}, context);
check(collectedMeal.ok, collectedMeal.ok ? 'BUD collects the actual galette ItemEntity from the kitchen output buffer' : collectedMeal.error.message);
world = collectedMeal.state;
const consumedMeal = commands.executeConsumeItem(world, {
  type: 'consume-item', commandId: 'test-market-eat-galette', actorId: budId, itemId: galette.id,
  sourceContainerId: backpackId, quantity: 1, reason: 'meal-consumed', expectedWorldVersion: world.worldVersion,
}, context);
check(consumedMeal.ok && consumedMeal.state.items[galette.id]?.location.kind === 'consumed', 'BUD consumption consumes the same physical galette instead of decrementing an abstract food counter');
world = consumedMeal.state;
check(Object.values(world.commerce.listings).every(listing => world.items[listing.itemId]?.location.kind === 'container'
  && world.items[listing.itemId].location.containerId === market.stockContainerId), 'courier pickup atomically removes consumed quantities from market listings');
check(core.validatePhysicalWorldInvariants(world).length === 0, 'full market-to-kitchen economy preserves all physical world invariants');
const roundTrip = JSON.parse(JSON.stringify(world));
check(factory.isValidPhysicalWorldState(roundTrip), 'market, wallets, listings, transactions and food survive JSON serialization');
check(factory.ensureBasseRiveCourierInfrastructure(roundTrip) === roundTrip, 'reloaded market infrastructure migration is idempotent');

console.log(JSON.stringify({ assertions: assertCount.value, assignedHauls: assigned, deliveredHauls: delivered,
  preparedGalette: prepared, marketTransactions: Object.keys(world.commerce.transactions).length,
  remainingListings: Object.keys(world.commerce.listings).length, worldVersion: world.worldVersion,
  failures: failures.slice(0, 5) }, null, 2));
await rm(buildDir, { recursive: true, force: true });
