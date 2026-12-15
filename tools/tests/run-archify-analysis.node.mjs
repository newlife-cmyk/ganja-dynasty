import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import {
  ARCHIFY_PIN,
  buildArchifyArgs,
  parseLanguage,
  resolveArchifyRoot,
  runArchifyAnalysis,
} from '../run-archify-analysis.mjs';

test('TypeScript is the default adapter and JavaScript is included by ts adapter', () => {
  assert.equal(parseLanguage([]), 'ts');
});

test('accepts supported explicit language adapters only', () => {
  assert.equal(parseLanguage(['py']), 'py');
  assert.throws(() => parseLanguage(['swift']), /Adaptateur Archify inconnu/);
  assert.throws(() => parseLanguage(['ts', 'py']), /Usage/);
});

test('uses the pinned Windows D:\\archify checkout before the submodule', () => {
  const repoRoot = 'C:\\work\\ganja-dynasty';
  const localCli = path.join('D:\\archify', 'archify', 'bin', 'archify.mjs');
  const submoduleCli = path.join(repoRoot, 'vendor', 'archify', 'archify', 'bin', 'archify.mjs');
  const root = resolveArchifyRoot({
    repoRoot,
    platform: 'win32',
    existsSync: (file) => file === localCli || file === submoduleCli,
    readGitHead: (candidate) => candidate === 'D:\\archify' ? ARCHIFY_PIN : 'other-revision',
    isGitClean: () => true,
  });
  assert.equal(root, 'D:\\archify');
});

test('rejects a stale local checkout and falls back to the pinned submodule', () => {
  const repoRoot = '/repo';
  const localCli = path.join('D:\\archify', 'archify', 'bin', 'archify.mjs');
  const submoduleRoot = path.join(repoRoot, 'vendor', 'archify');
  const submoduleCli = path.join(submoduleRoot, 'archify', 'bin', 'archify.mjs');
  const root = resolveArchifyRoot({
    repoRoot,
    platform: 'win32',
    existsSync: (file) => file === localCli || file === submoduleCli,
    readGitHead: (candidate) => candidate === 'D:\\archify' ? 'stale-revision' : ARCHIFY_PIN,
    isGitClean: () => true,
  });
  assert.equal(root, submoduleRoot);
});

test('an explicit ARCHIFY_ROOT must match the pinned commit', () => {
  assert.throws(() => resolveArchifyRoot({
    repoRoot: '/repo',
    envRoot: '/custom/archify',
    existsSync: () => true,
    readGitHead: () => 'stale-revision',
    isGitClean: () => true,
  }), /HEAD stale-revision/);
});

test('builds a repository-local, config-backed prepare command', () => {
  const args = buildArchifyArgs({
    cliPath: '/archify/archify/bin/archify.mjs',
    repoRoot: '/repo',
    outDir: '/repo/.archify/run-1',
    configPath: '/repo/docs/ai/ARCHIFY_ANALYSIS_CONFIG.json',
  });
  assert.deepEqual(args, [
    '/archify/archify/bin/archify.mjs',
    'code-analysis',
    'prepare',
    '/repo',
    '--out', '/repo/.archify/run-1',
    '--config', '/repo/docs/ai/ARCHIFY_ANALYSIS_CONFIG.json',
    '--language', 'ts',
    '--locale', 'en',
  ]);
});

test('returns the Archify CLI exit code and does not claim success on failure', () => {
  const calls = [];
  const status = runArchifyAnalysis({
    repoRoot: '/repo',
    args: [],
    env: { ARCHIFY_ROOT: '/pinned/archify' },
    existsSync: () => true,
    readGitHead: () => ARCHIFY_PIN,
    isGitClean: () => true,
    mkdirSync: () => {},
    spawn: (...args) => { calls.push(args); return { status: 7 }; },
    now: new Date('2026-12-15T10:00:00.000Z'),
    log: () => {},
    errorLog: () => {},
  });
  assert.equal(status, 7);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][1][1], 'code-analysis');
});

test('keeps the authority boundary limited to gameplay and persistence folders', () => {
  const config = JSON.parse(readFileSync(path.resolve('docs/ai/ARCHIFY_ANALYSIS_CONFIG.json'), 'utf8'));
  const gameplay = config.boundaries.layers['authoritative-gameplay'];
  assert.ok(gameplay.includes('src/core/**'));
  assert.ok(gameplay.includes('src/simulation/**'));
  assert.ok(gameplay.includes('src/systems/economy/**'));
  assert.ok(gameplay.includes('src/systems/inventory/**'));
  assert.ok(!gameplay.includes('src/systems/**'), 'presentation systems must not be classified as gameplay authority');
  assert.deepEqual(config.boundaries.layers.persistence, ['src/systems/save/**']);
  assert.deepEqual(
    config.boundaries.rules.map(rule => ({ from: rule.from, disallow: rule.disallow })),
    [
      { from: 'authoritative-gameplay', disallow: ['playcanvas-runtime', 'react-ui'] },
      { from: 'persistence', disallow: ['playcanvas-runtime', 'react-ui'] },
    ],
  );
});

test('does not report success when the CLI exits zero but produces no HTML report', () => {
  const status = runArchifyAnalysis({
    repoRoot: '/repo',
    args: [],
    env: { ARCHIFY_ROOT: '/pinned/archify' },
    existsSync: (file) => file.endsWith(path.join('archify', 'bin', 'archify.mjs'))
      || file.endsWith('ARCHIFY_ANALYSIS_CONFIG.json'),
    readGitHead: () => ARCHIFY_PIN,
    isGitClean: () => true,
    mkdirSync: () => {},
    spawn: () => ({ status: 0 }),
    now: new Date('2026-12-15T10:00:00.000Z'),
    log: () => {},
    errorLog: () => {},
  });
  assert.equal(status, 1);
});

test('rejects a locally pinned but modified Archify checkout and falls back to the clean submodule', () => {
  const repoRoot = '/repo';
  const submoduleRoot = path.join(repoRoot, 'vendor', 'archify');
  const localCli = path.join('D:\\archify', 'archify', 'bin', 'archify.mjs');
  const submoduleCli = path.join(submoduleRoot, 'archify', 'bin', 'archify.mjs');
  const root = resolveArchifyRoot({
    repoRoot,
    platform: 'win32',
    existsSync: file => file === localCli || file === submoduleCli,
    readGitHead: () => ARCHIFY_PIN,
    isGitClean: candidate => candidate !== 'D:\\archify',
  });
  assert.equal(root, submoduleRoot);
});

test('rejects an explicit ARCHIFY_ROOT with tracked local modifications', () => {
  assert.throws(() => resolveArchifyRoot({
    repoRoot: '/repo',
    envRoot: '/custom/archify',
    existsSync: () => true,
    readGitHead: () => ARCHIFY_PIN,
    isGitClean: () => false,
  }), /fichiers suivis modifiés/);
});
