import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let ts;
try { ts = require('typescript'); } catch { ts = require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); }
require.extensions['.ts'] = (module, filename) => {
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, reportDiagnostics: true });
  assert.equal((output.diagnostics ?? []).filter(item => item.category === ts.DiagnosticCategory.Error).length, 0, filename);
  module._compile(output.outputText, filename);
};
const clock = require(path.join(root, 'src/simulation/simulationClock.ts'));
const motion = require(path.join(root, 'src/simulation/shipmentMotion.ts'));
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function close(actual, expected, message, epsilon = 1e-8) { check(Math.abs(actual - expected) <= epsilon, `${message}: ${actual} != ${expected}`); }
function makeShipment(overrides = {}) { return { id: 12, from: 'val_morne', to: 'basse_rive', good: 'tige_chanvre', amount: 4, progress: 0, duration: 8, returning: false, roadEdgeIds: ['br-west-val-morne'], roadDirections: [true], roadDistance: 56, ...overrides }; }
check(clock.WORLD_HOUR_SECONDS === 5, 'one economic hour is five real seconds');
let state = motion.createShipmentMotionState(); const first = makeShipment();
close(motion.sampleShipmentVisualProgress(state, first, 0), 0, 'cart starts at saved progress');
close(motion.sampleShipmentVisualProgress(state, first, 4.9), 0, 'cart does not advance before the next economic tick');
const hourOne = { ...first, progress: 1 };
close(motion.sampleShipmentVisualProgress(state, hourOne, 5), 0, 'new hour begins at previous progress');
close(motion.sampleShipmentVisualProgress(state, hourOne, 7.5), 0.5 / 8, 'cart reaches halfway during the hour');
close(motion.sampleShipmentVisualProgress(state, hourOne, 10), 1 / 8, 'cart reaches the next hourly waypoint');
check(hourOne.progress === 1, 'visual interpolation never mutates the economic shipment');
state = motion.createShipmentMotionState(); motion.sampleShipmentVisualProgress(state, first, 0);
motion.sampleShipmentVisualProgress(state, hourOne, 5);
const before = motion.sampleShipmentVisualProgress(state, hourOne, 9.9);
const after = motion.sampleShipmentVisualProgress(state, { ...first, progress: 2 }, 9.9);
close(after, before, 'a slightly early next tick cannot snap the cart backwards');
close(motion.sampleShipmentVisualProgress(state, { ...first, progress: 2 }, 12.45), 1.5002 / 8, 'next segment continues from the sampled position');
state = motion.createShipmentMotionState(); motion.sampleShipmentVisualProgress(state, makeShipment({ progress: 5 }), 25);
const returning = makeShipment({ progress: 0, returning: true, roadEdgeIds: ['br-east-hautes-tiges'], roadDirections: [false] });
close(motion.sampleShipmentVisualProgress(state, returning, 25.1), 0, 'return leg resets to its own route');
close(motion.sampleShipmentVisualProgress(state, returning, 27.5), 0, 'return cart waits for its next economic tick');
close(motion.sampleShipmentVisualProgress(state, { ...returning, progress: 1 }, 30), 0, 'return cart begins at depot');
close(motion.sampleShipmentVisualProgress(state, { ...returning, progress: 1 }, 32.5), 0.5 / 8, 'return route interpolates continuously');
state = motion.createShipmentMotionState();
close(motion.sampleShipmentVisualProgress(state, makeShipment({ progress: 99 }), Number.NaN), 1, 'invalid time and excessive progress are clamped');
close(motion.sampleShipmentVisualProgress(state, makeShipment({ progress: -4 }), 2), 0, 'negative progress is clamped');
close(motion.sampleShipmentVisualProgress(state, makeShipment({ duration: 0 }), 4), 0, 'zero duration is made safe');
state = motion.createShipmentMotionState(); motion.sampleShipmentVisualProgress(state, first, 0);
close(motion.sampleShipmentVisualProgress(state, makeShipment({ progress: 3 }), 15), 3 / 8, 'missed ticks snap to the authoritative progress');
const app = fs.readFileSync(path.join(root, 'src/ui/App.tsx'), 'utf8');
const scene = fs.readFileSync(path.join(root, 'src/world/GreenDistrict.tsx'), 'utf8');
const lod = fs.readFileSync(path.join(root, 'src/systems/diagnostics/worldLod.ts'), 'utf8');
check(app.includes('WORLD_HOUR_SECONDS * 1000'), 'game timer uses shared simulation clock');
check(scene.includes('sampleShipmentVisualProgress'), 'visible carts use interpolated economic progress');
check(scene.includes('WORLD_LOD.shipmentRadius'), 'distant carts use world LOD');
check(scene.includes('shipment.returning ? 0 : 1'), 'empty return carts unload their cargo visually');
check(lod.includes('shipmentRadius: 180'), 'shipment visibility threshold is configured in the world LOD contract');
console.log(`Shipment motion check: ${assertions} assertions passed; hourly cart interpolation, return-leg reset, clamping, LOD and scene integration verified.`);
