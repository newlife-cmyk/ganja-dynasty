import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';

const startedAt = new Date().toISOString();
const packageJson = JSON.parse(readFileSync(resolve('package.json'), 'utf8'));
const lockfilePath = resolve('package-lock.json');
const lockfileExists = existsSync(lockfilePath);
const lockfile = lockfileExists ? JSON.parse(readFileSync(lockfilePath, 'utf8')) : null;
const reportPath = resolve('reports/netlify-build-report.json');
const logPath = resolve('reports/netlify-build.log');
const chunks = [];
let phase = 'preflight';
let childExitCode = null;
let childSignal = null;

function emit(message) {
  const line = `[GANJA-NETLIFY ${new Date().toISOString()}] ${message}`;
  console.log(line);
  chunks.push(line);
}

function saveReport(status, extra = {}) {
  mkdirSync(resolve('reports'), { recursive: true });
  const report = {
    project: 'Ganja Dynasty',
    version: packageJson.version,
    startedAt,
    finishedAt: new Date().toISOString(),
    status,
    phase,
    node: process.version,
    nodeRequirement: packageJson.engines?.node ?? null,
    npm: process.env.npm_config_user_agent ?? null,
    platform: process.platform,
    architecture: process.arch,
    netlify: Boolean(process.env.NETLIFY),
    context: process.env.CONTEXT ?? null,
    commit: process.env.COMMIT_REF ?? null,
    deployId: process.env.DEPLOY_ID ?? null,
    lockfile: lockfileExists ? { present: true, lockfileVersion: lockfile?.lockfileVersion ?? null,
      packageName: lockfile?.name ?? null, packageVersion: lockfile?.version ?? null } : { present: false },
    command: 'npm run build',
    publishDirectory: 'dist',
    outputIndexPresent: existsSync(resolve('dist/index.html')),
    exitCode: childExitCode,
    signal: childSignal,
    ...extra,
    logTail: chunks.slice(-250),
  };
  writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
  writeFileSync(logPath, chunks.join('\n') + '\n');
  console.log(`[GANJA-NETLIFY] Rapport local écrit : ${reportPath}`);
  console.log('[GANJA-NETLIFY] NETLIFY_BUILD_REPORT_BEGIN');
  console.log(JSON.stringify(report));
  console.log('[GANJA-NETLIFY] NETLIFY_BUILD_REPORT_END');
}

emit(`Démarrage du build ${packageJson.version}.`);
emit(`Node=${process.version}; npm=${process.env.npm_config_user_agent ?? 'non communiqué'}; cwd=${process.cwd()}`);

const required = ['package.json', 'tsconfig.json', 'tsconfig.app.json', 'vite.config.ts', 'netlify.toml'];
const missing = required.filter((file) => !existsSync(resolve(file)));
if (missing.length) {
  emit(`ÉCHEC PREFLIGHT : fichiers requis absents : ${missing.join(', ')}`);
  saveReport('failed', { error: 'required_files_missing', missing });
  process.exit(2);
}

if (!lockfileExists) {
  emit('AVERTISSEMENT : package-lock.json absent ; Netlify utilisera npm install à partir de package.json. Le build peut fonctionner, mais la résolution des dépendances n’est pas verrouillée.');
} else if (lockfile?.version && lockfile.version !== packageJson.version) {
  emit(`AVERTISSEMENT : version du lockfile (${lockfile.version}) différente de package.json (${packageJson.version}).`);
}

const requiredDependencies = [
  'node_modules/typescript/bin/tsc',
  'node_modules/vite/bin/vite.js',
  'node_modules/@vitejs/plugin-react/package.json',
  'node_modules/@types/node/package.json',
];
const missingDependencies = requiredDependencies.filter((file) => !existsSync(resolve(file)));
if (missingDependencies.length) {
  emit(`ÉCHEC PREFLIGHT : dépendances build absentes après installation Netlify : ${missingDependencies.join(', ')}`);
  saveReport('failed', { error: 'dependencies_missing', missingDependencies,
    hint: 'Vérifier les logs Netlify de la phase Installing dependencies et les variables NODE_VERSION/NPM_VERSION.' });
  process.exit(2);
}

phase = 'typescript-and-vite-build';
emit('Préflight OK. Lancement de npm run build (tsc -b && vite build).');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const child = spawn(npmCommand, ['run', 'build'], { stdio: ['inherit', 'pipe', 'pipe'], env: process.env });
child.stdout.on('data', (data) => {
  const value = data.toString();
  process.stdout.write(value);
  chunks.push(...value.split(/\r?\n/).filter(Boolean));
});
child.stderr.on('data', (data) => {
  const value = data.toString();
  process.stderr.write(value);
  chunks.push(...value.split(/\r?\n/).filter(Boolean).map((line) => `STDERR ${line}`));
});
child.on('error', (error) => {
  emit(`Impossible de démarrer npm : ${error.message}`);
  saveReport('failed', { error: 'spawn_failed', message: error.message });
  process.exit(2);
});
child.on('close', (code, signal) => {
  childExitCode = code;
  childSignal = signal;
  if (code === 0 && existsSync(resolve('dist/index.html'))) {
    phase = 'complete';
    emit(`BUILD RÉUSSI : ${packageJson.version}, TypeScript et Vite terminés ; dist/index.html présent.`);
    saveReport('success');
    process.exit(0);
  }
  if (code === 0) {
    phase = 'output_validation';
    emit('BUILD INCOMPLET : TypeScript/Vite sont sortis avec succès mais dist/index.html est absent.');
    saveReport('failed', { error: 'publish_output_missing' });
    process.exit(2);
  }
  phase = 'build_failed';
  emit(`BUILD ÉCHOUÉ : exitCode=${code}; signal=${signal ?? 'none'}.`);
  saveReport('failed', { error: 'build_command_failed' });
  process.exit(code ?? 1);
});
