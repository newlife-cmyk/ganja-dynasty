import { ROAD_EDGES, distancePointToSegment, type RoadPoint, type VillageRoadId } from './roadNetwork';
import type { VillageBuildingPlacement } from './villageLayout';

export type BuildingFrontageTier = 'regional' | 'main' | 'local' | 'service';
export type BuildingFrontageIntent = 'residential' | 'industry';

export interface BuildingRoadAccess {
  roadId: string;
  point: RoadPoint;
  distance: number;
  /** Yaw that turns the building's local +Z doorway toward the road. */
  yaw: number;
  tier: BuildingFrontageTier;
  roadWidth: number;
  roadSurface: string;
}

function classifyFrontage(edgeId: string, width: number, surface: string): BuildingFrontageTier {
  if (edgeId.includes('val-morne') || edgeId.includes('hautes-tiges')) return 'regional';
  if (surface === 'stone' || width >= 2.8 || edgeId.includes('gate-village')) return 'main';
  if (surface === 'service') return 'service';
  return 'local';
}

function frontagePreference(tier: BuildingFrontageTier, intent: BuildingFrontageIntent): number {
  if (intent === 'industry') {
    // Workshops should use a loading spur where possible, not a residential street.
    return tier === 'service' ? 0 : tier === 'local' ? 1.15 : tier === 'main' ? 1.7 : 5.5;
  }
  // Homes prefer a quiet lane; a main street is acceptable when no lane is nearby.
  return tier === 'local' ? 0 : tier === 'main' ? 0.55 : tier === 'service' ? 1.05 : 5.5;
}

/**
 * Finds the most useful frontage, not just the geometrically nearest road.
 * Residential buildings prefer a quiet lane; industrial buildings prefer a
 * service spur. Distances are measured from the building origin to the road
 * centreline, so callers can calculate an exact door-to-verge connection.
 */
export function getBuildingRoadAccess(
  position: RoadPoint,
  village?: VillageRoadId,
  intent: BuildingFrontageIntent = 'residential',
): BuildingRoadAccess | null {
  if (!position.every(Number.isFinite)) return null;
  let best: BuildingRoadAccess | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const edge of ROAD_EDGES) {
    if (village && !edge.id.startsWith(village === 'basse_rive' ? 'br-' : village === 'val_morne' ? 'vm-' : 'ht-')
      && !edge.id.includes(village === 'val_morne' ? 'val-morne' : 'hautes-tiges')) continue;
    for (let index = 1; index < edge.points.length; index += 1) {
      const a = edge.points[index - 1];
      const b = edge.points[index];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const lengthSquared = dx * dx + dz * dz;
      if (lengthSquared < 1e-8) continue;
      const t = Math.max(0, Math.min(1, ((position[0] - a[0]) * dx + (position[1] - a[1]) * dz) / lengthSquared));
      const point: RoadPoint = [a[0] + dx * t, a[1] + dz * t];
      const distance = distancePointToSegment(position, a, b);
      const tier = classifyFrontage(edge.id, edge.width, edge.surface);
      const score = distance + frontagePreference(tier, intent);
      if (score >= bestScore) continue;

      const towardRoadX = point[0] - position[0];
      const towardRoadZ = point[1] - position[1];
      const towardLength = Math.hypot(towardRoadX, towardRoadZ);
      const yaw = towardLength > 0.08
        ? Math.atan2(towardRoadX, towardRoadZ)
        : Math.atan2(-dz, dx);
      best = { roadId: edge.id, point, distance, yaw, tier, roadWidth: edge.width, roadSurface: edge.surface };
      bestScore = score;
    }
  }
  return best;
}

export function getBuildingRoadYaw(building: Pick<VillageBuildingPlacement, 'position' | 'village'>): number {
  return getBuildingRoadAccess(building.position, building.village)?.yaw ?? 0;
}

/** Returns true when a frontage sits close enough for a short path to a door or loading bay. */
export function hasPracticalRoadFrontage(position: RoadPoint, village: VillageRoadId, maxDistance = 13): boolean {
  const access = getBuildingRoadAccess(position, village);
  return Boolean(access && access.distance <= maxDistance);
}
