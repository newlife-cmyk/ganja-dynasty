#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..');
let ts;
try { ts = require('typescript'); }
catch { ts = require(process.env.TYPESCRIPT_PATH || '/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); }
require.extensions['.ts'] = (module, filename) => {
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, reportDiagnostics: true,
  });
  const errors = (output.diagnostics || []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `TypeScript syntax error in ${filename}`);
  module._compile(output.outputText, filename);
};
const { initialEconomy, advanceEconomyHour, isEconomyState } = require(path.join(root, 'src/simulation/economy.ts'));
let assertions = 0;
function check(condition, message) { assert.ok(condition, message); assertions += 1; }

const ticks = 96;
const cut = 37;
let continuous = initialEconomy();
for (let i = 0; i < ticks; i += 1) continuous = advanceEconomyHour(continuous);

let resumed = initialEconomy();
for (let i = 0; i < cut; i += 1) resumed = advanceEconomyHour(resumed);
const persisted = JSON.stringify(resumed);
resumed = JSON.parse(persisted);
check(isEconomyState(resumed), 'JSON checkpoint is accepted by the economy validator');
for (let i = cut; i < ticks; i += 1) resumed = advanceEconomyHour(resumed);
check(isEconomyState(continuous) && isEconomyState(resumed), 'continuous and resumed states remain valid');
assert.deepEqual(resumed, continuous, 'resumed simulation must be byte-equivalent to uninterrupted deterministic simulation');
assertions += 1;
check(resumed.community.totalMeals === continuous.community.totalMeals, 'meal distribution is identical across checkpoint boundary');
check(resumed.logistics.transactionReceipts && Object.keys(resumed.logistics.transactionReceipts).length > 0, 'physical receipts survive JSON checkpoint');
console.log(`Economy checkpoint resume: ${assertions} assertions passed; 96 ticks continuous and JSON-resumed states are deeply equal.`);
