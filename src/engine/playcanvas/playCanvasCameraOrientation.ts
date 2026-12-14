import type { ZoneId } from '../../core/types';
import { getVillageArrival, type VillageDestination } from '../../world/travelRoutes';

const VILLAGE_DESTINATIONS: readonly VillageDestination[] = [
  'basse_rive',
  'val_morne',
  'hautes_tiges',
];

/**
 * Restores a deterministic visual camera orientation without adding camera
 * state to the gameplay save schema. Regional saves use the nearest authored
 * travel arrival as their orientation reference.
 */
export function getPlayCanvasCameraYawForLocation(
  zone: ZoneId,
  position: Readonly<{ x: number; z: number }>,
): number {
  const basseRive = getVillageArrival('basse_rive');
  if (zone === 'serre7') return Math.PI;
  if (!Number.isFinite(position.x) || !Number.isFinite(position.z)) return basseRive.cameraYaw;

  let nearestCameraYaw = basseRive.cameraYaw;
  let nearestDistanceSquared = Number.POSITIVE_INFINITY;

  for (const destination of VILLAGE_DESTINATIONS) {
    const arrival = getVillageArrival(destination);
    const deltaX = position.x - arrival.position[0];
    const deltaZ = position.z - arrival.position[2];
    const distanceSquared = deltaX * deltaX + deltaZ * deltaZ;
    if (distanceSquared < nearestDistanceSquared) {
      nearestDistanceSquared = distanceSquared;
      nearestCameraYaw = arrival.cameraYaw;
    }
  }

  return nearestCameraYaw;
}
