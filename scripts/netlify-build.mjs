import { spawn, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { validateNpmLockfile } from './netlify-lockfile.mjs';

const startedAt = new Date().toISOString();
const root = process.cwd();
const packageJson = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const lockfilePath = resolve(root, 'package-lock.json');
const reportPath = resolve(root, 'reports/netlify-build-report.json');
const logPath = resolve(root, 'reports/netlify-build.log');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const chunks = [];
let phase = 'preflight';
let childExitCode = null;
let childSignal = null;
let installRepairAttempted = false;
let smokeTest = { attempted: false, passed: false };

function emit(message) {
  const line = `[GANJA-NETLIFY ${new Date().toISOString()}] ${message}`;
  console.log(line);
  chunks.push(line);
}

function currentLockfile() {
  if (!existsSync(lockfilePath)) return { present: false, valid: false, reason: 'lockfile_missing' };
  try {
    const lock = JSON.parse(readFileSync(lockfilePath, 'utf8'));
    return { present: true, ...validateNpmLockfile(lock, packageJson) };
  } catch (error) {
    return {
      present: true,
      valid: false,
      reason: 'lockfile_parse_failed',
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function saveReport(status, extra = {}) {
  mkdirSync(resolve(root, 'reports'), { recursive: true });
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
    npmExpected: packageJson.packageManager ?? null,
    platform: process.platform,
    architecture: process.arch,
    netlify: Boolean(process.env.NETLIFY),
    context: process.env.CONTEXT ?? null,
    commit: process.env.COMMIT_REF ?? null,
    deployId: process.env.DEPLOY_ID ?? null,
    nodeEnv: process.env.NODE_ENV ?? null,
    npmConfigProduction: process.env.NPM_CONFIG_PRODUCTION ?? process.env.npm_config_production ?? null,
    npmConfigOmit: process.env.NPM_CONFIG_OMIT ?? process.env.npm_config_omit ?? null,
    npmConfigInclude: process.env.NPM_CONFIG_INCLUDE ?? process.env.npm_config_include ?? null,
    lockfile: currentLockfile(),
    installRepairAttempted,
    smokeTest,
    command: 'npm run build',
    publishDirectory: 'dist',
    outputIndexPresent: existsSync(resolve(root, 'dist/index.html')),
    exitCode: childExitCode,
    signal: childSignal,
    ...extra,
    logTail: chunks.slice(-250),
  };
  writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
  writeFileSync(logPath, chunks.join('\n') + '\n');
  console.log(`[GANJA-NETLIFY] Rapport écrit : ${reportPath}`);
  console.log('[GANJA-NETLIFY] NETLIFY_BUILD_REPORT_BEGIN');
  console.log(JSON.stringify(report));
  console.log('[GANJA-NETLIFY] NETLIFY_BUILD_REPORT_END');
}

function supportedNodeVersion(version) {
  const match = version.match(/^v?(\d+)\.(\d+)\.(\d+)/);
  if (!match) return false;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  if (major === 20) return minor >= 19;
  if (major === 22) return minor >= 12;
  return major > 22;
}

function requiredDependenciesMissing() {
  const declaredPackages = [
    ...Object.keys(packageJson.dependencies ?? {}),
    ...Object.keys(packageJson.devDependencies ?? {}),
    ...Object.keys(packageJson.optionalDependencies ?? {}),
  ];
  const requiredFiles = [
    ...new Set(declaredPackages.map((name) => `node_modules/${name}/package.json`)),
    'node_modules/typescript/bin/tsc',
    'node_modules/vite/bin/vite.js',
  ];
  return requiredFiles.filter((file) => !existsSync(resolve(root, file)));
}

async function installDependenciesForNetlify() {
  installRepairAttempted = true;
  phase = 'dependency-install-repair';
  const existingLockfile = currentLockfile();
  const installCommand = existingLockfile.present && existingLockfile.valid ? 'ci' : 'install';
  emit(`Installation des dépendances avec npm ${installCommand}, devDependencies et package-lock activés.`);
  emit(`NODE_ENV=${process.env.NODE_ENV ?? '(non défini)'}; NPM_CONFIG_PRODUCTION=${process.env.NPM_CONFIG_PRODUCTION ?? '(non défini)'}; NPM_CONFIG_OMIT=${process.env.NPM_CONFIG_OMIT ?? '(non défini)'}; NPM_CONFIG_INCLUDE=${process.env.NPM_CONFIG_INCLUDE ?? '(non défini)'}.`);

  return await new Promise((resolveInstall) => {
    let settled = false;
    let timedOut = false;
    let forceKillTimer = null;
    let child;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (forceKillTimer) clearTimeout(forceKillTimer);
      resolveInstall(result);
    };

    const timeout = setTimeout(() => {
      timedOut = true;
      emit('Délai de réparation npm dépassé (180 s) ; arrêt de npm install.');
      child?.kill('SIGTERM');
      forceKillTimer = setTimeout(() => child?.kill('SIGKILL'), 5000);
    }, 180_000);

    child = spawn(npmCommand, [
      installCommand,
      '--include=dev',
      '--package-lock=true',
      '--no-audit',
      '--no-fund',
      '--no-progress',
      '--fetch-retries=2',
      '--fetch-timeout=120000',
      '--fetch-retry-mintimeout=1000',
      '--fetch-retry-maxtimeout=10000',
    ], {
      cwd: root,
      env: { ...process.env, NPM_CONFIG_INCLUDE: 'dev', NPM_CONFIG_PACKAGE_LOCK: 'true' },
      stdio: ['inherit', 'pipe', 'pipe'],
    });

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
    child.on('error', (error) => finish({ success: false, error: error.message }));
    child.on('close', (code, signal) => {
      if (timedOut) {
        finish({ success: false, timedOut: true, status: code, signal });
        return;
      }
      if (code !== 0) {
        finish({ success: false, status: code, signal });
        return;
      }

      const remaining = requiredDependenciesMissing();
      if (remaining.length) {
        finish({ success: false, remainingDependencies: remaining });
        return;
      }
      const lock = currentLockfile();
      if (!lock.present || !lock.valid) {
        finish({ success: false, lockfileValidation: lock });
        return;
      }
      emit('Installation et lockfile npm validés.');
      finish({ success: true });
    });
  });
}

emit(`Démarrage du build ${packageJson.version}.`);
emit(`Node=${process.version}; npm=${process.env.npm_config_user_agent ?? 'non communiqué'}; cwd=${root}`);

const requiredFiles = [
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'tsconfig.app.json',
  'vite.config.ts',
  'netlify.toml',
  'scripts/netlify-lockfile.mjs',
  'scripts/smoke-vite-preview.mjs',
];
const missingFiles = requiredFiles.filter((file) => !existsSync(resolve(root, file)));
const lockExists = existsSync(lockfilePath);
const missingRequired = missingFiles.filter((file) => file !== 'package-lock.json');
if (missingRequired.length) {
  emit(`ÉCHEC PREFLIGHT : fichiers requis absents : ${missingRequired.join(', ')}`);
  saveReport('failed', { error: 'required_files_missing', missingFiles: missingRequired });
  process.exit(2);
}

if (!supportedNodeVersion(process.version)) {
  emit(`ÉCHEC PREFLIGHT : Node ${process.version} est hors des engines déclarés (${packageJson.engines?.node ?? 'non défini'}).`);
  saveReport('failed', { error: 'unsupported_node_version' });
  process.exit(2);
}

const initialLockValidation = lockExists ? currentLockfile() : { present: false, valid: false, reason: 'lockfile_missing' };
const lockInvalid = lockExists && !initialLockValidation.valid;
if (!lockExists) {
  emit('package-lock.json absent : le wrapper va demander à npm de le générer à partir du manifeste officiel.');
} else if (lockInvalid) {
  emit(`package-lock.json incohérent : ${initialLockValidation.reason ?? initialLockValidation.error ?? 'contrat lockfile invalide'} ; une régénération par npm est requise.`);
}

const missingDependencies = requiredDependenciesMissing();
if (!lockExists || lockInvalid || missingDependencies.length > 0) {
  if (missingDependencies.length) emit(`Dépendances absentes (${missingDependencies.length}) : ${missingDependencies.slice(0, 12).join(', ')}${missingDependencies.length > 12 ? ', …' : ''}`);
  if (process.env.NETLIFY === 'true' || process.env.NETLIFY === '1') {
    const install = await installDependenciesForNetlify();
    if (!install.success) {
      emit('ÉCHEC : installation des dépendances ou génération/réparation du lockfile impossible ; aucune compilation ne sera lancée.');
      saveReport('failed', { error: 'dependency_install_failed', missingDependencies, initialLockValidation, install });
      process.exit(2);
    }
  } else {
    const action = lockInvalid
      ? 'npm install --include=dev --package-lock=true pour régénérer le lockfile depuis package.json'
      : 'npm install --include=dev --package-lock=true pour générer node_modules et package-lock.json';
    emit(`Action locale requise : exécuter ${action}.`);
    saveReport('failed', { error: lockInvalid ? 'invalid_lockfile' : lockExists ? 'dependencies_missing' : 'lockfile_missing',
      missingDependencies, initialLockValidation,
      hint: 'Sur Netlify, le wrapper régénère un lockfile absent/invalide ou réinstalle les dépendances avant de compiler.' });
    process.exit(2);
  }
}

const npmVersionResult = spawnSync(npmCommand, ['--version'], {
  cwd: root,
  env: process.env,
  encoding: 'utf8',
  shell: process.platform === 'win32',
});
const npmVersion = npmVersionResult.status === 0 ? npmVersionResult.stdout.trim() : null;
const expectedNpmVersion = /^npm@(\d+\.\d+\.\d+)$/.exec(packageJson.packageManager ?? '')?.[1] ?? null;
if (expectedNpmVersion && (npmVersionResult.status !== 0 || !npmVersion || npmVersion !== expectedNpmVersion)) {
  emit(`ÉCHEC PREFLIGHT : npm ${npmVersion} installé, ${expectedNpmVersion} attendu (packageManager).`);
  saveReport('failed', { error: 'npm_version_mismatch', npmVersion, expectedNpmVersion });
  process.exit(2);
}

phase = 'typescript-and-vite-build';
emit('Préflight OK. Lancement de npm run build (tsc -b && vite build).');
const child = spawn(npmCommand, ['run', 'build'], {
  cwd: root,
  stdio: ['inherit', 'pipe', 'pipe'],
  env: process.env,
  shell: process.platform === 'win32',
});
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
  if (code !== 0) {
    phase = 'build_failed';
    emit(`BUILD ÉCHOUÉ : exitCode=${code}; signal=${signal ?? 'none'}.`);
    saveReport('failed', { error: 'build_command_failed' });
    process.exit(code ?? 1);
  }

  const outputIndex = resolve(root, 'dist/index.html');
  if (!existsSync(outputIndex) || !statSync(outputIndex).isFile()) {
    phase = 'output_validation';
    emit('BUILD INCOMPLET : TypeScript/Vite est sorti avec succès mais dist/index.html est absent.');
    saveReport('failed', { error: 'publish_output_missing' });
    process.exit(2);
  }

  phase = 'preview-smoke-test';
  emit('Build TypeScript/Vite terminé. Vérification du serveur Vite preview, des bundles et des routes SPA.');
  smokeTest.attempted = true;
  const smoke = spawnSync(process.execPath, ['scripts/smoke-vite-preview.mjs'], {
    cwd: root,
    env: process.env,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 30_000,
  });
  if (smoke.stdout) {
    process.stdout.write(smoke.stdout);
    chunks.push(...smoke.stdout.split(/\r?\n/).filter(Boolean));
  }
  if (smoke.stderr) {
    process.stderr.write(smoke.stderr);
    chunks.push(...smoke.stderr.split(/\r?\n/).filter(Boolean).map((line) => `STDERR ${line}`));
  }
  if (smoke.status !== 0) {
    phase = 'preview_smoke_failed';
    emit('BUILD NON LIVRABLE : serveur preview ou bundle statique non vérifié.');
    saveReport('failed', { error: 'preview_smoke_failed', smokeExitCode: smoke.status, smokeError: smoke.error?.message ?? null });
    process.exit(2);
  }

  smokeTest.passed = true;
  phase = 'complete';
  emit(`BUILD RÉUSSI : ${packageJson.version}; TypeScript, Vite, dist/index.html et serveur preview validés.`);
  saveReport('success');
  process.exit(0);
});
