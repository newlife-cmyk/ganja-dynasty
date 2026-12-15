#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ganja-annual-audit-'));
const report = path.join(temp, 'audit-120d.json');
const checkpoint = path.join(temp, 'checkpoint.json');
let assertions = 0;
function check(condition, message) { assert.ok(condition, message); assertions += 1; }
function runRunner(extraEnv = {}) {
  return spawnSync(process.execPath, [path.join(root, 'tools/run-annual-economy-audit.cjs')], {
    cwd: root,
    env: { ...process.env, ECONOMY_AUDIT_DAYS: '120', ECONOMY_AUDIT_CHUNK_DAYS: '60',
      ECONOMY_AUDIT_REPORT_PATH: report, ECONOMY_AUDIT_CHECKPOINT_PATH: checkpoint,
      ECONOMY_AUDIT_MAX_CHUNKS_PER_INVOCATION: '1', ...extraEnv },
    encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  });
}
try {
  const first = runRunner({ ECONOMY_AUDIT_RESET_CHECKPOINT: '1' });
  check(first.status === 0, `first invocation suspends cleanly: ${first.stderr || first.stdout}`);
  check(fs.existsSync(checkpoint), 'first invocation persists a resumable checkpoint');
  check(!fs.existsSync(report), 'partial invocation never writes a final report');
  const firstCheckpoint = JSON.parse(fs.readFileSync(checkpoint, 'utf8'));
  check(firstCheckpoint.elapsedDays === 60 && firstCheckpoint.runnerInvocations === 1, 'checkpoint stores first completed chunk and invocation count');

  const second = runRunner();
  check(second.status === 0, `second invocation resumes and completes: ${second.stderr || second.stdout}`);
  const result = JSON.parse(fs.readFileSync(report, 'utf8'));
  check(result.days === 120 && result.simulatedHours === 2880, 'runner completes requested days and hours');
  check(result.mealsServed === 13320 && result.expectedMeals === 13320, 'all permanent-resident meals are served');
  check(result.runnerChunks === 2 && result.executionChunks === 2, 'both audit chunks are counted cumulatively');
  check(result.runnerInvocations === 2 && result.chunksInFinalInvocation === 1, 'the report separates total process invocations from chunks in the final invocation');
  check(!fs.existsSync(checkpoint), 'successful completion removes temporary checkpoint');
  check(fs.readdirSync(temp).every(name => !name.endsWith('.tmp')), 'atomic checkpoint temp files are cleaned up');
  check(result.worldValid && result.economyValid && result.ledgerValid && result.clothing.conservationDelta === 0, 'final world, economy and ledger validators pass');
  console.log(`Annual audit runner: ${assertions} assertions passed; 120 days resumed across two separate invocations and two chunks.`);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
