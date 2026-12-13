import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
const pkg = JSON.parse(await read('package.json'));
const [versionSource, main, hud, benchmark, indexHtml] = await Promise.all([
  read('src/version.ts'),
  read('src/main.tsx'),
  read('src/ui/HUD.tsx'),
  read('src/systems/diagnostics/performanceBenchmark.ts'),
  read('index.html'),
]);

const checks = [
  ['package.json declares a valid 0.12.3 preview release', /^0\.12\.3-preview\.\d+$/.test(pkg.version)],
  ['runtime version constant matches package.json', versionSource.includes(`GAME_VERSION = '${pkg.version}'`)],
  ['bootstrap uses the shared version constant', main.includes("import { GAME_VERSION } from './version'") && main.includes('initializeGameDiagnostics(GAME_VERSION)')],
  ['HUD label uses the shared version constant', hud.includes('{GAME_VERSION}')],
  ['F3 benchmark capture uses the shared version constant', benchmark.includes("import { GAME_VERSION } from '../../version'") && benchmark.includes('build: GAME_VERSION')],
  ['index.html browser title declares the current preview version', indexHtml.includes(`Build ${pkg.version}`)],
];

for (const [label, passed] of checks) console.log(`${passed ? 'PASS' : 'FAIL'} ${label}`);
const failed = checks.filter(([, passed]) => !passed);
console.log(`\nVersion contract: ${checks.length - failed.length}/${checks.length} passed.`);
if (failed.length) process.exitCode = 1;
