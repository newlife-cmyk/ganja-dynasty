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
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, reportDiagnostics: true,
  });
  const errors = (output.diagnostics || []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `TypeScript syntax error in ${filename}`);
  module._compile(output.outputText, filename);
};
const { VisualAnimationScheduler, getVisualAnimationRate } = require(path.join(root, 'src/systems/rendering/visualAnimationScheduler.ts'));
const registry = require(path.join(root, 'src/systems/rendering/npcAnimationRegistry.ts'));
let assertions = 0;
const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };
const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };

for (const tier of ['low', 'balanced', 'high']) {
  const expected = { low: 30, balanced: 36, high: 45 }[tier];
  const scheduler = new VisualAnimationScheduler();
  let updates = 0;
  for (let frame = 0; frame < 600; frame += 1) if (scheduler.shouldUpdate(1 / 60, tier)) updates += 1;
  check(Math.abs(updates - expected * 10) <= 1, `${tier} tier emits approximately ${expected} updates/sec over ten seconds`);
  equal(getVisualAnimationRate(tier), expected, `${tier} tier exposes its intended cosmetic rate`);
}

const paused = new VisualAnimationScheduler();
check(!paused.shouldUpdate(Number.NaN, 'high'), 'invalid delta is ignored');
check(!paused.shouldUpdate(0.8, 'high'), 'background-tab gap is ignored');
check(!paused.shouldUpdate(1 / 60, 'high'), 'pause does not trigger a catch-up update');

registry.clearRegisteredNpcAnimations();
const calls = [];
const dispose = registry.registerNpcAnimation(time => calls.push(time));
registry.registerNpcAnimation(time => calls.push(time * 2));
equal(registry.readRegisteredNpcAnimationCount(), 2, 'two avatars are registered');
equal(registry.updateRegisteredNpcAnimations(4), 2, 'one system call dispatches both avatars');
equal(calls.join(','), '4,8', 'updaters receive the shared elapsed scene time');
dispose();
dispose();
equal(registry.readRegisteredNpcAnimationCount(), 1, 'disposal is idempotent');
registry.clearRegisteredNpcAnimations();

console.log(`Visual animation budget: ${assertions} assertions passed; 30/36/45 Hz tier caps, pause handling, batching, and lifecycle cleanup verified.`);
