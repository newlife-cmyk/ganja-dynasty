import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const memory = readFileSync(resolve(root, 'MEMORY.md'), 'utf8');
const nextTask = readFileSync(resolve(root, 'NEXT_TASK.md'), 'utf8');
const gitHistory = readFileSync(resolve(root, 'GIT_HISTORY.md'), 'utf8');
const archiveDirs = readdirSync(resolve(root, 'docs/archive'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
let assertions = 0;
const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };

check(/^0\.12\.3-preview\.\d+$/.test(pkg.version), 'package release declares the current 0.12.3 preview');
check(existsSync(resolve(root, 'GIT_HISTORY.md')) && gitHistory.includes('Commits (') && gitHistory.includes('SHA :'),
  'the consolidated Git history exists and records commit identities');
check(!existsSync(resolve(root, 'CHANGELOG.md')), 'the duplicate per-release changelog is removed');
check(!readdirSync(root).some((name) => /^(?:BUILD_REPORT-|RELEASE_NOTES-).*\.md$/i.test(name)),
  'no per-preview build reports or release notes remain at repository root');
check(archiveDirs.every((name) => ['architecture', 'design', 'legacy-skills', 'research'].includes(name)),
  'only referenced architecture, design, skills and research archives remain');
check(archiveDirs.includes('legacy-skills'), 'legacy skills referenced by canonical skills are preserved');
check(!/preview\.(?:12|14|41|42)\b/.test(memory), 'current memory does not contain superseded release state');
check(nextTask.includes(pkg.version) && nextTask.includes('Prochaine tranche'),
  'next-task document identifies the current package version and forward work');
check(readFileSync(resolve(root, 'README.md'), 'utf8').includes('GIT_HISTORY.md'),
  'README points to the consolidated Git history');
check(readFileSync(resolve(root, 'AGENTS.md'), 'utf8').includes('Ne pas ajouter de nouveau `BUILD_REPORT-*`'),
  'agent instructions prevent reintroducing versioned report clutter');

console.log(`Repository hygiene: ${assertions} assertions passed.`);
