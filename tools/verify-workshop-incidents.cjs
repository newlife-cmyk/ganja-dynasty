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
    fileName: filename, reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const errors = (output.diagnostics || []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `${filename} must transpile without syntax errors`);
  module._compile(output.outputText, filename);
};
const { initialEconomy, advanceEconomyHour, isEconomyState } = require(path.join(root, 'src/simulation/economy.ts'));
const { initialVillageWorld, advanceVillageWorld, isVillageWorld } = require(path.join(root, 'src/simulation/villages.ts'));
const { isMaterialLedgerState } = require(path.join(root, 'src/simulation/materialLedger.ts'));
const {
  assertValidWorkshopIncidentSchedule, isWorkshopIncidentSchedule,
  getActiveWorkshopIncident, getWorkshopIncidentTransitions,
  calculateFoodReservePlan,
} = require(path.join(root, 'src/simulation/workshopIncidents.ts'));
const version = require(path.join(root, 'package.json')).version;
let assertions = 0;
function check(condition, message) { assert.ok(condition, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }

const valid = [{ id: 'br-bakery-test', village: 'basse_rive', facility: 'bakery', startDay: 40, startHour: 7, durationHours: 72, cause: 'mechanical_failure' }];
check(isWorkshopIncidentSchedule(valid), 'a well-formed, dated bakery incident is accepted');
equal(getActiveWorkshopIncident(valid, 'basse_rive', 'bakery', 40, 7)?.id, valid[0].id, 'the incident is active at its exact start hour');
equal(getActiveWorkshopIncident(valid, 'basse_rive', 'bakery', 43, 7), null, 'the facility is available at the exact automatic repair hour');
equal(getWorkshopIncidentTransitions(valid, 40, 7)[0]?.transition, 'started', 'the outage start transition is emitted once at its start hour');
equal(getWorkshopIncidentTransitions(valid, 43, 7)[0]?.transition, 'repaired', 'the repair transition is emitted once at its end hour');
check(!isWorkshopIncidentSchedule([{ ...valid[0], durationHours: 0 }]), 'zero-duration incidents are rejected');
check(!isWorkshopIncidentSchedule([valid[0], { ...valid[0], id: 'overlap', startHour: 8 }]), 'overlapping incidents for one facility are rejected');
check(!isWorkshopIncidentSchedule([valid[0], { ...valid[0], id: 'duplicate' }]), 'same-facility duplicate time windows are rejected');
check(!isWorkshopIncidentSchedule([
  { ...valid[0], id: 'long-mill', facility: 'mill', startDay: 1, startHour: 0, durationHours: 48 },
  { ...valid[0], id: 'interleaved-bakery', facility: 'bakery', startDay: 1, startHour: 6, durationHours: 4 },
  { ...valid[0], id: 'overlap-mill-after-bakery', facility: 'mill', startDay: 1, startHour: 12, durationHours: 2 },
]), 'same-facility overlaps are rejected even when another facility is interleaved chronologically');
assert.throws(() => assertValidWorkshopIncidentSchedule([{ ...valid[0], startHour: 24 }]), /Planning d’incidents/);
assertions += 1;

const reserve3 = calculateFoodReservePlan(14, 72);
const reserve5 = calculateFoodReservePlan(14, 120);
const reserve7 = calculateFoodReservePlan(14, 168);
const reserve7WithExistingBread = calculateFoodReservePlan(14, 168, { currentBreadStock: 68 });
equal(reserve3.dailyBreadDemand, 12, 'Basse-Rive requires twelve loaves per day for three resident meal windows');
equal(reserve3.requiredBreadForBakeryOutage, 48, 'the three-day oven buffer covers three repair days plus one day of margin');
equal(reserve5.requiredFlourForMillOutage, 24, 'the five-day mill buffer uses actual bread-to-flour conversion plus one margin day when no bread is pre-stocked');
equal(reserve7WithExistingBread.requiredFlourForMillOutage, 10, 'existing bread reduces the additional flour required for a mill outage');
equal(reserve7WithExistingBread.requiredGrainForMillOutage, 20, 'the flour gap is converted into real grain input requirements');
check(reserve7.recoveryDaysAfterBakeryRepair !== null && reserve7.recoveryDaysAfterBakeryRepair >= reserve7.repairDays, 'recovery time accounts for actual oven daily capacity and demand');

// A real in-progress bread task must pause with its inputs intact, then resume after repair.
let taskWorld = advanceVillageWorld(initialVillageWorld(), 1, 9);
const elio = taskWorld.residents.find(resident => resident.id === 'elio');
check(Boolean(elio?.workTask), 'Elio has an actual bakery task before the incident');
const pausedTask = JSON.stringify(elio.workTask);
const shortIncident = [{ id: 'pause-bakery-task', village: 'basse_rive', facility: 'bakery', startDay: 1, startHour: 10, durationHours: 2, cause: 'mechanical_failure' }];
taskWorld = advanceVillageWorld(taskWorld, 1, 10, undefined, shortIncident);
equal(JSON.stringify(taskWorld.residents.find(resident => resident.id === 'elio')?.workTask), pausedTask, 'an interrupted task and its reserved inputs are frozen, not discarded');
equal(taskWorld.residents.find(resident => resident.id === 'elio')?.activity.includes('four indisponible'), true, 'the affected worker reports the active outage');
taskWorld = advanceVillageWorld(taskWorld, 1, 11, undefined, shortIncident);
equal(JSON.stringify(taskWorld.residents.find(resident => resident.id === 'elio')?.workTask), pausedTask, 'the task remains frozen throughout the outage');
taskWorld = advanceVillageWorld(taskWorld, 1, 12, undefined, shortIncident);
equal(taskWorld.events.some(event => event.text.includes('four réparé et remis en service')), true, 'repair is logged at the exact recovery hour');

function advanceTo(state, day, hour, incidents) {
  while (state.day < day || (state.day === day && state.hour < hour)) state = advanceEconomyHour(state, incidents);
  return state;
}
const baseState = advanceTo(initialEconomy(), 40, 6, undefined);
const scenarios = [];
for (const facility of ['mill', 'bakery']) {
  for (const days of [3, 5, 7]) {
    const schedule = [{
      id: `br-${facility}-${days}d`, village: 'basse_rive', facility,
      startDay: 40, startHour: 7, durationHours: days * 24,
      cause: 'mechanical_failure',
    }];
    let state = JSON.parse(JSON.stringify(baseState));
    let firstShortage = null;
    const openingFood = state.community.settlements.basse_rive;
    const reservePlan = calculateFoodReservePlan(openingFood.population, days * 24, { currentBreadStock: openingFood.stock.pain });
    const openingBreadEquivalent = openingFood.stock.pain + openingFood.stock.farine * 3;
    let mealsAtStart = state.community.totalMeals;
    const closingDay = 40 + days + 5;
    let observedWorkerTaskAtRepair = false;
    let startedEvent = false;
    let repairedEvent = false;
    while (state.day < closingDay || (state.day === closingDay && state.hour < 6)) {
      const beforeMeals = state.community.totalMeals;
      state = advanceEconomyHour(state, schedule);
      startedEvent ||= state.community.events.some(event => event.text.includes(`${facility === 'mill' ? 'moulin' : 'four'} arrêté`));
      repairedEvent ||= state.community.events.some(event => event.text.includes(`${facility === 'mill' ? 'moulin' : 'four'} réparé et remis en service`));
      const expectedAtMeal = [7, 13, 19].includes(state.hour) ? 37 : 0;
      if (expectedAtMeal && state.community.totalMeals - beforeMeals < expectedAtMeal && !firstShortage) {
        firstShortage = { day: state.day, hour: state.hour, missing: expectedAtMeal - (state.community.totalMeals - beforeMeals) };
      }
      if (state.day === 40 + days && state.hour >= 7 && state.hour <= 15) {
        const worker = state.community.residents.find(resident => resident.village === 'basse_rive' && resident.profession === (facility === 'mill' ? 'meunier' : 'boulanger'));
        if (worker && worker.workTask) observedWorkerTaskAtRepair = true;
      }
    }
    const world = state.community;
    const expectedMeals = 37 * 3 * (closingDay - 1 - 39); // days 40 through closingDay-1
    const permanentMeals = world.totalMeals - mealsAtStart;
    const result = {
      facility, outageDays: days, scenarioDays: closingDay - 40,
      openingFoodReserve: { bread: openingFood.stock.pain, flour: openingFood.stock.farine, breadEquivalent: openingBreadEquivalent, requiredBread: reservePlan.requiredBreadForBakeryOutage, flourGapForMill: reservePlan.requiredFlourForMillOutage },
      firstShortage, mealsServedDuringScenario: permanentMeals,
      expectedMealsDuringScenario: expectedMeals,
      shortages: world.shortages,
      closingBread: world.settlements.basse_rive.stock.pain,
      closingFlour: world.settlements.basse_rive.stock.farine,
      closingGrain: world.settlements.basse_rive.stock.ble,
      outageLogged: startedEvent, repairLogged: repairedEvent,
      workerTaskObservedAfterRepair: observedWorkerTaskAtRepair,
      economyValid: isEconomyState(state), worldValid: isVillageWorld(world), ledgerValid: isMaterialLedgerState(state.logistics),
    };
    check(startedEvent, `${facility}/${days}d: outage start is visible in the event log`);
    check(repairedEvent, `${facility}/${days}d: automatic repair is visible in the event log`);
    equal(permanentMeals, expectedMeals, `${facility}/${days}d: all permanent residents receive every scheduled meal`);
    check(firstShortage === null, `${facility}/${days}d: there is no first missed meal`);
    check(world.shortages === 0, `${facility}/${days}d: no food or water shortage is recorded`);
    check(observedWorkerTaskAtRepair, `${facility}/${days}d: the affected worker resumes production after repair`);
    check(result.openingFoodReserve.breadEquivalent >= result.openingFoodReserve.requiredBread, `${facility}/${days}d: stored bread/flour covers the calculated repair reserve`);
    check(result.economyValid && result.worldValid && result.ledgerValid, `${facility}/${days}d: all closing schemas remain valid`);
    scenarios.push(result);
  }
}

console.log(JSON.stringify({
  test: 'explicit-workshop-incidents', version, assertions,
  incidentModel: 'deterministic start, facility-specific production pause, frozen work orders, automatic repair and resume',
  reservePlans: { threeDays: reserve3, fiveDays: reserve5, sevenDays: reserve7, sevenDaysWithExistingBread: reserve7WithExistingBread },
  scenarios,
}, null, 2));
