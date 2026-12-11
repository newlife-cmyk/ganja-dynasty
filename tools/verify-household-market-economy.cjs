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
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(output.outputText, filename);
};
const { initialVillageWorld, advanceVillageWorld, isVillageWorld } = require(path.join(root, 'src/simulation/villages.ts'));
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions++; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions++; }
function close(actual, expected, message) { assert.ok(Math.abs(actual - expected) < 0.00001, `${message}: ${actual} !== ${expected}`); assertions++; }
function cash(world) {
  return world.regionalTreasury + Object.values(world.settlements).reduce((sum, settlement) => sum + settlement.treasury, 0)
    + world.residents.reduce((sum, resident) => sum + resident.wallet, 0);
}
function setup({ shelf = 1, wallet = 10, arrears = 0 } = {}) {
  const world = initialVillageWorld();
  for (const resident of world.residents.filter(person => person.village === 'val_morne')) {
    resident.wallet = 0;
    resident.needs.hunger = 0;
    resident.needs.health = 100;
    resident.needs.clothing = 100;
  }
  const customer = world.residents.find(person => person.id === 'mara');
  customer.wallet = wallet;
  customer.unpaidWages = arrears;
  customer.needs.hunger = 90;
  world.settlements.val_morne.marketStock.pain = shelf;
  world.settlements.val_morne.prices.pain = 4;
  return { world, customerId: customer.id };
}

// 1) A real purchase debits one shelf unit and moves cash into the village treasury.
{
  const { world, customerId } = setup();
  const before = cash(world);
  const shelfBefore = world.settlements.val_morne.marketStock.pain;
  const next = advanceVillageWorld(world, 1, 18);
  const customer = next.residents.find(person => person.id === customerId);
  equal(next.settlements.val_morne.marketStock.pain, shelfBefore - 1, 'purchase debits exactly one item from the staffed market shelf');
  equal(customer.marketPurchases, 1, 'resident purchase counter increments once');
  equal(customer.marketSpent, 4, 'resident spending counter records the exact price');
  equal(customer.lastMarketStatus, 'achete', 'successful purchase records its outcome');
  equal(next.settlements.val_morne.marketSales, 1, 'settlement sales counter increments');
  equal(next.settlements.val_morne.marketRevenue, 4, 'settlement market revenue records the sale');
  close(cash(next), before, 'market purchase transfers money without minting currency');
  check(isVillageWorld(next), 'purchase preserves the village world schema');
  // Replaying the same day/hour cannot charge the same resident twice.
  const replay = advanceVillageWorld(next, 1, 18);
  equal(replay.residents.find(person => person.id === customerId).marketPurchases, 1, 'same-day replay cannot double-charge a resident');
  equal(replay.settlements.val_morne.marketSales, 1, 'same-day replay cannot double-record a market sale');
}

// 2) A stockout is visible and cannot debit money or goods.
{
  const { world, customerId } = setup({ shelf: 0 });
  const before = cash(world);
  const next = advanceVillageWorld(world, 1, 18);
  const customer = next.residents.find(person => person.id === customerId);
  equal(customer.lastMarketStatus, 'rupture', 'empty shelf is recorded as a stockout');
  equal(customer.marketUnmetDemand, 1, 'unmet demand increments once for the resident');
  equal(next.settlements.val_morne.marketStockouts, 1, 'settlement stockout counter increments');
  equal(next.settlements.val_morne.marketSales, 0, 'empty shelf cannot create a sale');
  close(cash(next), before, 'failed stockout attempt does not change money');
}

// 3) A stockout backs off for two days, then retries on day three of the interval.
{
  const { world, customerId } = setup({ shelf: 0 });
  const first = advanceVillageWorld(world, 1, 18);
  first.settlements.val_morne.marketStock.pain = 1;
  const day2 = advanceVillageWorld(first, 2, 18);
  const day3 = advanceVillageWorld(day2, 3, 18);
  equal(day2.residents.find(person => person.id === customerId).marketUnmetDemand, 1, 'stockout is not retried the next day');
  equal(day3.residents.find(person => person.id === customerId).marketUnmetDemand, 1, 'stockout cooldown avoids repeated daily failure events');
  const day4 = advanceVillageWorld(day3, 4, 18);
  const customer = day4.residents.find(person => person.id === customerId);
  equal(customer.marketPurchases, 1, 'resident retries after the three-day stockout interval');
  equal(day4.settlements.val_morne.marketStock.pain, 0, 'successful retry consumes the newly restocked shelf unit');
  equal(day4.settlements.val_morne.marketStockouts, 1, 'cooldown does not inflate stockout telemetry');
}

// 4) Spending is refused when it would break the resident's minimum cash reserve.
{
  const { world, customerId } = setup({ shelf: 1, wallet: 4 });
  const before = cash(world);
  const next = advanceVillageWorld(world, 1, 18);
  const customer = next.residents.find(person => person.id === customerId);
  equal(customer.lastMarketStatus, 'budget', 'purchase is refused when price plus personal reserve is unaffordable');
  equal(customer.wallet, 4, 'unaffordable purchase leaves the wallet untouched');
  equal(next.settlements.val_morne.marketStock.pain, 1, 'unaffordable purchase leaves the shelf untouched');
  equal(next.settlements.val_morne.marketUnaffordable, 1, 'settlement records the refused demand');
  close(cash(next), before, 'unaffordable attempt conserves money');
}

// 5) Budget refusal backs off, then retries after the five-day interval.
{
  const { world, customerId } = setup({ shelf: 1, wallet: 4 });
  const first = advanceVillageWorld(world, 1, 18);
  const customerDay1 = first.residents.find(person => person.id === customerId);
  equal(customerDay1.lastMarketStatus, 'budget', 'first unaffordable attempt is recorded');
  const walletRestored = { ...first, residents: first.residents.map(person => person.id === customerId ? { ...person, wallet: 10 } : person) };
  const day2 = advanceVillageWorld(walletRestored, 2, 18);
  const day5 = advanceVillageWorld(day2, 5, 18);
  equal(day2.residents.find(person => person.id === customerId).marketPurchases ?? 0, 0, 'budget refusal is not retried the next day');
  equal(day5.residents.find(person => person.id === customerId).marketPurchases ?? 0, 0, 'budget cooldown holds until the fifth day has elapsed');
  const day6 = advanceVillageWorld(day5, 6, 18);
  equal(day6.residents.find(person => person.id === customerId).marketPurchases, 1, 'resident retries after the five-day budget interval');
  equal(day6.settlements.val_morne.marketStock.pain, 0, 'successful budget retry consumes one shelf unit');
}

// 6) Outstanding wage arrears stop discretionary shopping before a debit.
{
  const { world, customerId } = setup({ shelf: 1, wallet: 20, arrears: 0.25 });
  const before = cash(world);
  const next = advanceVillageWorld(world, 1, 18);
  const customer = next.residents.find(person => person.id === customerId);
  equal(customer.lastMarketStatus, 'arriere_salaire', 'wage arrears block discretionary purchases');
  equal(customer.wallet, 20, 'wage-arrears refusal leaves the wallet untouched');
  equal(next.settlements.val_morne.marketStock.pain, 1, 'wage-arrears refusal leaves stock untouched');
  close(cash(next), before, 'wage-arrears refusal conserves money');
}

// 7) The market has a bounded daily sales capacity and exposes queue demand.
{
  const world = initialVillageWorld();
  const residents = world.residents.filter(person => person.village === 'basse_rive' && person.residentType !== 'itinerant');
  for (const resident of residents) {
    resident.wallet = 20;
    resident.unpaidWages = 0;
    resident.needs.hunger = 90;
    resident.needs.clothing = 100;
    resident.needs.health = 100;
  }
  world.settlements.basse_rive.marketStock.pain = 8;
  world.settlements.basse_rive.prices.pain = 4;
  const next = advanceVillageWorld(world, 1, 18);
  equal(next.settlements.basse_rive.marketSales, 3, 'each village keeps the three-sales daily throughput limit');
  equal(next.settlements.basse_rive.marketStock.pain, 5, 'only the three sold goods are debited');
  check(residents.some(resident => next.residents.find(person => person.id === resident.id).lastMarketStatus === 'file_attente'), 'customers beyond the daily service capacity are recorded in the queue');
  check(next.settlements.basse_rive.marketUnmetDemand > 0, 'unserved demand is visible to the economy audit');
  check(isVillageWorld(next), 'daily market capacity preserves the world schema');
}

// 8) Replacing a usable first-life outfit with a second-hand market purchase
// returns the old outfit to stock and conserves the complete garment count.
{
  const world = initialVillageWorld();
  for (const resident of world.residents.filter(person => person.village === 'basse_rive')) {
    resident.needs.hunger = 0; resident.needs.health = 100; resident.needs.clothing = 100;
  }
  const customer = world.residents.find(person => person.id === 'ravi');
  customer.needs.clothing = 40; customer.clothingCycle = 0; customer.wallet = 10;
  world.settlements.basse_rive.marketStock.vetement_occasion = 1;
  world.settlements.basse_rive.prices.vetement_occasion = 3;
  world.totalSecondHandRecovered = 1; // The shelf garment was already recovered earlier.
  const before = cash(world);
  const next = advanceVillageWorld(world, 1, 18);
  const updated = next.residents.find(person => person.id === 'ravi');
  equal(next.settlements.basse_rive.marketStock.vetement_occasion, 0, 'second-hand sale debits the displayed used garment');
  equal(next.settlements.basse_rive.stock.vetement_occasion, 1, 'the replaced first-life outfit returns to used stock');
  equal(updated.clothingCycle, 1, 'customer now wears the purchased second-hand garment');
  equal(next.totalSecondHandRecovered, 2, 'old first-life outfit is counted as recovered exactly once');
  equal(next.totalSecondHandSales, 1, 'second-hand market sale is counted exactly once');
  equal(next.settlements.basse_rive.marketSales, 1, 'transaction contributes to settlement sales');
  close(cash(next), before, 'second-hand replacement conserves money');
  check(isVillageWorld(next), 'second-hand market replacement preserves world schema');
}

// 9) Buying a new outfit also recovers the old usable outfit instead of deleting it.
{
  const world = initialVillageWorld();
  for (const resident of world.residents.filter(person => person.village === 'basse_rive')) {
    resident.needs.hunger = 0; resident.needs.health = 100; resident.needs.clothing = 100;
  }
  const customer = world.residents.find(person => person.id === 'ravi');
  customer.needs.clothing = 40; customer.clothingCycle = 0; customer.wallet = 30;
  world.settlements.basse_rive.marketStock.vetement = 1;
  world.settlements.basse_rive.prices.vetement = 18;
  const before = cash(world);
  const next = advanceVillageWorld(world, 1, 18);
  equal(next.settlements.basse_rive.marketStock.vetement, 0, 'new clothing purchase debits one shelf item');
  equal(next.settlements.basse_rive.stock.vetement_occasion, 1, 'new clothing purchase recovers the previous usable outfit');
  equal(next.totalSecondHandRecovered, 1, 'new clothing replacement increments recovery once');
  equal(next.residents.find(person => person.id === 'ravi').clothingCycle, 0, 'resident wears the purchased first-life outfit');
  close(cash(next), before, 'new clothing purchase conserves money');
  check(isVillageWorld(next), 'new clothing market replacement preserves world schema');
}

console.log(`Household market economy: ${assertions} assertions passed; affordability, wage protection, real shelf debits, unmet-attempt cooldown, sales limits, idempotent same-day retry, clothing replacement and money conservation verified.`);
