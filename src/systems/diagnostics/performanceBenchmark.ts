import { GAME_VERSION } from '../../version';
/**
 * In-memory, opt-in browser benchmark recorder.
 * Samples are diagnostic only: they are never persisted to game saves and
 * recording does not change renderer or simulation settings.
 */

export interface PerformanceBenchmarkEnvironment {
  scene: string;
  userAgent: string;
  platform: string;
  language: string;
  hardwareConcurrency: number | null;
  deviceMemoryGb: number | null;
  viewport: { width: number; height: number; devicePixelRatio: number };
  screen: { width: number; height: number };
  webgl: {
    version: string;
    vendor: string;
    renderer: string;
    gpuTimerQueryAvailable: boolean;
  };
}

export interface PerformanceBenchmarkSample {
  elapsedMs: number;
  fps: number;
  frameMs: number;
  frameTimesMs: number[];
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  controllerMs: number;
  graphicsTier: 'low' | 'balanced' | 'high';
  adaptiveTier: 'low' | 'balanced' | 'high';
  worldLodScale: number;
  pixelRatio: number;
  targetPixelRatio: number;
  animatedNpcs: number;
}

export interface PerformanceBenchmarkSummary {
  sampleCount: number;
  measuredFrames: number;
  durationMs: number;
  averageFps: number;
  medianFrameMs: number;
  p95FrameMs: number;
  medianDrawCalls: number;
  p95DrawCalls: number;
  p95Triangles: number;
  p95ControllerMs: number;
  adaptiveTierSamples: Record<'low' | 'balanced' | 'high', number>;
}

export interface PerformanceBenchmarkCapture {
  schema: 'ganja-dynasty-performance-v1';
  build: typeof GAME_VERSION;
  startedAt: string;
  endedAt: string;
  environment: PerformanceBenchmarkEnvironment;
  samples: PerformanceBenchmarkSample[];
  summary: PerformanceBenchmarkSummary;
  truncated: boolean;
  notes: string[];
}

export interface PerformanceBenchmarkStatus {
  active: boolean;
  sampleCount: number;
  elapsedMs: number;
  truncated: boolean;
  scene: string | null;
}

interface ActiveCapture {
  startedAtEpochMs: number;
  startedAtMonotonicMs: number;
  environment: PerformanceBenchmarkEnvironment;
  samples: PerformanceBenchmarkSample[];
  truncated: boolean;
}

const MAX_SAMPLES = 1_200; // ten minutes at the probe's 2 Hz sampling rate
let activeCapture: ActiveCapture | null = null;
let lastStatus: PerformanceBenchmarkStatus = {
  active: false, sampleCount: 0, elapsedMs: 0, truncated: false, scene: null,
};

function monotonicNow(): number {
  return typeof performance !== 'undefined' && Number.isFinite(performance.now())
    ? performance.now()
    : Date.now();
}

function finiteNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

function percentile(values: readonly number[], fraction: number): number {
  if (values.length === 0) return 0;
  const sorted = values.filter(Number.isFinite).slice().sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(fraction * sorted.length) - 1));
  return sorted[index];
}

export function beginPerformanceBenchmark(
  environment: PerformanceBenchmarkEnvironment,
  nowEpochMs = Date.now(),
  nowMonotonicMs = monotonicNow(),
): boolean {
  if (activeCapture) return false;
  activeCapture = {
    startedAtEpochMs: nowEpochMs,
    startedAtMonotonicMs: nowMonotonicMs,
    environment: structuredClone(environment),
    samples: [],
    truncated: false,
  };
  lastStatus = {
    active: true, sampleCount: 0, elapsedMs: 0, truncated: false, scene: environment.scene,
  };
  return true;
}

export function recordPerformanceBenchmarkSample(
  sample: Omit<PerformanceBenchmarkSample, 'elapsedMs'>,
  nowMonotonicMs = monotonicNow(),
): void {
  if (!activeCapture) return;
  const elapsedMs = Math.max(0, nowMonotonicMs - activeCapture.startedAtMonotonicMs);
  if (activeCapture.samples.length >= MAX_SAMPLES) {
    activeCapture.truncated = true;
    lastStatus = {
      active: true,
      sampleCount: activeCapture.samples.length,
      elapsedMs,
      truncated: true,
      scene: activeCapture.environment.scene,
    };
    return;
  }
  activeCapture.samples.push({
    elapsedMs,
    fps: finiteNonNegative(sample.fps),
    frameMs: finiteNonNegative(sample.frameMs),
    frameTimesMs: sample.frameTimesMs.filter(value => Number.isFinite(value) && value >= 0).slice(),
    drawCalls: finiteNonNegative(sample.drawCalls),
    triangles: finiteNonNegative(sample.triangles),
    geometries: finiteNonNegative(sample.geometries),
    textures: finiteNonNegative(sample.textures),
    controllerMs: finiteNonNegative(sample.controllerMs),
    graphicsTier: sample.graphicsTier,
    adaptiveTier: sample.adaptiveTier,
    worldLodScale: finiteNonNegative(sample.worldLodScale),
    pixelRatio: finiteNonNegative(sample.pixelRatio),
    targetPixelRatio: finiteNonNegative(sample.targetPixelRatio),
    animatedNpcs: finiteNonNegative(sample.animatedNpcs),
  });
  lastStatus = {
    active: true,
    sampleCount: activeCapture.samples.length,
    elapsedMs,
    truncated: false,
    scene: activeCapture.environment.scene,
  };
}

function average(values: readonly number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

export function finishPerformanceBenchmark(
  nowEpochMs = Date.now(),
  nowMonotonicMs = monotonicNow(),
): PerformanceBenchmarkCapture | null {
  if (!activeCapture) return null;
  const capture = activeCapture;
  activeCapture = null;
  const frameTimes = capture.samples.flatMap(sample => sample.frameTimesMs);
  const tiers = { low: 0, balanced: 0, high: 0 };
  capture.samples.forEach(sample => { tiers[sample.adaptiveTier] += 1; });
  const durationMs = Math.max(0, nowMonotonicMs - capture.startedAtMonotonicMs);
  const summary: PerformanceBenchmarkSummary = {
    sampleCount: capture.samples.length,
    measuredFrames: frameTimes.length,
    durationMs,
    averageFps: average(capture.samples.map(sample => sample.fps)),
    medianFrameMs: percentile(frameTimes, 0.5),
    p95FrameMs: percentile(frameTimes, 0.95),
    medianDrawCalls: percentile(capture.samples.map(sample => sample.drawCalls), 0.5),
    p95DrawCalls: percentile(capture.samples.map(sample => sample.drawCalls), 0.95),
    p95Triangles: percentile(capture.samples.map(sample => sample.triangles), 0.95),
    p95ControllerMs: percentile(capture.samples.map(sample => sample.controllerMs), 0.95),
    adaptiveTierSamples: tiers,
  };
  lastStatus = {
    active: false,
    sampleCount: capture.samples.length,
    elapsedMs: durationMs,
    truncated: capture.truncated,
    scene: capture.environment.scene,
  };
  return {
    schema: 'ganja-dynasty-performance-v1',
    build: GAME_VERSION,
    startedAt: new Date(capture.startedAtEpochMs).toISOString(),
    endedAt: new Date(nowEpochMs).toISOString(),
    environment: capture.environment,
    samples: capture.samples,
    summary,
    truncated: capture.truncated,
    notes: [
      'FPS, frame intervals and draw/triangle counters are renderer observations; frame intervals are not pure CPU or GPU timings.',
      'controllerMs measures the recorded physics-controller callback only, not all JavaScript or Rapier work.',
      'GPU execution time is not measured by this capture; extension availability is recorded only.',
      'Run identical camera routes, duration, viewport and browser settings for meaningful comparisons.',
    ],
  };
}

export function readPerformanceBenchmarkStatus(nowMonotonicMs = monotonicNow()): PerformanceBenchmarkStatus {
  if (!activeCapture) return { ...lastStatus };
  return {
    active: true,
    sampleCount: activeCapture.samples.length,
    elapsedMs: Math.max(0, nowMonotonicMs - activeCapture.startedAtMonotonicMs),
    truncated: activeCapture.truncated,
    scene: activeCapture.environment.scene,
  };
}

export function resetPerformanceBenchmarkForTests(): void {
  activeCapture = null;
  lastStatus = { active: false, sampleCount: 0, elapsedMs: 0, truncated: false, scene: null };
}
