#!/usr/bin/env node
import assert from 'node:assert/strict';
import { auditPerformanceCapture, comparePerformanceCaptures } from './audit-performance-capture.mjs';

let assertions = 0;
function check(condition, message) {
  assert.ok(condition, message);
  assertions += 1;
}
function capture(overrides = {}) {
  const samples = Array.from({ length: 12 }, (_, index) => ({
    elapsedMs: index * 500,
    fps: 50,
    frameMs: 20,
    frameTimesMs: [16, 18, 20, 22, index === 11 ? 70 : 24],
    drawCalls: 180,
    triangles: 220_000,
    geometries: 240,
    textures: 55,
    controllerMs: 0.8,
    graphicsTier: 'balanced',
    adaptiveTier: 'balanced',
    worldLodScale: 0.9,
    pixelRatio: 1.2,
    targetPixelRatio: 1,
    animatedNpcs: 18,
  }));
  return {
    schema: 'ganja-dynasty-performance-v1',
    build: '0.12.3-preview.14',
    startedAt: '2026-12-10T20:00:00.000Z',
    endedAt: '2026-12-10T20:00:06.000Z',
    environment: {
      scene: 'Serre 7', userAgent: 'Firefox test', platform: 'Win32', language: 'fr',
      hardwareConcurrency: 8, deviceMemoryGb: 8,
      viewport: { width: 1920, height: 1080, devicePixelRatio: 1.2 },
      screen: { width: 1920, height: 1080 },
      webgl: { version: 'WebGL 2', vendor: 'Test', renderer: 'Test GPU', gpuTimerQueryAvailable: false },
    },
    samples,
    summary: { sampleCount: 12, durationMs: 6000 },
    truncated: false,
    notes: [],
    ...overrides,
  };
}

const valid = auditPerformanceCapture(capture());
check(valid.ok, 'accept a valid preview.11 F3 capture');
check(valid.metrics.sampleCount === 12, 'count capture blocks');
check(valid.metrics.validFrameCount === 60, 'count raw frame intervals');
check(valid.metrics.medianFrameMs === 20, 'recompute median frame time from raw values');
check(valid.metrics.p95FrameMs === 24, 'recompute p95 from raw values');
check(valid.metrics.p99FrameMs === 70, 'recompute p99 from raw values');
check(valid.metrics.p95Triangles === 220_000, 'compute p95 triangles');
check(valid.metrics.averageAnimatedNpcs === 18, 'compute average animated NPC count');
check(valid.metrics.medianPixelRatio === 1.2 && valid.metrics.medianTargetPixelRatio === 1, 'separate actual renderer DPR from the governor target');
check(valid.metrics.dprMismatchSamples === 12 && valid.warnings.some(item => item.includes('DPR renderer')), 'warn when the renderer DPR diverges from its adaptive target');
check(valid.warnings.some(item => item.includes('Temps GPU non mesuré')), 'avoid claiming unmeasured GPU timing');

const legacyCapture = capture();
for (const sample of legacyCapture.samples) delete sample.targetPixelRatio;
const legacyResult = auditPerformanceCapture(legacyCapture);
check(legacyResult.ok, 'accept legacy v1 captures without targetPixelRatio');
check(legacyResult.metrics.medianTargetPixelRatio === legacyResult.metrics.medianPixelRatio, 'fall back to the measured DPR for legacy captures');
check(legacyResult.metrics.dprMismatchSamples === 0, 'do not invent DPR mismatches in legacy captures');

const wrongBuild = auditPerformanceCapture(capture({ build: '0.12.3-preview.2' }));
check(!wrongBuild.ok && wrongBuild.errors.some(item => item.includes('preview.2')), 'reject wrong build');
const empty = auditPerformanceCapture(capture({ samples: [] }));
check(!empty.ok && empty.errors.some(item => item.includes('Aucun échantillon')), 'reject empty sample list');
const invalid = capture();
invalid.samples[2].elapsedMs = -1;
const invalidResult = auditPerformanceCapture(invalid);
check(!invalidResult.ok && invalidResult.errors.some(item => item.includes('échantillon')), 'reject invalid or non-monotonic sample');
const truncated = auditPerformanceCapture(capture({ truncated: true }));
check(truncated.warnings.some(item => item.includes('tronquée')), 'warn on truncated capture');

const same = comparePerformanceCaptures(capture(), capture());
check(same.comparable, 'accept controlled same-environment comparison');
check(same.metrics.p95FrameMs.deltaPercent === 0, 'compute zero delta for identical capture');
const mismatchCandidate = capture();
mismatchCandidate.environment.viewport.width = 1366;
const mismatch = comparePerformanceCaptures(capture(), mismatchCandidate);
check(!mismatch.comparable && mismatch.differences.some(item => item.includes('viewport')), 'flag non-matching viewport');

console.log(`Performance capture audit: ${assertions} assertions passed; schema, build gate, raw p50/p95, malformed samples, truncation, environment matching and comparison deltas verified.`);
