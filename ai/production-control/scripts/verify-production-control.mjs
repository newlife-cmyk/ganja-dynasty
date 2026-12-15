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
const required = [
  'AGENTS.md',
  'MEMORY.md',
  'NEXT_TASK.md',
  'skills/README.md',
  'skills/TASK_ROUTING.json',
  'skills/ACTIVE_TASK.json',
  'ai/production-control/README.md',
  'ai/production-control/MASTER_PROMPT_GPT_CODEX.md',
  'ai/production-control/CAPABILITY_DISCOVERY.md',
  'ai/production-control/SESSION_PROTOCOL.md',
  'ai/production-control/SKILL_ROUTING.md',
  'ai/production-control/MEMORY_AND_NEXT_TASK.md',
  'ai/production-control/AGENT_ORCHESTRATION.md',
  'ai/production-control/AUTONOMY_AND_SECURITY.md',
  'ai/production-control/ENGINE_AND_EXTERNAL_SKILLS.md',
  'ai/production-control/prompts/00_BOOTSTRAP_AUDIT.md',
  'ai/production-control/templates/TASK_CARD.md',
  '.agents/skills/ganja-dynasty-production-orchestrator/SKILL.md',
  '.agents/skills/ganja-dynasty-browser-playtest/SKILL.md',
  '.agents/skills/ganja-dynasty-archify/SKILL.md',
  'docs/ai/ARCHIFY_INTEGRATION.md',
  'docs/ai/ARCHIFY_ANALYSIS_CONFIG.json',
  'tools/run-archify-analysis.mjs',
  'tools/tests/run-archify-analysis.test.mjs',
  'skills/engine-runtime-device-and-renderer-parity/SKILL.md'
];
for (const relative of required) if (!fs.existsSync(path.join(root, relative))) errors.push(`Missing required file: ${relative}`);
function validateMetaSkill(relative, expectedName) {
  const file = path.join(root, relative);
  if (!fs.existsSync(file)) return;
  const content = fs.readFileSync(file, 'utf8');
  const name = content.match(/^name:\s*([^\r\n]+)$/m)?.[1]?.trim();
  const description = content.match(/^description:\s*(.+)$/m)?.[1]?.trim();
  if (!content.startsWith('---\n') || !content.includes('\n---\n')) errors.push(`${relative}: malformed YAML frontmatter.`);
  if (name !== expectedName) errors.push(`${relative}: expected name ${expectedName}, got ${name ?? 'missing'}.`);
  if (!description || description.length > 1024) errors.push(`${relative}: description missing or longer than 1024 chars.`);
}
validateMetaSkill('.agents/skills/ganja-dynasty-production-orchestrator/SKILL.md', 'ganja-dynasty-production-orchestrator');
validateMetaSkill('.agents/skills/ganja-dynasty-browser-playtest/SKILL.md', 'ganja-dynasty-browser-playtest');
validateMetaSkill('.agents/skills/ganja-dynasty-archify/SKILL.md', 'ganja-dynasty-archify');
let pkg = {};
try { pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')); }
catch (error) { errors.push(`package.json invalid: ${error.message}`); }
for (const script of ['doctor:agent', 'audit:agent-skills', 'check:production-control']) {
  if (!pkg.scripts?.[script]) errors.push(`Missing npm script: ${script}`);
}
const agents = fs.existsSync(path.join(root, 'AGENTS.md')) ? fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8') : '';
for (const reference of ['ai/production-control/README.md', 'ganja-dynasty-production-orchestrator', 'ganja-dynasty-browser-playtest', 'ganja-dynasty-archify']) {
  if (!agents.includes(reference)) errors.push(`AGENTS.md missing reference: ${reference}`);
}
for (const relative of ['MEMORY.md', 'NEXT_TASK.md', 'skills/TASK_ROUTING.json', 'skills/ACTIVE_TASK.json']) {
  if (!fs.existsSync(path.join(root, relative))) errors.push(`Canonical source of truth missing: ${relative}`);
}
if (errors.length) {
  console.error(`Production control verification: FAIL (${errors.length})`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log('Production control verification: PASS');
console.log('Single sources of truth preserved; three meta-skills and engine parity skill present; npm entry points and AGENTS wiring present.');
