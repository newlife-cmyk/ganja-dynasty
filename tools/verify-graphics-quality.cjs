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
const { selectGraphicsProfile, readBrowserGraphicsHints } = require(path.join(root, 'src/systems/rendering/graphicsQuality.ts'));
let assertions = 0;
function check(condition, message) { assert.ok(condition, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }

const unknown = selectGraphicsProfile({});
equal(unknown.tier, 'balanced', 'unknown hardware selects the safe balanced tier');
equal(unknown.maxDpr, 1.3, 'balanced tier caps DPR');
equal(unknown.shadowMapSize, 1536, 'balanced tier uses a bounded shadow map');
equal(unknown.anisotropy, 1, 'unknown GPU capabilities never assume anisotropy above 1');
check(unknown.foliageShadows, 'balanced tier keeps foliage shadows');

const low = selectGraphicsProfile({ deviceMemoryGb: 2, hardwareConcurrency: 2, maxTextureSize: 2048, maxAnisotropy: 4 });
equal(low.tier, 'low', 'constrained device selects low tier');
equal(low.maxDpr, 1.05, 'low tier strongly limits DPR');
equal(low.shadowMapSize, 1024, 'low tier uses smaller shadow maps');
equal(low.anisotropy, 2, 'low tier requests low anisotropy');
check(!low.foliageShadows, 'low tier disables expensive foliage shadows without disabling gameplay');

const high = selectGraphicsProfile({ deviceMemoryGb: 16, hardwareConcurrency: 16 });
equal(high.tier, 'high', 'capable desktop can select high tier before WebGL context creation');
equal(high.maxDpr, 1.6, 'high tier still applies a DPR ceiling');
equal(high.shadowMapSize, 2048, 'high tier allows higher shadow resolution');
equal(high.anisotropy, 1, 'context-free high tier still does not assume GPU anisotropy capability');

const highGpu = selectGraphicsProfile({ deviceMemoryGb: 16, hardwareConcurrency: 16, maxTextureSize: 8192, maxAnisotropy: 16 });
equal(highGpu.tier, 'high', 'strong browser and GPU capabilities permit high tier');
equal(highGpu.anisotropy, 8, 'high tier caps anisotropy to its project budget');
const clamped = selectGraphicsProfile({ deviceMemoryGb: 16, hardwareConcurrency: 16, maxTextureSize: 8192, maxAnisotropy: 2 });
equal(clamped.tier, 'balanced', 'limited anisotropy prevents high tier');
equal(clamped.anisotropy, 2, 'balanced anisotropy respects actual GPU maximum');
const limitedTexture = selectGraphicsProfile({ deviceMemoryGb: 16, hardwareConcurrency: 16, maxTextureSize: 4096, maxAnisotropy: 16 });
equal(limitedTexture.tier, 'low', 'small maximum texture size forces low tier');
const invalid = selectGraphicsProfile({ deviceMemoryGb: Number.NaN, hardwareConcurrency: -1, maxTextureSize: Infinity, maxAnisotropy: 0 });
equal(invalid.tier, 'balanced', 'invalid browser hints cannot select an unsafe tier');
equal(invalid.anisotropy, 1, 'invalid anisotropy falls back to 1');
check(typeof readBrowserGraphicsHints() === 'object', 'browser hints are safe in Node and browser contexts');

console.log(`Graphics quality: ${assertions} assertions passed; tier selection, DPR, shadow budgets, safe defaults, invalid hints, and GPU anisotropy clamping verified.`);
