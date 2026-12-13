import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (process.platform === 'win32') {
  console.log('Synthetic Netlify wrapper integration: SKIP on Windows (the target deployment runtime is Linux).');
  process.exit(0);
}

const temp = mkdtempSync(join(tmpdir(), 'ganja-netlify-wrapper-'));
const fakeBin = join(temp, 'fake-bin');
const scriptsDir = join(temp, 'scripts');
const nodeModules = join(temp, 'node_modules');
const viteDir = join(nodeModules, 'vite');
const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

function write(file, content) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

try {
  mkdirSync(fakeBin, { recursive: true });
  mkdirSync(scriptsDir, { recursive: true });
  mkdirSync(viteDir, { recursive: true });

  for (const file of [
    'package.json',
    'netlify.toml',
    'tsconfig.json',
    'tsconfig.app.json',
    'vite.config.ts',
    'scripts/netlify-build.mjs',
    'scripts/netlify-lockfile.mjs',
    'scripts/smoke-vite-preview.mjs',
  ]) {
    const source = readFileSync(join(root, file));
    write(join(temp, file), source);
  }

  write(join(temp, 'fake-vite-index.js'), String.raw`
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
export async function preview() {
  const root = process.cwd();
  const server = createServer((request, response) => {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
    if (pathname.startsWith('/assets/')) {
      const file = resolve(join(root, 'dist', pathname.slice(1)));
      if (!existsSync(file)) { response.writeHead(404); response.end('missing'); return; }
      response.writeHead(200, { 'content-type': file.endsWith('.css') ? 'text/css' : 'text/javascript' });
      response.end(readFileSync(file));
      return;
    }
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end(readFileSync(join(root, 'dist/index.html')));
  });
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolveListen);
  });
  return { httpServer: server };
}
`);

  write(join(temp, 'fake-npm.mjs'), String.raw`
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
const root = process.cwd();
const args = process.argv.slice(2);
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const all = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}), ...(pkg.optionalDependencies ?? {}) };
if (args[0] === 'install' || args[0] === 'ci') {
  if (args[0] === 'ci') rmSync(join(root, 'node_modules'), { recursive: true, force: true });
  if (!args.includes('--include=dev') || !args.includes('--package-lock=true')) {
    console.error('Harness received an install without include=dev/package-lock=true');
    process.exit(31);
  }
  writeFileSync(join(root, 'install-command.txt'), args[0]);
  const packages = {
    '': {
      name: pkg.name,
      version: pkg.version,
      dependencies: pkg.dependencies ?? {},
      devDependencies: pkg.devDependencies ?? {},
      optionalDependencies: pkg.optionalDependencies ?? {},
    },
  };
  for (const [name, version] of Object.entries(all)) {
    const directory = join(root, 'node_modules', name);
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, 'package.json'), JSON.stringify({ name, version }));
    packages['node_modules/' + name] = { version };
  }
  mkdirSync(join(root, 'node_modules/typescript/bin'), { recursive: true });
  writeFileSync(join(root, 'node_modules/typescript/bin/tsc'), '#!/bin/sh\\nexit 0\\n');
  mkdirSync(join(root, 'node_modules/vite/bin'), { recursive: true });
  writeFileSync(join(root, 'node_modules/vite/bin/vite.js'), '');
  writeFileSync(join(root, 'node_modules/vite/index.js'), readFileSync(join(root, 'fake-vite-index.js')));
  writeFileSync(join(root, 'package-lock.json'), JSON.stringify({
    name: pkg.name,
    version: pkg.version,
    lockfileVersion: 3,
    requires: true,
    packages,
  }));
  console.log('HARNESS_INSTALL_OK');
} else if (args[0] === '--version') {
  console.log('10.9.2');
} else if (args[0] === 'run' && args[1] === 'build') {
  mkdirSync(join(root, 'dist/assets'), { recursive: true });
  writeFileSync(join(root, 'dist/index.html'), '<!doctype html><html><head><title>Ganja Dynasty — Build ' + pkg.version + '</title><link rel="stylesheet" href="/assets/main.css"></head><body><div id="root"></div><script type="module" src="/assets/main.js"></script></body></html>');
  writeFileSync(join(root, 'dist/assets/main.js'), 'console.log("synthetic bundle");');
  writeFileSync(join(root, 'dist/assets/main.css'), 'body{margin:0}');
  console.log('HARNESS_BUILD_OK');
} else {
  console.error('Unexpected npm command: ' + args.join(' '));
  process.exit(32);
}
`);

  write(join(fakeBin, 'npm'), `#!/bin/sh\nexec "${process.execPath}" "${join(temp, 'fake-npm.mjs')}" "$@"\n`);
  spawnSync('chmod', ['+x', join(fakeBin, 'npm')]);

  write(join(viteDir, 'package.json'), JSON.stringify({
    name: 'vite',
    version: packageJson.devDependencies.vite,
    type: 'module',
    exports: './index.js',
  }));
  write(join(viteDir, 'index.js'), String.raw`
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
export async function preview() {
  const root = process.cwd();
  const server = createServer((request, response) => {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
    if (pathname.startsWith('/assets/')) {
      const file = resolve(join(root, 'dist', pathname.slice(1)));
      if (!existsSync(file)) { response.writeHead(404); response.end('missing'); return; }
      response.writeHead(200, { 'content-type': file.endsWith('.css') ? 'text/css' : 'text/javascript' });
      response.end(readFileSync(file));
      return;
    }
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end(readFileSync(join(root, 'dist/index.html')));
  });
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolveListen);
  });
  return { httpServer: server };
}
`);

  const env = {
    ...process.env,
    NETLIFY: 'true',
    PATH: `${fakeBin}${process.platform === 'win32' ? ';' : ':'}${process.env.PATH ?? ''}`,
  };
  const result = spawnSync(process.execPath, ['scripts/netlify-build.mjs'], {
    cwd: temp,
    env,
    encoding: 'utf8',
    timeout: 20_000,
    maxBuffer: 8 * 1024 * 1024,
  });

  assert.equal(result.error, undefined, `wrapper harness process starts: ${result.error?.message ?? ''}`);
  assert.equal(result.status, 0, `wrapper completes successfully in the synthetic harness:\n${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /HARNESS_INSTALL_OK/, 'wrapper repaired a missing dependency install');
  assert.match(result.stdout, /HARNESS_BUILD_OK/, 'wrapper invoked the build command');
  assert.match(result.stdout, /Vite preview smoke: PASS/, 'wrapper launched the preview smoke check');

  const report = JSON.parse(readFileSync(join(temp, 'reports/netlify-build-report.json'), 'utf8'));
  assert.equal(report.status, 'success');
  assert.equal(report.installRepairAttempted, true);
  assert.equal(report.lockfile.valid, true);
  assert.equal(report.lockfile.lockfileVersion, 3);
  assert.equal(report.smokeTest.passed, true);
  assert.equal(report.outputIndexPresent, true);

  // Second run: a validated lockfile exists but node_modules is missing. Netlify must use npm ci.
  rmSync(join(temp, 'node_modules'), { recursive: true, force: true });
  rmSync(join(temp, 'dist'), { recursive: true, force: true });
  const ciResult = spawnSync(process.execPath, ['scripts/netlify-build.mjs'], {
    cwd: temp, env, encoding: 'utf8', timeout: 20_000, maxBuffer: 8 * 1024 * 1024,
  });
  assert.equal(ciResult.error, undefined, `ci harness process starts: ${ciResult.error?.message ?? ''}`);
  assert.equal(ciResult.status, 0, `wrapper completes with a valid lockfile using npm ci:\n${ciResult.stdout}\n${ciResult.stderr}`);
  assert.match(ciResult.stdout, /HARNESS_BUILD_OK/);
  assert.equal(readFileSync(join(temp, 'install-command.txt'), 'utf8'), 'ci');
  const ciReport = JSON.parse(readFileSync(join(temp, 'reports/netlify-build-report.json'), 'utf8'));
  assert.equal(ciReport.status, 'success');
  assert.equal(ciReport.lockfile.valid, true);
  assert.equal(ciReport.smokeTest.passed, true);

  // Third run: an existing but stale lockfile must be regenerated with npm install.
  const staleLock = JSON.parse(readFileSync(join(temp, 'package-lock.json'), 'utf8'));
  staleLock.version = '0.12.3-preview.46';
  staleLock.packages[''].version = '0.12.3-preview.46';
  writeFileSync(join(temp, 'package-lock.json'), JSON.stringify(staleLock));
  rmSync(join(temp, 'dist'), { recursive: true, force: true });
  const repairResult = spawnSync(process.execPath, ['scripts/netlify-build.mjs'], {
    cwd: temp, env, encoding: 'utf8', timeout: 20_000, maxBuffer: 8 * 1024 * 1024,
  });
  assert.equal(repairResult.error, undefined, `stale-lock repair process starts: ${repairResult.error?.message ?? ''}`);
  assert.equal(repairResult.status, 0, `wrapper repairs a stale lockfile with npm install:\n${repairResult.stdout}\n${repairResult.stderr}`);
  assert.equal(readFileSync(join(temp, 'install-command.txt'), 'utf8'), 'install');
  const repairReport = JSON.parse(readFileSync(join(temp, 'reports/netlify-build-report.json'), 'utf8'));
  assert.equal(repairReport.status, 'success');
  assert.equal(repairReport.lockfile.valid, true);
  assert.equal(repairReport.lockfile.packageVersion, packageJson.version);
  assert.equal(repairReport.smokeTest.passed, true);

  console.log('Synthetic Netlify wrapper integration: PASS (npm install bootstrap, npm ci reproducibility, stale-lock regeneration, lockfile v3, build dispatch, preview HTTP and SPA smoke).');
  console.log('Note: this validates deployment orchestration only; it does not compile the real game or replace a real Netlify build.');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
