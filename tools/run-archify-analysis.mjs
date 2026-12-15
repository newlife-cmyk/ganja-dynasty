#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ARCHIFY_PIN = '3383334ae2d443457af080e4f611e94c26cf12a6';
export const SUPPORTED_LANGUAGES = Object.freeze(['ts', 'py', 'java', 'go', 'rust', 'c', 'cpp']);

export function parseLanguage(args = []) {
  if (args.length > 1) {
    throw new Error('Usage: npm run archify:analyze [-- ts|py|java|go|rust|c|cpp]');
  }
  const language = args[0] ?? 'ts';
  if (!SUPPORTED_LANGUAGES.includes(language)) {
    throw new Error(`Adaptateur Archify inconnu: ${language}. Valeurs: ${SUPPORTED_LANGUAGES.join(', ')}.`);
  }
  return language;
}

export function resolveArchifyRoot({
  repoRoot,
  envRoot = '',
  platform = process.platform,
  existsSync = fs.existsSync,
  readGitHead = (root) => {
    const result = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD'], {
      encoding: 'utf8',
      windowsHide: true,
    });
    return !result.error && result.status === 0 ? result.stdout.trim() : null;
  },
  isGitClean = (root) => {
    const result = spawnSync('git', ['-C', root, 'status', '--porcelain', '--untracked-files=no'], {
      encoding: 'utf8',
      windowsHide: true,
    });
    return !result.error && result.status === 0 && result.stdout.trim().length === 0;
  },
} = {}) {
  const candidates = envRoot.trim()
    ? [{ root: envRoot.trim(), explicit: true }]
    : [
      ...(platform === 'win32' ? [{ root: 'D:\\archify', explicit: false }] : []),
      { root: path.join(repoRoot, 'vendor', 'archify'), explicit: false },
    ];
  const rejected = [];

  for (const candidate of candidates) {
    const cli = path.join(candidate.root, 'archify', 'bin', 'archify.mjs');
    if (!existsSync(cli)) {
      rejected.push(`${candidate.root}: CLI Archify absent`);
      if (candidate.explicit) break;
      continue;
    }
    const head = readGitHead(candidate.root);
    const clean = isGitClean(candidate.root);
    if (head === ARCHIFY_PIN && clean) return candidate.root;
    const reason = head !== ARCHIFY_PIN
      ? `HEAD ${head ?? 'indisponible'} (attendu ${ARCHIFY_PIN})`
      : 'fichiers suivis modifiés ou état Git non vérifiable';
    rejected.push(`${candidate.root}: ${reason}`);
    if (candidate.explicit) break;
  }

  throw new Error(
    `Archify ${ARCHIFY_PIN} introuvable ou non épinglé. ${rejected.join(' ; ')}. `
    + 'Initialiser vendor/archify avec: git submodule update --init --recursive vendor/archify. '
    + 'Pour un autre clone, définir ARCHIFY_ROOT uniquement s’il est au commit attendu.',
  );
}

export function buildArchifyArgs({ cliPath, repoRoot, outDir, configPath, language = 'ts' }) {
  return [
    cliPath,
    'code-analysis',
    'prepare',
    repoRoot,
    '--out', outDir,
    '--config', configPath,
    '--language', language,
    '--locale', 'en',
  ];
}

export function runArchifyAnalysis({
  repoRoot,
  args = [],
  env = process.env,
  platform = process.platform,
  existsSync = fs.existsSync,
  readGitHead,
  isGitClean,
  mkdirSync = fs.mkdirSync,
  spawn = spawnSync,
  execPath = process.execPath,
  now = new Date(),
  log = console.log,
  errorLog = console.error,
} = {}) {
  let language;
  try {
    language = parseLanguage(args);
  } catch (error) {
    errorLog(error.message);
    return 2;
  }

  let archifyRoot;
  try {
    archifyRoot = resolveArchifyRoot({
      repoRoot,
      envRoot: env.ARCHIFY_ROOT ?? '',
      platform,
      existsSync,
      ...(readGitHead ? { readGitHead } : {}),
      ...(isGitClean ? { isGitClean } : {}),
    });
  } catch (error) {
    errorLog(error.message);
    return 2;
  }

  const cliPath = path.join(archifyRoot, 'archify', 'bin', 'archify.mjs');
  const outputParent = path.join(repoRoot, '.archify');
  mkdirSync(outputParent, { recursive: true });
  const stamp = now.toISOString().replace(/[:.]/g, '-');
  const outDir = path.join(outputParent, `analysis-${language}-${stamp}-${process.pid}`);
  const configPath = path.join(repoRoot, 'docs', 'ai', 'ARCHIFY_ANALYSIS_CONFIG.json');
  const reportPath = path.join(outDir, 'analysis', 'repo.analysis.html');
  if (!existsSync(configPath)) {
    errorLog(`Configuration Archify introuvable: ${configPath}`);
    return 2;
  }
  const commandArgs = buildArchifyArgs({ cliPath, repoRoot, outDir, configPath, language });

  log(`Archify pin: ${ARCHIFY_PIN}`);
  log(`Archify source: ${archifyRoot}`);
  log(`Language adapter: ${language}`);
  log(`Output: ${path.join(outDir, 'analysis', 'repo.analysis.html')}`);

  const result = spawn(execPath, commandArgs, {
    cwd: repoRoot,
    stdio: 'inherit',
    windowsHide: true,
  });
  if (result.error) {
    errorLog(`Impossible de lancer Archify: ${result.error.message}`);
    return 1;
  }
  if (result.status !== 0) {
    errorLog(`Archify a échoué (code ${result.status ?? 'inconnu'}). Aucun résultat PASS n'est déclaré.`);
    return result.status ?? 1;
  }
  if (!existsSync(reportPath)) {
    errorLog(`Archify a quitté avec le code 0 mais le rapport attendu est absent: ${reportPath}`);
    return 1;
  }
  log(`Rapport prêt: ${reportPath}`);
  return 0;
}

const scriptPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (scriptPath && pathToFileURL(scriptPath).href === import.meta.url) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  process.exitCode = runArchifyAnalysis({ repoRoot: root, args: process.argv.slice(2) });
}
