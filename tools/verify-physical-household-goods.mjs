import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-household-goods-'));
try {
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir,
    ...['src/simulation/*.ts'].flatMap(pattern => {
      const glob = spawnSync('bash', ['-lc', `printf '%s\\n' ${pattern}`], { cwd: project, encoding: 'utf8' });
      return glob.stdout.trim().split('\n').filter(Boolean);
    })], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`household goods TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
  const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
  const villages = require(join(buildDir, 'simulation/villages.js'));
  const food = require(join(buildDir, 'simulation/physicalHouseholdFood.js'));
  const goods = require(join(buildDir, 'simulation/physicalHouseholdGoods.js'));
  const pricing = require(join(buildDir, 'simulation/physicalHouseholdGoodsPricing.js'));
  const commerce = require(join(buildDir, 'simulation/physicalHempCommerce.js'));
  const hempIndustry = require(join(buildDir, 'simulation/physicalHempIndustry.js'));
  const automation = require(join(buildDir, 'simulation/physicalWorldAutomation.js'));
  const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
  const ctx = spatial.createBasseRivePhysicalCommandContext();
  let assertions = 0;
  const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };

  const spring = pricing.getPhysicalHouseholdGoodsSeason(5);
  const winter = pricing.getPhysicalHouseholdGoodsSeason(110);
  check(spring === 'spring' && winter === 'winter', 'the documented 120-day calendar maps day-of-year to stable seasons');
  const toolDefinition = goods.PHYSICAL_HOUSEHOLD_GOODS_CATALOG.find(definition => definition.id === 'marteau_charpentier');
  const lowQualityQuote = pricing.quotePhysicalHouseholdGoods({ quality: 0, condition: 0 }, toolDefinition, 650, 5);
  const highQualityQuote = pricing.quotePhysicalHouseholdGoods({ quality: 100, condition: 100 }, toolDefinition, 650, 5);
  const winterQuote = pricing.quotePhysicalHouseholdGoods({ quality: 70, condition: 70 }, toolDefinition, 650, 110);
  check(lowQualityQuote.unitPriceMinorUnits < highQualityQuote.unitPriceMinorUnits, 'higher physical quality increases the market quote within the documented 80%-120% range');
  check(winterQuote.unitPriceMinorUnits < pricing.quotePhysicalHouseholdGoods({ quality: 70, condition: 70 }, toolDefinition, 650, 5).unitPriceMinorUnits,
    'tool prices use the winter seasonal modifier rather than a floating runtime price');
  check(Number.isSafeInteger(highQualityQuote.unitPriceMinorUnits), 'quality and season calculations always produce integer minor-unit prices');
  check(pricing.getPhysicalHouseholdGoodsCategory({ id: 'huile_chanvre_physique', maxStack: 20, unitMassKg: .035, unitVolumeLitres: .04, tags: ['food', 'hemp', 'oil', 'cosmetic-input'] }) === 'hemp-derived', 'the real hemp seed-oil co-product is classified as a hemp-derived household good');
  check(pricing.getPhysicalHouseholdGoodsCategory({ id: 'huile_chanvre_physique', maxStack: 20, unitMassKg: .035, unitVolumeLitres: .04, tags: ['food', 'hemp', 'oil', 'cosmetic-input'] }) === 'hemp-derived', 'the real hemp seed-oil co-product is classified as a hemp-derived household good');

  const community = villages.initialVillageWorld();
  const base = factory.createBasseRivePhysicalWorld().state;
  const foodReady = food.ensurePhysicalHouseholdFoodInfrastructure(base, community.residents);
  const openingCoopTreasury = foodReady.commerce.markets[commerce.BASSE_RIVE_HEMP_MARKET_ID].treasuryMinorUnits;
  let world = goods.ensurePhysicalHouseholdGoodsInfrastructure(foodReady);
  const householdList = Object.values(world.householdFood.households).sort((a, b) => a.id.localeCompare(b.id));
  const goodsMarket = world.commerce.markets[goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID];
  const goodsStock = world.containers[goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID];
  check(Number.isSafeInteger(goodsMarket.buyPricesMinorUnits.huile_chanvre_physique) && pricing.getPhysicalHouseholdGoodsCategory({ id: 'huile_chanvre_physique', maxStack: 20, unitMassKg: .035, unitVolumeLitres: .04, tags: ['food', 'hemp', 'oil', 'cosmetic-input'] }) === 'hemp-derived', 'the store can buy back the genuine physical hemp-seed oil co-product');
  const physicalStalkGoods = [hempIndustry.HEMP_LONG_BAST_FIBRE_ID, hempIndustry.HEMP_TOW_FIBRE_ID, hempIndustry.HEMP_DECORTICATION_HURD_ID, hempIndustry.HEMP_DECORTICATION_DUST_ID,
    hempIndustry.HEMP_BROKEN_BAST_ID, hempIndustry.HEMP_SCUTCHED_BAST_ID, hempIndustry.HEMP_SCUTCH_TOW_ID, hempIndustry.HEMP_SCUTCHING_DUST_ID,
    hempIndustry.HEMP_HACKLED_LONG_BAST_FIBRE_ID, hempIndustry.HEMP_HACKLED_TOW_FIBRE_ID, hempIndustry.HEMP_HACKLING_FINES_ID,
    hempIndustry.HEMP_FINE_YARN_ID, hempIndustry.HEMP_STANDARD_YARN_ID, hempIndustry.HEMP_FINE_CORDAGE_ID, hempIndustry.HEMP_STANDARD_CORDAGE_ID,
    hempIndustry.HEMP_SPINNING_WASTE_ID, hempIndustry.HEMP_CORDAGE_WASTE_ID,
    hempIndustry.HEMP_CARDED_TOW_ID, hempIndustry.HEMP_CARDING_FINES_ID, hempIndustry.HEMP_WET_PAPER_PULP_ID,
    hempIndustry.HEMP_PAPER_SHEET_ID, hempIndustry.HEMP_PAPER_TRIMMINGS_ID];
  check(physicalStalkGoods.every(id => Number.isSafeInteger(goodsMarket.buyPricesMinorUnits[id]) && Number.isSafeInteger(goodsMarket.sellPricesMinorUnits[id])), 'all physical stalk, yarn, cordage, paper products and processing by-product IDs have producer purchase and shelf sale prices');
  check([hempIndustry.HEMP_CARDED_TOW_ID, hempIndustry.HEMP_CARDING_FINES_ID, hempIndustry.HEMP_WET_PAPER_PULP_ID,
    hempIndustry.HEMP_PAPER_SHEET_ID, hempIndustry.HEMP_PAPER_TRIMMINGS_ID]
    .every(id => pricing.getPhysicalHouseholdGoodsCategory(world.definitions[id]) === 'materials'), 'carded tow, wet pulp, paper sheets, trimmings and carding fines are all catalogued in the materials category');
  check(pricing.getPhysicalHouseholdGoodsCategory(world.definitions[hempIndustry.HEMP_LONG_BAST_FIBRE_ID]) === 'materials', 'long bast fibre is routed to household materials rather than cosmetic hemp-derived goods');
  check(pricing.getPhysicalHouseholdGoodsCategory(world.definitions[hempIndustry.HEMP_HACKLED_LONG_BAST_FIBRE_ID]) === 'materials', 'the graded hackled long-fibre lot is routed to household materials');
  check([hempIndustry.HEMP_FINE_YARN_ID, hempIndustry.HEMP_STANDARD_YARN_ID, hempIndustry.HEMP_FINE_CORDAGE_ID, hempIndustry.HEMP_STANDARD_CORDAGE_ID]
    .every(id => pricing.getPhysicalHouseholdGoodsCategory(world.definitions[id]) === 'materials'), 'spun yarn and finished cordage enter the physical materials market');
  check([hempIndustry.HEMP_SPINNING_WASTE_ID, hempIndustry.HEMP_CORDAGE_WASTE_ID]
    .every(id => pricing.getPhysicalHouseholdGoodsCategory(world.definitions[id]) === 'materials'), 'spinning and twisting waste is explicitly priced as a physical by-product, not silently discarded');
  check(!!goodsMarket && goodsMarket.marketKind === 'household-goods' && goodsMarket.pricingPolicy === 'quality-seasonal', 'a dedicated household goods market uses quality-seasonal listings');
  check(goodsStock.kind === 'market' && goodsStock.itemIds.length === 0, 'the goods store starts as an empty physical market and never fabricates merchandise');
  check(goodsMarket.treasuryMinorUnits === 50_000 && world.commerce.markets[commerce.BASSE_RIVE_HEMP_MARKET_ID].treasuryMinorUnits === openingCoopTreasury - 50_000,
    'the goods market treasury is allocated once from existing cooperative funds rather than minted');
  check(householdList.length === 5 && Object.keys(world.householdGoods.households).length === 5, 'all five household homes receive persisted goods-storage records');
  check(householdList.every(home => world.containers[world.householdGoods.households[home.id].storageContainerId]?.kind === 'chest'), 'each home receives an actual goods chest ContainerEntity');
  check(householdList.every(home => home.residentIds.every(id => world.containers[goods.physicalResidentGoodsBagId(id)]?.kind === 'basket')),
    'each resident receives a private physical carrying basket');
  check(Object.keys(world.items).length === Object.keys(foodReady.items).length, 'catalog migration creates definitions and empty containers but no ItemEntity stock');
  const once = goods.ensurePhysicalHouseholdGoodsInfrastructure(world);
  check(once === world, 'the goods migration is idempotent and does not repeatedly allocate treasury or containers');
  check(core.validatePhysicalWorldInvariants(world).length === 0, `empty goods infrastructure preserves all physical invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);

  // One household is enabled for this deterministic end-to-end market test.
  const household = householdList[0];
  const shopperId = household.residentIds[0];
  const shopperActorId = `resident:${shopperId}`;
  const walletAccountId = household.walletAccountId;
  const goodsHomes = { ...world.householdGoods.households };
  const foodHomes = { ...world.householdFood.households };
  for (const candidate of householdList) {
    if (candidate.id !== household.id) foodHomes[candidate.id] = { ...foodHomes[candidate.id], shoppingMode: 'cooperative-ration', version: foodHomes[candidate.id].version + 1 };
  }
  world = { ...world, worldVersion: world.worldVersion + 1,
    householdFood: { ...world.householdFood, households: foodHomes }, householdGoods: { ...world.householdGoods, households: goodsHomes } };

  // Seed a genuine producer-held physical ItemEntity in the test fixture, then use the real sale command.
  const sourceBag = world.containers[factory.BUD_BACKPACK_ID];
  const physicalToolId = 'goods-test-producer-hammer';
  world = { ...world, worldVersion: world.worldVersion + 1,
    actors: { ...world.actors, [factory.BUD_ACTOR_ID]: { ...world.actors[factory.BUD_ACTOR_ID], position: { ...goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_INTERACTION } } },
    items: { ...world.items, [physicalToolId]: { id: physicalToolId, definitionId: 'marteau_charpentier', quantity: 1,
      location: { kind: 'container', containerId: sourceBag.id }, ownerId: factory.BUD_ACTOR_ID,
      condition: 70, quality: 70, lotId: 'lot:goods-test-hammer', provenance: ['test-fixture:real-producer-good'], version: 0 } },
    containers: { ...world.containers, [sourceBag.id]: { ...sourceBag, itemIds: [...sourceBag.itemIds, physicalToolId], version: sourceBag.version + 1 } },
  };
  const sale = commerce.sellPhysicalHempItem(world, {
    transactionId: 'goods-test-producer-sale', actorId: factory.BUD_ACTOR_ID, itemId: physicalToolId,
    quantity: 1, sourceContainerId: factory.BUD_BACKPACK_ID, marketId: goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID,
    expectedWorldVersion: world.worldVersion, dayOfYear: 5,
  }, ctx);
  check(sale.ok, `the physical producer can sell a real tool lot to the new goods store (${sale.ok ? 'ok' : sale.error.message})`);
  world = sale.state;
  const producerTransaction = world.commerce.transactions['goods-test-producer-sale'];
  let treasuryAfterProducerSale = world.commerce.markets[goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID].treasuryMinorUnits;
  const listing = goodsMarketListing(world, goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID);
  check(!!listing && listing.category === 'tools' && listing.qualityPercent === 70 && listing.season === 'spring', 'the real market listing snapshots its item category, lot quality and season');
  check(listing.unitPriceMinorUnits === pricing.quotePhysicalHouseholdGoods(world.items[listing.itemId], world.definitions['marteau_charpentier'], 650, 5).unitPriceMinorUnits,
    'the shelf quote is calculated from the stored item quality and seasonal price schedule');
  check(producerTransaction?.category === 'tools' && Number.isSafeInteger(producerTransaction.unitPriceMinorUnits), 'producer settlement retains category and integer purchase-price audit fields');
  check(producerTransaction?.listingId === listing.id && Number.isSafeInteger(producerTransaction.qualityModifierBasisPoints) && Number.isSafeInteger(producerTransaction.seasonModifierBasisPoints), 'the producer transaction links its shelf listing and snapshots integer quality/season modifiers');
  check(world.items[listing.itemId].location.kind === 'container' && world.items[listing.itemId].location.containerId === goodsStock.id,
    'the producer sale moved the same ItemEntity into the physical market stock container');
  check(core.validatePhysicalWorldInvariants(world).length === 0, `seasonally priced producer listing preserves physical invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);

  const fibreId = 'goods-test-real-hemp-bast';
  const fibreSourceBag = world.containers[factory.BUD_BACKPACK_ID];
  world = { ...world, worldVersion: world.worldVersion + 1,
    items: { ...world.items, [fibreId]: { id: fibreId, definitionId: hempIndustry.HEMP_HACKLED_LONG_BAST_FIBRE_ID, quantity: 1, location: { kind: 'container', containerId: fibreSourceBag.id }, ownerId: factory.BUD_ACTOR_ID, condition: 100, quality: 86, hempFiberProfile: { fiberClass: 'long-bast', grade: 'A', lengthP10Mm: 360, meanLengthMm: 580, lengthP90Mm: 760, residualHurdPercent: .7, finesPercent: .8, moisturePercent: 12 }, lotId: 'lot:goods-test-bast', provenance: ['test-fixture:physical-hemp-decortication'], version: 0 } },
    containers: { ...world.containers, [fibreSourceBag.id]: { ...fibreSourceBag, itemIds: [...fibreSourceBag.itemIds, fibreId], version: fibreSourceBag.version + 1 } },
  };
  const fibreSale = commerce.sellPhysicalHempItem(world, { transactionId: 'goods-test-bast-sale', actorId: factory.BUD_ACTOR_ID, itemId: fibreId, quantity: 1, sourceContainerId: factory.BUD_BACKPACK_ID, marketId: goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID, expectedWorldVersion: world.worldVersion, dayOfYear: 5 }, ctx);
  check(fibreSale.ok, `the same physical bast fibre ItemEntity can be sold to the materials shelf (${fibreSale.ok ? 'ok' : fibreSale.error.message})`);
  world = fibreSale.state;
  treasuryAfterProducerSale = world.commerce.markets[goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID].treasuryMinorUnits;
  const fibreListing = Object.values(world.commerce.listings).find(entry => entry.marketId === goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID && entry.itemId === fibreId);
  check(fibreListing?.category === 'materials' && fibreListing.itemId === fibreId && world.items[fibreId].location.containerId === goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID, 'the real grade-A bast fibre lot appears on the materials shelf under the same ItemEntity ID');

  const paperSheetId = 'goods-test-real-hemp-paper-sheet';
  const paperSourceBag = world.containers[factory.BUD_BACKPACK_ID];
  const paperProfile = { sheetWidthMm: 210, sheetHeightMm: 297, basisWeightGsm: 48.1000481,
    dryPlantMatterGrams: 3, moisturePercent: 4, finish: 'utility' };
  world = { ...world, worldVersion: world.worldVersion + 1,
    items: { ...world.items, [paperSheetId]: { id: paperSheetId, definitionId: hempIndustry.HEMP_PAPER_SHEET_ID, quantity: 1,
      location: { kind: 'container', containerId: paperSourceBag.id }, ownerId: factory.BUD_ACTOR_ID, condition: 100, quality: 82,
      massKgPerUnit: 0.003125, hempPaperProfile: paperProfile, lotId: 'lot:goods-test-paper-sheet',
      provenance: ['test-fixture:physical-hemp-paper-line'], version: 0 } },
    containers: { ...world.containers, [paperSourceBag.id]: { ...paperSourceBag, itemIds: [...paperSourceBag.itemIds, paperSheetId], version: paperSourceBag.version + 1 } },
  };
  const paperSale = commerce.sellPhysicalHempItem(world, { transactionId: 'goods-test-paper-sheet-sale', actorId: factory.BUD_ACTOR_ID,
    itemId: paperSheetId, quantity: 1, sourceContainerId: factory.BUD_BACKPACK_ID, marketId: goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID,
    expectedWorldVersion: world.worldVersion, dayOfYear: 5 }, ctx);
  check(paperSale.ok, `a physical A4 sheet can be sold into the household materials market (${paperSale.ok ? 'ok' : paperSale.error.message})`);
  world = paperSale.state;
  treasuryAfterProducerSale = world.commerce.markets[goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID].treasuryMinorUnits;
  const paperListing = Object.values(world.commerce.listings).find(entry => entry.marketId === goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID && entry.itemId === paperSheetId);
  check(paperListing?.category === 'materials' && paperListing.itemId === paperSheetId
    && world.items[paperSheetId].location.kind === 'container' && world.items[paperSheetId].location.containerId === goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID
    && world.items[paperSheetId].hempPaperProfile?.sheetWidthMm === 210, 'the A4 paper listing retains its same profiled physical ItemEntity and lineage in market stock');

  const plan = goods.buildPhysicalHouseholdGoodsPlan(world);
  const toolShortage = plan.shortages.find(row => row.householdId === household.id && row.category === 'tools');
  check(!!toolShortage && toolShortage.targetQuantity === Math.max(1, Math.ceil(household.residentIds.length / 3)), 'the demand plan sizes tool reserves from household population');
  const otherShortages = plan.shortages.filter(row => row.householdId === household.id);
  check(otherShortages.some(row => row.category === 'clothing' && row.targetQuantity === household.residentIds.length), 'the demand plan targets one physical garment per household resident');
  check(otherShortages.some(row => row.category === 'materials') && otherShortages.some(row => row.category === 'hemp-derived'), 'the plan keeps building materials separate from hemp-derived household products');
  const otherHousehold = householdList.find(candidate => candidate.id !== household.id);
  const crossWalletAttempt = commerce.buyPhysicalHempListing(world, {
    transactionId: 'goods-cross-household-wallet-denied', actorId: shopperActorId,
    walletAccountId: otherHousehold.walletAccountId, itemOwnerId: otherHousehold.id,
    listingId: listing.id, quantity: 1, destinationContainerId: goods.physicalResidentGoodsBagId(shopperId),
    expectedWorldVersion: world.worldVersion,
  }, ctx);
  check(!crossWalletAttempt.ok && crossWalletAttempt.error.code === 'NO_ACCESS', 'a resident cannot use a different household wallet or claim its ownership');
  check(world.commerce.walletsMinorUnits[otherHousehold.walletAccountId] === 800, 'a rejected cross-household purchase cannot debit another household');

  let tick = automation.advancePhysicalWorldWithAutomation(world, ctx, { worldHourOfDay: 8, unavailableResidentIds: household.residentIds.filter(id => id !== shopperId) });
  world = tick.state;
  let trip = world.householdGoods.households[household.id].shoppingTrip;
  check(!!trip && trip.status === 'to-market' && trip.category === 'tools', 'a household with a shortage dispatches a resident on a persisted physical goods-market trip');
  check(trip?.residentId === shopperId, 'the goods scheduler excludes unavailable household members');
  check(world.actors[shopperActorId].position.x !== goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_INTERACTION.x
    || world.actors[shopperActorId].position.z !== goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_INTERACTION.z, 'the household shopper starts at home and must walk to the goods shop');
  check(core.validatePhysicalWorldInvariants(JSON.parse(JSON.stringify(world))).length === 0, 'the outbound goods trip survives save JSON validation');

  for (let index = 0; index < 8 && world.householdGoods.households[household.id].shoppingTrip?.status === 'to-market'; index += 1) {
    world = automation.advancePhysicalWorldWithAutomation(world, ctx, { worldHourOfDay: 9 }).state;
  }
  trip = world.householdGoods.households[household.id].shoppingTrip;
  check(!!trip && trip.status === 'returning-home' && !!trip.itemId, 'the resident only checks out after reaching the physical market, then carries the bought item home');
  const purchasedItemId = trip?.itemId;
  const transactionId = `household-goods-order:${household.id}:${trip?.startedTick}:${listing.id}`;
  const transaction = world.commerce.transactions[transactionId];
  check(transaction?.actorId === shopperActorId && transaction.walletAccountId === walletAccountId,
    'the audit record distinguishes the physical shopper from the shared household wallet');
  check(transaction?.category === 'tools' && transaction.listingId === listing.id && transaction.unitPriceMinorUnits === listing.unitPriceMinorUnits,
    'the purchase audit stores the category, listing and exact quoted unit price');
    check(transaction?.qualityModifierBasisPoints === listing.qualityModifierBasisPoints && transaction.seasonModifierBasisPoints === listing.seasonModifierBasisPoints, 'the purchase history preserves the exact integer modifiers used by the listing quote');
  check(world.commerce.walletsMinorUnits[walletAccountId] === 800 - listing.unitPriceMinorUnits,
    'the household purse is debited by the exact integer-minor-unit quote');
  check(world.items[purchasedItemId].ownerId === household.id && world.items[purchasedItemId].location.containerId === trip.bagContainerId,
    'the same purchased ItemEntity is household-owned and carried in the assigned resident basket');
  const replay = commerce.buyPhysicalHempListing(world, JSON.parse(transaction.commandFingerprint), ctx);
  check(replay.ok && replay.receipt.replayed && replay.state.commerce.walletsMinorUnits[walletAccountId] === 800 - listing.unitPriceMinorUnits,
    'replaying the exact checkout command cannot debit the household twice');
  check(core.validatePhysicalWorldInvariants(world).length === 0, `the paid goods journey and audit record preserve physical invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);

  for (let index = 0; index < 8 && world.householdGoods.households[household.id].shoppingTrip; index += 1) {
    world = automation.advancePhysicalWorldWithAutomation(world, ctx, { worldHourOfDay: 10 }).state;
  }
  const storageId = world.householdGoods.households[household.id].storageContainerId;
  check(!world.householdGoods.households[household.id].shoppingTrip, 'the household goods trip clears after the resident reaches home');
  check(world.items[purchasedItemId].location.kind === 'container' && world.items[purchasedItemId].location.containerId === storageId,
    'the same physical good is deposited into the household goods chest after the return journey');
  check(world.events.some(event => event.type === 'HouseholdGoodsDelivered' && event.itemId === purchasedItemId),
    'HouseholdGoodsDelivered is emitted only after the actual chest transfer');
  check(world.commerce.markets[goods.BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID].treasuryMinorUnits === treasuryAfterProducerSale + listing.unitPriceMinorUnits,
    'the market treasury receives the exact purchase amount');
  check(core.validatePhysicalWorldInvariants(JSON.parse(JSON.stringify(world))).length === 0,
    `delivered goods, wallet balances and purchase history survive the save/load JSON boundary: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);

  console.log(`Physical household goods checks passed: ${assertions} assertions.`);
} finally {
  await rm(buildDir, { recursive: true, force: true });
}

function goodsMarketListing(world, marketId) {
  return Object.values(world.commerce.listings).find(entry => entry.marketId === marketId);
}
