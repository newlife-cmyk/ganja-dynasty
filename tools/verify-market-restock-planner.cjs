#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
let ts;
try { ts = require('typescript'); }
catch { ts = require(process.env.TYPESCRIPT_PATH || '/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); }
require.extensions['.ts'] = (module, filename) => {
  const fs = require('node:fs');
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    reportDiagnostics: true,
  });
  const errors = (output.diagnostics || []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `TypeScript syntax error in ${filename}`);
  module._compile(output.outputText, filename);
};
const { initialVillageWorld, advanceVillageWorld, normalizeVillageWorld, isVillageWorld } = require(path.join(root, 'src/simulation/villages.ts'));
const { chooseMarketRestockPlan, chooseWorkshopRecipe } = require(path.join(root, 'src/simulation/workshopProduction.ts'));
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }

function baseSettlement(village = 'basse_rive') {
  const world = initialVillageWorld();
  const settlement = world.settlements[village];
  for (const good of Object.keys(settlement.stock)) settlement.stock[good] = 0;
  settlement.marketStock = {};
  settlement.marketDemand = {};
  return { world, settlement };
}

// Demand wins over fixed assortment order, while only real surplus may be listed.
{
  const { settlement } = baseSettlement('basse_rive');
  settlement.stock.pain = 18;
  settlement.stock.savon = 7;
  settlement.marketDemand = { savon: 6 };
  const plan = chooseMarketRestockPlan('basse_rive', settlement);
  equal(plan?.good, 'savon', 'a high soap backlog outranks the first-listed bread assortment');
  equal(plan?.demand, 6, 'plan exposes the persisted demand signal');
  equal(plan?.amount, 3, 'one restock batch is capped at three units');
  equal(settlement.stock.savon, 7, 'planning never consumes source stock');
  equal(settlement.marketStock.savon ?? 0, 0, 'planning never writes shelf stock');
}

// Household and recipe reserves are protected before market stock can be moved.
{
  const { settlement } = baseSettlement('basse_rive');
  settlement.stock.pain = 8;
  settlement.marketDemand = { pain: 24 };
  const plan = chooseMarketRestockPlan('basse_rive', settlement);
  equal(plan?.good, 'pain', 'bread demand selects the bread candidate');
  equal(plan?.amount, 3, 'only the three units above the protected reserve are available');
  equal(plan?.availableStock, 3, 'available stock is net of the five-loaf safety reserve');
}
{
  const { settlement } = baseSettlement('basse_rive');
  settlement.stock.pain = 5;
  settlement.marketDemand = { pain: 24 };
  equal(chooseMarketRestockPlan('basse_rive', settlement), null, 'no market restock can consume the protected bread reserve');
}

// A demand-weighted plan is surfaced as a normal, ledger-backed workshop task.
{
  const { world, settlement } = baseSettlement('basse_rive');
  settlement.stock.toile = 12;
  settlement.stock.pain = 10;
  settlement.marketDemand = { toile: 4 };
  const merchant = world.residents.find(person => person.profession === 'marchand' && person.village === 'basse_rive');
  const recipe = chooseWorkshopRecipe(merchant, settlement, world, 9);
  equal(recipe?.id, 'market_restock_toile', 'merchant receives the demand-weighted restock task');
  equal(recipe?.target, 'market', 'restock target remains the physical market shelf bridge');
  equal(recipe?.inputs.toile, 3, 'recipe input equals its real, capped stock transfer');
  equal(recipe?.outputs.toile, 3, 'recipe output exactly equals the reserved input');
}

// In Val-Morne, the existing herbalist covers one additional market shift because there is no dedicated merchant.
{
  const { world, settlement } = baseSettlement('val_morne');
  settlement.stock.savon = 7;
  settlement.stock.pain = 8;
  settlement.marketDemand = { savon: 5 };
  const herbalist = world.residents.find(person => person.id === 'tess');
  check(!world.residents.some(person => person.village === 'val_morne' && person.profession === 'marchand'), 'Val-Morne has no dedicated merchant in the current roster');
  const marketShift = chooseWorkshopRecipe(herbalist, settlement, world, 9);
  equal(marketShift?.id, 'market_restock_savon', 'Val-Morne herbalist covers market restock at the extra 09:00 shift');
  equal(marketShift?.target, 'market', 'herbalist restock is still a physical market-targeted workshop task');
  equal(marketShift?.inputs.savon, 3, 'herbalist restock transfers only real surplus soap');
  equal(chooseWorkshopRecipe(herbalist, settlement, world, 10)?.id, 'herbal_balm', 'herbalist retains the balm production shift');
  equal(chooseWorkshopRecipe(herbalist, settlement, world, 14)?.id, 'herbal_soap', 'herbalist retains the afternoon soap production shift');
}

// Stockout demand is actionable but bounded, and successful purchases clear it.
{
  let world = initialVillageWorld();
  for (const resident of world.residents.filter(person => person.village === 'val_morne')) {
    resident.needs.hunger = 0;
    resident.needs.health = 100;
    resident.needs.clothing = 100;
    resident.unpaidWages = 0;
  }
  const customer = world.residents.find(person => person.id === 'mara');
  customer.needs.hunger = 100;
  customer.wallet = 100;
  for (let attempt = 0; attempt < 27; attempt += 1) {
    const day = 1 + attempt * 3;
    world = advanceVillageWorld(world, day, 18);
  }
  equal(world.settlements.val_morne.marketDemand.pain, 24, 'per-good restock queue caps at 24 units after repeated stockouts');
  equal(world.residents.find(person => person.id === 'mara').marketUnmetDemand, 27, 'raw failed-attempt telemetry remains complete and is not capped');
}
{
  const world = initialVillageWorld();
  const settlement = world.settlements.val_morne;
  const customer = world.residents.find(person => person.id === 'mara');
  for (const resident of world.residents.filter(person => person.village === 'val_morne' && person.id !== 'mara')) {
    resident.needs.hunger = 0; resident.needs.health = 100; resident.needs.clothing = 100;
  }
  customer.needs.hunger = 95;
  customer.wallet = 10;
  settlement.marketStock.pain = 1;
  settlement.marketDemand = { pain: 3 };
  const next = advanceVillageWorld(world, 1, 18);
  equal(next.residents.find(person => person.id === 'mara').marketPurchases, 1, 'successful sale is still processed through the household market');
  equal(next.settlements.val_morne.marketDemand.pain, 2, 'one successful purchase clears one queued demand unit');
  equal(next.settlements.val_morne.marketStock.pain, 0, 'sale consumes exactly one shelf unit');
  check(isVillageWorld(next), 'market demand queue preserves the village schema');
}

// A buyer who cannot pay must not trigger a supplier to refill that item.
{
  let world = initialVillageWorld();
  const customer = world.residents.find(person => person.id === 'mara');
  for (const resident of world.residents.filter(person => person.village === 'val_morne' && person.id !== 'mara')) {
    resident.needs.hunger = 0; resident.needs.health = 100; resident.needs.clothing = 100;
    resident.unpaidWages = 0;
  }
  customer.needs.hunger = 100;
  customer.wallet = 0;
  customer.unpaidWages = 0;
  world.settlements.val_morne.marketStock.pain = 1;
  world = advanceVillageWorld(world, 1, 18);
  equal(world.residents.find(person => person.id === 'mara').marketUnmetDemand, 1, 'unaffordable demand remains visible in raw telemetry');
  equal(world.settlements.val_morne.marketUnaffordable, 1, 'unaffordable counter records the refusal');
  equal(world.settlements.val_morne.marketDemand.pain ?? 0, 0, 'unaffordable attempt does not create a restock order');
}

// A pre-marker v12 save must clear ambiguous history and stamp the queue
// when the first real stockout occurs during a live tick (without a reload).
{
  let world = initialVillageWorld();
  for (const settlement of Object.values(world.settlements)) delete settlement.marketDemandVersion;
  world.settlements.val_morne.marketDemand = { pain: 24 };
  world.settlements.val_morne.marketStock.pain = 0;
  for (const resident of world.residents.filter(person => person.village === 'val_morne' && person.id !== 'mara')) {
    resident.needs.hunger = 0; resident.needs.health = 100; resident.needs.clothing = 100;
    resident.unpaidWages = 0;
  }
  const customer = world.residents.find(person => person.id === 'mara');
  customer.needs.hunger = 100; customer.wallet = 100; customer.unpaidWages = 0;
  world = advanceVillageWorld(world, 1, 18);
  equal(world.settlements.val_morne.marketDemandVersion, 1, 'live legacy tick stamps stockout-only queue semantics');
  equal(world.settlements.val_morne.marketDemand.pain, 1, 'live legacy tick discards ambiguous backlog then records this real stockout');
  const reloaded = normalizeVillageWorld(world);
  equal(reloaded.settlements.val_morne.marketDemand.pain, 1, 'newly stamped queue survives save normalization');
}

// Old v12 saves without a queue load safely; malformed queues are rejected.
{
  const legacy = initialVillageWorld();
  for (const settlement of Object.values(legacy.settlements)) {
    settlement.marketDemand = { pain: 12, savon: 4 };
    delete settlement.marketDemandVersion;
  }
  const migrated = normalizeVillageWorld(legacy);
  check(isVillageWorld(migrated), 'legacy v12 world without demand semantics remains compatible');
  for (const settlement of Object.values(migrated.settlements)) {
    check(Object.keys(settlement.marketDemand ?? {}).length === 0, 'legacy mixed-attempt queue is cleared rather than treated as payable demand');
    equal(settlement.marketDemandVersion, 1, 'normalized world upgrades the demand semantics marker');
  }
  const current = initialVillageWorld();
  current.settlements.basse_rive.marketDemand = { pain: 7, savon: 2 };
  current.settlements.basse_rive.marketDemandVersion = 1;
  const currentReload = normalizeVillageWorld(current);
  equal(currentReload.settlements.basse_rive.marketDemand.pain, 7, 'new v1 stockout queue survives normalization');
  equal(currentReload.settlements.basse_rive.marketDemand.savon, 2, 'all current actionable goods survive normalization');
  const invalid = initialVillageWorld();
  invalid.settlements.basse_rive.marketDemand = { savon: 25 };
  check(!isVillageWorld(invalid), 'queue values above the configured cap are rejected');
  const invalidGood = initialVillageWorld();
  invalidGood.settlements.basse_rive.marketDemand = { unknown_good: 1 };
  check(!isVillageWorld(invalidGood), 'unknown goods cannot enter the restock queue');
  const invalidVersion = initialVillageWorld();
  invalidVersion.settlements.basse_rive.marketDemandVersion = 2;
  check(!isVillageWorld(invalidVersion), 'unknown demand semantics versions are rejected');
}

console.log(`Market restock planner: ${assertions} assertions passed; demand weighting, reserve protection, batch cap, stockout-only demand, queue saturation and discharge, legacy live-tick migration, workshop integration and v12 semantics migration verified.`);
