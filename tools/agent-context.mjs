#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relative) => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));
const runGit = (args) => {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
};

const pkg = readJson('package.json');
const branch = runGit(['branch', '--show-current']);
const head = runGit(['log', '-1', '--format=%h %s']);
const recent = runGit(['log', '-5', '--oneline']);
const status = runGit(['status', '--short']);
const changed = runGit(['diff', '--name-status', 'HEAD']);
const untracked = runGit(['ls-files', '--others', '--exclude-standard']);

console.log(`GANJA DYNASTY CONTEXT v${pkg.version}`);
console.log(`Root: ${root}`);
console.log(`Node target: ${fs.existsSync(path.join(root, '.nvmrc')) ? fs.readFileSync(path.join(root, '.nvmrc'), 'utf8').trim() : 'not declared'}`);
console.log(`Git branch: ${branch ?? 'NOT INITIALIZED'}`);
console.log(`HEAD: ${head ?? 'no commits yet'}`);
console.log('\nRecent commits:');
console.log(recent || '(none)');
console.log('\nWorking tree:');
console.log(status || '(clean)');
console.log('\nTracked file delta vs HEAD:');
console.log(changed || '(none)');
console.log('\nUntracked files:');
console.log(untracked || '(none)');
console.log('\nRead first: MEMORY.md -> NEXT_TASK.md -> AGENTS.md.');
console.log('Open only files listed in the Git delta and their directly related tests. Historical documents live in docs/archive/.');
