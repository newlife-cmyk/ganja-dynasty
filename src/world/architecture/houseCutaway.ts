export type WorldPoint = readonly [number, number, number];

/** Returns true while the player occupies the cottage's interior footprint below its roof. */
export function isPlayerInsideHouse(
  player: WorldPoint,
  house: WorldPoint,
  scale: number,
  surfaceY = -0.08,
): boolean {
  if (!Number.isFinite(scale) || scale <= 0) return false;
  if (!player.every(Number.isFinite) || !house.every(Number.isFinite) || !Number.isFinite(surfaceY)) return false;
  const localX = Math.abs(player[0] - house[0]);
  const localZ = Math.abs(player[2] - house[2]);
  const belowRoof = player[1] < surfaceY + 2.35 * scale;
  return localX < 2.12 * scale && localZ < 1.98 * scale && belowRoof;
}
