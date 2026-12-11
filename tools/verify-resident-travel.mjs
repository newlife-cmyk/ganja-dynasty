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

const load = relative => require(path.join(root, relative));
const { initialVillageWorld } = load('src/simulation/villages.ts');
const { getResidentStation, validateVillageLayout, RESIDENT_STATIONS, isVillageWalkablePoint } = load('src/simulation/villageLayout.ts');
const travel = load('src/simulation/residentTravel.ts');
const routines = load('src/simulation/npcRoutines.ts');
const { isPedestrianSegmentClear } = load('src/simulation/localPedestrianNavigation.ts');
let assertions = 0;
function check(condition, message) { assert.ok(condition, message); assertions += 1; }
const world = initialVillageWorld();
const indexes = { val_morne: 0, basse_rive: 0, hautes_tiges: 0 };
const routes = [];
for (const resident of world.residents) {
  const station = getResidentStation(resident.village, indexes[resident.village]++);
  const journey = travel.buildResidentJourney(resident, station.position);
  check(Boolean(journey), `${resident.id}: home-to-work route exists`);
  check(isVillageWalkablePoint(journey.home, 0.34), `${resident.id}: home doorway is outside roads and structure footprints`);
  check(isVillageWalkablePoint(journey.work, 0.34), `${resident.id}: work slot is outside roads and structure footprints`);
  check(journey.route.points[0][0] === journey.home[0] && journey.route.points[0][1] === journey.home[1], `${resident.id}: route starts at household access`);
  const last = journey.route.points.at(-1);
  check(last[0] === journey.work[0] && last[1] === journey.work[1], `${resident.id}: route ends at assigned post`);
  check(journey.totalLength > 1 && journey.route.estimatedSeconds > 0, `${resident.id}: route has physical distance and travel estimate`);
  check(journey.route.points.every(point => point.every(Number.isFinite)), `${resident.id}: route geometry is finite`);
  for (let index = 1; index < journey.route.points.length; index += 1) check(isPedestrianSegmentClear(journey.route.points[index - 1], journey.route.points[index], 0.34), `${resident.id}: path segment ${index} does not cross a building, plot or registered Rapier collider`);
  routes.push(journey);
}
check(routes.length === 40, 'all 37 permanent residents and three itinerants have cached routes');
check(validateVillageLayout().length === 0, 'all building, workshop, crop and resident clearance checks remain clean');
// Workshop tasks drive actual fetch/carry poses, rather than only changing the activity label.
let workWorld = load('src/simulation/villages.ts').advanceVillageWorld(world, 1, 8);
const teilleur = workWorld.residents.find(item => item.id === 'oren');
const teilleurStationIndex = workWorld.residents.filter(item => item.village === 'val_morne').findIndex(item => item.id === 'oren');
const teilleurStation = getResidentStation('val_morne', teilleurStationIndex).position;
const teilleurWork = travel.getResidentWorkPoint(teilleur, teilleurStation);
const collectingPose = routines.residentRoutinePose(teilleurWork, 'val_morne', 'oren', 4, teilleur.activity, teilleur.profession, 4.5);
check(Math.hypot(collectingPose.x - teilleurWork[0], collectingPose.z - teilleurWork[1]) >= 1.1, 'the teilleur walks to a distinct loading apron to fetch physical inputs');
check(isVillageWalkablePoint([collectingPose.x, collectingPose.z], 0.32), 'the material collection pose is walkable');
workWorld = load('src/simulation/villages.ts').advanceVillageWorld(workWorld, 1, 9);
const returningTask = workWorld.residents.find(item => item.id === 'oren');
const haulingPose = routines.residentRoutinePose(teilleurWork, 'val_morne', 'oren', 4, returningTask.activity, returningTask.profession, 0);
check(Math.hypot(haulingPose.x - teilleurWork[0], haulingPose.z - teilleurWork[1]) >= 1.1, 'the loaded stage begins at the reserved supply apron');
check(Math.hypot(haulingPose.x - teilleurWork[0], haulingPose.z - teilleurWork[1]) < Math.hypot(collectingPose.x - teilleurWork[0], collectingPose.z - teilleurWork[1]) + 0.01, 'the loaded return starts on the same deterministic apron point');
check(isVillageWalkablePoint([haulingPose.x, haulingPose.z], 0.32), 'the loaded return pose stays walkable');
const loadedArrival = routines.residentRoutinePose(teilleurWork, 'val_morne', 'oren', 4, returningTask.activity, returningTask.profession, 4.5);
check(Math.hypot(loadedArrival.x - teilleurWork[0], loadedArrival.z - teilleurWork[1]) < 0.02, 'the loaded fetch reaches the machine before the operating stage');
check(isVillageWalkablePoint([loadedArrival.x, loadedArrival.z], 0.32), 'the loaded arrival point is walkable');
workWorld = load('src/simulation/villages.ts').advanceVillageWorld(workWorld, 1, 10);
check(workWorld.residents.find(item => item.id === 'oren').activity.includes('alimente et actionne'), 'the active stage announces machine operation to the resident rig');
for (const [village, stations] of Object.entries(RESIDENT_STATIONS)) {
  for (let i = 0; i < stations.length; i++) for (let j = i + 1; j < stations.length; j++) {
    const a = stations[i].position; const b = stations[j].position;
    check(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 3.7, `${village}: stations ${i + 1}/${j + 1} stay separated`);
  }
}
const sampleResident = world.residents[0];
const sampleJourney = travel.buildResidentJourney(sampleResident, getResidentStation(sampleResident.village, 0).position);
const state = travel.createResidentMotionState('dort chez lui', sampleResident.lifeStage, sampleJourney);
const homePose = travel.advanceResidentJourney(state, 'dort chez lui', sampleResident.lifeStage, sampleJourney, 0.1);
check(!homePose.travelling && Math.abs(homePose.pose.x - sampleJourney.home[0]) < 1e-6, 'resting resident starts at home');
const commute = travel.advanceResidentJourney(state, 'travaille : Champs des Tiges', sampleResident.lifeStage, sampleJourney, 0.1);
check(commute.travelling && commute.pose.distance > 0 && commute.destination === 'work', 'work activity starts a path-following commute');
state.travelled = sampleJourney.totalLength;
const workPose = travel.advanceResidentJourney(state, 'travaille : Champs des Tiges', sampleResident.lifeStage, sampleJourney, 0.1);
check(!workPose.travelling && Math.abs(workPose.pose.x - sampleJourney.work[0]) < 1e-6, 'commute ends at the assigned post');
const returnPose = travel.advanceResidentJourney(state, 'dort chez lui', sampleResident.lifeStage, sampleJourney, 0.1);
check(returnPose.travelling && returnPose.destination === 'home', 'home activity reverses the cached route');
check(travel.sampleResidentJourney(sampleJourney, Number.NaN, 'work').distance === 0, 'non-finite requested distance is clamped safely');
check(travel.sampleResidentJourney(sampleJourney, -5, 'work').distance === 0, 'negative requested distance is clamped safely');
check(travel.getResidentDestination('dort chez lui', 'actif') === 'home', 'sleep activity resolves to home');
check(travel.getResidentDestination('travaille : Moulin des Fibres', 'actif') === 'work', 'work activity resolves to work');
const mara = world.residents.find(item => item.id === 'mara');
const toma = world.residents.find(item => item.id === 'toma');
const maraJourney = travel.buildResidentJourney(mara, getResidentStation(mara.village, 0).position);
const tomaJourney = travel.buildResidentJourney(toma, getResidentStation(toma.village, 1).position);
check(Math.hypot(maraJourney.work[0] - tomaJourney.work[0], maraJourney.work[1] - tomaJourney.work[1]) >= 1.2, 'co-workers Mara and Toma have separate field work slots');
const pauseState = travel.createResidentMotionState('travaille : Champs des Tiges', sampleResident.lifeStage, sampleJourney);
pauseState.travelled = sampleJourney.totalLength * 0.4;
const pauseProgress = pauseState.travelled;
const paused = travel.advanceResidentJourney(pauseState, 'prend sa pause', sampleResident.lifeStage, sampleJourney, 0.1);
check(paused.destination === 'work' && pauseState.travelled > pauseProgress, 'changing work activity text does not restart an in-progress commute');
for (const [file, villageRenderer] of [['RegionalVillages.tsx', 'regional'], ['GreenDistrict.tsx', 'Basse-Rive']]) {
  const source = fs.readFileSync(path.join(root, 'src/world', file), 'utf8');
  check(source.includes('useMemo(() => createResidentMotionState(resident.activity, resident.lifeStage, journey), [journey])'), `${villageRenderer}: route motion state is recreated only when its cached journey changes`);
}
const basseRiveQuarterSource = fs.readFileSync(path.join(root, 'src/world/BasseRiveQuarter.tsx'), 'utf8');
check(basseRiveQuarterSource.includes('scale={building.scale}'), 'Basse-Rive house renderers preserve authored building scale');
check(basseRiveQuarterSource.includes('yaw={building.yaw}'), 'Basse-Rive house renderers apply the frontage yaw used by navigation');
check(basseRiveQuarterSource.includes('rotation={[0, building.yaw, 0]}'), 'Basse-Rive wall colliders rotate with their visible houses');
check(basseRiveQuarterSource.includes('rotateLocalPoint([building.position[0], building.position[1]], [wall.position[0], wall.position[2]], building.yaw)'), 'Basse-Rive collider offsets are transformed into world space');
const rigSource = fs.readFileSync(path.join(root, 'src/entities/npcs/VillagerAvatar.tsx'), 'utf8');
check(rigSource.includes('carryingLoad ? -0.32'), 'the rig holds both arms while carrying raw or finished materials');
check(rigSource.includes('workActive?.current ?? true'), 'the rig only performs its machine gesture when a resident is at the work stage');
for (const file of ['src/world/RegionalVillages.tsx', 'src/world/GreenDistrict.tsx']) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  check(source.includes("stage === 'operating'"), `${file}: machine operation activates profession work motion`);
  check(source.includes("stage === 'collecting' || stage === 'hauling_in' || stage === 'hauling_out'"), `${file}: material collection and delivery activate the carrying pose`);
}
console.log(`Resident travel check: ${assertions} assertions passed; all 40 permanent/itinerant home-to-place links are routable. No long economy simulation, Vite build or browser/WebGL session was run.`);
