#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

function option(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}
const root = path.resolve(option('--root', process.cwd()));
const errors = [];
const warnings = [];
const read = relative => {
  const file = path.join(root, relative);
  if (!fs.existsSync(file)) {
    errors.push(`Missing: ${relative}`);
    return null;
  }
  return fs.readFileSync(file, 'utf8');
};
const indexText = read('skills/README.md');
const routingText = read('skills/TASK_ROUTING.json');
const activeText = read('skills/ACTIVE_TASK.json');
const packageText = read('package.json');
const agentsText = read('AGENTS.md');
let routing = null;
let active = null;
let pkg = null;
try { if (routingText) routing = JSON.parse(routingText); } catch (error) { errors.push(`Invalid TASK_ROUTING: ${error.message}`); }
try { if (activeText) active = JSON.parse(activeText); } catch (error) { errors.push(`Invalid ACTIVE_TASK: ${error.message}`); }
try { if (packageText) pkg = JSON.parse(packageText); } catch (error) { errors.push(`Invalid package.json: ${error.message}`); }
const names = [];
if (indexText) {
  const regex = /\[[^\]]+\]\(\.\/([a-z0-9-]+)\/SKILL\.md\)/g;
  let match;
  while ((match = regex.exec(indexText))) names.push(match[1]);
}
const unique = [...new Set(names)];
if (unique.length !== names.length) warnings.push('Duplicate skill links exist in skills/README.md.');
for (const name of unique) {
  const relative = `skills/${name}/SKILL.md`;
  const content = read(relative);
  if (!content) continue;
  if (!content.startsWith('---')) warnings.push(`${relative}: missing YAML frontmatter.`);
  if (!/^name:\s*['"]?[a-z0-9-]+['"]?\s*$/m.test(content)) warnings.push(`${relative}: missing/invalid skill name.`);
  if (!/^description:\s*\S/m.test(content)) warnings.push(`${relative}: missing description.`);
}
if (routing && routing.schemaVersion !== 1) warnings.push(`Unexpected routing schema: ${routing.schemaVersion}`);
if (routing && (!routing.routes || typeof routing.routes !== 'object' || Array.isArray(routing.routes))) errors.push('TASK_ROUTING.routes must be an object.');
for (const [routeName, route] of Object.entries(routing?.routes ?? {})) {
  if (!Array.isArray(route.canonicalSkills)) {
    errors.push(`Route ${routeName}: canonicalSkills must be an array.`);
    continue;
  }
  for (const skill of route.canonicalSkills) {
    if (!unique.includes(skill)) errors.push(`Route ${routeName}: unknown canonical skill ${skill}.`);
    else if (!fs.existsSync(path.join(root, 'skills', skill, 'SKILL.md'))) errors.push(`Route ${routeName}: missing ${skill}/SKILL.md.`);
  }
  if (route.sourceModules !== undefined && !Array.isArray(route.sourceModules)) errors.push(`Route ${routeName}: sourceModules must be an array.`);
}
if (active) {
  for (const key of ['selectedCanonicalSkills', 'loadedCanonicalSkills']) {
    if (!Array.isArray(active[key])) errors.push(`ACTIVE_TASK.${key} must be an array.`);
    else for (const skill of active[key]) if (!unique.includes(skill)) errors.push(`ACTIVE_TASK.${key}: unknown skill ${skill}.`);
  }
  for (const key of ['selectedSourceModules', 'loadedSourceModules']) {
    if (!Array.isArray(active[key])) errors.push(`ACTIVE_TASK.${key} must be an array.`);
    else for (const module of active[key]) if (typeof module !== 'string' || !module.trim()) errors.push(`ACTIVE_TASK.${key}: invalid module.`);
  }
  for (const [selectedKey, loadedKey] of [['selectedCanonicalSkills', 'loadedCanonicalSkills'], ['selectedSourceModules', 'loadedSourceModules']]) {
    const loaded = new Set(active[loadedKey] ?? []);
    for (const value of active[selectedKey] ?? []) if (!loaded.has(value)) errors.push(`ACTIVE_TASK: selected but not loaded: ${value}`);
  }
}
for (const script of ['context', 'check:skills', 'skills:resolve', 'check:production-control']) {
  if (!pkg?.scripts?.[script]) warnings.push(`package.json has no '${script}' script.`);
}
if (!agentsText || !agentsText.includes('ai/production-control/README.md')) errors.push('AGENTS.md must point to the integrated production-control entry.');
const metaSkills = [
  '.agents/skills/ganja-dynasty-production-orchestrator/SKILL.md',
  '.agents/skills/ganja-dynasty-browser-playtest/SKILL.md',
  '.agents/skills/ganja-dynasty-archify/SKILL.md'
];
for (const relative of metaSkills) {
  const content = read(relative);
  if (content && !content.startsWith('---\n')) errors.push(`${relative}: invalid frontmatter.`);
}
console.log(`Repository: ${root}`);
console.log(`Canonical Skills: ${unique.length}; routing profiles: ${Object.keys(routing?.routes ?? {}).length}; active task: ${active?.taskId ?? 'unknown'}`);
console.log(`Errors: ${errors.length}; warnings: ${warnings.length}`);
for (const warning of warnings) console.log(`WARN  ${warning}`);
for (const error of errors) console.error(`ERROR ${error}`);
if (errors.length) process.exit(1);
console.log('Static Skills/system audit: PASS (does not replace npm run check:skills or runtime tests).');
