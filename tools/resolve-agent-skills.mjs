import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const routing = JSON.parse(fs.readFileSync(path.join(root, 'skills/TASK_ROUTING.json'), 'utf8'));
const fusion = JSON.parse(fs.readFileSync(path.join(root, 'skills/SOURCE_SKILL_FUSION.json'), 'utf8'));
const activePath = path.join(root, 'skills/ACTIVE_TASK.json');
const args = process.argv.slice(2);
const taskArg = args.find(arg => arg.startsWith('--task='));
const taskId = taskArg?.slice('--task='.length) ?? JSON.parse(fs.readFileSync(activePath, 'utf8')).taskId;
const check = args.includes('--check');
const asJson = args.includes('--json');
const profile = routing.routes[taskId];
if (!profile) {
  console.error(`Profil de tâche inconnu: ${taskId}. Profils disponibles: ${Object.keys(routing.routes).join(', ')}`);
  process.exit(2);
}
const fusionByName = new Map(fusion.entries.map(entry => [entry.sourceSkill, entry]));
const result = {
  taskId,
  description: profile.description,
  canonicalSkills: profile.canonicalSkills.map(name => ({ name, path: `skills/${name}/SKILL.md` })),
  sourceModules: profile.sourceModules.map(name => {
    const entry = fusionByName.get(name);
    if (!entry) throw new Error(`Module source non fusionné: ${name}`);
    return { name, skillPath: entry.skillPath, referencesPath: entry.referencesPath, examplesPath: entry.examplesPath };
  }),
  excludedSourceModules: fusion.entries.filter(entry => !profile.sourceModules.includes(entry.sourceSkill)).map(entry => entry.sourceSkill),
};
if (check) {
  const active = JSON.parse(fs.readFileSync(activePath, 'utf8'));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const errors = [];
  if (active.taskId !== taskId) errors.push(`ACTIVE_TASK.taskId=${active.taskId} ne correspond pas à ${taskId}`);
  if (!same(active.selectedCanonicalSkills, profile.canonicalSkills)) errors.push('Les skills canoniques sélectionnés ne correspondent pas au profil.');
  if (!same(active.selectedSourceModules, profile.sourceModules)) errors.push('Les modules source sélectionnés ne correspondent pas au profil.');
  if (!same(active.loadedCanonicalSkills, profile.canonicalSkills)) errors.push('Tous les skills canoniques du profil doivent être marqués comme lus.');
  if (!same(active.loadedSourceModules, profile.sourceModules)) errors.push('Tous les modules source du profil doivent être marqués comme lus.');
  if (errors.length) {
    console.error(`Profil de skills incomplet (${errors.length} erreur(s)):`);
    for (const error of errors) console.error(`- ${error}`);
    process.exit(1);
  }
}
if (asJson) console.log(JSON.stringify(result, null, 2));
else {
  console.log(`Profil: ${taskId}\n${profile.description}\n`);
  console.log(`Skills canoniques à charger (${result.canonicalSkills.length}):`);
  for (const skill of result.canonicalSkills) console.log(`- ${skill.path}`);
  console.log(`\nModules source importés à charger avec références et exemples (${result.sourceModules.length}):`);
  for (const source of result.sourceModules) {
    console.log(`- ${source.name}\n  ${source.skillPath}\n  ${source.referencesPath}\n  ${source.examplesPath}`);
  }
  console.log(`\nModules volontairement exclus (${result.excludedSourceModules.length}): ${result.excludedSourceModules.join(', ')}`);
  if (check) console.log('\nReçu de lecture actif : COMPLET.');
}
