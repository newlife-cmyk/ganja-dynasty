import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let ts;
try { ts = require('typescript'); }
catch { ts = require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); }
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    reportDiagnostics: true,
  });
  const errors = (output.diagnostics ?? []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `TypeScript syntax: ${filename}`);
  module._compile(output.outputText, filename);
};

let assertions = 0;
function check(condition, message) { assert.ok(condition, message); assertions += 1; }
function load(relative) { return require(path.join(root, relative)); }

const roads = load('src/simulation/roadNetwork.ts');
const routing = load('src/simulation/roadRouting.ts');
const summary = routing.getRoadNetworkSummary();
check(summary.nodes === 40, '40 named junctions are registered');
check(summary.edges === 49, '49 maintained road segments are registered');
check(summary.connected && summary.isolatedNodes.length === 0, 'all junctions are connected');
check(roads.findUnconnectedRoadIntersections().length === 0, 'every visible road crossing is a shared graph junction');
check(roads.ROAD_JUNCTIONS.length >= 20, 'major 3-way and 4-way junctions are registered for the 3D apron mesh');
check(summary.tiers.regional === 5, 'five regional segments are classified');
check(summary.tiers.main >= 6 && summary.tiers.service >= 7, 'main and service tiers are represented');
check(routing.getRoadProfile('br-west-val-morne')?.cartDirection === 'forward', 'west Val-Morne highway carries carts toward the northern settlement');
check(routing.getRoadProfile('br-north-val-morne')?.cartDirection === 'reverse', 'north Val-Morne highway carries return carts toward Basse-Rive');
check(routing.getRoadProfile('br-east-hautes-tiges')?.cartDirection === 'forward', 'east Hautes-Tiges highway carries carts toward the high settlement');
check(routing.getRoadProfile('br-south-hautes-tiges')?.cartDirection === 'reverse', 'south Hautes-Tiges highway carries return carts toward Basse-Rive');
check(routing.getRoadProfile('br-south-hautes-tiges--ht_gate')?.tier === 'regional', 'split south corridor preserves the regional road tier');
check(routing.getRoadProfile('br-south-hautes-tiges--ht_gate')?.cartDirection === 'reverse', 'split south corridor preserves the one-way return direction');
for (const edge of roads.ROAD_EDGES) {
  const profile = routing.getRoadProfile(edge);
  check(Boolean(profile), `${edge.id} has a traffic profile`);
  check(profile.capacity > 0 && profile.shoulder >= 0.1, `${edge.id} has capacity and a visible shoulder`);
  check(routing.getRoadVisualShoulder(edge) >= 0.28, `${edge.id} shares the rendered minimum gravel shoulder with building-clearance audits`);
  check(profile.pedestrianAccess && profile.cartAccess, `${edge.id} is accessible to people and carts`);
}
for (const [edgeId, workplace] of [
  ['br-weaving-loading', [-9.7, -8.2]],
  ['br-rope-loading', [23.7, -1]],
  ['br-bakery-loading', [-20.4, 13.5]],
  ['br-habits-loading', [21.55, 13.5]],
]) {
  const profile = routing.getRoadProfile(edgeId);
  check(profile?.tier === 'service' && profile.cartAccess, `${edgeId} is a cart-accessible industrial spur`);
  check(Boolean(routing.findRoadRouteBetweenPoints([0, 0], workplace, { mode: 'cart', maxSnapDistance: 9 })), `${edgeId} connects the village street to its workshop loading point`);
}

const villages = ['val_morne', 'basse_rive', 'hautes_tiges'];
for (const mode of ['pedestrian', 'cart']) for (const from of villages) for (const to of villages) {
  const route = routing.findVillageRoadPath(from, to, {}, { mode });
  check(Boolean(route), `${mode}: ${from} -> ${to} is connected`);
  check(route.edgeIds.length === route.legs.length, `${mode}: ${from} -> ${to} has consistent oriented legs`);
  check(Number.isFinite(route.estimatedSeconds) && route.estimatedSeconds >= 0, `${mode}: ${from} -> ${to} has a travel estimate`);
}

const allDirectionalCartRoutes = [];
for (const from of villages) for (const to of villages) if (from !== to) {
  const route = routing.findVillageRoadPath(from, to, {}, { mode: 'cart' });
  check(Boolean(route), `one-way cart network keeps ${from} -> ${to} connected`);
  allDirectionalCartRoutes.push(route);
}
const normal = routing.findVillageRoadPath('basse_rive', 'val_morne', {}, { mode: 'cart' });
const closed = routing.findVillageRoadPath('basse_rive', 'val_morne', { 'br-west-val-morne': 0 }, { mode: 'cart' });
const reverseFlow = routing.findVillageRoadPath('val_morne', 'basse_rive', { 'br-west-val-morne': 0 }, { mode: 'cart' });
check(Boolean(normal) && closed === null, 'a closed one-way feeder blocks only its own traffic direction');
check(Boolean(reverseFlow) && reverseFlow.edgeIds.includes('br-north-val-morne'), 'the complementary one-way return corridor remains usable');
const worn = routing.findVillageRoadPath('basse_rive', 'val_morne', { 'br-west-val-morne': 8 }, { mode: 'cart' });
check(Boolean(worn) && worn.estimatedSeconds >= normal.estimatedSeconds, 'severe road wear cannot improve the estimated trip');

const regions = load('src/simulation/worldRegions.ts');
const start = regions.roadPointToWorld('val_morne', [-37, 22]);
const end = regions.roadPointToWorld('hautes_tiges', [29, -21]);
const projections = routing.findNearestRoadProjections(start, { mode: 'pedestrian' });
check(projections.length > 0 && projections[0].distance < 9, 'doorway coordinate has a reachable road projection');
const pointRoute = routing.findRoadRouteBetweenPoints(start, end, { mode: 'pedestrian', maxSnapDistance: 12 });
check(Boolean(pointRoute), 'arbitrary coordinates can be connected through the shared road graph');
check(pointRoute.points.length > 2, 'point route retains intermediate road geometry');
check(pointRoute.points[0][0] === start[0] && pointRoute.points[0][1] === start[1], 'point route retains its true start coordinate');
const last = pointRoute.points.at(-1);
check(last[0] === end[0] && last[1] === end[1], 'point route retains its true destination coordinate');
check(pointRoute.distance > Math.hypot(end[0] - start[0], end[1] - start[1]), 'route distance includes road bends and access links');
check(pointRoute.estimatedSeconds > 0, 'point route has a nonzero travel time');
check(pointRoute.points.every(point => point.every(Number.isFinite)), 'point route contains only finite coordinates');
check(pointRoute.points.every((point, index, list) => index === 0 || Math.hypot(point[0] - list[index - 1][0], point[1] - list[index - 1][1]) > 0.014), 'point route does not duplicate adjacent waypoints');

const baseline = routing.findVillageRoadPath('basse_rive', 'val_morne', {}, { mode: 'pedestrian' });
const traffic = Object.fromEntries(baseline.edgeIds.map(id => [id, 1000]));
const jammed = routing.findVillageRoadPath('basse_rive', 'val_morne', {}, { mode: 'pedestrian', traffic });
check(Boolean(jammed) && jammed.estimatedSeconds > baseline.estimatedSeconds, 'a loaded corridor incurs a congestion cost');
check(!jammed.edgeIds.includes('br-north-val-morne') && jammed.edgeIds.includes('br-west-val-morne'), 'pedestrian route diverts to the alternate west corridor when the baseline north path is saturated');
const rerouted = routing.findVillageRoadPath('basse_rive', 'val_morne', {}, { mode: 'pedestrian', traffic: { 'br-west-val-morne': 1000, 'br-north-val-morne': 0 } });
check(Boolean(rerouted) && rerouted.edgeIds.includes('br-north-val-morne'), 'traffic model returns a valid alternative when one corridor is busy');

const stationary = routing.findRoadRouteBetweenPoints([1, 2], [1, 2]);
check(Boolean(stationary) && stationary.distance === 0 && stationary.estimatedSeconds === 0, 'a stationary route has zero distance and time');
check(routing.findRoadRouteBetweenPoints([NaN, 0], [0, 0]) === null, 'non-finite origin is rejected');
check(routing.findRoadRouteBetweenPoints([1000, 1000], [0, 0], { maxSnapDistance: 2 }) === null, 'remote origin outside the snap radius is rejected');
const originalCenter = roads.ROAD_NODES.br_center;
routing.findRoadRouteBetweenPoints([-2, 0], [2, 0]);
check(roads.ROAD_NODES.br_center[0] === originalCenter[0] && roads.ROAD_NODES.br_center[1] === originalCenter[1], 'route requests never mutate the graph');

// Syntax-only project pass. No browser, Vite or economy simulation is started.
const sourceFiles = [];
function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(?:ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) sourceFiles.push(full);
  }
}
walk(path.join(root, 'src'));
let syntaxCount = 0;
for (const filename of sourceFiles) {
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    reportDiagnostics: true,
  });
  const errors = (output.diagnostics ?? []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `source syntax: ${path.relative(root, filename)}`);
  syntaxCount += 1;
}
console.log(`Road routing check: ${assertions} assertions passed; ${syntaxCount} TypeScript/TSX files parsed with no syntax errors.`);
console.log('No economy simulation, Vite bundle or browser/WebGL session was run.');
