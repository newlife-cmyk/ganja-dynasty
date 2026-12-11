/** Geometric contract for Bud's eyes, fitted to the ellipsoidal flower head. */
export type EyeSide = -1 | 1;

export const BUD_FLOWER_RADII = {
  x: 0.36 * 1.02,
  y: 0.36 * 1.06,
  z: 0.36 * 0.9,
} as const;

const EYE_X = 0.142;
const EYE_Y = 0.055;
const EYE_EMBED = 0.022;
const BLINK_PERIOD = 4.8;
const BLINK_DURATION = 0.22;

export interface BudEyePose {
  position: [number, number, number];
  rotation: [number, number, number];
}

/**
 * Places each eye on the actual ellipsoid surface and aligns its local +Z axis
 * to the surface normal. This prevents the eye assemblies from floating or
 * cutting through the flower when viewed from oblique angles.
 */
export function getBudEyePose(side: EyeSide): BudEyePose {
  const { x: radiusX, y: radiusY, z: radiusZ } = BUD_FLOWER_RADII;
  const x = side * EYE_X;
  const y = EYE_Y;
  const normalizedRemainder = 1 - (x * x) / (radiusX * radiusX) - (y * y) / (radiusY * radiusY);
  const surfaceZ = radiusZ * Math.sqrt(Math.max(0, normalizedRemainder));

  const normalX = x / (radiusX * radiusX);
  const normalY = y / (radiusY * radiusY);
  const normalZ = surfaceZ / (radiusZ * radiusZ);
  const yaw = Math.atan2(normalX, normalZ);
  const pitch = -Math.atan2(normalY, Math.hypot(normalX, normalZ));

  return {
    position: [x, y, surfaceZ - EYE_EMBED],
    rotation: [pitch, yaw, side * -0.025],
  };
}

/** Smooth, short, near-synchronous blink with a tiny left/right phase offset. */
export function getBudBlinkAmount(timeSeconds: number, phaseSeconds = 0): number {
  if (!Number.isFinite(timeSeconds) || !Number.isFinite(phaseSeconds)) return 0;
  const timeInCycle = ((timeSeconds + phaseSeconds) % BLINK_PERIOD + BLINK_PERIOD) % BLINK_PERIOD;
  if (timeInCycle >= BLINK_DURATION) return 0;
  const progress = timeInCycle / BLINK_DURATION;
  return Math.sin(Math.PI * progress) ** 1.35;
}

export interface BudEyeLidState {
  eyeScaleY: number;
  lidY: number;
  lidScaleY: number;
}

export function getBudEyeLidState(blink: number): BudEyeLidState {
  const amount = Math.max(0, Math.min(1, Number.isFinite(blink) ? blink : 0));
  return {
    eyeScaleY: 1 - amount * 0.94,
    lidY: 0.04 - amount * 0.044,
    lidScaleY: 0.045 + amount * 0.035,
  };
}
