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
const benchmark = require(path.join(root, 'src/systems/diagnostics/performanceBenchmark.ts'));
let assertions = 0;
const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };
const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };
const environment = {
  scene: 'Serre 7', userAgent: 'Verifier', platform: 'Node', language: 'fr',
  hardwareConcurrency: 8, deviceMemoryGb: 8,
  viewport: { width: 1920, height: 1080, devicePixelRatio: 1.5 },
  screen: { width: 1920, height: 1080 },
  webgl: { version: 'WebGL 2.0', vendor: 'test', renderer: 'test', gpuTimerQueryAvailable: false },
};
const sample = (times, fps = 60, tier = 'balanced') => ({
  fps, frameMs: 1000 / fps, frameTimesMs: times, drawCalls: 120, triangles: 48000,
  geometries: 80, textures: 24, controllerMs: 0.4, graphicsTier: 'high', adaptiveTier: tier,
  worldLodScale: 0.92, pixelRatio: 1.2, targetPixelRatio: 1, animatedNpcs: 14,
});

benchmark.resetPerformanceBenchmarkForTests();
equal(benchmark.beginPerformanceBenchmark(environment, 1000, 0), true, 'first capture starts');
equal(benchmark.beginPerformanceBenchmark(environment, 1001, 1), false, 'concurrent capture is rejected');
benchmark.recordPerformanceBenchmarkSample(sample([10, 12, 14, 16, 18]), 250);
benchmark.recordPerformanceBenchmarkSample(sample([20, 22, 24, 26, 80], 45, 'low'), 750);
equal(benchmark.readPerformanceBenchmarkStatus(1000).sampleCount, 2, 'two half-second samples recorded');
const result = benchmark.finishPerformanceBenchmark(2000, 1200);
check(result && result.schema === 'ganja-dynasty-performance-v1', 'capture carries a versioned schema');
equal(result.environment.scene, 'Serre 7', 'capture records its scene');
equal(result.summary.sampleCount, 2, 'summary records sample count');
equal(result.summary.measuredFrames, 10, 'raw frame intervals are retained');
equal(result.summary.medianFrameMs, 18, 'median frame interval is exact');
equal(result.summary.p95FrameMs, 80, 'p95 frame interval is exact');
equal(result.summary.averageFps, 52.5, 'average FPS is computed across sampling windows');
equal(result.summary.adaptiveTierSamples.balanced, 1, 'balanced tier usage is counted');
equal(result.summary.adaptiveTierSamples.low, 1, 'low tier usage is counted');
equal(benchmark.finishPerformanceBenchmark(2100, 1300), null, 'stopped capture cannot be downloaded twice');

benchmark.resetPerformanceBenchmarkForTests();
benchmark.recordPerformanceBenchmarkSample(sample([16]));
equal(benchmark.readPerformanceBenchmarkStatus().sampleCount, 0, 'samples are ignored without an active capture');
equal(benchmark.finishPerformanceBenchmark(), null, 'finish without capture returns null');

benchmark.resetPerformanceBenchmarkForTests();
const mutableEnvironment = { ...environment, viewport: { ...environment.viewport } };
benchmark.beginPerformanceBenchmark(mutableEnvironment, 1000, 0);
mutableEnvironment.scene = 'mutated';
const frozenMetadataCapture = benchmark.finishPerformanceBenchmark(1500, 500);
equal(frozenMetadataCapture.environment.scene, 'Serre 7', 'environment metadata is cloned at capture start');

console.log(`Performance benchmark: ${assertions} assertions passed; capture lifecycle, metadata, raw frame intervals, percentiles, tier distribution, and idempotent stop verified.`);
