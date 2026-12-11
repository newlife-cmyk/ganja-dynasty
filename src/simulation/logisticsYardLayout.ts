/**
 * Deterministic loading-bay reservations derived from the shared settlement
 * layout. These are spatial anchors only: they never mutate inventory.
 */
import { BASSE_RIVE_WORKSHOPS, getWorkshopEntryPath, isVillageWalkablePoint } from './villageLayout';
import { distanceToRoadNetwork, type RoadPoint } from './roadNetwork';
import { roadPointToWorld } from './worldRegions';

export interface WorkshopLoadingBay {
  id: string;
  workshopId: string;
  position: RoadPoint;
  yaw: number;
  accessRoadId: string;
  minimumRoadClearance: number;
}

const LOCAL_LOADING_CENTERS: Readonly<Record<string, RoadPoint>> = Object.freeze({
  'br-weaving-workshop': [-20, -6.5],
  'br-rope-workshop': [14.5, 3.5],
  'br-bakery-workshop': [-18.5, 11],
  'br-lime-workshop': [7.5, 8.5],
});

const PAD_HALF_WIDTH = 0.9;
const PAD_HALF_DEPTH = 0.7;

/** Corners of the complete oriented loading pad, used for road/footprint audits. */
function getPadCorners(center: RoadPoint, yaw: number): RoadPoint[] {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [-PAD_HALF_WIDTH, PAD_HALF_WIDTH].flatMap(localX =>
    [-PAD_HALF_DEPTH, PAD_HALF_DEPTH].map(localZ => [
      center[0] + c * localX + s * localZ,
      center[1] - s * localX + c * localZ,
    ] as RoadPoint),
  );
}

export function createWorkshopLoadingBays(): WorkshopLoadingBay[] {
  return BASSE_RIVE_WORKSHOPS.flatMap(workshop => {
    const access = getWorkshopEntryPath(workshop);
    const localCenter = LOCAL_LOADING_CENTERS[workshop.id];
    if (!access || !localCenter) return [];
    const position = roadPointToWorld('basse_rive', localCenter);
    const yaw = Math.atan2(position[0] - workshop.position[0], position[1] - workshop.position[1]);
    const corners = getPadCorners(position, yaw);
    const minimumRoadClearance = Math.min(...corners.map(corner => distanceToRoadNetwork(corner)));
    return [{
      id: `${workshop.id}-loading-bay`,
      workshopId: workshop.id,
      position,
      yaw,
      accessRoadId: access.roadId,
      minimumRoadClearance,
    }];
  });
}

export function auditWorkshopLoadingBays(bays = createWorkshopLoadingBays()) {
  const ids = new Set<string>();
  const issues: string[] = [];
  for (const bay of bays) {
    if (ids.has(bay.id)) issues.push(`duplicate:${bay.id}`);
    ids.add(bay.id);
    if (!Number.isFinite(bay.position[0]) || !Number.isFinite(bay.position[1]) || !Number.isFinite(bay.yaw)) {
      issues.push(`non-finite:${bay.id}`);
    }
    if (bay.minimumRoadClearance < 0.05) issues.push(`road-clearance:${bay.id}:${bay.minimumRoadClearance.toFixed(2)}`);
    for (const corner of getPadCorners(bay.position, bay.yaw)) {
      if (!isVillageWalkablePoint(corner, 0.05)) issues.push(`blocked-footprint:${bay.id}`);
    }
  }
  if (bays.length !== BASSE_RIVE_WORKSHOPS.length) issues.push(`missing-bays:${bays.length}/${BASSE_RIVE_WORKSHOPS.length}`);
  for (let i = 0; i < bays.length; i += 1) {
    for (let j = i + 1; j < bays.length; j += 1) {
      const distance = Math.hypot(bays[i].position[0] - bays[j].position[0], bays[i].position[1] - bays[j].position[1]);
      if (distance < 3.2) issues.push(`overlap:${bays[i].id}:${bays[j].id}:${distance.toFixed(2)}`);
    }
  }
  return { ok: issues.length === 0, issues, count: bays.length };
}
