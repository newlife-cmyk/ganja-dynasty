#!/usr/bin/env node
/**
 * Audits a player-exported F8 diagnostics report for a specific Ganja Dynasty build.
 * Historical records from older builds are intentionally ignored when deciding
 * whether the currently tested build has runtime errors.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_EXPECTED_VERSION = '0.12.3-preview.21';
const isRecord = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const numberOrNull = value => Number.isFinite(value) ? Number(value) : null;

function getRecordMessage(record) {
  const details = isRecord(record.details) ? record.details : {};
  const error = isRecord(details.error) ? details.error : {};
  if (typeof details.message === 'string') return details.message;
  if (typeof error.message === 'string') return error.message;
  return typeof record.message === 'string' ? record.message : 'Runtime error';
}

function getErrorSignature(record) {
  const details = isRecord(record.details) ? record.details : {};
  const error = isRecord(details.error) ? details.error : {};
  const message = getRecordMessage(record);
  const filename = typeof details.filename === 'string' ? details.filename : '';
  const line = numberOrNull(details.line) ?? 0;
  const column = numberOrNull(details.column) ?? 0;
  const stack = typeof error.stack === 'string' ? error.stack : '';
  const repeatedCount = numberOrNull(details.repeatedCount) ?? 1;
  return {
    key: `${message}|${filename}|${line}|${column}`,
    message,
    filename: filename || null,
    line,
    column,
    stack,
    repeatedCount: Math.max(1, repeatedCount),
  };
}

/**
 * @param {unknown} report F8 JSON object.
 * @param {{ expectedVersion?: string }} options
 */
export function auditRuntimeReport(report, options = {}) {
  const expectedVersion = options.expectedVersion ?? DEFAULT_EXPECTED_VERSION;
  const reasons = [];
  const warnings = [];
  if (!isRecord(report)) {
    return {
      ok: false, expectedVersion, reportVersion: null, currentBuildRecordCount: 0,
      sessionCount: 0, runtimeErrors: [], renderBufferDirectErrors: [],
      morphOwnerRepairs: 0, morphDisables: 0, quarantinedObjects: 0,
      performanceWarnings: [], transitionLabels: [], reasons: ['Le document JSON n’est pas un objet.'], warnings,
    };
  }

  const reportVersion = typeof report.appVersion === 'string' ? report.appVersion : null;
  if (report.product !== 'GANJA DYNASTY') reasons.push('Le fichier ne semble pas être un export F8 de GANJA DYNASTY.');
  if (reportVersion !== expectedVersion) reasons.push(`Version exportée ${reportVersion ?? 'inconnue'} au lieu de ${expectedVersion}.`);

  const records = Array.isArray(report.records) ? report.records.filter(isRecord) : [];
  const currentRecords = records.filter(record => record.appVersion === expectedVersion);
  const sessionStarts = currentRecords.filter(record => record.event === 'session.started');
  if (sessionStarts.length === 0) reasons.push(`Aucun événement session.started pour ${expectedVersion}; le parcours de test n’est pas prouvé.`);

  const runtimeErrorRecords = currentRecords.filter(record =>
    record.event === 'window.error'
    || record.event === 'window.error.repeated'
    || record.event === 'promise.unhandled_rejection',
  );
  const errorGroups = new Map();
  for (const record of runtimeErrorRecords) {
    const signature = getErrorSignature(record);
    const current = errorGroups.get(signature.key);
    if (!current) {
      errorGroups.set(signature.key, {
        message: signature.message,
        filename: signature.filename,
        line: signature.line,
        column: signature.column,
        count: signature.repeatedCount,
        stack: signature.stack,
        firstAt: record.timestamp ?? null,
        lastAt: record.timestamp ?? null,
      });
    } else {
      // repeatedCount is cumulative for one signature; use max, never sum.
      current.count = Math.max(current.count, signature.repeatedCount);
      current.lastAt = record.timestamp ?? current.lastAt;
      if (!current.stack && signature.stack) current.stack = signature.stack;
    }
  }
  const runtimeErrors = Array.from(errorGroups.values()).sort((a, b) => b.count - a.count);
  const renderBufferDirectErrors = runtimeErrors.filter(error =>
    error.stack.includes('renderBufferDirect')
    || /vendor-three/i.test(error.filename ?? '') && /length/i.test(error.message),
  );
  if (runtimeErrors.length > 0) reasons.push(`${runtimeErrors.length} signature(s) d’erreur runtime dans la build testée (${runtimeErrors.reduce((sum, error) => sum + error.count, 0)} occurrence(s) cumulées).`);

  const morphOwnerRepairs = currentRecords.filter(record => record.event === 'geometry.morph_owner_initialized').length;
  const morphDisables = currentRecords.filter(record => record.event === 'geometry.morph_owner_repaired').length;
  const quarantinedObjects = currentRecords.filter(record => record.event === 'geometry.quarantined').length;
  if (morphDisables > 0) warnings.push(`${morphDisables} mesh(es) ont eu leurs morphs désactivés après détection d’une incohérence.`);
  if (quarantinedObjects > 0) warnings.push(`${quarantinedObjects} mesh(es) ont été mis en quarantaine par le garde-fou renderer.`);

  const performanceWarnings = currentRecords
    .filter(record => record.event === 'render.frame_budget_exceeded')
    .map(record => {
      const details = isRecord(record.details) ? record.details : {};
      return {
        timestamp: record.timestamp ?? null,
        zone: typeof details.zone === 'string' ? details.zone : null,
        fps: numberOrNull(details.fps),
        frameP95Ms: numberOrNull(details.frameP95Ms),
        drawCalls: numberOrNull(details.drawCalls),
        triangles: numberOrNull(details.triangles),
        geometries: numberOrNull(details.geometries),
        textures: numberOrNull(details.textures),
        animatedNpcs: numberOrNull(details.animatedNpcs),
        adaptiveTier: typeof details.adaptiveTier === 'string' ? details.adaptiveTier : null,
      };
    });
  if (performanceWarnings.length > 0) warnings.push(`${performanceWarnings.length} alerte(s) de budget de frame enregistrée(s) dans la build testée.`);

  const transitionLabels = currentRecords
    .filter(record => record.event === 'transition.committed' || record.event === 'zone.committed')
    .map(record => {
      const details = isRecord(record.details) ? record.details : {};
      return String(details.label ?? details.zone ?? 'zone inconnue');
    });

  // runtimeErrorSummary is intentionally not used as a pass/fail source because
  // the app persists it across reloads and can include signatures from older builds.
  const historicalSummaryCount = Array.isArray(report.runtimeErrorSummary) ? report.runtimeErrorSummary.length : 0;
  if (historicalSummaryCount > 0 && runtimeErrors.length === 0) {
    warnings.push(`Le résumé global contient ${historicalSummaryCount} signature(s) historiques; elles sont ignorées pour ce verdict car les événements par build sont la source fiable.`);
  }

  const snapshot = isRecord(report.lastRenderObjectSnapshot) ? report.lastRenderObjectSnapshot : null;
  const snapshotObject = snapshot && isRecord(snapshot.object) ? snapshot.object : null;
  const morphInfluences = snapshotObject && isRecord(snapshotObject.morphTargetInfluences)
    ? snapshotObject.morphTargetInfluences
    : null;
  const morphDictionary = snapshotObject && isRecord(snapshotObject.morphTargetDictionary)
    ? snapshotObject.morphTargetDictionary
    : null;
  const morphSnapshot = {
    objectName: snapshotObject?.name ?? null,
    objectType: snapshotObject?.type ?? null,
    influenceState: morphInfluences?.type ?? null,
    influenceLength: numberOrNull(morphInfluences?.length),
    dictionaryState: morphDictionary ? `object:${Object.keys(morphDictionary).length}` : null,
  };

  return {
    ok: reasons.length === 0,
    expectedVersion,
    reportVersion,
    generatedAt: report.generatedAt ?? null,
    currentBuildRecordCount: currentRecords.length,
    sessionCount: sessionStarts.length,
    runtimeErrors,
    renderBufferDirectErrors,
    morphOwnerRepairs,
    morphDisables,
    quarantinedObjects,
    performanceWarnings,
    transitionLabels,
    morphSnapshot,
    reasons,
    warnings,
  };
}

function printAudit(result) {
  const status = result.ok ? 'PASS' : 'FAIL';
  console.log(`\nGANJA DYNASTY · AUDIT F8 · ${status}`);
  console.log(`Build attendue : ${result.expectedVersion}`);
  console.log(`Build du rapport : ${result.reportVersion ?? 'inconnue'}`);
  console.log(`Événements de cette build : ${result.currentBuildRecordCount}`);
  console.log(`Sessions démarrées : ${result.sessionCount}`);
  console.log(`Erreurs runtime de cette build : ${result.runtimeErrors.length}`);
  console.log(`Erreurs renderBufferDirect : ${result.renderBufferDirectErrors.length}`);
  console.log(`Réparations morph owner : ${result.morphOwnerRepairs}`);
  console.log(`Morphs désactivés : ${result.morphDisables}`);
  console.log(`Meshes mis en quarantaine : ${result.quarantinedObjects}`);
  console.log(`Alertes de performance : ${result.performanceWarnings.length}`);
  if (result.transitionLabels.length) console.log(`Transitions/zonings observés : ${result.transitionLabels.join(' → ')}`);
  if (result.morphSnapshot) console.log(`Dernier mesh : ${result.morphSnapshot.objectName ?? result.morphSnapshot.objectType ?? 'inconnu'} · influences=${result.morphSnapshot.influenceState ?? 'n/a'}${result.morphSnapshot.influenceLength === null ? '' : `(${result.morphSnapshot.influenceLength})`} · dictionnaire=${result.morphSnapshot.dictionaryState ?? 'n/a'}`);
  for (const reason of result.reasons) console.error(`✗ ${reason}`);
  for (const warning of result.warnings) console.warn(`! ${warning}`);
  if (!result.ok) console.error('\nVerdict : ne pas considérer la preview testée comme validée.');
  else console.log('\nVerdict : aucun blocage runtime détecté pour la build attendue dans les événements de ce rapport. La validation visuelle/performance reste distincte.');
}

async function main(argv) {
  const args = argv.slice(2);
  let expectedVersion = DEFAULT_EXPECTED_VERSION;
  let reportPath = null;
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--expected-version') {
      expectedVersion = args[index + 1];
      if (!expectedVersion) throw new Error('--expected-version requiert une valeur.');
      index += 1;
    } else if (args[index] === '--help' || args[index] === '-h') {
      console.log('Usage: node tools/audit-runtime-report.mjs <f8-report.json> [--expected-version 0.12.3-preview.21]');
      return 0;
    } else if (!reportPath) reportPath = args[index];
    else throw new Error(`Argument inattendu : ${args[index]}`);
  }
  if (!reportPath) {
    console.error('Fichier F8 manquant. Usage: node tools/audit-runtime-report.mjs <f8-report.json>');
    return 2;
  }
  const absolutePath = path.resolve(reportPath);
  const parsed = JSON.parse(await fs.readFile(absolutePath, 'utf8'));
  const result = auditRuntimeReport(parsed, { expectedVersion });
  printAudit(result);
  return result.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main(process.argv).then(code => { process.exitCode = code; }).catch(error => {
    console.error(`Échec de l’audit F8 : ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 2;
  });
}
