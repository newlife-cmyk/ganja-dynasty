import { logDiagnostic, logException } from '../diagnostics/gameDiagnostics';

let playableWorldPreloadPromise: Promise<void> | null = null;
let modulesReady = false;
let modulesSettled = false;
let destinationModulesReady = false;

export function areWorldModulesPreloaded(): boolean {
  return modulesReady;
}

export function hasWorldModulePreloadSettled(): boolean {
  return modulesSettled;
}

export function isDestinationWorldPreloaded(): boolean {
  return destinationModulesReady;
}

/**
 * Preload every scene module that belongs to the current playable session.
 * The start screen remains visible until Serre 7 AND Basse-Rive are available;
 * no scene transition should be the first time a large world chunk is fetched.
 */
export function preloadPlayableWorldModules(): Promise<void> {
  if (playableWorldPreloadPromise) return playableWorldPreloadPromise;

  const startedAt = performance.now();
  const imports = [
    import('../../world/Greenhouse'),
    import('../../world/GreenDistrict'),
    import('../../entities/player/Player'),
    import('../../entities/npcs/Botanist'),
    import('../../entities/npcs/Scavenger'),
    import('../camera/FollowCamera'),
  ];

  logDiagnostic('info', 'runtime', 'modules.session_preload.started', 'Préchargement de tous les modules des zones jouables.');
  playableWorldPreloadPromise = Promise.all(imports).then(() => {
    modulesReady = true;
    destinationModulesReady = true;
    logDiagnostic('info', 'runtime', 'modules.session_preload.completed', 'Tous les modules des zones jouables sont en cache.', {
      moduleCount: imports.length,
      durationMs: Number((performance.now() - startedAt).toFixed(1)),
    });
  }).catch(error => {
    modulesReady = false;
    destinationModulesReady = false;
    logException(error, 'runtime', 'modules.session_preload.failed');
  }).finally(() => {
    modulesSettled = true;
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('gd:world-modules-ready'));
  });

  return playableWorldPreloadPromise;
}

/** Backward-compatible aliases. Both now wait for the full playable session. */
export function preloadCriticalWorldModules(): Promise<void> {
  return preloadPlayableWorldModules();
}

export function preloadDestinationWorldModules(): Promise<void> {
  return preloadPlayableWorldModules();
}

/** Legacy scheduling hook; destination chunks are no longer deferred after play starts. */
export function scheduleDestinationWorldPreload(): void {
  void preloadPlayableWorldModules();
}
