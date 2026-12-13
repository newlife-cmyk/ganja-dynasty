/**
 * Collision layout for the shared hemp cottage GLB.
 * World units are metres, Y is up, and the entrance faces +Z.
 * Colliders follow the plaster wall volume (not the roof overhang) and leave
 * a 1.20 m central doorway at the front facade.
 */
export type WorldPoint3 = [number, number, number];

export type BoxColliderSpec = {
  id: 'rear' | 'left' | 'right' | 'front-left' | 'front-right';
  halfExtents: WorldPoint3;
  position: WorldPoint3;
};

export const COTTAGE_GEOMETRY = {
  halfWidth: 2.4,
  halfDepth: 2.22,
  // Model foundation spans y=0..0.20 m and plaster continues above it.
  // One continuous proxy from ground to the top avoids a pass-through gap.
  wallHalfHeight: 1.415,
  wallCenterHeight: 1.415,
  wallHalfThickness: 0.09,
  frontSegmentCenterX: 1.55,
  frontSegmentHalfWidth: 0.95,
  doorwayWidth: 1.2,
} as const;

export function cottageWallColliders(
  origin: WorldPoint3,
  scale = 1,
  surfaceY = -0.08,
): BoxColliderSpec[] {
  if (!origin.every(Number.isFinite) || !Number.isFinite(scale) || scale <= 0 || !Number.isFinite(surfaceY)) {
    throw new RangeError('Invalid cottage collider transform');
  }

  const s = scale;
  const [x, , z] = origin;
  const y = surfaceY + COTTAGE_GEOMETRY.wallCenterHeight * s;
  const { halfWidth, halfDepth, wallHalfHeight, wallHalfThickness, frontSegmentCenterX, frontSegmentHalfWidth } = COTTAGE_GEOMETRY;

  return [
    {
      id: 'rear',
      halfExtents: [halfWidth * s, wallHalfHeight * s, wallHalfThickness * s],
      position: [x, y, z - halfDepth * s],
    },
    {
      id: 'left',
      halfExtents: [wallHalfThickness * s, wallHalfHeight * s, halfDepth * s],
      position: [x - halfWidth * s, y, z],
    },
    {
      id: 'right',
      halfExtents: [wallHalfThickness * s, wallHalfHeight * s, halfDepth * s],
      position: [x + halfWidth * s, y, z],
    },
    {
      id: 'front-left',
      halfExtents: [frontSegmentHalfWidth * s, wallHalfHeight * s, wallHalfThickness * s],
      position: [x - frontSegmentCenterX * s, y, z + halfDepth * s],
    },
    {
      id: 'front-right',
      halfExtents: [frontSegmentHalfWidth * s, wallHalfHeight * s, wallHalfThickness * s],
      position: [x + frontSegmentCenterX * s, y, z + halfDepth * s],
    },
  ];
}
