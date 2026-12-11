/**
 * Shared geometry contract for the open-front village workshops.
 * Units are metres, Y is up, and the entrance faces +Z.
 * The three wall segments begin at the top of the 0.20 m stone footing.
 */
export type WorldPoint3 = [number, number, number];

export interface WorkshopWallSpec {
  id: 'rear' | 'left' | 'right';
  position: WorldPoint3;
  size: WorldPoint3;
}

export interface WorkshopColliderSpec {
  id: WorkshopWallSpec['id'];
  position: WorldPoint3;
  halfExtents: WorldPoint3;
}

export const WORKSHOP_DIMENSIONS = {
  halfWidth: 3.5,
  halfDepth: 2.65,
  wallHalfHeight: 1.225,
  wallCenterY: 1.425,
  halfThickness: 0.1,
  sideWallCenterX: 3.4,
  sideWallHalfDepth: 2.6,
  footingTopY: 0.2,
} as const;

export const WORKSHOP_CAMERA_WALLS: readonly WorkshopWallSpec[] = [
  { id: 'rear', position: [0, 1.425, -2.65], size: [7, 2.45, 0.2] },
  { id: 'left', position: [-3.4, 1.425, 0], size: [0.2, 2.45, 5.2] },
  { id: 'right', position: [3.4, 1.425, 0], size: [0.2, 2.45, 5.2] },
];

export function workshopWallColliders(
  origin: WorldPoint3,
  scale = 1,
  surfaceY = -0.08,
): WorkshopColliderSpec[] {
  if (!origin.every(Number.isFinite) || !Number.isFinite(scale) || scale <= 0 || !Number.isFinite(surfaceY)) {
    throw new RangeError('Invalid workshop collider transform');
  }
  const { halfWidth, halfDepth, wallHalfHeight, wallCenterY, halfThickness, sideWallCenterX, sideWallHalfDepth } = WORKSHOP_DIMENSIONS;
  const [x, , z] = origin;
  const s = scale;
  const y = surfaceY + wallCenterY * s;
  return [
    {
      id: 'rear',
      halfExtents: [halfWidth * s, wallHalfHeight * s, halfThickness * s],
      position: [x, y, z - halfDepth * s],
    },
    {
      id: 'left',
      halfExtents: [halfThickness * s, wallHalfHeight * s, sideWallHalfDepth * s],
      position: [x - sideWallCenterX * s, y, z],
    },
    {
      id: 'right',
      halfExtents: [halfThickness * s, wallHalfHeight * s, sideWallHalfDepth * s],
      position: [x + sideWallCenterX * s, y, z],
    },
  ];
}

export function workshopWallBottom(collider: WorkshopColliderSpec): number {
  return collider.position[1] - collider.halfExtents[1];
}
