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

const layout = require(path.join(root, 'src/simulation/villageLayout.ts'));
const navigation = require(path.join(root, 'src/simulation/localPedestrianNavigation.ts'));
let assertions = 0;
function check(condition, message) { assert.ok(condition, message); assertions += 1; }
function close(a, b, message, epsilon = 1e-8) { check(Math.abs(a - b) <= epsilon, `${message}: ${a} != ${b}`); }

const building = layout.VILLAGE_BUILDINGS.find(item => item.id === 'vm-house-roots');
check(Boolean(building), 'reference house footprint exists');
const start = [building.position[0] - 7, building.position[1]];
const end = [building.position[0] + 7, building.position[1]];
check(layout.isPedestrianObstacleFreePoint(start, 0.34), 'start is outside the expanded building footprint');
check(layout.isPedestrianObstacleFreePoint(end, 0.34), 'end is outside the expanded building footprint');
check(!navigation.isPedestrianSegmentClear(start, end, 0.34), 'straight shortcut across the house is rejected');

navigation.clearPedestrianPathCache();
const route = navigation.findPedestrianPath(start, end, { clearance: 0.34, cellSize: 0.5 });
check(Boolean(route), 'A* finds a walkable detour around the building');
check(route.usedGrid && route.expandedNodes > 0, 'obstructed path uses the bounded grid search');
check(route.points.length >= 3, 'detour contains intermediate waypoints');
check(route.distance > Math.hypot(end[0] - start[0], end[1] - start[1]) * 1.08, 'detour is longer than the blocked straight line');
check(route.points.every(point => point.every(Number.isFinite)), 'detour coordinates are finite');
for (let index = 1; index < route.points.length; index += 1) {
  check(navigation.isPedestrianSegmentClear(route.points[index - 1], route.points[index], 0.34), `detour segment ${index} remains outside all solid footprints`);
}

// A nearby request may share a cache bucket, but the result must keep exact
// caller endpoints and must revalidate the changed segments.
const nearStart = [start[0] + 0.001, start[1] + 0.001];
const nearEnd = [end[0] - 0.001, end[1] + 0.001];
const cached = navigation.findPedestrianPath(nearStart, nearEnd, { clearance: 0.34, cellSize: 0.5 });
check(Boolean(cached), 'nearby request reuses or safely recomputes its detour');
close(cached.points[0][0], nearStart[0], 'cached path uses exact start X');
close(cached.points[0][1], nearStart[1], 'cached path uses exact start Z');
close(cached.points.at(-1)[0], nearEnd[0], 'cached path uses exact end X');
close(cached.points.at(-1)[1], nearEnd[1], 'cached path uses exact end Z');
for (let index = 1; index < cached.points.length; index += 1) {
  check(navigation.isPedestrianSegmentClear(cached.points[index - 1], cached.points[index], 0.34), `cached segment ${index} remains safe`);
}

const clearStart = [building.position[0] - 10, building.position[1] + 8];
const clearEnd = [building.position[0] - 7, building.position[1] + 8];
const direct = navigation.findPedestrianPath(clearStart, clearEnd, { clearance: 0.34 });
check(Boolean(direct) && !direct.usedGrid && direct.expandedNodes === 0, 'clear local movement avoids A* grid work');
check(direct.points.length === 2, 'clear local movement remains a direct two-point path');
// A real regional road segment used to pass through the fixed Basse-Rive prop
// colliders. The shared obstacle registry now forces a local detour.
const roadStart = [0, 0];
const roadEnd = [8.5, 1.5];
check(!navigation.isPedestrianSegmentClear(roadStart, roadEnd, 0.34), 'road connector crossing the market props is rejected');
const propDetour = navigation.findPedestrianPath(roadStart, roadEnd, { clearance: 0.34, cellSize: 0.5, searchMargin: 8 });
check(Boolean(propDetour) && propDetour.usedGrid, 'A* detours around the fixed Basse-Rive colliders on a road connector');
check(propDetour.distance > Math.hypot(roadEnd[0] - roadStart[0], roadEnd[1] - roadStart[1]), 'prop detour is longer than the blocked road shortcut');
for (let index = 1; index < propDetour.points.length; index += 1) {
  check(navigation.isPedestrianSegmentClear(propDetour.points[index - 1], propDetour.points[index], 0.34), `prop detour segment ${index} stays outside fixed colliders`);
}
check(layout.isPedestrianObstacleFreePoint(roadEnd, 0.34), 'terminal road node remains walkable after moving the hemp-roll rack');
check(navigation.isPedestrianSegmentClear([0, -5.1], [0, -7.3], 0.34), 'the intentional tavern doorway gap remains passable');
check(navigation.findPedestrianPath([NaN, 0], [0, 0]) === null, 'non-finite origin is safely rejected');
check(navigation.getPedestrianPathCacheSummary().entries <= navigation.getPedestrianPathCacheSummary().capacity, 'path cache remains bounded');

console.log(`Pedestrian navigation check: ${assertions} assertions passed; blocked house and road-prop shortcuts detour around solids, tavern doorway stays open, cache endpoints remain exact. No browser/WebGL session was run.`);
