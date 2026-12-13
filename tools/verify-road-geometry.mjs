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
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    reportDiagnostics: true,
  });
  const errors = (output.diagnostics ?? []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `TypeScript syntax: ${filename}`);
  module._compile(output.outputText, filename);
};

const network = require(path.join(root, 'src/simulation/roadNetwork.ts'));
const routing = require(path.join(root, 'src/simulation/roadRouting.ts'));
const layout = require(path.join(root, 'src/simulation/villageLayout.ts'));
const pedestrian = require(path.join(root, 'src/simulation/localPedestrianNavigation.ts'));
const junctionMesh = require(path.join(root, 'src/simulation/roadJunctionGeometry.ts'));
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function close(a, b, message, epsilon = 1e-4) { check(Math.abs(a - b) <= epsilon, `${message}: ${a} vs ${b}`); }

const summary = routing.getRoadNetworkSummary();
check(summary.nodes === 40, 'the expanded graph has 40 named nodes');
check(summary.edges === 49, 'the expanded graph has 49 route segments');
check(summary.connected && summary.isolatedNodes.length === 0, 'all graph nodes are in one connected component');
check(summary.tiers.regional === 5, 'the split south return corridor keeps both segments regional');
check(summary.tiers.main >= 8 && summary.tiers.local >= 12 && summary.tiers.service >= 18, 'all four road hierarchy levels remain represented');
check(network.ROAD_JUNCTIONS.length >= 20, 'major 3-way and 4-way junctions are registered for rendering');
const meshData = junctionMesh.createRoadJunctionMeshData(network.ROAD_JUNCTIONS, network.ROAD_EDGES, Object.fromEntries(network.ROAD_EDGES.map(edge => [edge.id, routing.getRoadVisualShoulder(edge)])));
check(meshData.junctionCount === network.ROAD_JUNCTIONS.length, 'every registered junction produces a merged apron polygon');
check(meshData.positions.length > 0 && meshData.positions.length % 3 === 0, 'junction apron vertices form a valid position buffer');
check(meshData.uvs.length === meshData.positions.length / 3 * 2, 'junction apron has one world-scaled UV per vertex');
check(meshData.indices.length > 0 && meshData.indices.length % 3 === 0, 'junction apron indices form complete triangles');
check(meshData.positions.every(Number.isFinite) && meshData.uvs.every(Number.isFinite), 'junction apron contains only finite geometry and texture coordinates');
check(meshData.indices.every(index => Number.isInteger(index) && index >= 0 && index < meshData.positions.length / 3), 'junction apron indices stay inside the vertex buffer');
for (let index = 0; index < meshData.indices.length; index += 3) {
  const a = meshData.indices[index] * 3; const b = meshData.indices[index + 1] * 3; const c = meshData.indices[index + 2] * 3;
  const normalY = junctionMesh.triangleNormalY([meshData.positions[a], meshData.positions[a + 2]], [meshData.positions[b], meshData.positions[b + 2]], [meshData.positions[c], meshData.positions[c + 2]]);
  check(normalY > 1e-5, `junction apron triangle ${index / 3} faces upward and has nonzero area`);
}
check(network.findUnconnectedRoadIntersections().length === 0, 'no two road centerlines cross without a shared navigation node');

for (const edge of network.ROAD_EDGES) {
  const start = network.ROAD_NODES[edge.from];
  const end = network.ROAD_NODES[edge.to];
  check(Boolean(start && end), `${edge.id}: both endpoint nodes exist`);
  close(edge.points[0][0], start[0], `${edge.id}: first point X is snapped to its start node`);
  close(edge.points[0][1], start[1], `${edge.id}: first point Z is snapped to its start node`);
  close(edge.points.at(-1)[0], end[0], `${edge.id}: last point X is snapped to its end node`);
  close(edge.points.at(-1)[1], end[1], `${edge.id}: last point Z is snapped to its end node`);
  check(edge.points.length >= 2 && edge.points.every(point => point.every(Number.isFinite)), `${edge.id}: route geometry is finite`);
  check(routing.getRoadProfile(edge)?.capacity > 0, `${edge.id}: route profile is available`);
}

for (const junction of network.ROAD_JUNCTIONS) {
  const incident = network.ROAD_EDGES.filter(edge => edge.from === junction.nodeId || edge.to === junction.nodeId);
  check(incident.length === junction.degree && junction.degree >= 3, `${junction.nodeId}: junction degree matches incident roads`);
  for (const edge of incident) {
    const endpoint = edge.from === junction.nodeId ? edge.points[0] : edge.points.at(-1);
    close(endpoint[0], junction.point[0], `${junction.nodeId}/${edge.id}: apron aligns X with road endpoint`);
    close(endpoint[1], junction.point[1], `${junction.nodeId}/${edge.id}: apron aligns Z with road endpoint`);
  }
}

for (const id of ['br-south-hautes-tiges', 'br-south-hautes-tiges--ht_gate']) {
  const profile = routing.getRoadProfile(id);
  check(profile?.tier === 'regional', `${id}: segmented one-way bypass retains regional priority`);
  check(profile?.cartDirection === 'reverse', `${id}: segmented bypass preserves the return flow direction`);
}

const villages = ['basse_rive', 'val_morne', 'hautes_tiges'];
for (const mode of ['pedestrian', 'cart']) for (const from of villages) for (const to of villages) {
  check(Boolean(routing.findVillageRoadPath(from, to, {}, { mode })), `${mode}: ${from} connects to ${to}`);
}

check(layout.validateVillageLayout().length === 0, 'buildings, yards, plots and resident stations keep all physical clearances');
for (const edge of network.ROAD_EDGES) check(routing.getRoadVisualShoulder(edge) >= 0.28, `${edge.id}: visual road shoulder matches collision/placement clearance`);
for (const building of layout.VILLAGE_BUILDINGS) {
  check(Boolean(building.frontage), `${building.id}: a real road frontage exists`);
  check(Number.isFinite(building.yaw), `${building.id}: facade yaw is finite`);
  const face = [Math.sin(building.yaw), Math.cos(building.yaw)];
  const toRoad = [building.frontage.point[0] - building.position[0], building.frontage.point[1] - building.position[1]];
  const facingCosine = (face[0] * toRoad[0] + face[1] * toRoad[1]) / Math.max(1e-8, Math.hypot(...toRoad));
  check(facingCosine > 0.999, `${building.id}: facade faces its selected road frontage`);
  check(building.frontage.distance <= (building.kind === 'home' ? 6.5 : 8), `${building.id}: road remains close to its frontage`);
  const entry = layout.getBuildingEntryPath(building);
  check(Boolean(entry), `${building.id}: pedestrian entry path reaches a real road edge`);
  check(entry.roadId === building.frontage.roadId, `${building.id}: entry path and facade use the same frontage`);
  check(pedestrian.isPedestrianSegmentClear(entry.from, entry.to, 0.1), `${building.id}: doorstep-to-verge path avoids buildings and props`);
}
for (const workshop of layout.BASSE_RIVE_WORKSHOPS) {
  check(Boolean(workshop.frontage), `${workshop.id}: loading facade has a road frontage`);
  const face = [Math.sin(workshop.yaw), Math.cos(workshop.yaw)];
  const toRoad = [workshop.frontage.point[0] - workshop.position[0], workshop.frontage.point[1] - workshop.position[1]];
  const facingCosine = (face[0] * toRoad[0] + face[1] * toRoad[1]) / Math.max(1e-8, Math.hypot(...toRoad));
  check(facingCosine > 0.999, `${workshop.id}: loading facade faces its selected road frontage`);
  const entry = layout.getWorkshopEntryPath(workshop);
  check(Boolean(entry), `${workshop.id}: loading apron is connected`);
  check(entry.roadId === workshop.frontage.roadId, `${workshop.id}: loading apron uses the matching spur`);
  check(pedestrian.isPedestrianSegmentClear(entry.from, entry.to, 0.1), `${workshop.id}: loading path avoids workshop and props`);
}

check(layout.BASSE_RIVE_SOLID_OBSTACLES.length >= 100, 'expanded settlement and industrial collider footprints are registered for navigation');
check(['basse-rive-hemp-seed-oil-press-machine-solid', 'basse-rive-hemp-paper-former-machine-solid', 'basse-rive-hydraulic-lime-kiln-machine-solid', 'basse-rive-lime-slaker-machine-solid']
  .every(id => layout.BASSE_RIVE_SOLID_OBSTACLES.some(obstacle => obstacle.id === id)),
'all active physical production machines have matching navigation collider footprints');
for (const obstacle of layout.BASSE_RIVE_SOLID_OBSTACLES) {
  check(!layout.isPedestrianObstacleFreePoint(obstacle.position, 0.1), `${obstacle.id}: physical collider footprint blocks pedestrian nav`);
  check([obstacle.halfWidth, obstacle.halfDepth, obstacle.halfHeight, obstacle.centerYOffset].every(Number.isFinite)
    && obstacle.halfWidth > 0 && obstacle.halfDepth > 0 && obstacle.halfHeight > 0,
  `${obstacle.id}: physical collider has finite positive dimensions relative to the world surface`);
}
check(layout.isPedestrianObstacleFreePoint([0, -6.45], 0.34), 'tavern doorway stays open for pedestrian movement');
check(pedestrian.isPedestrianSegmentClear([0, -5.1], [0, -7.3], 0.34), 'pedestrians can pass through the tavern doorway gap');

const district = fs.readFileSync(path.join(root, 'src/world/GreenDistrict.tsx'), 'utf8');
check(district.includes('BASSE_RIVE_SOLID_OBSTACLES.map(obstacle => <CuboidCollider'), 'Rapier fixed colliders use the shared obstacle registry');
check(district.includes('WORLD_SURFACE_Y + obstacle.centerYOffset'), 'shared collider heights follow the world surface scale contract');
check(district.includes('position={[10+x*.5,.22,3.5]}'), 'hemp-roll rack visuals are moved away from the formerly blocked road node');
const regional = fs.readFileSync(path.join(root, 'src/world/RegionalVillages.tsx'), 'utf8');
check(regional.includes('createRoadJunctionsGeometry(ROAD_JUNCTIONS, ROAD_EDGES'), 'one combined PBR apron geometry is built from navigation junctions');
check(regional.includes('<RoadJunctionAprons />'), 'shared junction apron mesh is mounted in the regional world');
check(regional.includes('rotation={[0, yaw, 0]}'), 'yard renderers orient their facade and entry apron to the computed road yaw');
check(regional.includes('useTexture([...ROAD_TEXTURE_PATHS[textureKind]])'), 'road PBR texture tuples are passed as mutable arrays to R3F loader');
check(regional.includes('useTexture([...ROAD_TEXTURE_PATHS.gravel])'), 'junction apron gravel textures are passed as mutable arrays to R3F loader');
for (const component of ['HempDecorticator', 'HempDryingYard', 'PaperMillWorkshop', 'HempLimeYard']) {
  const match = new RegExp(`function ${component}\\([\\s\\S]*?return <group[^>]*rotation=\\{\\[0, yaw, 0\\]\\}`);
  check(match.test(regional), `${component}: industrial model rotates to the measured road frontage`);
}

console.log(`Road geometry check: ${assertions} assertions passed; 40 nodes, 49 connected segments, ${meshData.junctionCount} merged junction aprons, zero unconnected crossings, all structures fronted and accessible.`);
