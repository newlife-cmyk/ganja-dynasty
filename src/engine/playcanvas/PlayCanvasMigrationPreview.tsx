import { useEffect, useRef, useState } from 'react';
import type { PlayCanvasWorldHandle, RendererStatus, RenderQuality } from './PlayCanvasWorldRuntime';
import './playcanvas-preview.css';
import { GAME_VERSION } from '../../version';

const INITIAL_STATUS: RendererStatus = {
  phase: 'starting',
  message: 'Préparation du nouveau moteur graphique…',
};

export function PlayCanvasMigrationPreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runtimeRef = useRef<PlayCanvasWorldHandle | null>(null);
  const [status, setStatus] = useState<RendererStatus>(INITIAL_STATUS);
  const [quality, setQuality] = useState<RenderQuality>('balanced');
  const [showInfo, setShowInfo] = useState(true);

  useEffect(() => {
    let mounted = true;
    let runtime: PlayCanvasWorldHandle | null = null;
    const canvas = canvasRef.current;
    if (!canvas) return;

    void import('./PlayCanvasWorldRuntime').then(({ createPlayCanvasWorld }) => {
      if (!mounted) return undefined;
      return createPlayCanvasWorld(canvas, (next) => {
        if (mounted) {
          setStatus(next);
          if (next.quality) setQuality(next.quality);
        }
      });
    }).then((handle) => {
      if (!handle) return;
      if (!mounted) {
        handle.destroy();
        return;
      }
      runtime = handle;
      runtimeRef.current = handle;
    }).catch((error: unknown) => {
      if (!mounted) return;
      const message = error instanceof Error ? error.message : String(error);
      setStatus({ phase: 'error', message: `Échec du nouveau renderer : ${message}` });
    });

    return () => {
      mounted = false;
      runtime?.destroy();
      runtimeRef.current = null;
    };
    // The engine runtime is created once. Quality is applied through the ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeQuality = (next: RenderQuality) => {
    setQuality(next);
    runtimeRef.current?.setQuality(next);
  };

  return (
    <main className="pc-preview">
      <canvas ref={canvasRef} className="pc-preview__canvas" aria-label="Scène 3D régionale PlayCanvas" />
      <header className="pc-preview__topbar">
        <a className="pc-preview__brand" href="/" aria-label="Retour à Ganja Dynasty">
          <span className="pc-preview__sigil">G</span>
          <span><b>GANJA DYNASTY</b><small>ENGINE MIGRATION LAB · BUILD {GAME_VERSION.toUpperCase()}</small></span>
        </a>
        <div className="pc-preview__top-actions">
          <span className={`pc-preview__state pc-preview__state--${status.phase}`} data-runtime-constrained={status.runtimeConstrained ? "true" : "false"} data-render-quality={status.quality ?? "unknown"} data-gpu-renderer={status.gpu ?? "unknown"} data-target-pixel-ratio={status.targetPixelRatio?.toFixed(2) ?? "unknown"}>{status.phase.replace('-', ' ')}</span>
          <button type="button" className="pc-preview__button" onClick={() => setShowInfo(value => !value)}>{showInfo ? 'MASQUER' : 'DIAGNOSTIC'}</button>
          <a className="pc-preview__button" href={window.location.pathname}>ANCIEN MOTEUR</a>
        </div>
      </header>

      <section className="pc-preview__quality" aria-label="Profil de qualité graphique">
        <span>QUALITÉ</span>
        {(['low', 'balanced', 'high'] as const).map(level => (
          <button key={level} type="button" className={quality === level ? 'is-active' : ''} onClick={() => changeQuality(level)}>{level === 'low' ? 'PERFORMANCE' : level === 'balanced' ? 'ÉQUILIBRÉ' : 'ULTRA'}</button>
        ))}
      </section>

      {showInfo && (
        <aside className="pc-preview__panel">
          <div className="pc-preview__panel-eyebrow">NOUVELLE BASE DE RENDU</div>
          <h1>Le monde reprend vie.</h1>
          <p>Nouveau pipeline temps réel : ciel atmosphérique dynamique, éclairage indirect IBL, soleil synchronisé, ombres en cascades, matériaux PBR, anti-aliasing temporel et ambiance rurale.</p>
          <div className="pc-preview__metrics">
            <div><small>FPS</small><b>{status.fps ?? '—'}</b></div>
            <div><small>API</small><b>{status.backend?.toUpperCase() ?? '—'}</b></div>
            <div><small>DPR RÉEL</small><b>{status.pixelRatio?.toFixed(2) ?? '—'}</b></div>
            <div><small>DRAW CALLS</small><b>{status.drawCalls ?? '—'}</b></div>
          </div>
          <div className="pc-preview__detail"><span>GPU</span><b>{status.gpu ?? 'Détection…'}</b></div>
          <div className="pc-preview__detail"><span>DPR CIBLE</span><b>{status.targetPixelRatio?.toFixed(2) ?? '—'}</b></div>
          <div className="pc-preview__detail"><span>PRIMITIFS</span><b>{status.primitiveCount?.toLocaleString('fr-FR') ?? 'non exposé par ce build'}</b></div>
          <div className="pc-preview__detail"><span>FRAME P95</span><b>{status.frameP95Ms !== undefined ? `${status.frameP95Ms.toFixed(1)} ms` : '—'}</b></div>
          <div className="pc-preview__detail"><span>CPU RENDU</span><b>{status.cpuRenderMs !== undefined ? `${status.cpuRenderMs.toFixed(1)} ms` : '—'}</b></div>
          <div className="pc-preview__detail"><span>GPU FRAME</span><b>{status.gpuFrameMs !== undefined ? `${status.gpuFrameMs.toFixed(1)} ms` : 'non mesuré / non supporté'}</b></div>
          <div className="pc-preview__detail"><span>VRAM ESTIMÉE</span><b>{status.gpuMemoryMb !== undefined ? `${status.gpuMemoryMb.toFixed(0)} Mo` : '—'}</b></div>
          <div className="pc-preview__detail"><span>VRAM TEXTURES</span><b>{status.gpuTextureMemoryMb !== undefined ? `${status.gpuTextureMemoryMb.toFixed(0)} Mo` : '—'}</b></div>
          <div className="pc-preview__detail"><span>RENDU</span><b>IBL · AGX · TAA · SSAO</b></div>
          <div className="pc-preview__detail"><span>OMBRES</span><b>SOLAIRE · CASCADES · ON</b></div>
          <div className="pc-preview__detail" data-warmup-frames={status.warmupFrames ?? 0}><span>SHADERS / IMAGES</span><b>{status.warmupFrames !== undefined ? `${status.warmupFrames}/45 images` : "en attente"}</b></div>
          <div className="pc-preview__asset-progress"><div><span>ASSETS GPU</span><b>{status.loadedAssets ?? 0}/{status.totalAssets ?? 31}</b></div><i><em style={{ width: `${Math.min(100, ((status.loadedAssets ?? 0) / Math.max(1, status.totalAssets ?? 31)) * 100)}%` }} /></i></div>
          <div className="pc-preview__message" role="status">{status.message}</div>
          <small className="pc-preview__controls">GLISSER : ORBITER · MOLETTE : ZOOM</small>
        </aside>
      )}

      <footer className="pc-preview__footer">
        <span>PLAYCANVAS 2.24.4</span><span>WEBGPU → WEBGL 2</span><span>DYNAMIC SKY / IBL / PBR / SHADOWS</span>
      </footer>
    </main>
  );
}
