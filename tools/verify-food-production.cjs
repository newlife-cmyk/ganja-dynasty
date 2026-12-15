#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
let ts;
try { ts = require('typescript'); } catch { ts = require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); }
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, { fileName: filename, reportDiagnostics: true, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const errors = (output.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `${filename} must transpile without syntax errors`);
  module._compile(output.outputText, filename);
};
const { initialEconomy, advanceEconomyHour } = require(path.join(root, 'src/simulation/economy.ts'));
let state = initialEconomy();
for (let tick = 0; tick < 15 * 24; tick += 1) state = advanceEconomyHour(state);
const world = state.community;
assert.equal(world.totalMeals, 1665, '15 jours intégrés doivent servir 1 665 repas.');
assert.equal(world.shortages, 0, 'Aucune pénurie alimentaire ou hydrique pendant 15 jours.');
assert.ok(world.residents.filter(resident => resident.residentType !== 'itinerant').every(resident => resident.needs.health === 100 && resident.mood === 'content'), 'Les habitants permanents doivent rester en bonne santé et satisfaits.');
assert.equal(world.residents.filter(resident => resident.residentType === 'itinerant').length, 3, 'Trois acteurs itinérants participent au monde sans gonfler le recensement.');
for (const settlement of Object.values(world.settlements)) {
  assert.ok(settlement.stock.pain > 0 && settlement.stock.eau > 0, `${settlement.name}: réserves alimentaires et hydriques positives.`);
  assert.ok(settlement.stock.ble >= 0 && settlement.stock.farine >= 0 && settlement.stock.compost >= 0, `${settlement.name}: stocks non négatifs.`);
}
assert.ok(world.totalHarvest > 0 && world.totalFiber > 0, 'La filière chanvre reste active en parallèle de la culture vivrière.');
assert.ok(Object.keys(state.logistics.transactionReceipts).length > 0, 'Les sorties de production sont passées par le ledger intégré.');
console.log('Food production integration: 15 days, 1,665 meals, zero shortages, health 100/100, all three villages stocked.');
