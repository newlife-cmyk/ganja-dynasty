import { Box3, Vector3 } from 'three';
import type { Object3D } from 'three';
import {
  BUD_VISUAL_GROUND_Y,
  BUD_VISUAL_SCALE,
  PHYSICS_STEP_SECONDS,
  PLAYER_COLLIDER,
  PLAYER_MOVEMENT,
  PLAYER_ROOT_SPAWN_Y,
  REFERENCE_DIMENSIONS,
  WORLD_SURFACE_Y,
  WORLD_UNITS_PER_METER,
  type AssetScaleReport,
} from './worldScaleConstants';

export {
  BUD_VISUAL_GROUND_Y,
  BUD_VISUAL_SCALE,
  PHYSICS_STEP_SECONDS,
  PLAYER_COLLIDER,
  PLAYER_MOVEMENT,
  PLAYER_ROOT_SPAWN_Y,
  REFERENCE_DIMENSIONS,
  WORLD_SURFACE_Y,
  WORLD_UNITS_PER_METER,
} from './worldScaleConstants';
export type { AssetScaleReport } from './worldScaleConstants';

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
