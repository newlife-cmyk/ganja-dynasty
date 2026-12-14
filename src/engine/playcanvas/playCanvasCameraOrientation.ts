import type { ZoneId } from '../../core/types';
import { getVillageArrival, type VillageDestination } from '../../world/travelRoutes';

const VILLAGE_DESTINATIONS: readonly VillageDestination[] = [
  'basse_rive',
  'val_morne',
  'hautes_tiges',
];

/**
 * Camera yaw is presentation state, not authoritative save data. Rebuild it
 * deterministically from the restored zone and its nearest authored arrival.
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
    const dx = position.x - arrival.position[0];
    const dz = position.z - arrival.position[2];
    const distanceSquared = dx * dx + dz * dz;
    if (distanceSquared < nearestDistanceSquared) {
      nearestDistanceSquared = distanceSquared;
      nearestCameraYaw = arrival.cameraYaw;
    }
  }
  return nearestCameraYaw;
}
