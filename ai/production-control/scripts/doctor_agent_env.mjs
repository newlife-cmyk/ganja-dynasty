#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

function option(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}
const root = path.resolve(option('--root', process.cwd()));
const candidates = ['git', 'node', 'npm', 'gh', 'python', 'python3', 'uv', 'unzip', '7z', 'codex', 'npx'];
const report = {
  timestamp: new Date().toISOString(),
  platform: process.platform,
  cwd: root,
  executables: {},
  repository: {},
  notes: [
    'Executable detection does not prove authentication, permissions, connected apps or a working browser.',
    'This script does not install tools, access credentials, make network calls or execute project tests.'
  ]
};
const run = (command, args) => spawnSync(command, args, {
  cwd: root,
  encoding: 'utf8',
  timeout: 5000,
  windowsHide: true,
  stdio: ['ignore', 'pipe', 'ignore']
});
function resolveCommand(command) {
  const result = process.platform === 'win32'
    ? run('where.exe', [command])
    : run('sh', ['-lc', `command -v ${command}`]);
  return result.status === 0 ? (result.stdout ?? '').trim().split(/\r?\n/)[0] || null : null;
}
for (const command of candidates) report.executables[command] = resolveCommand(command);
const pkgPath = path.join(root, 'package.json');
if (fs.existsSync(pkgPath)) {
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    report.repository = {
      name: pkg.name ?? null,
      version: pkg.version ?? null,
      engines: pkg.engines ?? null,
      packageManager: pkg.packageManager ?? null,
      scripts: Object.keys(pkg.scripts ?? {}).sort(),
      hasLockfile: fs.existsSync(path.join(root, 'package-lock.json')),
      hasSkillsIndex: fs.existsSync(path.join(root, 'skills/README.md')),
      hasSkillRouting: fs.existsSync(path.join(root, 'skills/TASK_ROUTING.json')),
      hasActiveTask: fs.existsSync(path.join(root, 'skills/ACTIVE_TASK.json'))
    };
  } catch (error) {
    report.repository.error = `Could not parse package.json: ${error.message}`;
  }
} else report.repository.error = 'package.json not found at --root';
if (report.executables.git) {
  const status = run(report.executables.git, ['status', '--short', '--branch']);
  const branch = run(report.executables.git, ['branch', '--show-current']);
  const head = run(report.executables.git, ['log', '-1', '--format=%h %s']);
  report.repository.gitStatus = status.status === 0 ? status.stdout.trim() : null;
  report.repository.branch = branch.status === 0 ? branch.stdout.trim() : null;
  report.repository.head = head.status === 0 ? head.stdout.trim() : null;
}
const json = JSON.stringify(report, null, 2);
if (process.argv.includes('--json')) console.log(json);
else {
  console.log(`Environment doctor — ${report.timestamp}`);
  console.log(`Platform: ${report.platform}`);
  console.log(`Project: ${report.repository.name ?? 'unknown'} ${report.repository.version ?? ''}`);
  console.log('\nExecutables:');
  for (const [name, value] of Object.entries(report.executables)) console.log(`  ${name}: ${value ?? 'NOT FOUND'}`);
  console.log('\nGit:');
  console.log(`  branch: ${report.repository.branch ?? 'unknown'}`);
  console.log(`  head: ${report.repository.head ?? 'unknown'}`);
  console.log(`  status: ${report.repository.gitStatus ?? 'not available'}`);
  console.log('\nProject scripts:');
  console.log((report.repository.scripts ?? []).join(', ') || 'not available');
  console.log('\nNotes:');
  for (const note of report.notes) console.log(`  - ${note}`);
}
const output = option('--out', null);
if (output) {
  const destination = path.resolve(root, output);
  if (destination !== root && !destination.startsWith(root + path.sep)) {
    console.error('Refusing to write capability report outside repository root.');
    process.exit(2);
  }
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, json + '\n', 'utf8');
}
