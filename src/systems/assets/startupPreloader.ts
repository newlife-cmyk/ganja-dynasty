import { logDiagnostic } from '../diagnostics/gameDiagnostics';
import { preloadAllSessionAssets, type SessionAssetPreloadResult } from './preloadGameAssets';
import { areWorldModulesPreloaded, preloadPlayableWorldModules } from './preloadWorldModules';
import { preloadCurrentDomAssets, type DomAssetPreloadResult } from './preloadDomAssets';

export type GameStartupStatus = 'idle' | 'loading' | 'ready' | 'ready-degraded';

export interface GameStartupState {
  status: GameStartupStatus;
  modulesReady: boolean;
  assetsReady: boolean;
  domAssetsReady: boolean;
  assets: SessionAssetPreloadResult | null;
  domAssets: DomAssetPreloadResult | null;
  startedAt: number | null;
  settledAt: number | null;
}

const initialState: GameStartupState = {
  status: 'idle',
  modulesReady: false,
  assetsReady: false,
  domAssetsReady: false,
  assets: null,
  domAssets: null,
  startedAt: null,
  settledAt: null,
};

let state = initialState;
let startupPromise: Promise<GameStartupState> | null = null;
const listeners = new Set<(next: GameStartupState) => void>();

function publish(next: GameStartupState): void {
  state = next;
  for (const listener of listeners) listener(state);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gd:game-session-preload-state', { detail: state }));
  }
}

export function getGameStartupState(): GameStartupState {
  return state;
}

export function subscribeGameStartup(listener: (next: GameStartupState) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Start all code and local asset preloads concurrently before mounting gameplay. */
export function preloadGameSession(): Promise<GameStartupState> {
  if (startupPromise) return startupPromise;

  const startedAt = performance.now();
  publish({ ...initialState, status: 'loading', startedAt });
  logDiagnostic('info', 'runtime', 'game.session_preload.started', 'Le jeu attend le préchargement complet avant de monter la scène interactive.');

  startupPromise = Promise.all([
    preloadPlayableWorldModules(),
    preloadAllSessionAssets(),
    preloadCurrentDomAssets(),
  ]).then(([_, assets, domAssets]) => {
    const modulesReady = areWorldModulesPreloaded();
    const assetsReady = !assets.timedOut && assets.failedUrls.length === 0;
    const domAssetsReady = domAssets.failedUrls.length === 0 && domAssets.fontsReady;
    const next: GameStartupState = {
      status: modulesReady && assetsReady && domAssetsReady ? 'ready' : 'ready-degraded',
      modulesReady,
      assetsReady,
      domAssetsReady,
      assets,
      domAssets,
      startedAt,
      settledAt: performance.now(),
    };
    publish(next);
    logDiagnostic(next.status === 'ready' ? 'info' : 'warn', 'runtime', 'game.session_preload.completed',
      next.status === 'ready'
        ? 'Les modules et assets de toutes les zones jouables sont préchargés; initialisation du renderer.'
        : 'Le jeu peut démarrer en mode dégradé; les ressources en erreur utilisent leurs fallbacks.', {
          modulesReady, assetsReady, domAssetsReady, status: next.status,
          durationMs: Number((performance.now() - startedAt).toFixed(1)),
        });
    return next;
  }).catch(error => {
    const next: GameStartupState = {
      status: 'ready-degraded',
      modulesReady: false,
      assetsReady: false,
      domAssetsReady: false,
      assets: null,
      domAssets: null,
      startedAt,
      settledAt: performance.now(),
    };
    publish(next);
    logDiagnostic('error', 'runtime', 'game.session_preload.failed', 'Le préchargement a échoué; le démarrage de secours reste disponible.', {
      message: error instanceof Error ? error.message : String(error),
    });
    return next;
  });

  return startupPromise;
}
