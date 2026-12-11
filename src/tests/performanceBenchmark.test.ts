import { describe, expect, it, beforeEach } from 'vitest';
import {
  beginPerformanceBenchmark,
  finishPerformanceBenchmark,
  readPerformanceBenchmarkStatus,
  recordPerformanceBenchmarkSample,
  resetPerformanceBenchmarkForTests,
  type PerformanceBenchmarkEnvironment,
} from '../systems/diagnostics/performanceBenchmark';

const environment: PerformanceBenchmarkEnvironment = {
  scene: 'Serre 7',
  userAgent: 'Benchmark test browser',
  platform: 'test',
  language: 'fr-FR',
  hardwareConcurrency: 8,
  deviceMemoryGb: 8,
  viewport: { width: 1920, height: 1080, devicePixelRatio: 1.5 },
  screen: { width: 1920, height: 1080 },
  webgl: { version: 'WebGL 2.0', vendor: 'test vendor', renderer: 'test renderer', gpuTimerQueryAvailable: false },
};

const sample = (frameTimesMs: number[], fps = 60) => ({
  fps,
  frameMs: 1000 / fps,
  frameTimesMs,
  drawCalls: 120,
  triangles: 48_000,
  geometries: 80,
  textures: 24,
  controllerMs: 0.4,
  graphicsTier: 'high' as const,
  adaptiveTier: 'balanced' as const,
  worldLodScale: 0.92,
  pixelRatio: 1.2,
    targetPixelRatio: 1,
  animatedNpcs: 14,
});

describe('performance benchmark recorder', () => {
  beforeEach(() => resetPerformanceBenchmarkForTests());

  it('records a reproducible capture and computes frame percentiles', () => {
    expect(beginPerformanceBenchmark(environment, 1_000, 0)).toBe(true);
    expect(beginPerformanceBenchmark(environment, 1_001, 1)).toBe(false);
    recordPerformanceBenchmarkSample(sample([10, 12, 14, 16, 18], 60), 250);
    recordPerformanceBenchmarkSample(sample([20, 22, 24, 26, 80], 45), 750);
    expect(readPerformanceBenchmarkStatus(1_000).sampleCount).toBe(2);

    const capture = finishPerformanceBenchmark(2_000, 1_200);
    expect(capture).not.toBeNull();
    expect(capture?.schema).toBe('ganja-dynasty-performance-v1');
    expect(capture?.environment.scene).toBe('Serre 7');
    expect(capture?.summary.sampleCount).toBe(2);
    expect(capture?.summary.measuredFrames).toBe(10);
    expect(capture?.summary.medianFrameMs).toBe(18);
    expect(capture?.summary.p95FrameMs).toBe(80);
    expect(capture?.summary.averageFps).toBe(52.5);
    expect(capture?.summary.adaptiveTierSamples.balanced).toBe(2);
    expect(finishPerformanceBenchmark(2_100, 1_300)).toBeNull();
  });

  it('ignores invalid frame values and remains inactive when no capture is running', () => {
    recordPerformanceBenchmarkSample(sample([Number.NaN, -1]));
    expect(readPerformanceBenchmarkStatus().sampleCount).toBe(0);
    expect(finishPerformanceBenchmark()).toBeNull();
  });

  it('stores independent environment metadata rather than a mutable caller reference', () => {
    const metadata = structuredClone(environment);
    beginPerformanceBenchmark(metadata, 1_000, 0);
    metadata.scene = 'changed after start';
    const capture = finishPerformanceBenchmark(1_500, 500);
    expect(capture?.environment.scene).toBe('Serre 7');
  });
});
