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
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, reportDiagnostics: true });
  const errors = (output.diagnostics ?? []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `TypeScript syntax: ${filename}`);
  module._compile(output.outputText, filename);
};
const { createWorkshopLoadingBays, auditWorkshopLoadingBays } = require(path.join(root, 'src/simulation/logisticsYardLayout.ts'));
const { deriveWorkshopYardActivities } = require(path.join(root, 'src/simulation/workshopYardActivity.ts'));
const first = createWorkshopLoadingBays();
const second = createWorkshopLoadingBays();
assert.deepEqual(first, second, 'loading-bay layout must be deterministic');
const audit = auditWorkshopLoadingBays(first);
assert.equal(audit.ok, true, audit.issues.join('\n'));
assert.equal(first.length, 4, 'each Basse-Rive workshop needs one loading bay');
const resident = (id, profession, village = 'basse_rive', stage = null) => ({
  id, profession, village,
  workTask: stage ? { stage } : null,
});
const activity = deriveWorkshopYardActivities([
  resident('yuna', 'fileuse', 'basse_rive', 'operating'),
  resident('bram', 'tisserand', 'basse_rive', 'hauling_in'),
  resident('edda', 'cordier'),
  resident('remote', 'boulanger', 'val_morne', 'operating'),
]);
assert.deepEqual(activity['br-weaving-workshop'], {
  workshopId: 'br-weaving-workshop', status: 'active', assignedWorkers: 2,
  activeWorkers: 2, stage: 'hauling_in', label: 'ACTIVITÉ',
  detail: 'ACHEMINEMENT EN COURS · 2 TÂCHE(S)',
});
assert.equal(activity['br-rope-workshop'].status, 'waiting');
assert.equal(activity['br-rope-workshop'].assignedWorkers, 1);
assert.equal(activity['br-bakery-workshop'].status, 'unassigned');
assert.equal(activity['br-lime-workshop'].status, 'unassigned');
console.log(`Workshop logistics: ${first.length} safe loading bays; work-order projection active/waiting/unassigned states verified.`);
