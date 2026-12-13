/** Shared, metre-based rig envelope for Bud's lower body. */
export const BUD_LEG_RIG = {
  hipSpacing: 0.115,
  upperLength: 0.11,
  lowerLength: 0.08,
  upperRadiusTop: 0.061,
  upperRadiusBottom: 0.049,
  lowerRadiusTop: 0.049,
  lowerRadiusBottom: 0.037,
  /** Segment overlap hides the knee junction without a spherical cap. */
  jointOverlap: 0.011,
  hipY: 0.205,
  upperCenterY: -0.045,
  kneeY: -0.11,
  lowerCenterY: -0.04,
  footY: -0.08,
} as const;

export interface BudGaitPose { hip: number; knee: number; foot: number; }

/** Alternating gait with a small phase offset, avoiding synchronized mirrored joints. */
export function getBudGaitPose(timeSeconds: number, intensity: number, side: -1 | 1): BudGaitPose {
  const time = Number.isFinite(timeSeconds) ? timeSeconds : 0;
  const movement = Number.isFinite(intensity) ? Math.max(0, Math.min(1, intensity)) : 0;
  const phase = time * (movement > 0.08 ? 10 : 2.2) + (side < 0 ? 0 : Math.PI + 0.18);
  const stride = Math.sin(phase) * movement;
  return {
    hip: stride * 0.42,
    knee: Math.max(0, side < 0 ? -stride : stride) * 0.62,
    foot: -Math.max(0, side < 0 ? stride : -stride) * 0.16,
  };
}
