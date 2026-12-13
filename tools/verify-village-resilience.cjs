#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
let ts;
try { ts = require('typescript'); }
catch {
  const fallback = process.env.TYPESCRIPT_PATH || '/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js';
  ts = require(fallback);
}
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

const root = path.resolve(__dirname, '..');
const { initialEconomy, advanceEconomyHour, isEconomyState } = require(path.join(root, 'src/simulation/economy.ts'));
const { isVillageWorld } = require(path.join(root, 'src/simulation/villages.ts'));
const { isMaterialLedgerState } = require(path.join(root, 'src/simulation/materialLedger.ts'));

const DAYS = 120;
const HARVEST_SHOCK_START = 31;
const HARVEST_SHOCK_DAYS = 90;
const HAUTES_TIGES_SHOCK_START = 31;
const HAUTES_TIGES_SHOCK_DAYS = 90;
const CONVOY_DELAY_START = 35;
const CONVOY_DELAY_DAYS = 28;
const CONVOY_DELAY_HOURS = 24 * 21;
const GRAIN_SEED_RESERVE = 2;
const VILLAGES = ['val_morne', 'basse_rive', 'hautes_tiges'];
const permanentResidents = residents => residents.filter(resident => resident.residentType !== 'itinerant');

let state = initialEconomy();
const openingMoney = state.community.regionalTreasury
  + Object.values(state.community.settlements).reduce((sum, settlement) => sum + settlement.treasury, 0)
  + state.community.residents.reduce((sum, resident) => sum + resident.wallet, 0);
const grainLostToBlight = { val_morne: 0, hautes_tiges: 0 };
let firstShortage = null;
const minimumStocks = { val_morne: { bread: Number.POSITIVE_INFINITY, grain: Number.POSITIVE_INFINITY }, hautes_tiges: { bread: Number.POSITIVE_INFINITY, grain: Number.POSITIVE_INFINITY } };
const delayedConvoys = [];

for (let tick = 0; tick < DAYS * 24; tick += 1) {
  state = advanceEconomyHour(state);
  const day = state.day;
  const hour = state.hour;

  // Scenario 1: the Basse-Rive -> Val-Morne bread corridor is delayed for
  // three weeks. Cargo remains in transit and is delivered later; it is not
  // destroyed, duplicated, or credited early.
  if (day >= CONVOY_DELAY_START && day < CONVOY_DELAY_START + CONVOY_DELAY_DAYS && hour === 21) {
    const alreadyDelayed = new Set(delayedConvoys.map(item => item.id));
    const matching = state.community.shipments.filter(shipment =>
      !shipment.returning && shipment.from === 'basse_rive' && shipment.to === 'val_morne'
      && shipment.good === 'pain' && !alreadyDelayed.has(shipment.id));
    if (matching.length > 0) {
      const matchingIds = new Set(matching.map(shipment => shipment.id));
      const shipments = state.community.shipments.map(shipment => {
        if (!matchingIds.has(shipment.id)) return shipment;
        delayedConvoys.push({ id: shipment.id, day, hour, baseDuration: shipment.duration, addedDelayHours: CONVOY_DELAY_HOURS });
        return { ...shipment, duration: shipment.duration + CONVOY_DELAY_HOURS };
      });
      state = { ...state, community: { ...state.community, shipments } };
    }
  }

  // Scenario 2: nine consecutive 10-day periods of severe grain blight in
  // Val-Morne and Hautes-Tiges. At each daily close, grain stock above the
  // two-unit planting reserve is lost, leaving enough grain for the next sowing. This is a physical crop loss in the test fixture, not a free grant.
  if (hour === 23) {
    const affectedVillages = [];
    if (day >= HARVEST_SHOCK_START && day < HARVEST_SHOCK_START + HARVEST_SHOCK_DAYS) affectedVillages.push('val_morne');
    if (day >= HAUTES_TIGES_SHOCK_START && day < HAUTES_TIGES_SHOCK_START + HAUTES_TIGES_SHOCK_DAYS) affectedVillages.push('hautes_tiges');
    if (affectedVillages.length > 0) {
      const community = { ...state.community, settlements: { ...state.community.settlements } };
      for (const villageId of affectedVillages) {
        const settlement = { ...community.settlements[villageId], stock: { ...community.settlements[villageId].stock } };
        const loss = Math.max(0, settlement.stock.ble - GRAIN_SEED_RESERVE);
        grainLostToBlight[villageId] += loss;
        settlement.stock.ble = GRAIN_SEED_RESERVE;
        community.settlements[villageId] = settlement;
      }
      state = { ...state, community };
    }
  }

  for (const villageId of ['val_morne', 'hautes_tiges']) {
    const settlement = state.community.settlements[villageId];
    minimumStocks[villageId].bread = Math.min(minimumStocks[villageId].bread, settlement.stock.pain);
    minimumStocks[villageId].grain = Math.min(minimumStocks[villageId].grain, settlement.stock.ble);
  }
  if (!firstShortage && state.community.shortages > 0) {
    firstShortage = { day, hour, shortages: state.community.shortages, meals: state.community.totalMeals };
  }
}

const world = state.community;
const permanent = permanentResidents(world.residents);
const itinerants = world.residents.filter(resident => resident.residentType === 'itinerant');
const expectedMeals = 37 * 3 * DAYS;
const closingMoney = world.regionalTreasury
  + Object.values(world.settlements).reduce((sum, settlement) => sum + settlement.treasury, 0)
  + world.residents.reduce((sum, resident) => sum + resident.wallet, 0);
const totalWageArrears = world.residents.reduce((sum, resident) => sum + resident.unpaidWages, 0);
const totalTradeDebt = world.tradeCredits.reduce((sum, credit) => sum + credit.amount, 0);

assert.equal(delayedConvoys.length, 4, 'four weekly bread convoys should be delayed during the corridor incident');
assert.ok(delayedConvoys.every(item => item.addedDelayHours === CONVOY_DELAY_HOURS), 'each delayed convoy keeps its original cargo and receives a three-week delay');
assert.ok(grainLostToBlight.val_morne >= 50 && grainLostToBlight.hautes_tiges >= 50, `the blight should destroy a measurable harvest surplus in both villages; actual=${JSON.stringify(grainLostToBlight)}`);
assert.equal(world.totalMeals, expectedMeals, 'the 37 permanent residents still receive all three daily meals');
assert.equal(world.shortages, 0, 'the delayed corridor and harvest shock do not create food or water shortages');
assert.ok(permanent.every(resident => resident.needs.health >= 95 && resident.mood === 'content'), 'permanent resident health and wellbeing remain stable');
assert.equal(permanent.length, 37, 'the permanent census remains 37');
assert.equal(itinerants.length, 3, 'all three itinerant actors remain present');
assert.ok(Object.values(world.settlements).every(settlement => settlement.stock.pain > 0 && settlement.stock.eau > 0), 'all villages end with positive bread and water stocks');
assert.ok(totalWageArrears < 0.02, 'the shock does not create unpaid wages');
assert.ok(Math.abs(totalTradeDebt - (world.totalCreditIssued - world.totalCreditRepaid)) < 0.02, 'trade debt remains reconciled');
assert.ok(Math.abs(closingMoney - openingMoney) <= 0.02, 'all scenario money transfers remain conserved');
assert.ok(isEconomyState(state) && isVillageWorld(world) && isMaterialLedgerState(state.logistics), 'the final scenario state passes the full economy, world, and ledger schemas');

console.log(JSON.stringify({
  test: 'deterministic-village-resilience',
  version: require(path.join(root, 'package.json')).version,
  days: DAYS,
  simulatedHours: DAYS * 24,
  incidents: {
    breadCorridor: { from: 'basse_rive', to: 'val_morne', shipmentsDelayed: delayedConvoys.length, addedDelayDays: CONVOY_DELAY_HOURS / 24, shipments: delayedConvoys },
    grainBlight: { villages: { val_morne: { startDay: HARVEST_SHOCK_START, days: HARVEST_SHOCK_DAYS }, hautes_tiges: { startDay: HAUTES_TIGES_SHOCK_START, days: HAUTES_TIGES_SHOCK_DAYS } }, retainedSeedReserve: GRAIN_SEED_RESERVE, grainDestroyed: grainLostToBlight },
  },
  firstShortage,
  mealsServed: world.totalMeals,
  expectedMeals,
  shortages: world.shortages,
  minimumHealth: Math.min(...permanent.map(resident => resident.needs.health)),
  satisfiedResidents: permanent.filter(resident => resident.mood === 'content').length,
  totalWageArrears: Number(totalWageArrears.toFixed(2)),
  tradeDebtOutstanding: Number(totalTradeDebt.toFixed(2)),
  moneyConserved: Number((closingMoney - openingMoney).toFixed(2)),
  minimumStocksDuringIncident: minimumStocks,
  villageClosingStocks: Object.fromEntries(VILLAGES.map(id => [id, {
    bread: world.settlements[id].stock.pain,
    water: world.settlements[id].stock.eau,
    grain: world.settlements[id].stock.ble,
  }])),
  itinerants: itinerants.map(resident => ({ id: resident.id, meals: resident.meals, hunger: resident.needs.hunger, health: resident.needs.health })),
  economyValid: isEconomyState(state),
  worldValid: isVillageWorld(world),
  ledgerValid: isMaterialLedgerState(state.logistics),
}, null, 2));
