#!/usr/bin/env node
'use strict';

// Resumable long audit runner. It executes the unmodified hourly economy tick
// in deterministic chunks, persists a JSON checkpoint between child processes,
// and writes one final report only after all end-of-period assertions pass.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const daysRaw = Number.parseInt(process.env.ECONOMY_AUDIT_DAYS || '365', 10);
const days = Number.isFinite(daysRaw) ? Math.max(1, Math.min(365, daysRaw)) : 365;
const chunkRaw = Number.parseInt(process.env.ECONOMY_AUDIT_CHUNK_DAYS || '90', 10);
const chunkDays = Number.isFinite(chunkRaw) ? Math.max(1, Math.min(days, chunkRaw)) : Math.min(days, 90);
const checkpointPath = path.resolve(process.env.ECONOMY_AUDIT_CHECKPOINT_PATH
  || path.join(root, 'reports', `.economy-audit-${days}d-v${pkg.version}.checkpoint.json`));
const reportPath = path.resolve(process.env.ECONOMY_AUDIT_REPORT_PATH
  || path.join(root, 'reports', `audit-village-economy-${days}d-v${pkg.version}.json`));
const auditScript = path.join(root, 'tools', 'audit-village-economy.cjs');
const maxChunksRaw = Number.parseInt(process.env.ECONOMY_AUDIT_MAX_CHUNKS_PER_INVOCATION || '0', 10);
const maxChunksPerInvocation = Number.isFinite(maxChunksRaw) && maxChunksRaw > 0 ? maxChunksRaw : Number.POSITIVE_INFINITY;

if (process.env.ECONOMY_AUDIT_RESET_CHECKPOINT === '1') {
  fs.rmSync(checkpointPath, { force: true });
}
fs.mkdirSync(path.dirname(checkpointPath), { recursive: true });
fs.mkdirSync(path.dirname(reportPath), { recursive: true });

let previousInvocations = 0;
if (fs.existsSync(checkpointPath)) {
  const existingCheckpoint = JSON.parse(fs.readFileSync(checkpointPath, 'utf8'));
  previousInvocations = Number.isSafeInteger(existingCheckpoint.runnerInvocations)
    ? Math.max(0, existingCheckpoint.runnerInvocations) : 0;
}
const runnerInvocations = previousInvocations + 1;

function parseChildJson(stdout) {
  const trimmed = String(stdout || '').trim();
  if (!trimmed) throw new Error('Le script d’audit n’a produit aucun JSON.');
  try { return JSON.parse(trimmed); }
  catch (error) {
    throw new Error(`Sortie JSON de l’audit illisible: ${error.message}\n${trimmed.slice(-2000)}`);
  }
}

let chunksRun = 0;
let finalReport = null;
while (!finalReport) {
  const childEnv = { ...process.env,
    ECONOMY_AUDIT_DAYS: String(days),
    ECONOMY_AUDIT_CHUNK_DAYS: String(chunkDays),
    ECONOMY_AUDIT_STATE_OUT: checkpointPath,
    ECONOMY_AUDIT_RUNNER_INVOCATIONS: String(runnerInvocations),
  };
  if (fs.existsSync(checkpointPath)) childEnv.ECONOMY_AUDIT_STATE_IN = checkpointPath;
  else delete childEnv.ECONOMY_AUDIT_STATE_IN;

  const result = spawnSync(process.execPath, [auditScript], {
    cwd: root, env: childEnv, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
  });
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const detail = result.signal ? `signal ${result.signal}` : `code ${result.status}`;
    throw new Error(`Audit interrompu (${detail}). Le checkpoint est conservé : ${checkpointPath}`);
  }

  const chunkResult = parseChildJson(result.stdout);
  chunksRun += 1;
  if (chunkResult.partial === true) {
    if (!fs.existsSync(checkpointPath)) throw new Error('Le sous-audit annonce un chunk partiel mais aucun checkpoint n’a été écrit.');
    process.stderr.write(`Audit économique : J${chunkResult.completedDays}/${days} validé (chunk ${chunkResult.chunksCompleted ?? chunksRun}).\n`);
    if (chunksRun >= maxChunksPerInvocation) break;
    continue;
  }

  if (chunkResult.audit !== 'integrated-village-economy'
    || chunkResult.days !== days
    || chunkResult.mealsServed !== chunkResult.expectedMeals
    || chunkResult.shortages !== 0
    || chunkResult.worldValid !== true
    || chunkResult.economyValid !== true
    || chunkResult.ledgerValid !== true) {
    throw new Error('Le rapport final ne satisfait pas le contrat minimal de l’audit; le checkpoint est conservé.');
  }
  finalReport = {
    ...chunkResult,
    runnerChunks: chunkResult.executionChunks ?? chunksRun,
    runnerInvocations: chunkResult.runnerInvocations ?? runnerInvocations,
    chunksInFinalInvocation: chunksRun,
    // Backward-compatible field: despite its historical name, this is the
    // number of chunks in the final process invocation, not total invocations.
    runnerInvocationChunks: chunksRun,
  };
}

if (!finalReport) {
  process.stderr.write(`Audit suspendu proprement après ${chunksRun} chunk(s); checkpoint conservé pour la prochaine invocation: ${checkpointPath}\n`);
  process.exit(0);
}

fs.writeFileSync(reportPath, `${JSON.stringify(finalReport, null, 2)}\n`);
fs.rmSync(checkpointPath, { force: true });
process.stderr.write(`Rapport final écrit : ${reportPath}\n`);
console.log(JSON.stringify(finalReport, null, 2));
