import { useEffect, useMemo, useRef } from 'react';
import { logDiagnostic } from '../diagnostics/gameDiagnostics';
import { useFrame, useThree } from '@react-three/fiber';
import { readBrowserGraphicsHints, selectGraphicsProfile } from './graphicsQuality';
import {
  AdaptiveGraphicsGovernor,
  applyAdaptivePixelRatio,
  publishAdaptiveGraphicsState,
  resetAdaptiveGraphicsState,
  needsAdaptivePixelRatioSync,
} from './adaptiveGraphics';

/** Applies infrequent, hysteresis-controlled quality changes inside the live R3F root. */
export function AdaptiveGraphicsController({ onPixelRatioChange }: { onPixelRatioChange?: (ratio: number) => void }) {
  const { gl, setDpr } = useThree();
  const profile = useMemo(() => selectGraphicsProfile({
    ...readBrowserGraphicsHints(gl.getContext()),
    maxTextureSize: gl.capabilities.maxTextureSize,
    maxAnisotropy: gl.capabilities.getMaxAnisotropy(),
  }), [gl]);
  const governor = useMemo(() => new AdaptiveGraphicsGovernor(profile), [profile]);
  const lastTier = useRef<string>('');
  const lastPixelRatio = useRef(0);

  useEffect(() => {
    const initial = governor.read();
    lastTier.current = initial.adaptiveTier;
    lastPixelRatio.current = initial.pixelRatio;
    publishAdaptiveGraphicsState(initial);
    if (profile.softwareRenderer) gl.shadowMap.enabled = false;
    applyAdaptivePixelRatio(gl, setDpr, initial.pixelRatio);
    onPixelRatioChange?.(initial.pixelRatio);
    return () => resetAdaptiveGraphicsState();
  }, [governor, setDpr, gl, onPixelRatioChange]);

  useFrame((_, delta) => {
    const next = governor.sample(delta);
    const tierChanged = next.adaptiveTier !== lastTier.current;
    const targetChanged = Math.abs(next.pixelRatio - lastPixelRatio.current) >= 0.01;
    // Canvas prop reconciliation can restore its last declarative DPR after a
    // parent update. Reconcile against the actual renderer every frame so the
    // adaptive target cannot silently remain at the original 1.3x value.
    const rendererOutOfSync = needsAdaptivePixelRatioSync(gl.getPixelRatio(), next.pixelRatio);
    if (!tierChanged && !targetChanged && !rendererOutOfSync) return;

    lastTier.current = next.adaptiveTier;
    lastPixelRatio.current = next.pixelRatio;
    if (tierChanged || targetChanged) publishAdaptiveGraphicsState(next);
    if (targetChanged || rendererOutOfSync) {
      applyAdaptivePixelRatio(gl, setDpr, next.pixelRatio);
      onPixelRatioChange?.(next.pixelRatio);
      const actualAfterApply = gl.getPixelRatio();
      if (needsAdaptivePixelRatioSync(actualAfterApply, next.pixelRatio)) {
        logDiagnostic('warn', 'performance', 'graphics.dpr_sync_pending', 'Le renderer n’a pas encore confirmé le ratio adaptatif demandé.', {
          expectedPixelRatio: next.pixelRatio, actualPixelRatio: actualAfterApply, adaptiveTier: next.adaptiveTier,
        });
      }
    }
  });

  return null;
}
