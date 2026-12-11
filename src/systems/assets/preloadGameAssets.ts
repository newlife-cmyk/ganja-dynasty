import { useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { logDiagnostic, logException } from '../diagnostics/gameDiagnostics';
import { GAME_TEXTURE_ASSETS, REGIONAL_TEXTURE_GROUPS } from './worldAssetManifest';
export { GAME_TEXTURE_ASSETS } from './worldAssetManifest';

/**
 * The session manifest contains every external 3D asset used by the currently
 * playable zones. Groups must match the exact useTexture([...urls]) calls in
 * the renderers, otherwise Drei's suspend-react cache keys would differ.
 */
export const GAME_MODEL_ASSETS = ['/models/hemp-village-cottage.glb'] as const;
export const GAME_SESSION_ASSET_COUNT = REGIONAL_TEXTURE_GROUPS.length + GAME_MODEL_ASSETS.length;

export interface SessionAssetPreloadResult {
  requestedGroups: number;
  loadedItems: number;
  totalItems: number;
  failedUrls: string[];
  timedOut: boolean;
  durationMs: number;
}

let preloadPromise: Promise<SessionAssetPreloadResult> | null = null;
let preloadSettled = false;
let preloadSucceeded = false;

export function hasSessionAssetsPreloadSettled(): boolean {
  return preloadSettled;
}

export function areSessionAssetsPreloaded(): boolean {
  return preloadSettled && preloadSucceeded;
}

function publishAssetProgress(detail: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('gd:session-assets-progress', { detail }));
}

/**
 * Load the complete current gameplay asset set into Drei's shared cache before
 * the player can enter the world. The DefaultLoadingManager is observed rather
 * than loading duplicate textures/models with separate loader instances.
 * GPU upload still happens with the first real render, then the boot overlay
 * waits for a short render warm-up before exposing gameplay.
 */
export function preloadAllSessionAssets(): Promise<SessionAssetPreloadResult> {
  if (preloadPromise) return preloadPromise;

  const startedAt = performance.now();
  const manager = THREE.DefaultLoadingManager;
  const previousStart = manager.onStart;
  const previousProgress = manager.onProgress;
  const previousLoad = manager.onLoad;
  const previousError = manager.onError;
  const failedUrls: string[] = [];
  let startedItems = 0;
  let loadedItems = 0;
  let totalItems = 0;
  let started = false;
  let settled = false;
  let timeoutId: number | undefined;
  let settleTimer: number | undefined;

  logDiagnostic('info', 'assets', 'preload.session.started', 'Préchargement complet des assets du jeu avant ouverture du monde.', {
    textureGroups: REGIONAL_TEXTURE_GROUPS.length,
    textures: GAME_TEXTURE_ASSETS.length,
    models: GAME_MODEL_ASSETS.length,
    requestedGroups: GAME_SESSION_ASSET_COUNT,
  });

  preloadPromise = new Promise(resolve => {
    const restoreManagerCallbacks = () => {
      manager.onStart = previousStart;
      manager.onProgress = previousProgress;
      manager.onLoad = previousLoad;
      manager.onError = previousError;
    };

    const finish = (timedOut: boolean) => {
      if (settled) return;
      settled = true;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      if (settleTimer !== undefined) window.clearTimeout(settleTimer);
      restoreManagerCallbacks();

      const result: SessionAssetPreloadResult = {
        requestedGroups: GAME_SESSION_ASSET_COUNT,
        loadedItems,
        totalItems,
        failedUrls: [...new Set(failedUrls)].slice(0, 40),
        timedOut,
        durationMs: Number((performance.now() - startedAt).toFixed(1)),
      };
      preloadSettled = true;
      preloadSucceeded = !timedOut && result.failedUrls.length === 0;
      publishAssetProgress({ ...result, loaded: loadedItems, total: totalItems, complete: true, success: preloadSucceeded });
      logDiagnostic(preloadSucceeded ? 'info' : 'warn', 'assets', 'preload.session.completed', preloadSucceeded
        ? 'Tous les assets du contenu jouable sont prêts en cache.'
        : 'Le préchargement est terminé en mode dégradé; certaines ressources seront reprises avec leur fallback.', result);
      resolve(result);
    };

    const settleWhenQuiet = () => {
      if (settleTimer !== undefined) window.clearTimeout(settleTimer);
      // LoadingManager may trigger onLoad more than once when a loader starts a
      // dependent image after the parent file. A short quiet window absorbs it.
      settleTimer = window.setTimeout(() => finish(false), 80);
    };

    manager.onStart = (url, itemsLoaded, itemsTotal) => {
      previousStart?.(url, itemsLoaded, itemsTotal);
      started = true;
      startedItems += 1;
      loadedItems = Math.max(loadedItems, itemsLoaded);
      totalItems = Math.max(totalItems, itemsTotal);
      publishAssetProgress({ loaded: loadedItems, total: totalItems, item: url, phase: 'assets' });
    };
    manager.onProgress = (url, itemsLoaded, itemsTotal) => {
      previousProgress?.(url, itemsLoaded, itemsTotal);
      started = true;
      loadedItems = itemsLoaded;
      totalItems = itemsTotal;
      publishAssetProgress({ loaded: loadedItems, total: totalItems, item: url, phase: 'assets' });
    };
    manager.onLoad = () => {
      previousLoad?.();
      if (started) settleWhenQuiet();
    };
    manager.onError = url => {
      previousError?.(url);
      failedUrls.push(url);
      logDiagnostic('error', 'assets', 'preload.session.asset_failed', 'Un asset du manifeste de démarrage n’a pas pu être chargé.', { url });
    };

    try {
      for (const group of REGIONAL_TEXTURE_GROUPS) {
        try {
          useTexture.preload([...group]);
        } catch (error) {
          failedUrls.push(...group);
          logException(error, 'assets', 'preload.textures.failed', { textures: group });
        }
      }

      for (const model of GAME_MODEL_ASSETS) {
        try {
          useGLTF.preload(model);
        } catch (error) {
          failedUrls.push(model);
          logException(error, 'assets', 'preload.model.failed', { model });
        }
      }

      // Every item was already cached (e.g. after navigating back to the menu).
      // In that case LoadingManager emits no onStart/onLoad pair.
      window.setTimeout(() => {
        if (!started) finish(false);
      }, 0);
      timeoutId = window.setTimeout(() => {
        logDiagnostic('warn', 'assets', 'preload.session.timeout', 'Le préchargement complet dépasse 45 secondes; le jeu démarre avec les fallbacks disponibles.', {
          loadedItems, totalItems, startedItems,
        });
        finish(true);
      }, 45_000);
    } catch (error) {
      logException(error, 'assets', 'preload.session.failed');
      failedUrls.push('session-preload');
      finish(false);
    }
  });

  return preloadPromise;
}

/** Backward-compatible alias for diagnostics and older tooling. */
export function preloadCriticalGameAssets(): void {
  void preloadAllSessionAssets();
}

/** Legacy scheduling hook now starts the complete session preload immediately. */
export function scheduleRegionalAssetPreload(): void {
  void preloadAllSessionAssets();
}
