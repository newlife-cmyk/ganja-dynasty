#!/usr/bin/env node
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let ts;
try { ts = require('typescript'); }
catch { ts = require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); }
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const result = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    reportDiagnostics: true,
  });
  const errors = (result.diagnostics ?? []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `TypeScript syntax error in ${filename}`);
  module._compile(result.outputText, filename);
};
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const moduleUnderTest = require(path.join(root, 'src/systems/diagnostics/renderGeometryIntegrity.ts'));
const { hasUsableMorphTargets, inspectRenderGeometry, sanitizeMorphTargets, sanitizeRenderMaterial, sanitizeGeometryRenderState, synchronizeMorphTargetOwner } = moduleUnderTest;
let assertions = 0;
function check(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }
function ok(value, message) { assert.ok(value, message); assertions += 1; }
function attribute(count, itemSize) { return { count, itemSize, array: new Float32Array(count * itemSize) }; }
function validGeometry() {
  return {
    attributes: { position: attribute(3, 3), normal: attribute(3, 3) },
    index: { count: 3, itemSize: 1, array: new Uint16Array([0, 1, 2]) },
    morphAttributes: { position: [attribute(3, 3)], normal: [attribute(3, 3)] },
  };
}
let geometry = validGeometry();
check(inspectRenderGeometry(geometry).valid, true, 'complete geometry must pass');
check(inspectRenderGeometry(geometry).baseValid, true, 'valid base attributes pass');
geometry = validGeometry();
geometry.morphAttributes.position = undefined;
let inspection = inspectRenderGeometry(geometry);
check(inspection.valid, false, 'undefined morph position collection is invalid');
check(inspection.baseValid, true, 'broken morph data is isolated from base geometry');
const repaired = sanitizeMorphTargets(geometry);
ok(repaired.clearedAll && repaired.removed.includes('position'), 'missing position morph clears the morph collection');
check(Object.keys(geometry.morphAttributes).length, 0, 'sanitizer removes unsafe morph metadata');
check(inspectRenderGeometry(geometry).baseValid, true, 'base geometry remains renderable after morph repair');
geometry = validGeometry();
delete geometry.attributes.position;
check(inspectRenderGeometry(geometry).baseValid, false, 'missing position attribute is invalid');
geometry = validGeometry();
geometry.attributes.normal = attribute(2, 3);
ok(inspectRenderGeometry(geometry).issues.some(issue => issue.attribute === 'normal'), 'mismatched vertex counts are detected');
geometry = validGeometry();
geometry.index.array[2] = 7;
ok(inspectRenderGeometry(geometry).issues.some(issue => issue.scope === 'index'), 'out-of-range index is detected');
geometry = validGeometry();
geometry.attributes.position.array = undefined;
ok(inspectRenderGeometry(geometry).issues.some(issue => issue.attribute === 'position'), 'missing typed array is detected');
geometry = validGeometry();
geometry.attributes.instanceColor = { count: 2, itemSize: 3, array: new Float32Array(6), isInstancedBufferAttribute: true };
check(inspectRenderGeometry(geometry).baseValid, true, 'valid instance attributes may have independent instance counts');
geometry = { attributes: { position: { count: 3, itemSize: 3, isGLBufferAttribute: true } }, morphAttributes: {} };
check(inspectRenderGeometry(geometry).baseValid, true, 'external GL buffer attributes are accepted when structural metadata is valid');

geometry = { attributes: { position: { count: 0, itemSize: 3, array: new Float32Array(0) } }, morphAttributes: {} };
check(inspectRenderGeometry(geometry).valid, true, 'empty but well-formed geometry is allowed');

geometry = validGeometry();
geometry.morphAttributes.normal = undefined;
const normalRepair = sanitizeMorphTargets(geometry);
ok(normalRepair.removed.includes('normal') && !normalRepair.clearedAll, 'invalid normal morph is removed without deleting valid position morph');

const app = fs.readFileSync(path.join(root, 'src/ui/App.tsx'), 'utf8');
const logger = fs.readFileSync(path.join(root, 'src/systems/diagnostics/gameDiagnostics.ts'), 'utf8');
const monitor = fs.readFileSync(path.join(root, 'src/systems/diagnostics/RenderIntegrityMonitor.tsx'), 'utf8');
ok(app.includes('<RenderIntegrityMonitor zone={zone} />'), 'render integrity monitor is mounted in the Canvas');
ok(logger.includes('captureWindowRuntimeError') && logger.includes('RUNTIME_ERROR_REPEAT_LOG_MS = 4000'), 'global render errors are aggregated instead of flooding the event ring');
ok(logger.includes('lastRenderObject: describeLastRenderObjectSnapshot()') && logger.includes('runtimeErrorSummary: readRuntimeErrorSummary()'), 'error and report include the aggregated error count and last rendered object');
ok(monitor.includes('mesh.onBeforeRender = function') && monitor.includes('setLastRenderObjectSnapshot'), 'renderer callback identifies the last mesh submitted to Three');
ok(monitor.includes('synchronizeMorphTargetOwner') && monitor.includes('geometry.morph_owner_initialized'), 'morph owner arrays are synchronized immediately before draw when geometry morphs are present');
ok(monitor.includes('geometry.quarantined') && monitor.includes('geometry.morph_targets_repaired'), 'only invalid meshes are quarantined and broken morphs are repaired');

const missingMorphOwner = { geometry: { morphAttributes: { position: [{ name: 'jawOpen' }] } } };
const missingMorphRepair = synchronizeMorphTargetOwner(missingMorphOwner);
check(missingMorphRepair.repaired, true, 'missing owner morph weights are initialized for existing morph geometry');
check(missingMorphOwner.morphTargetInfluences.length, 1, 'initialized owner receives one weight per morph target');
check(missingMorphOwner.morphTargetDictionary.jawOpen, 0, 'initialized owner receives the morph target name dictionary');
const resizingMorphOwner = {
  geometry: { morphAttributes: { position: [{ name: 'blink' }, { name: 'smile' }] } },
  morphTargetInfluences: [0.7],
  morphTargetDictionary: { blink: 0 },
  updateMorphTargets() { this.morphTargetInfluences = [0, 0]; this.morphTargetDictionary = { blink: 0, smile: 1 }; },
};
const resizingMorphRepair = synchronizeMorphTargetOwner(resizingMorphOwner);
check(resizingMorphRepair.updaterCalled, true, 'native updateMorphTargets is preferred when available');
check(resizingMorphOwner.morphTargetInfluences[0], 0.7, 'existing morph weight is preserved during repair');
check(resizingMorphOwner.morphTargetInfluences.length, 2, 'morph weight array is resized to match geometry');
check(synchronizeMorphTargetOwner({ geometry: { morphAttributes: { position: [] } } }).repaired, false, 'empty morph collections do not create a morph owner state');
check(hasUsableMorphTargets({ normal: [attribute(3, 3)] }), true, 'normal-only morph geometry remains eligible for renderer morph targets');
check(hasUsableMorphTargets({ position: [], normal: [] }), false, 'empty morph collections do not count as usable morph targets');

const shader = { isShaderMaterial: true, uniforms: {}, uniformsGroups: undefined, clippingPlanes: null };
const shaderFix = sanitizeRenderMaterial(shader);
check(shaderFix.repaired.includes('uniformsGroups'), true, 'missing shader uniform groups are restored before setProgram');
check(Array.isArray(shader.uniformsGroups), true, 'ShaderMaterial uniformsGroups is always iterable');
const rawShader = { isRawShaderMaterial: true, uniforms: undefined, uniformsGroups: {}, clippingPlanes: undefined };
const rawFix = sanitizeRenderMaterial(rawShader);
check(rawFix.repaired.includes('clippingPlanes') && rawFix.repaired.includes('uniformsGroups') && rawFix.repaired.includes('uniforms'), true, 'invalid RawShaderMaterial collections are repaired');
check(rawShader.clippingPlanes, null, 'missing clipping planes are restored to null');
const renderState = { groups: undefined, drawRange: undefined, attributes: { position: attribute(3, 3) } };
const stateFix = sanitizeGeometryRenderState(renderState);
check(stateFix.repaired.includes('groups') && stateFix.repaired.includes('drawRange'), true, 'invalid geometry draw metadata is restored');
check(renderState.groups.length, 0, 'geometry groups default to an empty array');
check(renderState.drawRange.start, 0, 'draw range defaults to start zero');
renderState.groups = [{ start: -1, count: 3, materialIndex: 0 }];
const malformedGroups = sanitizeGeometryRenderState(renderState);
check(malformedGroups.repaired.includes('groups'), true, 'negative geometry group offsets are repaired');
check(renderState.groups.length, 0, 'malformed geometry groups are cleared safely');

check(monitor.includes('candidate.isMesh || candidate.isLine || candidate.isPoints'), true, 'mesh, line and points renderables are all audited');
check(monitor.includes('sanitizeRenderMaterial') && monitor.includes('renderer.clipping_planes_repaired'), true, 'material uniforms and global clipping state are guarded');
check(logger.includes('uniformsGroups: Array.isArray(value?.uniformsGroups)'), true, 'last-render snapshot exposes shader uniform group state');
check(logger.includes('groupCount: Array.isArray(geometry.groups)'), true, 'last-render snapshot exposes geometry groups and draw range');

console.log(`Render integrity / Three.js crash guard: ${assertions} assertions passed.`);
