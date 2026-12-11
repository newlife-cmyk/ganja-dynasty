import { useEffect, useMemo, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { getGameStartupState, subscribeGameStartup } from '../systems/assets/startupPreloader';

type Props = { mode: 'assets' | 'renderer'; onContinueDegraded?: () => void };

type AssetProgress = { loaded: number; total: number; item?: string; complete?: boolean };

/**
 * Full-screen boot gate. Mode "assets" is shown before Canvas is created;
 * mode "renderer" covers the first real frames while shaders and GPU resources
 * are warmed. The player never controls a partially loaded world.
 */
export function AssetLoadingScreen({ mode, onContinueDegraded }: Props) {
  const loader = useProgress();
  const [startup, setStartup] = useState(() => getGameStartupState());
  const [assetProgress, setAssetProgress] = useState<AssetProgress>({ loaded: 0, total: 0 });

  useEffect(() => subscribeGameStartup(setStartup), []);

  useEffect(() => {
    const onProgress = (event: Event) => {
      const detail = (event as CustomEvent<AssetProgress>).detail;
      if (detail && typeof detail.loaded === 'number' && typeof detail.total === 'number') {
        setAssetProgress(detail);
      }
    };
    window.addEventListener('gd:session-assets-progress', onProgress);
    return () => window.removeEventListener('gd:session-assets-progress', onProgress);
  }, []);


  const percent = useMemo(() => {
    if (mode === 'renderer') return 100;
    if (assetProgress.total > 0) {
      const assetPercent = Math.min(100, assetProgress.loaded / assetProgress.total * 100);
      // Code chunks are a separate part of the boot budget.
      return Math.round(assetPercent * 0.75 + (startup.modulesReady ? 15 : 0) + (startup.domAssetsReady ? 10 : 0));
    }
    if (loader.total > 0) return Math.round(Math.min(100, loader.progress));
    return startup.status === 'ready' || startup.status === 'ready-degraded' ? 100 : 3;
  }, [assetProgress.loaded, assetProgress.total, loader.progress, loader.total, mode, startup.modulesReady, startup.domAssetsReady, startup.status]);

  // The renderer overlay is removed only by GameRuntime after its first real
  // frames have completed; a timer must never uncover a still-warming scene.
  const visible = true; // The parent gate unmounts this screen only at the correct readiness boundary.
  if (!visible) return null;

  const loadingAsset = assetProgress.item?.split('/').pop() || loader.item.split('/').pop();
  const degraded = startup.status === 'ready-degraded';

  return <div className="game-loading-screen" role="status" aria-live="polite" data-loading-mode={mode}>
    <div className="game-loading-card">
      <div className="game-loading-kicker">GANJA DYNASTY · {mode === 'assets' ? 'PRÉCHARGEMENT DU MONDE' : 'INITIALISATION GRAPHIQUE'}</div>
      <strong>{mode === 'renderer'
        ? 'Préparation du rendu 3D'
        : degraded ? 'Préparation avec ressources de secours' : 'Préparation du monde vivant'}</strong>
      <span>{mode === 'renderer'
        ? 'Les zones et leurs ressources sont en cache. Compilation des shaders et échauffement des premières images…'
        : assetProgress.total > 0 && assetProgress.loaded < assetProgress.total
          ? `Mise en mémoire tampon ${assetProgress.loaded}/${assetProgress.total} · ${loadingAsset || 'ressources du monde'}`
          : startup.status === 'ready-degraded'
            ? `Certaines ressources n’ont pas été confirmées (${startup.assets?.failedUrls.length ?? 0} échec(s)). Le monde reste verrouillé tant que tu ne choisis pas de continuer avec les solutions de secours.`
            : startup.status === 'loading'
              ? 'Préchargement des serres, villages, habitants, modèles, matériaux et interface…'
              : 'Vérification des ressources et préparation de la scène…'}</span>
      <div className="game-loading-track"><i style={{ width: `${percent}%` }} /></div>
      <small>{percent}% · {mode === 'renderer'
        ? 'Modules et assets chargés · initialisation du renderer'
        : startup.status === 'ready-degraded' ? 'Préchargement incomplet · démarrage bloqué par défaut' : 'Cache prêt · échauffement des shaders avant les commandes'}</small>
      {mode === 'assets' && startup.status === 'ready-degraded' && <div className="game-loading-actions">
        <button type="button" className="game-loading-continue" onClick={onContinueDegraded}>CONTINUER AVEC LES SOLUTIONS DE SECOURS</button>
        <button type="button" className="game-loading-retry" onClick={() => window.location.reload()}>RECHARGER POUR RÉESSAYER</button>
      </div>}
    </div>
  </div>;
}
