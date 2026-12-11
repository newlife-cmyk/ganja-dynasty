#!/usr/bin/env node
/**
 * Audits Ganja Dynasty F3 performance captures and optionally compares a run
 * against a baseline. Uses raw frame intervals; never claims GPU time because
 * the current capture schema records only timer-query availability.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_BUILD = '0.12.3-preview.22';
const isRecord = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const finite = value => Number.isFinite(value);
const positive = value => finite(value) && value > 0;

function percentile(values, fraction) {
  const sorted = values.filter(finite).slice().sort((a, b) => a - b);
  if (!sorted.length) return null;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(fraction * sorted.length) - 1));
  return sorted[index];
}

function mean(values) {
  const valid = values.filter(finite);
  return valid.length ? valid.reduce((sum, value) => sum + value, 0) / valid.length : null;
}

function validateCapture(capture, expectedBuild = DEFAULT_BUILD) {
  const errors = [];
  const warnings = [];
  if (!isRecord(capture)) {
    return { ok: false, errors: ['Le document JSON doit être un objet.'], warnings, metrics: null };
  }
  if (capture.schema !== 'ganja-dynasty-performance-v1') errors.push('Schéma de capture F3 inconnu.');
  if (capture.build !== expectedBuild) errors.push(`Build ${String(capture.build ?? 'inconnue')} au lieu de ${expectedBuild}.`);
  if (!isRecord(capture.environment)) errors.push('Métadonnées environment absentes.');
  if (!Array.isArray(capture.samples) || capture.samples.length === 0) errors.push('Aucun échantillon de performance.');
  if (!isRecord(capture.summary)) warnings.push('Résumé fourni absent ou invalide; les métriques seront recalculées depuis samples.');
  else if (Array.isArray(capture.samples) && finite(capture.summary.sampleCount) && capture.summary.sampleCount !== capture.samples.length) warnings.push('Le nombre d’échantillons du résumé diffère de samples; le calcul repart des données brutes.')

  const environment = isRecord(capture.environment) ? capture.environment : {};
  const viewport = isRecord(environment.viewport) ? environment.viewport : {};
  if (typeof environment.scene !== 'string' || !environment.scene.trim()) errors.push('Scène de capture absente.');
  if (!positive(viewport.width) || !positive(viewport.height)) errors.push('Résolution viewport absente ou invalide.');
  if (typeof environment.userAgent !== 'string' || !environment.userAgent) warnings.push('User-Agent absent; comparaison matérielle moins fiable.');
  if (typeof environment.webgl?.renderer !== 'string') warnings.push('Renderer WebGL absent; comparaison GPU non vérifiable.');

  const samples = Array.isArray(capture.samples) ? capture.samples : [];
  const rawFrames = [];
  const values = { fps: [], frameMs: [], drawCalls: [], triangles: [], geometries: [], textures: [], controllerMs: [], worldLodScale: [], pixelRatio: [], targetPixelRatio: [], animatedNpcs: [] };
  const requiredSampleKeys = Object.keys(values).filter(key => key !== 'targetPixelRatio');
  let invalidSamples = 0;
  let previousElapsed = -Infinity;
  for (let index = 0; index < samples.length; index += 1) {
    const sample = samples[index];
    if (!isRecord(sample)) { invalidSamples += 1; continue; }
    let sampleValid = finite(sample.elapsedMs) && sample.elapsedMs >= previousElapsed;
    const sampleFrames = [];
    const sampleValues = {};
    if (sampleValid) previousElapsed = sample.elapsedMs;
    for (const key of requiredSampleKeys) {
      if (!finite(sample[key]) || sample[key] < 0) sampleValid = false;
      else sampleValues[key] = sample[key];
    }
    // targetPixelRatio was added additively in preview.11; older v1 captures remain valid.
    sampleValues.targetPixelRatio = finite(sample.targetPixelRatio) && sample.targetPixelRatio > 0
      ? sample.targetPixelRatio
      : sampleValues.pixelRatio;
    if (!Array.isArray(sample.frameTimesMs)) sampleValid = false;
    else {
      for (const frameMs of sample.frameTimesMs) {
        if (!positive(frameMs) || frameMs > 2000) sampleValid = false;
        else sampleFrames.push(frameMs);
      }
    }
    if (!['low', 'balanced', 'high'].includes(sample.graphicsTier) || !['low', 'balanced', 'high'].includes(sample.adaptiveTier)) sampleValid = false;
    if (!sampleValid) invalidSamples += 1;
    else {
      for (const key of Object.keys(values)) values[key].push(sampleValues[key]);
      rawFrames.push(...sampleFrames);
    }
  }
  if (invalidSamples) errors.push(`${invalidSamples} échantillon(s) incomplet(s), non monotones ou contenant des valeurs invalides.`);
  if (!rawFrames.length) errors.push('Aucun intervalle frame brut valide; impossible de recalculer p50/p95.');
  if (capture.truncated === true) warnings.push('Capture tronquée à la limite du recorder; comparer avec prudence.');
  if (samples.length < 10) warnings.push('Moins de 10 blocs d’échantillonnage; augmenter la durée de capture pour une mesure plus stable.');

  const tierCounts = { low: 0, balanced: 0, high: 0 };
  for (const sample of samples) if (isRecord(sample) && tierCounts[sample.adaptiveTier] !== undefined) tierCounts[sample.adaptiveTier] += 1;
  const metrics = {
    sampleCount: samples.length,
    validFrameCount: rawFrames.length,
    durationMs: finite(capture.summary?.durationMs) ? capture.summary.durationMs : (finite(samples.at(-1)?.elapsedMs) ? samples.at(-1).elapsedMs : null),
    averageFps: mean(values.fps),
    medianFrameMs: percentile(rawFrames, 0.5),
    p95FrameMs: percentile(rawFrames, 0.95),
    p99FrameMs: percentile(rawFrames, 0.99),
    p95DrawCalls: percentile(values.drawCalls, 0.95),
    p95Triangles: percentile(values.triangles, 0.95),
    p95Geometries: percentile(values.geometries, 0.95),
    p95Textures: percentile(values.textures, 0.95),
    p95ControllerMs: percentile(values.controllerMs, 0.95),
    averageAnimatedNpcs: mean(values.animatedNpcs),
    medianPixelRatio: percentile(values.pixelRatio, 0.5),
    medianTargetPixelRatio: percentile(values.targetPixelRatio, 0.5),
    dprMismatchSamples: values.pixelRatio.reduce((count, actual, index) => count + (Math.abs(actual - values.targetPixelRatio[index]) > 0.02 ? 1 : 0), 0),
    medianWorldLodScale: percentile(values.worldLodScale, 0.5),
    adaptiveTierSamples: tierCounts,
  };

  if (metrics.dprMismatchSamples > 0) warnings.push(`${metrics.dprMismatchSamples} échantillon(s) ont un DPR renderer différent du DPR adaptatif demandé.`);
  if (metrics.p95FrameMs !== null && metrics.p95FrameMs > 50) warnings.push('P95 supérieur à 50 ms : expérience inférieure à 20 FPS sur les frames lentes.');
  else if (metrics.p95FrameMs !== null && metrics.p95FrameMs > 33.3) warnings.push('P95 supérieur à 33,3 ms : budget 30 FPS non tenu de façon stable.');
  if (metrics.p95DrawCalls !== null && metrics.p95DrawCalls > 400) warnings.push('Plus de 400 draw calls au P95 : inspecter les matériaux, le batching et les objets visibles.');
  if (metrics.p95Triangles !== null && metrics.p95Triangles > 500_000) warnings.push('Plus de 500 000 triangles au P95 : inspecter LOD, végétation et densité géométrique.');
  if (metrics.averageAnimatedNpcs !== null && metrics.averageAnimatedNpcs > 30) warnings.push('Plus de 30 PNJ animés en moyenne : vérifier l’ordonnanceur et les budgets d’animation à distance.');
  if (metrics.p95ControllerMs !== null && metrics.p95ControllerMs > 4) warnings.push('Contrôleur mesuré au-dessus de 4 ms au P95; ce compteur ne couvre pas tout le CPU ni l’ensemble de Rapier.');
  if (environment.webgl?.gpuTimerQueryAvailable !== true) warnings.push('Temps GPU non mesuré : ce rapport ne permet pas de conclure à un goulot GPU.');
  else warnings.push('Extension de timer GPU disponible, mais la capture actuelle n’enregistre pas sa durée.');

  return { ok: errors.length === 0, errors, warnings, environment, metrics };
}

function compareCaptures(baseline, candidate) {
  const a = baseline.environment ?? {};
  const b = candidate.environment ?? {};
  const differences = [];
  if (a.scene !== b.scene) differences.push('scène différente');
  if (a.userAgent !== b.userAgent) differences.push('navigateur / user-agent différent');
  if (a.platform !== b.platform) differences.push('plateforme différente');
  const av = a.viewport ?? {}, bv = b.viewport ?? {};
  if (av.width !== bv.width || av.height !== bv.height) differences.push('viewport différent');
  if (a.webgl?.renderer !== b.webgl?.renderer) differences.push('renderer WebGL différent ou inconnu');
  if (a.webgl?.vendor !== b.webgl?.vendor) differences.push('vendor WebGL différent ou inconnu');
  if (a.webgl?.version !== b.webgl?.version) differences.push('version WebGL différente ou inconnue');
  if (a.hardwareConcurrency !== b.hardwareConcurrency) differences.push('nombre de threads CPU différent ou inconnu');
  if (a.deviceMemoryGb !== b.deviceMemoryGb) differences.push('mémoire déclarée différente ou inconnue');

  const metrics = {};
  for (const key of ['averageFps', 'medianFrameMs', 'p95FrameMs', 'p99FrameMs', 'p95DrawCalls', 'p95Triangles', 'p95ControllerMs']) {
    const before = baseline.metrics?.[key];
    const after = candidate.metrics?.[key];
    metrics[key] = {
      baseline: before ?? null,
      candidate: after ?? null,
      deltaPercent: finite(before) && before !== 0 && finite(after) ? ((after - before) / before) * 100 : null,
    };
  }
  if (!baseline.ok) differences.push('capture baseline invalide');
  if (!candidate.ok) differences.push('capture candidate invalide');
  return { comparable: differences.length === 0, differences, metrics };
}

function printResult(label, result) {
  console.log(`\n${label} · ${result.ok ? 'PASS' : 'FAIL'}`);
  for (const error of result.errors) console.error(`✗ ${error}`);
  const m = result.metrics;
  if (m) {
    console.log(`Échantillons : ${m.sampleCount} · frames brutes : ${m.validFrameCount}`);
    console.log(`FPS moyen : ${m.averageFps?.toFixed(1) ?? 'n/a'}`);
    console.log(`Frame p50 / p95 / p99 : ${m.medianFrameMs?.toFixed(1) ?? 'n/a'} / ${m.p95FrameMs?.toFixed(1) ?? 'n/a'} / ${m.p99FrameMs?.toFixed(1) ?? 'n/a'} ms`);
    console.log(`Draw calls p95 : ${m.p95DrawCalls?.toFixed(1) ?? 'n/a'} · triangles p95 : ${m.p95Triangles?.toFixed(0) ?? 'n/a'}`);
    console.log(`Contrôleur p95 : ${m.p95ControllerMs?.toFixed(2) ?? 'n/a'} ms · PNJ animés moyens : ${m.averageAnimatedNpcs?.toFixed(1) ?? 'n/a'}`);
    console.log(`DPR réel / cible (médiane) : ${m.medianPixelRatio?.toFixed(2) ?? 'n/a'} / ${m.medianTargetPixelRatio?.toFixed(2) ?? 'n/a'} · écarts : ${m.dprMismatchSamples ?? 0}`);
  }
  for (const warning of result.warnings) console.warn(`! ${warning}`);
}

export function auditPerformanceCapture(capture, options = {}) {
  return validateCapture(capture, options.expectedBuild ?? DEFAULT_BUILD);
}

export function comparePerformanceCaptures(baseline, candidate) {
  return compareCaptures(validateCapture(baseline), validateCapture(candidate));
}

async function readJson(filePath) {
  return JSON.parse(await fs.readFile(path.resolve(filePath), 'utf8'));
}

async function main(argv) {
  const args = argv.slice(2);
  let expectedBuild = DEFAULT_BUILD;
  let capturePath = null;
  let baselinePath = null;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--expected-build') {
      expectedBuild = args[++i];
      if (!expectedBuild) throw new Error('--expected-build requiert une valeur.');
    } else if (args[i] === '--baseline') {
      baselinePath = args[++i];
      if (!baselinePath) throw new Error('--baseline requiert un fichier.');
    } else if (args[i] === '--help' || args[i] === '-h') {
      console.log('Usage: node tools/audit-performance-capture.mjs <capture.json> [--baseline baseline.json] [--expected-build 0.12.3-preview.22]');
      return 0;
    } else if (!capturePath) capturePath = args[i];
    else throw new Error(`Argument inattendu : ${args[i]}`);
  }
  if (!capturePath) {
    console.error('Capture F3 manquante. Usage: node tools/audit-performance-capture.mjs <capture.json>');
    return 2;
  }

  const candidate = validateCapture(await readJson(capturePath), expectedBuild);
  printResult('CAPTURE F3', candidate);
  if (baselinePath) {
    const baseline = validateCapture(await readJson(baselinePath), expectedBuild);
    printResult('BASELINE F3', baseline);
    const comparison = compareCaptures(baseline, candidate);
    console.log(`\nCOMPARAISON · ${comparison.comparable ? 'ENVIRONNEMENT COMPARABLE' : 'NON CONTRÔLÉE'}`);
    for (const difference of comparison.differences) console.warn(`! ${difference}`);
    for (const [key, value] of Object.entries(comparison.metrics)) {
      const delta = value.deltaPercent === null ? 'n/a' : `${value.deltaPercent >= 0 ? '+' : ''}${value.deltaPercent.toFixed(1)}%`;
      console.log(`${key}: ${value.baseline ?? 'n/a'} → ${value.candidate ?? 'n/a'} (${delta})`);
    }
    if (!comparison.comparable) console.warn('Ne pas interpréter les écarts comme un gain/régression causal : les conditions ne sont pas identiques.');
    if (!baseline.ok) console.error('Le baseline est invalide.');
  }
  return candidate.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main(process.argv).then(code => { process.exitCode = code; }).catch(error => {
    console.error(`Échec de l’audit F3 : ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 2;
  });
}
