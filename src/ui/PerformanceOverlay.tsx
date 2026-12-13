import { useCallback, useEffect, useState } from 'react';
import type { ZoneId } from '../core/types';
import { readLatestPerformanceSnapshot, type PerformanceSnapshot } from '../systems/diagnostics/PerformanceProbe';
import { beginPerformanceBenchmark, finishPerformanceBenchmark, readPerformanceBenchmarkStatus } from '../systems/diagnostics/performanceBenchmark';

const EMPTY: PerformanceSnapshot = {
  fps: 0, frameMs: 0, frameP50Ms: 0, frameP95Ms: 0, frameTimesMs: [], drawCalls: 0, triangles: 0,
  geometries: 0, textures: 0, controllerMs: 0,
  graphicsTier: 'balanced', adaptiveTier: 'balanced', worldLodScale: 1,
  pixelRatio: 1, targetPixelRatio: 1, maxAnisotropy: 1, maxTextureSize: 0, animatedNpcs: 0,
  webglVersion: '—', webglVendor: '—', webglRenderer: '—', gpuTimerQueryAvailable: false,
};
const format = (value: number, digits = 0) => Number.isFinite(value) ? value.toFixed(digits) : '—';

export function PerformanceOverlay({ enabled, zone }: { enabled: boolean; zone: ZoneId }) {
  const [metrics, setMetrics] = useState<PerformanceSnapshot>(EMPTY);
  const [capture, setCapture] = useState(readPerformanceBenchmarkStatus());
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => {
      setMetrics(readLatestPerformanceSnapshot());
      setCapture(readPerformanceBenchmarkStatus());
    }, 500);
    return () => window.clearInterval(timer);
  }, [enabled]);
  const startCapture = useCallback(() => {
    const snapshot = readLatestPerformanceSnapshot();
    const webgl = {
      version: snapshot.webglVersion,
      vendor: snapshot.webglVendor,
      renderer: snapshot.webglRenderer,
      gpuTimerQueryAvailable: snapshot.gpuTimerQueryAvailable,
    };
    const nav = window.navigator as Navigator & { deviceMemory?: number };
    const started = beginPerformanceBenchmark({
      scene: zone === 'serre7' ? 'Serre 7' : 'Basse-Rive / monde régional',
      userAgent: nav.userAgent,
      platform: nav.platform,
      language: nav.language,
      hardwareConcurrency: Number.isFinite(nav.hardwareConcurrency) ? nav.hardwareConcurrency : null,
      deviceMemoryGb: Number.isFinite(nav.deviceMemory) ? nav.deviceMemory ?? null : null,
      viewport: { width: window.innerWidth, height: window.innerHeight, devicePixelRatio: window.devicePixelRatio || 1 },
      screen: { width: window.screen.width, height: window.screen.height },
      webgl,
    });
    if (started) setCapture(readPerformanceBenchmarkStatus());
  }, [zone]);
  const stopCapture = useCallback(() => {
    const result = finishPerformanceBenchmark();
    setCapture(readPerformanceBenchmarkStatus());
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const date = result.startedAt.replace(/[:.]/g, '-');
    anchor.href = url;
    anchor.download = `ganja-dynasty-benchmark-${zone}-${date}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [zone]);
  if (!enabled) return null;
  return (
    <aside className="performance-overlay" aria-label="Diagnostic de performance">
      <header><b>DIAGNOSTIC MOTEUR</b><span>F3 · FERMER</span></header>
      <div><span>Profil / DPR</span><strong>{metrics.graphicsTier.toUpperCase()} → AUTO {metrics.adaptiveTier.toUpperCase()} · {format(metrics.pixelRatio, 2)} réel / {format(metrics.targetPixelRatio, 2)} cible</strong></div>
      <div><span>LOD monde / portée</span><strong>{format(metrics.worldLodScale * 100)} %</strong></div>
      <div><span>Limites GPU</span><strong>ANISO {format(metrics.maxAnisotropy)} · TEX {format(metrics.maxTextureSize)} px</strong></div>
      <div><span>FPS</span><strong>{metrics.fps ? format(metrics.fps) : '—'}</strong></div>
      <div><span>Intervalle image moyen / p95</span><strong>{metrics.frameMs ? `${format(metrics.frameMs, 1)} / ${format(metrics.frameP95Ms, 1)} ms` : '—'}</strong></div>
      <div><span>Draw calls moy.</span><strong>{format(metrics.drawCalls, 1)}</strong></div>
      <div><span>Triangles moy.</span><strong>{format(metrics.triangles)}</strong></div>
      <div><span>Géométries GPU</span><strong>{format(metrics.geometries)}</strong></div>
      <div><span>Textures GPU</span><strong>{format(metrics.textures)}</strong></div>
      <div><span>WebGL / timer GPU</span><strong>{metrics.webglVersion.includes('WebGL') ? metrics.webglVersion : '—'} · {metrics.gpuTimerQueryAvailable ? 'extension disponible' : 'non mesuré'}</strong></div>
      <div><span>PNJ animés / ordonnanceur</span><strong>{format(metrics.animatedNpcs)}</strong></div>
      <div><span>Contrôleur CPU / pas</span><strong>{format(metrics.controllerMs, 3)} ms</strong></div>
      <div className="performance-benchmark-actions">
        {capture.active
          ? <button type="button" onClick={stopCapture}>ARRÊTER ET TÉLÉCHARGER · {capture.sampleCount} ÉCHANTILLONS</button>
          : <button type="button" onClick={startCapture}>DÉMARRER UNE CAPTURE · {zone === 'serre7' ? 'SERRE 7' : 'BASSE-RIVE'}</button>}
      </div>
      {capture.active && <small className="performance-benchmark-status">Capture active · {format(capture.elapsedMs / 1000, 1)} s · {capture.sampleCount} blocs{capture.truncated ? " · LIMITE ATTEINTE" : ""}</small>}
      <small>Une capture par scène · parcours identique et caméra comparable. JSON : frames p50/p95, draw calls, triangles, mémoire, DPR et tier. Le GPU n’est pas chronométré.</small>
    </aside>
  );
}
