import { logDiagnostic } from '../diagnostics/gameDiagnostics';

/**
 * Small browser-facing assets that are not loaded through Drei/Three.
 * Keep decoded images alive in this module so the first HUD render does not
 * have to fetch/decode the brand mark again.
 */
export const GAME_DOM_IMAGE_ASSETS = ['/brand/ganja-dynasty-mark.svg'] as const;
const decodedImages = new Map<string, HTMLImageElement>();

export interface DomAssetPreloadResult {
  loadedImages: number;
  failedUrls: string[];
  fontsReady: boolean;
  durationMs: number;
}

let domPreloadPromise: Promise<DomAssetPreloadResult> | null = null;

function loadAndDecodeImage(url: string): Promise<void> {
  if (decodedImages.has(url)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'sync';
    image.onload = () => {
      void image.decode().then(() => {
        decodedImages.set(url, image);
        resolve();
      }).catch(reject);
    };
    image.onerror = () => reject(new Error(`Unable to preload image: ${url}`));
    image.src = url;
  });
}

/** Preload the non-Three local UI assets and wait for CSS fonts (with fallback). */
export function preloadCurrentDomAssets(): Promise<DomAssetPreloadResult> {
  if (domPreloadPromise) return domPreloadPromise;
  const startedAt = performance.now();

  domPreloadPromise = (async () => {
    const failures: string[] = [];
    const imageResults = await Promise.allSettled(GAME_DOM_IMAGE_ASSETS.map(loadAndDecodeImage));
    imageResults.forEach((result, index) => {
      if (result.status === 'rejected') failures.push(GAME_DOM_IMAGE_ASSETS[index]);
    });

    let fontsReady = true;
    if (typeof document !== 'undefined' && document.fonts) {
      let timeoutId: number | undefined;
      try {
        // document.fonts.ready alone does not necessarily request fonts when the
        // React tree has not mounted yet. Explicit load() calls request the two
        // families/weights used by the loading screen and HUD before gameplay.
        const fontLoads = Promise.all([
          document.fonts.load('400 14px Manrope'),
          document.fonts.load('700 13px Manrope'),
          document.fonts.load('400 10px "DM Mono"'),
          document.fonts.load('500 10px "DM Mono"'),
        ]).then(fontFaces => fontFaces.every(fonts => fonts.length > 0));
        const completed = await Promise.race([
          Promise.all([document.fonts.ready, fontLoads]).then(([, facesLoaded]) => facesLoaded),
          new Promise<boolean>(resolve => { timeoutId = window.setTimeout(() => resolve(false), 8_000); }),
        ]);
        fontsReady = completed && document.fonts.status === 'loaded';
      } catch {
        fontsReady = false;
      } finally {
        if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      }
    }

    const result = {
      loadedImages: imageResults.filter(item => item.status === 'fulfilled').length,
      failedUrls: failures,
      fontsReady,
      durationMs: Number((performance.now() - startedAt).toFixed(1)),
    };
    logDiagnostic(failures.length === 0 && fontsReady ? 'info' : 'warn', 'assets', 'preload.dom.completed',
      'Préchargement des éléments d’interface et des polices terminé (les polices utilisent un fallback si nécessaire).', result);
    return result;
  })();

  return domPreloadPromise;
}
