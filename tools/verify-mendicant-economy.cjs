#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
let ts;
try { ts = require('typescript'); }
catch { ts = require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); }
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    fileName: filename,
    reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const errors = (output.diagnostics || []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `${filename} must transpile without syntax errors`);
  module._compile(output.outputText, filename);
};
const villages = require(path.join(root, 'src/simulation/villages.ts'));
const economy = require(path.join(root, 'src/simulation/economy.ts'));
let assertions = 0;
function check(condition, message) { assert.ok(condition, message); assertions += 1; }
function money(world) {
  return world.regionalTreasury
    + Object.values(world.settlements).reduce((sum, settlement) => sum + settlement.treasury, 0)
    + world.residents.reduce((sum, resident) => sum + resident.wallet, 0);
}
function countByVillage(residents, village, itinerant) {
  return residents.filter(resident => resident.village === village && (resident.residentType === 'itinerant') === itinerant).length;
}

// The permanent census remains 37; itinerants are separate social actors.
const initial = villages.initialVillageWorld();
const permanent = initial.residents.filter(resident => resident.residentType !== 'itinerant');
const itinerants = initial.residents.filter(resident => resident.residentType === 'itinerant');
check(permanent.length === 37, 'the permanent census remains exactly 37 people');
check(itinerants.length === 3, 'three itinerant mendicants are registered');
for (const village of ['val_morne', 'basse_rive', 'hautes_tiges']) {
  check(countByVillage(initial.residents, village, false) === initial.settlements[village].population, `${village}: permanent census is unchanged`);
  check(countByVillage(initial.residents, village, true) === 1, `${village}: exactly one itinerant is present`);
}
check(itinerants.every(resident => resident.profession === 'mendiant' && resident.wallet === 0 && resident.unpaidWages === 0 && !resident.workTask), 'mendicants do not start with money, wages, or production tasks');
check(villages.isVillageWorld(initial), 'the initial world satisfies the persisted-world validator');

// Old saves without itinerants migrate by adding only the social actors.
const legacy = JSON.parse(JSON.stringify(initial));
legacy.residents = legacy.residents.filter(resident => resident.residentType !== 'itinerant');
for (const key of ['totalMendicantMeals', 'totalMendicantWater', 'totalMendicantPurchases', 'totalCharityDonations']) delete legacy[key];
const migrated = villages.normalizeVillageWorld(legacy);
check(migrated.residents.filter(resident => resident.residentType !== 'itinerant').length === 37, 'legacy migration preserves all permanent residents');
check(migrated.residents.filter(resident => resident.residentType === 'itinerant').length === 3, 'legacy migration adds the three itinerant actors');
check(villages.isVillageWorld(migrated), 'a migrated legacy world passes validation');
check(migrated.totalMendicantMeals === 0 && migrated.totalCharityDonations === 0, 'new social counters default safely for old saves');

// Solidarity food and water are served only after permanent needs are met.
const foodWorld = villages.initialVillageWorld();
foodWorld.residents.find(resident => resident.id === 'leon-mendiant').needs.hunger = 70;
foodWorld.settlements.val_morne.stock.pain = 13;
foodWorld.settlements.val_morne.stock.ration = 0;
const foodResult = villages.advanceVillageWorld(foodWorld, 1, 19);
check(foodResult.totalMeals === 37, 'all 37 permanent residents receive their scheduled meal across the three villages');
check(foodResult.totalMendicantMeals === 1, 'one additional meal is served from a real surplus loaf');
check(foodResult.settlements.val_morne.stock.pain === 9 && foodResult.settlements.val_morne.stock.ration === 3, 'the solidarity meal debits one actual loaf and retains the remaining portions');
check(foodResult.residents.find(resident => resident.id === 'leon-mendiant').meals === 1, 'the itinerant meal counter advances for the recipient');

const waterWorld = villages.initialVillageWorld();
waterWorld.settlements.val_morne.stock.eau = 15;
const waterResult = villages.advanceVillageWorld(waterWorld, 1, 8);
check(waterResult.totalMendicantWater >= 2, 'itinerants receive water only where a household safety buffer remains');
check(waterResult.settlements.val_morne.stock.eau >= 2, 'permanent residents are served first and the water buffer remains intact');

// Donations are transfers between wallets, not newly minted currency.
const charityWorld = villages.initialVillageWorld();
const openingCharityMoney = money(charityWorld);
const charityResult = villages.advanceVillageWorld(charityWorld, 2, 18);
check(charityResult.totalCharityDonations > 0, 'the two-day charity cadence transfers real donations');
check(Math.abs(money(charityResult) - openingCharityMoney) < 0.001, 'charity preserves total currency');
check(charityResult.residents.filter(resident => resident.residentType === 'itinerant').every(resident => resident.wallet > 0), 'each village itinerant can receive a donation');

// An itinerant can purchase a real loaf from a stocked stall; cash moves to the treasury.
const marketWorld = villages.initialVillageWorld();
for (const resident of marketWorld.residents) if (resident.residentType !== 'itinerant') resident.wallet = 0;
const marketItinerant = marketWorld.residents.find(resident => resident.id === 'leon-mendiant');
marketItinerant.wallet = 5;
marketItinerant.needs.hunger = 70;
marketWorld.settlements.val_morne.marketStock.pain = 1;
const openingMarketMoney = money(marketWorld);
const marketControl = villages.initialVillageWorld();
for (const resident of marketControl.residents) resident.wallet = 0;
const controlResult = villages.advanceVillageWorld(marketControl, 2, 18);
const marketResult = villages.advanceVillageWorld(marketWorld, 2, 18);
check(marketResult.totalMendicantPurchases === 1, 'an itinerant makes a tracked autonomous market purchase');
check(marketResult.totalMendicantMeals === 1, 'a purchased loaf counts as a meal');
check(marketResult.settlements.val_morne.marketStock.pain === 0, 'the market shelf is physically debited');
check(marketResult.settlements.val_morne.treasury - controlResult.settlements.val_morne.treasury === 4, 'the purchase credits the village treasury at the listed bread price');
check(Math.abs(money(marketResult) - openingMarketMoney) < 0.001, 'the purchase preserves total currency');

// They are consumers/social actors, never workers or wage liabilities.
const workResult = villages.advanceVillageWorld(villages.initialVillageWorld(), 7, 18);
const wageFree = workResult.residents.filter(resident => resident.residentType === 'itinerant');
check(wageFree.every(resident => resident.workHours === 0 && resident.unpaidWages === 0 && resident.workTask === null), 'mendicants never enter workshop production or payroll');

// Integrated simulation proves the actors consume real resources without displacing residents.
let state = economy.initialEconomy();
const openingIntegratedMoney = money(state.community);
for (let tick = 0; tick < 15 * 24; tick += 1) state = economy.advanceEconomyHour(state);
const integrated = state.community;
const integratedPermanent = integrated.residents.filter(resident => resident.residentType !== 'itinerant');
const integratedItinerants = integrated.residents.filter(resident => resident.residentType === 'itinerant');
check(integrated.totalMeals === 37 * 3 * 15, 'all permanent residents continue receiving three meals per day');
check(integrated.shortages === 0, 'the itinerants do not create household food or water shortages');
check(integratedPermanent.every(resident => resident.needs.health === 100 && resident.mood === 'content'), 'permanent resident health and wellbeing remain intact');
check(integrated.totalMendicantMeals > 0, 'integrated simulation records actual solidarity/purchased meals');
check(integrated.totalMendicantWater > 0, 'integrated simulation records actual water consumption');
check(integrated.totalCharityDonations > 0, 'integrated simulation records wallet-to-wallet donations');
check(integratedItinerants.every(resident => resident.wallet >= 0 && resident.unpaidWages === 0), 'itinerant accounts remain non-negative and wage-free');
check(Math.abs(money(integrated) - openingIntegratedMoney) < 0.02, 'integrated simulation conserves all money');
check(villages.isVillageWorld(integrated), 'integrated social economy remains schema-valid');

console.log(`Mendicant economy: ${assertions} assertions passed; 37 permanent residents + 3 itinerants; donations, surplus meals, water, market purchases and currency conservation verified.`);
