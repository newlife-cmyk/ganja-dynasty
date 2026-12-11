import { readAdaptiveGraphicsState } from '../rendering/adaptiveGraphics';

/** Distance-based visibility thresholds; all values are world metres. */
export const WORLD_LOD = {
  residentRadius: 28,
  cottageRadius: 42,
  shipmentRadius: 180,
} as const;

export type WorldXZ = { x: number; z: number };

export function isWithinWorldLod(
  actor: WorldXZ,
  viewer: WorldXZ,
  radius: number,
): boolean {
  if (![actor.x, actor.z, viewer.x, viewer.z, radius].every(Number.isFinite) || radius < 0) return false;
  const adaptiveRadius = radius * readAdaptiveGraphicsState().worldLodScale;
  const dx = actor.x - viewer.x;
  const dz = actor.z - viewer.z;
  return dx * dx + dz * dz <= adaptiveRadius * adaptiveRadius;
}
