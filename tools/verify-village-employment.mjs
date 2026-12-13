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

const villages = require(path.join(root, 'src/simulation/villages.ts'));
const employment = require(path.join(root, 'src/simulation/villageEmployment.ts'));
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }
function same(actual, expected, message) { assert.deepEqual(actual, expected, message); assertions += 1; }
const villagesToCheck = ['val_morne', 'basse_rive', 'hautes_tiges'];

const initial = villages.initialVillageWorld();
check(villages.isVillageWorld(initial), 'the initial world satisfies the village schema');
equal(initial.residents.length, 40, 'the initial social simulation contains forty unique resident actors');
equal(initial.residents.filter(person => person.residentType !== 'itinerant').length, 37, 'the initial population contains thirty-seven permanent residents');
equal(initial.residents.filter(person => person.residentType === 'itinerant').length, 3, 'the initial population contains three itinerant residents');
for (const village of villagesToCheck) {
  equal(initial.residents.filter(person => person.village === village && person.residentType !== 'itinerant').length,
    initial.settlements[village].population, `${village} permanent actor count matches settlement population`);
}
equal(employment.RECRUITMENT_POSTS.length, 16, 'all sixteen recruitment posts are configured');
const autoPreview = employment.buildRecruitmentOffice(initial, 'val_morne', 1).world;
const recommendation = employment.getRecruitmentRecommendation(autoPreview, 'val_morne');
check(Boolean(recommendation), 'the workforce planner recommends an operational post for an itinerant candidate');
check(Boolean(employment.RESIDENT_WORK_POINTS?.[recommendation.post.workplace]) || Boolean(require(path.join(root, 'src/simulation/residentTravel.ts')).RESIDENT_WORK_POINTS[recommendation.post.workplace]), 'the recommended role has a navigable worksite');
const automaticHire = employment.hireItinerantAutomatically(autoPreview, 'val_morne', 1);
check(automaticHire.success, 'the workforce manager can hire automatically');
const automaticWorker = automaticHire.world.residents.find(person => person.id === 'leon-mendiant');
equal(automaticWorker.employmentPostId, recommendation.post.id, 'automatic hiring chooses the best scored open role');
equal(automaticWorker.workplace, recommendation.post.workplace, 'automatic hiring assigns the precise authored worksite');
equal(automaticWorker.workforceState, 'commuting', 'new employees start in the autonomous commute state');
check(automaticWorker.workforceReason.includes(recommendation.post.workplace), 'the work assignment has an auditable reason');
check(villages.isVillageWorld(automaticHire.world), 'automatic hiring preserves the world schema');
for (const village of villagesToCheck) {
  equal(initial.employmentOffices[village].level, 0, `${village} starts with a locked office`);
  const before = initial.settlements[village];
  const built = employment.buildRecruitmentOffice(initial, village, 1);
  check(built.success, `${village} can build its employment office`);
  equal(built.world.employmentOffices[village].level, 1, `${village} office advances to level one`);
  equal(built.world.settlements[village].housing - before.housing, 3, `${village} gets three physical bed slots from the office`);
  equal(built.world.settlements[village].population, before.population, `${village} population does not change at construction`);
  same(built.world.settlements[village].stock, before.stock, `${village} construction does not create or consume materials`);
  const candidate = built.world.residents.find(person => person.village === village && person.residentType === 'itinerant');
  check(Boolean(candidate), `${village} has an existing itinerant candidate`);
  const post = employment.getRecruitmentPosts(built.world, village).find(item => item.remaining > 0)?.post;
  check(Boolean(post), `${village} has at least one open recruitment post`);
  const hire = employment.hireItinerantForPost(built.world, village, post.id, 1);
  check(hire.success, `${village} can hire the candidate`);
  const converted = hire.world.residents.filter(person => person.id === candidate.id);
  equal(converted.length, 1, `${village} preserves one unique employee identity`);
  equal(converted[0].residentType, 'permanent', `${village} candidate becomes permanent`);
  equal(converted[0].employmentPostId, post.id, `${village} employee receives the selected post`);
  equal(hire.world.settlements[village].population, before.population + 1, `${village} population increases by exactly one`);
  equal(hire.world.settlements[village].treasury, built.world.settlements[village].treasury - employment.HIRING_SIGNING_BONUS, `${village} pays the signing bonus once`);
  check(villages.isVillageWorld(hire.world), `${village} hired world remains valid`);
}

// Cross-check every offer against the payroll actually charged by the village engine.
for (const post of employment.RECRUITMENT_POSTS) {
  const officeWorld = employment.buildRecruitmentOffice(initial, post.village, 1).world;
  const payrollBefore = villages.getVillageEconomyMetrics(officeWorld, post.village).weeklyPayroll;
  const hiredForPost = employment.hireItinerantForPost(officeWorld, post.village, post.id, 1);
  check(hiredForPost.success, `${post.id} can be filled in an isolated hiring scenario`);
  const payrollAfter = villages.getVillageEconomyMetrics(hiredForPost.world, post.village).weeklyPayroll;
  equal(Math.round((payrollAfter - payrollBefore) * 100) / 100, post.weeklyWage,
    `${post.id} advertised weekly wage matches actual payroll`);
}

const highBuilt = employment.buildRecruitmentOffice(initial, 'hautes_tiges', 1).world;
equal(highBuilt.settlements.hautes_tiges.housing - highBuilt.settlements.hautes_tiges.population, 1,
  'Hautes-Tiges can house one hire despite its starting overcrowding');
const noOffice = employment.hireItinerantForPost(initial, 'val_morne', 'vm-teilleur', 1);
check(!noOffice.success, 'recruitment is rejected without an office');

const basseBuilt = employment.buildRecruitmentOffice(initial, 'basse_rive', 1).world;
const hired = employment.hireItinerantForPost(basseBuilt, 'basse_rive', 'br-papetier', 1).world;
equal(hired.employmentOffices.basse_rive.nextCandidateDay, 8, 'the next caravan date is persisted');
employment.advanceRecruitmentArrivals(hired, 8, 7);
const newCandidates = hired.residents.filter(person => person.village === 'basse_rive' && person.residentType === 'itinerant');
equal(newCandidates.length, 1, 'the caravan brings only one new itinerant');
equal(newCandidates[0].id, 'voyageur-basse_rive-8', 'caravan identity is deterministic');
equal(hired.settlements.basse_rive.population, basseBuilt.settlements.basse_rive.population + 1,
  'a new itinerant does not count as a permanent hire');

const priority = employment.setResidentWorkPriority(initial, 'oren', 1);
check(priority.success, 'the resident priority can be changed');
equal(priority.world.residents.find(person => person.id === 'oren').workPriority, 1, 'the priority value is stored');
const xpWorker = priority.world.residents.find(person => person.id === 'oren');
xpWorker.professionLevel = 1;
xpWorker.professionXp = 0;
for (let index = 0; index < 10; index += 1) employment.awardProfessionExperience(xpWorker, 10);
equal(xpWorker.professionLevel, 2, 'profession XP promotes the worker at the expected threshold');
const migrated = villages.normalizeVillageWorld({ ...initial, employmentOffices: undefined });
for (const village of villagesToCheck) equal(migrated.employmentOffices[village].level, 0, `${village} legacy office migration is additive`);
check(villages.isVillageWorld(migrated), 'the migrated legacy world passes validation');

const regionalWorldSource = fs.readFileSync(path.join(root, 'src/world/RegionalVillages.tsx'), 'utf8');
const hudSource = fs.readFileSync(path.join(root, 'src/ui/HUD.tsx'), 'utf8');
const employmentUiSource = fs.readFileSync(path.join(root, 'src/ui/EmploymentBoard.tsx'), 'utf8');
const saveSource = fs.readFileSync(path.join(root, 'src/systems/save/saveGame.ts'), 'utf8');
check(regionalWorldSource.includes('EmploymentHallBuildings()') && regionalWorldSource.includes('if (level < 1) return null;'),
  'the three-dimensional halls are rendered only when their village office is built');
check(hudSource.includes('<EmploymentBoard community={community}/>'), 'the employment board is reachable from the village economy panel');
check(employmentUiSource.includes('constructEmploymentOffice') && employmentUiSource.includes('hireResidentForPost') && employmentUiSource.includes('hireResidentAutomatically') && employmentUiSource.includes('setWorkPriority'),
  'the recruitment UI is connected to the real store actions');
check(saveSource.includes('SAVE_VERSION = 14') && saveSource.includes('migrateV12ToV13') && saveSource.includes('migrateV13ToV14'), 'the application save schema is v14 with the v13-to-v14 orders migration');

console.log(`Village employment check: ${assertions} assertions passed; 3 offices, 16 posts and every advertised wage cross-checked against payroll, population identity, hall rendering, UI/store wiring, caravan, priorities, XP and v13→v14 save migration guard verified.`);
