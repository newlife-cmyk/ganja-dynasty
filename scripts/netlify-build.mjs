import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';

const startedAt = new Date().toISOString();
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
    version: '0.12.3-preview.12',
    startedAt,
    finishedAt: new Date().toISOString(),
    status,
    phase,
    node: process.version,
    platform: process.platform,
    architecture: process.arch,
    netlify: Boolean(process.env.NETLIFY),
    context: process.env.CONTEXT ?? null,
    commit: process.env.COMMIT_REF ?? null,
    deployId: process.env.DEPLOY_ID ?? null,
    command: 'npm run build',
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

emit('Démarrage du diagnostic de build avant compilation.');
emit(`Node=${process.version}; npm=${process.env.npm_config_user_agent ?? 'non communiqué'}; cwd=${process.cwd()}`);

const required = ['package.json', 'tsconfig.json', 'tsconfig.app.json', 'vite.config.ts'];
const missing = required.filter((file) => !existsSync(resolve(file)));
if (missing.length) {
  emit(`ÉCHEC PREFLIGHT : fichiers requis absents : ${missing.join(', ')}`);
  saveReport('failed', { error: 'required_files_missing', missing });
  process.exit(2);
}
if (!existsSync(resolve('node_modules/typescript/bin/tsc')) || !existsSync(resolve('node_modules/vite/bin/vite.js'))) {
  emit('ÉCHEC PREFLIGHT : dépendances TypeScript/Vite absentes après la phase d’installation Netlify.');
  saveReport('failed', { error: 'dependencies_missing', hint: 'Consulter les logs Netlify de la phase Installing dependencies.' });
  process.exit(2);
}

phase = 'typescript-and-vite-build';
emit('Préflight OK. Lancement de npm run build (tsc -b && vite build).');
const child = spawn('npm', ['run', 'build'], { stdio: ['inherit', 'pipe', 'pipe'], env: process.env });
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
  if (code === 0) {
    phase = 'complete';
    emit('BUILD RÉUSSI : TypeScript et Vite ont terminé sans erreur.');
    saveReport('success');
    process.exit(0);
  }
  phase = 'build_failed';
  emit(`BUILD ÉCHOUÉ : exitCode=${code}; signal=${signal ?? 'none'}.`);
  saveReport('failed', { error: 'build_command_failed' });
  process.exit(code ?? 1);
});
