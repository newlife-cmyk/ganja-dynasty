import { getBudBlinkAmount } from './budFace';

export interface BudFacePose {
  gazeX: number;
  gazeY: number;
  blink: number;
  browLift: number;
  mouthOpen: number;
  headTilt: number;
}

/** Small, restrained facial motion that preserves Bud's relaxed reference expression. */
export function getBudFacePose(timeSeconds: number, motion: number): BudFacePose {
  if (!Number.isFinite(timeSeconds)) {
    return { gazeX: 0, gazeY: 0, blink: 0, browLift: 0, mouthOpen: 0.12, headTilt: 0 };
  }
  const t = Math.max(0, timeSeconds);
  const movement = Number.isFinite(motion) ? Math.min(1, Math.max(0, motion)) : 0;
  const blink = getBudBlinkAmount(t);
  // Two low-amplitude oscillations imitate slow eye settling and occasional saccades.
  const gazeX = Math.sin(t * 0.47 + 0.8) * 0.012 + Math.sin(t * 1.71) * 0.0025;
  const gazeY = Math.sin(t * 0.31 + 1.4) * 0.006 - movement * 0.002;
  const browLift = Math.sin(t * 0.62 + 0.3) * 0.003 + movement * 0.002;
  const mouthOpen = Math.min(0.32, 0.12 + movement * 0.13 + (Math.sin(t * 1.35) + 1) * 0.035);
  const headTilt = Math.sin(t * 0.53 + 0.5) * 0.012 + movement * 0.009;
  return { gazeX, gazeY, blink, browLift, mouthOpen, headTilt };
}
