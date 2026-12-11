import { Box3, Vector3 } from 'three';
import type { Object3D } from 'three';

/** All gameplay distances and imported glTF dimensions are expressed in metres. */
export const WORLD_UNITS_PER_METER = 1;
/** The two currently playable zones share this physical contact plane. */
export const WORLD_SURFACE_Y = -0.08;
/** Keep this save-space pivot stable. Existing v1-v6 saves store this origin. */
export const PLAYER_ROOT_SPAWN_Y = 0.65;

/** Rapier and the renderer use the same fixed simulation clock. */
export const PHYSICS_STEP_SECONDS = 1 / 60;

export const BUD_VISUAL_SCALE = 0.79;
/** Lowest point of the sole in BudCharacter local metres, before global visual scale. */
export const BUD_VISUAL_GROUND_Y = -0.072;

export const PLAYER_MOVEMENT = {
  walkSpeed: 2.5,
  runSpeed: 4.2,
  jumpSpeed: 5.2,
  gravity: 14,
  terminalVelocity: 12,
  acceleration: 9,
  turnResponsiveness: 10,
  // Align the lowest sneaker sole with WORLD_SURFACE_Y after global model scaling.
  visualRootOffset: WORLD_SURFACE_Y - PLAYER_ROOT_SPAWN_Y - BUD_VISUAL_GROUND_Y * BUD_VISUAL_SCALE,
} as const;

export const PLAYER_COLLIDER = {
  halfHeight: 0.19,
  radius: 0.42,
  centerY: WORLD_SURFACE_Y - PLAYER_ROOT_SPAWN_Y + 0.19 + 0.42,
  width: 0.84,
  height: 1.22,
} as const;

/** Reference dimensions are measured from the ground contact plane, not mesh origins. */
export const REFERENCE_DIMENSIONS = {
  budHeight: 1.22,
  budDoorClearanceWidth: 0.84,
  adultHumanHeight: 1.75,
  doorWidth: 0.9,
  doorHeight: 2.1,
  tavernDoorWidth: 1.05,
  tableHeight: 0.75,
  counterHeight: 0.95,
} as const;

export interface AssetScaleReport {
  dimensions: [number, number, number];
  height: number;
  expectedHeight: number;
  relativeError: number;
  minY: number;
  maxY: number;
  expectedGroundY: number;
  groundError: number;
  groundAligned: boolean;
  accepted: boolean;
}

/**
 * Measures an imported or procedural Object3D in world space after all parent
 * transforms have been applied. Height and ground contact must both pass.
 */
export function inspectAssetScale(
  object: Object3D,
  expectedHeight: number,
  tolerance = 0.15,
  expectedGroundY = 0,
  groundTolerance = 0.03,
): AssetScaleReport {
  if (!Number.isFinite(expectedHeight) || expectedHeight <= 0) {
    throw new RangeError('expectedHeight must be a positive finite metre value');
  }
  if (!Number.isFinite(tolerance) || tolerance < 0 || tolerance > 1) {
    throw new RangeError('tolerance must be between 0 and 1');
  }
  if (!Number.isFinite(expectedGroundY)) {
    throw new RangeError('expectedGroundY must be a finite metre value');
  }
  if (!Number.isFinite(groundTolerance) || groundTolerance < 0) {
    throw new RangeError('groundTolerance must be a non-negative finite metre value');
  }

  object.updateWorldMatrix(true, true);
  const bounds = new Box3().setFromObject(object);
  if (bounds.isEmpty()) throw new RangeError('asset has no measurable visible geometry');
  const size = bounds.getSize(new Vector3());
  const height = size.y;
  const minY = bounds.min.y;
  const maxY = bounds.max.y;
  const relativeError = Math.abs(height - expectedHeight) / expectedHeight;
  const groundError = Math.abs(minY - expectedGroundY);
  const groundAligned = groundError <= groundTolerance;

  return {
    dimensions: [size.x, size.y, size.z],
    height,
    expectedHeight,
    relativeError,
    minY,
    maxY,
    expectedGroundY,
    groundError,
    groundAligned,
    accepted: height > 0 && relativeError <= tolerance && groundAligned,
  };
}
