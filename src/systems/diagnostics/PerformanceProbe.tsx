import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { readPhysicsControllerCost } from './performanceMetrics';
import { readAdaptiveGraphicsState } from '../rendering/adaptiveGraphics';
import { readRegisteredNpcAnimationCount } from '../rendering/npcAnimationRegistry';
import { readBrowserGraphicsHints, selectGraphicsProfile } from '../rendering/graphicsQuality';
import { recordPerformanceBenchmarkSample } from './performanceBenchmark';
import { logDiagnostic } from './gameDiagnostics';

export interface PerformanceSnapshot {
  fps: number;
  frameMs: number;
  frameP50Ms: number;
  frameP95Ms: number;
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
  maxAnisotropy: number;
  maxTextureSize: number;
  animatedNpcs: number;
  webglVersion: string;
  webglVendor: string;
  webglRenderer: string;
  gpuTimerQueryAvailable: boolean;
}

const EMPTY: PerformanceSnapshot = {
  fps: 0, frameMs: 0, frameP50Ms: 0, frameP95Ms: 0, frameTimesMs: [], drawCalls: 0, triangles: 0,
  geometries: 0, textures: 0, controllerMs: 0,
  graphicsTier: 'balanced', adaptiveTier: 'balanced', worldLodScale: 1,
  pixelRatio: 1, targetPixelRatio: 1, maxAnisotropy: 1, maxTextureSize: 0, animatedNpcs: 0,
  webglVersion: '—', webglVendor: '—', webglRenderer: '—', gpuTimerQueryAvailable: false,
};
let latestSnapshot: PerformanceSnapshot = EMPTY;

/** Read by the DOM overlay on a timer, never by setting React state in useFrame. */
export function readLatestPerformanceSnapshot(): PerformanceSnapshot {
  return latestSnapshot;
}

/**
 * Samples the previous completed render. info.autoReset is disabled while this
 * probe is mounted so the next useFrame can read it, then counters are reset.
 * This component only writes plain module data; it never schedules React state.
 */
export function PerformanceProbe() {
  const { gl } = useThree();
  const graphicsProfile = useMemo(() => selectGraphicsProfile({
    ...readBrowserGraphicsHints(),
    maxTextureSize: gl.capabilities.maxTextureSize,
    maxAnisotropy: gl.capabilities.getMaxAnisotropy(),
  }), [gl]);
  const elapsed = useRef(0);
  const frameCount = useRef(0);
  const callsTotal = useRef(0);
  const trianglesTotal = useRef(0);
  const frameTimes = useRef<number[]>([]);
  const lastSlowFrameLogAt = useRef(0);
  const lastDprMismatchLogAt = useRef(0);

  useEffect(() => {
    const previousAutoReset = gl.info.autoReset;
    gl.info.autoReset = false;
    return () => { gl.info.autoReset = previousAutoReset; };
  }, [gl]);

  useFrame((_, delta) => {
    const safeDelta = Math.max(0, Math.min(delta, 0.25));
    elapsed.current += safeDelta;
    frameCount.current += 1;
    frameTimes.current.push(safeDelta * 1000);
    callsTotal.current += gl.info.render.calls;
    trianglesTotal.current += gl.info.render.triangles;
    gl.info.reset();

    if (elapsed.current < 0.5) return;
    const duration = elapsed.current;
    const frames = Math.max(1, frameCount.current);
    const fps = frames / Math.max(0.001, duration);
    const sortedFrameTimes = frameTimes.current.slice().sort((a, b) => a - b);
    const percentile = (fraction: number) => sortedFrameTimes.length
      ? sortedFrameTimes[Math.min(sortedFrameTimes.length - 1, Math.max(0, Math.ceil(fraction * sortedFrameTimes.length) - 1))]
      : 0;
    const context = gl.getContext();
    const debugInfo = context.getExtension('WEBGL_debug_renderer_info') as { UNMASKED_VENDOR_WEBGL: number; UNMASKED_RENDERER_WEBGL: number } | null;
    const webglVersion = String(context.getParameter(context.VERSION) ?? 'unknown');
    const webglVendor = String(debugInfo ? context.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) : context.getParameter(context.VENDOR) ?? 'unknown');
    const webglRenderer = String(debugInfo ? context.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : context.getParameter(context.RENDERER) ?? 'unknown');
    const gpuTimerQueryAvailable = Boolean(context.getExtension('EXT_disjoint_timer_query_webgl2') || context.getExtension('EXT_disjoint_timer_query'));
    const adaptiveState = readAdaptiveGraphicsState();
    const actualPixelRatio = gl.getPixelRatio();
    latestSnapshot = {
      fps,
      frameMs: 1000 / fps,
      frameP50Ms: percentile(0.5),
      frameP95Ms: percentile(0.95),
      frameTimesMs: frameTimes.current.slice(),
      drawCalls: callsTotal.current / frames,
      triangles: trianglesTotal.current / frames,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      controllerMs: readPhysicsControllerCost(),
      graphicsTier: graphicsProfile.tier,
      adaptiveTier: adaptiveState.adaptiveTier,
      worldLodScale: adaptiveState.worldLodScale,
      pixelRatio: actualPixelRatio,
      targetPixelRatio: adaptiveState.pixelRatio,
      maxAnisotropy: gl.capabilities.getMaxAnisotropy(),
      maxTextureSize: gl.capabilities.maxTextureSize,
      animatedNpcs: readRegisteredNpcAnimationCount(),
      webglVersion,
      webglVendor,
      webglRenderer,
      gpuTimerQueryAvailable,
    };
    const now = performance.now();
    if (Math.abs(latestSnapshot.pixelRatio - latestSnapshot.targetPixelRatio) > 0.02 && now - lastDprMismatchLogAt.current > 5000) {
      lastDprMismatchLogAt.current = now;
      logDiagnostic('warn', 'performance', 'graphics.dpr_mismatch', 'Le DPR réel du renderer diffère du DPR demandé par le gouverneur adaptatif.', {
        actualPixelRatio: latestSnapshot.pixelRatio, targetPixelRatio: latestSnapshot.targetPixelRatio,
        graphicsTier: latestSnapshot.graphicsTier, adaptiveTier: latestSnapshot.adaptiveTier,
      });
    }
    if ((latestSnapshot.fps < 30 || latestSnapshot.frameP95Ms > 40) && now - lastSlowFrameLogAt.current > 15000) {
      lastSlowFrameLogAt.current = now;
      logDiagnostic('warn', 'performance', 'render.frame_budget_exceeded', 'Le rendu dépasse le budget de frame ciblé.', {
        zone: typeof document !== 'undefined' ? document.querySelector('[data-world-zone]')?.getAttribute('data-world-zone') ?? null : null,
        fps: Math.round(latestSnapshot.fps),
        frameP50Ms: Number(latestSnapshot.frameP50Ms.toFixed(1)),
        frameP95Ms: Number(latestSnapshot.frameP95Ms.toFixed(1)),
        drawCalls: Math.round(latestSnapshot.drawCalls),
        triangles: Math.round(latestSnapshot.triangles),
        geometries: latestSnapshot.geometries,
        textures: latestSnapshot.textures,
        animatedNpcs: latestSnapshot.animatedNpcs,
        graphicsTier: latestSnapshot.graphicsTier,
        adaptiveTier: latestSnapshot.adaptiveTier,
        worldLodScale: latestSnapshot.worldLodScale,
        pixelRatio: latestSnapshot.pixelRatio,
      });
    }
    recordPerformanceBenchmarkSample({
      fps: latestSnapshot.fps,
      frameMs: latestSnapshot.frameMs,
      frameTimesMs: latestSnapshot.frameTimesMs,
      drawCalls: latestSnapshot.drawCalls,
      triangles: latestSnapshot.triangles,
      geometries: latestSnapshot.geometries,
      textures: latestSnapshot.textures,
      controllerMs: latestSnapshot.controllerMs,
      graphicsTier: latestSnapshot.graphicsTier,
      adaptiveTier: latestSnapshot.adaptiveTier,
      worldLodScale: latestSnapshot.worldLodScale,
      pixelRatio: latestSnapshot.pixelRatio,
      targetPixelRatio: latestSnapshot.targetPixelRatio,
      animatedNpcs: latestSnapshot.animatedNpcs,
    });
    elapsed.current = 0;
    frameCount.current = 0;
    callsTotal.current = 0;
    trianglesTotal.current = 0;
    frameTimes.current = [];
  });

  return null;
}
