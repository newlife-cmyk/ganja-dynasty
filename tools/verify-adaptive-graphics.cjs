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
const { selectGraphicsProfile } = require(path.join(root, 'src/systems/rendering/graphicsQuality.ts'));
const {
  AdaptiveGraphicsGovernor,
  applyAdaptivePixelRatio,
  publishAdaptiveGraphicsState,
  resetAdaptiveGraphicsState,
  shouldEnableAdaptiveShadows,
  initialAdaptivePixelRatio,
  needsAdaptivePixelRatioSync,
} = require(path.join(root, 'src/systems/rendering/adaptiveGraphics.ts'));
const { isWithinWorldLod } = require(path.join(root, 'src/systems/diagnostics/worldLod.ts'));
const { selectVillagerVisualDetail } = require(path.join(root, 'src/systems/rendering/villagerVisualLod.ts'));
let assertions = 0;
const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };
const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };

const highProfile = selectGraphicsProfile({ deviceMemoryGb: 16, hardwareConcurrency: 16, maxTextureSize: 8192, maxAnisotropy: 16 });
const governor = new AdaptiveGraphicsGovernor(highProfile);
equal(governor.read().adaptiveTier, 'high', 'governor starts at the hardware-supported tier');
equal(initialAdaptivePixelRatio(highProfile), 1.6, 'Canvas starts at the selected high-tier pixel ratio');
equal(initialAdaptivePixelRatio(selectGraphicsProfile({ hardwareConcurrency: 8 })), 1.2, 'Canvas starts at the balanced-tier pixel ratio rather than a stale DPR ceiling');
equal(initialAdaptivePixelRatio(selectGraphicsProfile({ deviceMemoryGb: 2, hardwareConcurrency: 2, maxTextureSize: 2048, maxAnisotropy: 2 })), 1, 'Canvas starts at a one-times pixel ratio on a low-tier device');
equal(shouldEnableAdaptiveShadows(true, 'low'), false, 'low tier suspends dynamic shadow rendering');
equal(shouldEnableAdaptiveShadows(true, 'balanced'), true, 'balanced tier restores supported shadows');
equal(shouldEnableAdaptiveShadows(false, 'high'), false, 'hardware ceiling still gates shadow support');
const beforeInvalid = governor.read();
const afterInvalid = governor.sample(Number.NaN);
equal(afterInvalid.adaptiveTier, beforeInvalid.adaptiveTier, 'invalid frame time cannot alter quality');
equal(governor.sample(0.8).adaptiveTier, 'high', 'background-tab pauses are ignored');

let degraded = governor.read();
for (let frame = 0; frame < 180; frame += 1) degraded = governor.sample(1 / 30);
check(degraded.adaptiveTier !== 'high', 'sustained slow frames lower adaptive quality');
check(degraded.pixelRatio <= highProfile.maxDpr, 'adaptive DPR never exceeds the hardware profile');
check(degraded.worldLodScale < 1, 'lower tiers reduce render-only world LOD distance');

let recovered = degraded;
for (let frame = 0; frame < 1200; frame += 1) recovered = governor.sample(1 / 90);
equal(recovered.adaptiveTier, 'balanced', 'first recovery step restores balanced quality after sustained headroom');
for (let frame = 0; frame < 900; frame += 1) recovered = governor.sample(1 / 90);
equal(recovered.adaptiveTier, 'high', 'continued stable headroom restores quality to the hardware ceiling');
equal(recovered.worldLodScale, 1, 'full quality restores the complete world LOD radius');

const lowProfile = selectGraphicsProfile({ deviceMemoryGb: 2, hardwareConcurrency: 2, maxTextureSize: 2048, maxAnisotropy: 2 });
const lowGovernor = new AdaptiveGraphicsGovernor(lowProfile);
let lowState = lowGovernor.read();
for (let frame = 0; frame < 1200; frame += 1) lowState = lowGovernor.sample(1 / 120);
equal(lowState.adaptiveTier, 'low', 'automatic quality never exceeds a constrained hardware ceiling');

const ratioCalls = [];
applyAdaptivePixelRatio(
  { setPixelRatio: value => ratioCalls.push(`renderer:${value}`) },
  value => ratioCalls.push(`store:${value}`),
  1,
);
equal(ratioCalls.join(','), 'store:1,renderer:1', 'adaptive DPR updates both R3F and the live renderer');
const invalidRatioCalls = [];
applyAdaptivePixelRatio(
  { setPixelRatio: value => invalidRatioCalls.push(value) },
  value => invalidRatioCalls.push(value),
  Number.NaN,
);
equal(invalidRatioCalls.length, 0, 'invalid DPR cannot mutate renderer state');
check(needsAdaptivePixelRatioSync(1.3, 1), 'a renderer that reverts to 1.3x is detected against the low-tier target');
check(!needsAdaptivePixelRatioSync(1, 1), 'the expected low-tier renderer DPR is accepted');
check(!needsAdaptivePixelRatioSync(Number.NaN, 1), 'invalid renderer readings do not trigger endless synchronization');
const controllerSource = require('node:fs').readFileSync(path.join(root, 'src/systems/rendering/AdaptiveGraphicsController.tsx'), 'utf8');
check(controllerSource.includes('gl.getPixelRatio()') && controllerSource.includes('rendererOutOfSync'), 'the live controller checks real renderer DPR even when the tier stays unchanged');

equal(selectVillagerVisualDetail(5, 'low'), 'full', 'near residents retain face and tool detail');
equal(selectVillagerVisualDetail(12, 'low'), 'far', 'low tier uses simplified residents beyond nine metres');
equal(selectVillagerVisualDetail(12, 'high'), 'full', 'high tier retains detail over a larger radius');
equal(selectVillagerVisualDetail(Number.NaN, 'low'), 'full', 'invalid distances fail safely to full detail');

publishAdaptiveGraphicsState({
  hardwareTier: 'high', adaptiveTier: 'low', pixelRatio: 1,
  worldLodScale: 0.68, shadowRefreshSeconds: 0.9, averageFrameMs: 33,
});
check(!isWithinWorldLod({ x: 90, z: 0 }, { x: 0, z: 0 }, 100), 'low tier scales render-only LOD radius');
publishAdaptiveGraphicsState({
  hardwareTier: 'high', adaptiveTier: 'high', pixelRatio: 1.6,
  worldLodScale: 1, shadowRefreshSeconds: 0.55, averageFrameMs: 12,
});
check(isWithinWorldLod({ x: 90, z: 0 }, { x: 0, z: 0 }, 100), 'high tier retains the full LOD radius');
resetAdaptiveGraphicsState();

console.log(`Adaptive graphics: ${assertions} assertions passed; load response, recovery hysteresis, hardware ceiling, DPR bounds, and render-only LOD scaling verified.`);
