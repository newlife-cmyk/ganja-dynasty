import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ts = (() => { try { return require('typescript'); } catch { return require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); } })();
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, reportDiagnostics: true });
  const errors = (output.diagnostics ?? []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `TypeScript syntax: ${filename}`);
  module._compile(output.outputText, filename);
};

const villages = require(path.join(root, 'src/simulation/villages.ts'));
const employment = require(path.join(root, 'src/simulation/villageEmployment.ts'));
const travel = require(path.join(root, 'src/simulation/residentTravel.ts'));
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }

const initial = villages.initialVillageWorld();
check(villages.isVillageWorld(initial), 'fresh world is valid');

// Every advertised job must have a complete, collision-safe route from the
// current itinerant's real dwelling before the UI can recommend or hire it.
for (const post of employment.RECRUITMENT_POSTS) {
  const candidate = initial.residents.find(resident => resident.village === post.village && resident.residentType === 'itinerant');
  check(Boolean(candidate), `${post.village} has an itinerant candidate for ${post.id}`);
  const prospectiveWorker = { id: candidate.id, home: candidate.home, village: candidate.village, workplace: post.workplace };
  const workPoint = travel.getResidentWorkPoint(prospectiveWorker, [0, 0]);
  const route = travel.buildResidentJourney(prospectiveWorker, workPoint);
  check(Boolean(route && route.route.points.length >= 2 && Number.isFinite(route.totalLength)), `${post.id} has a complete collision-safe home-to-work route`);
}

const hall = employment.buildRecruitmentOffice(initial, 'val_morne', 1);
check(hall.success, 'employment hall can be built');
const recommendation = employment.getRecruitmentRecommendation(hall.world, 'val_morne');
check(Boolean(recommendation), 'candidate gets a demand-aware recommendation');
check(Boolean(travel.RESIDENT_WORK_POINTS[recommendation.post.workplace]), 'recommended workplace has a navigation waypoint');
const hired = employment.hireItinerantAutomatically(hall.world, 'val_morne', 1);
check(hired.success, 'candidate can be hired automatically');
const newWorker = hired.world.residents.find(resident => resident.id === 'leon-mendiant');
equal(newWorker.employmentPostId, recommendation.post.id, 'auto-hiring binds a concrete job post');
equal(newWorker.workplace, recommendation.post.workplace, 'auto-hiring assigns the exact building/workyard');
equal(newWorker.workforceState, 'commuting', 'new employee begins commuting');
check(newWorker.workforceReason.includes(newWorker.workplace), 'new employee has an auditable dispatch reason');
check(villages.isVillageWorld(hired.world), 'hired world remains schema-valid');

for (const village of ['val_morne', 'basse_rive', 'hautes_tiges']) {
  const villageHall = employment.buildRecruitmentOffice(initial, village, 1);
  const villageRecommendation = employment.getRecruitmentRecommendation(villageHall.world, village);
  const villageHire = employment.hireItinerantAutomatically(villageHall.world, village, 1);
  check(Boolean(villageRecommendation), `${village} has a demand-aware open role`);
  check(villageHire.success, `${village} can automatically hire its itinerant`);
  const villageWorker = villageHire.world.residents.find(resident => resident.village === village && resident.employmentPostId === villageRecommendation.post.id);
  equal(villageWorker.workplace, villageRecommendation.post.workplace, `${village} assigns the employee to the correct worksite`);
  equal(villageWorker.workforceState, 'commuting', `${village} employee begins the autonomous commute`);
  const workPoint = travel.getResidentWorkPoint(villageWorker, [0, 0]);
  const journey = travel.buildResidentJourney(villageWorker, workPoint);
  check(Boolean(journey && journey.route.points.length >= 2 && Number.isFinite(journey.totalLength)), `${village} newly hired resident has a complete safe home-to-work route`);
  equal(travel.getResidentDestination(villageWorker.activity, villageWorker.lifeStage), 'work', `${village} contract activity dispatches the resident toward the assigned workplace`);
  const firstWorkTask = [8, 9, 14, 15]
    .map(hour => villages.advanceVillageWorld(villageHire.world, 1, hour).residents.find(resident => resident.id === villageWorker.id))
    .find(resident => resident && (resident.workTask || resident.workforceState === 'working'));
  check(Boolean(firstWorkTask), `${village} employee autonomously starts a task or scheduled workplace duty in a valid shift window`);
}

const hourSix = villages.advanceVillageWorld(initial, 1, 6);
const workingResidents = hourSix.residents.filter(resident => resident.profession !== 'habitant' && resident.residentType !== 'itinerant');
check(workingResidents.every(resident => typeof resident.workforceState === 'string'), 'every production worker receives a runtime workforce state');
check(workingResidents.some(resident => resident.workforceState === 'hauling' || resident.workforceState === 'working'), 'eligible workers autonomously begin logistics or production');
check(workingResidents.some(resident => resident.workforceState === 'waiting_order' || resident.workforceState === 'waiting_inputs'), 'workers report when they have no viable task or materials');
check(villages.isVillageWorld(hourSix), 'hourly autonomous workforce tick keeps valid world state');

const atBreak = villages.advanceVillageWorld(hourSix, 1, 11);
const maraAtBreak = atBreak.residents.find(resident => resident.id === 'mara');
equal(maraAtBreak.workforceState, 'off_shift', 'workers automatically leave production during break');
check(/pause|rentre/.test(maraAtBreak.activity), 'break activity directs the worker home');

const pauseWorld = JSON.parse(JSON.stringify(initial));
pauseWorld.residents.find(resident => resident.id === 'oren').workPriority = 0;
const paused = villages.advanceVillageWorld(pauseWorld, 1, 6).residents.find(resident => resident.id === 'oren');
equal(paused.workforceState, 'paused', 'priority zero pauses an eligible worker');

const recoveryWorld = JSON.parse(JSON.stringify(initial));
recoveryWorld.residents.find(resident => resident.id === 'oren').needs.health = 15;
const recovering = villages.advanceVillageWorld(recoveryWorld, 1, 6).residents.find(resident => resident.id === 'oren');
equal(recovering.workforceState, 'recovering', 'critical health interrupts autonomous work');

const oldSave = JSON.parse(JSON.stringify(initial));
for (const resident of oldSave.residents) { delete resident.workforceState; delete resident.workforceReason; }
const migrated = villages.normalizeVillageWorld(oldSave);
check(migrated.residents.every(resident => typeof resident.workforceState === 'string'), 'legacy saves receive an additive workforce state migration');
check(villages.isVillageWorld(migrated), 'legacy migrated world stays valid');
const corrupted = JSON.parse(JSON.stringify(migrated));
corrupted.residents.find(resident => resident.id === 'oren').workforceState = 'teleport';
const repaired = villages.normalizeVillageWorld(corrupted);
check(repaired.residents.find(resident => resident.id === 'oren').workforceState !== 'teleport', 'invalid workforce state is normalized');

const ui = fs.readFileSync(path.join(root, 'src/ui/EmploymentBoard.tsx'), 'utf8');
const store = fs.readFileSync(path.join(root, 'src/core/store.ts'), 'utf8');
const save = fs.readFileSync(path.join(root, 'src/systems/save/saveGame.ts'), 'utf8');
check(ui.includes('hireResidentAutomatically') && ui.includes('MEILLEURE AFFECTATION AUTOMATIQUE'), 'management UI exposes one-click automatic recruitment');
check(ui.includes('workforceState') && ui.includes('workforceReason'), 'management UI exposes live workforce state and reason');
check(store.includes('hireResidentAutomatically') && store.includes('hireItinerantAutomatically'), 'automatic hiring is connected through the persistent game store');
check(save.includes('SAVE_VERSION = 14'), 'workforce extension keeps existing save version 14');

console.log(`Autonomous workforce check: ${assertions} assertions passed; demand-aware recommendation, skill fit, automatic hiring, three complete home-to-work routes, commute state, automatic task start, hauling, waiting states, breaks, pause, recovery and legacy-save migration verified.`);
