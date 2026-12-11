/**
 * Household-to-work travel for the three settlements.
 *
 * Routes are planned once from the shared road graph and then sampled by the
 * renderer. Per-frame work is only polyline interpolation; pathfinding never
 * runs inside the animation loop.
 */
import type { Resident } from './villages';
import type { VillageRoadId, RoadPoint } from './roadNetwork';
import type { RoadRoutePlan } from './roadRouting';
import { findRoadRouteBetweenPoints } from './roadRouting';
import { findPedestrianPath, isPedestrianSegmentClear } from './localPedestrianNavigation';
import { roadPointToWorld } from './worldRegions';
import { VILLAGE_BUILDINGS, getBuildingDoorstep, isVillageWalkablePoint } from './villageLayout';

export type ResidentDestination = 'home' | 'work';
export interface ResidentJourney {
  home: RoadPoint;
  work: RoadPoint;
  route: RoadRoutePlan;
  totalLength: number;
}
export interface TravelPose { x: number; z: number; yaw: number; distance: number; }

/** Door/yard approach points, deliberately offset from building centres. */
export const RESIDENT_HOME_POINTS: Readonly<Record<string, RoadPoint>> = Object.freeze({
  // Every coordinate is placed 0.55 m beyond the +Z cottage doorway, not at the house centre.
  'Maison des Racines': [-37, 21.77],
  'Maison du Puits': [-29, 28.5924],
  'Abri du Voyageur': [-38, 33.3704],
  'Maison du Marché': [-7, 1.5924],
  'Maison des Berges': [8.5, -0.3304],
  'Maison du Four': [5, 7.2816],
  'Chambre Haute': [23, 21.3704],
  // The legacy household label has no dedicated mesh; it uses the garden cottage.
  'Maison du Moulin': [-8, 7.8704],
  'Maison Haute': [29, -22.23],
  'Maison du Belvédère': [38, -15.452],
});

/** Work-yard positions sit at the usable side of the actual workshop, plot or service gate. */
export const RESIDENT_WORK_POINTS: Readonly<Record<string, RoadPoint>> = Object.freeze({
  'Champs des Tiges': [-41.43, 10.43],
  'Jardin des Simples': [-34, 25.25],
  'Teilleuse des Tiges': [-18.2, 34],
  'Route des Villages': [-29.24, 13.94],
  'Marché du Chanvre': [8, 5.2],
  'Moulin des Fibres': [-25, 18],
  'Taverne du Pont': [2.55, -8],
  'Atelier du Fil': [-9.7, -8.2],
  'Métier à Tisser': [-9.7, -7.6],
  'Corderie': [23.7, -1],
  'Atelier des Habits': [21.55, 13.5],
  'Four des Berges': [-20.4, 13.5],
  'Papeterie des Berges': [-18, -17],
  'Parcelles du Tissage': [-9, -14.9],
  'Chantier Chanvrelime': [29.8, -36],
  'Atelier des Panneaux': [52, -18],
  'Terrasses de Chanvre': [50, -31],
  'Comptoir des Hauts': [42.84, -23.65],
  'Parvis de l’Abri - Val-Morne': [-39.15, 32.15],
  'Soupe populaire - Basse-Rive': [2.55, -8],
  'Place du Belvédère - Hautes-Tiges': [42.64, -23.6],
});

/** Separate concurrent workers across the same field instead of stacking their avatars. */
const RESIDENT_WORK_SLOTS: Readonly<Record<string, RoadPoint>> = Object.freeze({
  mara: [-42.38, 10.73],
  toma: [-40.58, 10.73],
});

const HOME_BUILDING_IDS: Readonly<Record<string, string>> = Object.freeze({
  'Maison des Racines': 'vm-house-roots',
  'Maison du Puits': 'vm-house-well',
  'Abri du Voyageur': 'vm-house-traveller',
  'Maison du Marché': 'br-house-market',
  'Maison des Berges': 'br-house-river',
  'Maison du Four': 'br-house-oven',
  'Chambre Haute': 'br-house-east',
  'Maison du Moulin': 'br-house-garden',
  'Maison Haute': 'ht-house-upper',
  'Maison du Belvédère': 'ht-house-lookout',
});

const FALLBACK_HOME: Readonly<Record<VillageRoadId, RoadPoint>> = {
  val_morne: [-37, 21.77],
  basse_rive: [-7, 1.5924],
  hautes_tiges: [29, -22.23],
};

/**
 * Home addresses are resolved from the actual oriented building footprint.
 * This keeps the door, collision shell, roadside path and resident spawn in
 * agreement whenever a cottage is moved or turned to face a different lane.
 */
export function getResidentHomePoint(resident: Pick<Resident, 'home' | 'village'> & Partial<Pick<Resident, 'id'>>): RoadPoint {
  if (resident.home === 'Logis de la Maison des Métiers') {
    // Legacy contracts used the hall as a shared home label. The hall model
    // is not yet a registered navmesh entrance in every settlement, so resolve
    // the bed to an authored, walkable house door until hall-door links are built.
    const legacyHomeByVillage: Readonly<Record<Resident['village'], string>> = {
      val_morne: 'Abri du Voyageur',
      basse_rive: 'Maison du Moulin',
      hautes_tiges: 'Maison du Belvédère',
    };
    const homeName = legacyHomeByVillage[resident.village];
    const buildingId = HOME_BUILDING_IDS[homeName];
    const building = VILLAGE_BUILDINGS.find(candidate => candidate.id === buildingId && candidate.village === resident.village);
    if (building) return getBuildingDoorstep(building, 0.36);
    return roadPointToWorld(resident.village, RESIDENT_HOME_POINTS[homeName] ?? FALLBACK_HOME[resident.village]);
  }
  const buildingId = HOME_BUILDING_IDS[resident.home];
  const building = buildingId
    ? VILLAGE_BUILDINGS.find(candidate => candidate.id === buildingId && candidate.village === resident.village)
    : undefined;
  if (building) {
    // Keep the resident spawn on the cottage's doorstep, not on the road
    // centreline. A larger offset pushed several doors into the carriageway
    // after regional road widths were increased in the open-world pass.
    return getBuildingDoorstep(building, 0.36);
  }
  // Legacy labels keep their previous address and are transformed once at the world boundary.
  const localPoint = RESIDENT_HOME_POINTS[resident.home] ?? FALLBACK_HOME[resident.village];
  return roadPointToWorld(resident.village, localPoint);
}

export function getResidentWorkPoint(
  resident: Pick<Resident, 'id' | 'workplace' | 'village'>,
  fallback: RoadPoint,
  reservedPosition?: RoadPoint,
): RoadPoint {
  if (reservedPosition && reservedPosition.every(Number.isFinite)) return reservedPosition;
  const localPoint = RESIDENT_WORK_SLOTS[resident.id] ?? RESIDENT_WORK_POINTS[resident.workplace];
  return localPoint ? roadPointToWorld(resident.village, localPoint) : fallback;
}

export interface ResidentWorkSlotAssignment {
  residentId: string;
  workplace: string;
  village: Resident['village'];
  position: RoadPoint;
  slotIndex: number;
  fallback: boolean;
}

const WORK_SLOT_MIN_SPACING = 1.72;

function slotCandidates(anchor: RoadPoint, slotIndex: number, groupSize: number): RoadPoint[] {
  const offsets: RoadPoint[] = [];
  if (groupSize === 1) offsets.push([0, 0]);
  else if (groupSize === 2) offsets.push([slotIndex === 0 ? -0.88 : 0.88, 0]);
  else if (groupSize === 3) offsets.push([(slotIndex - 1) * 1.76, 0]);
  else {
    const angle = -Math.PI / 2 + slotIndex * Math.PI * 2 / groupSize;
    offsets.push([Math.cos(angle) * 1.9, Math.sin(angle) * 1.42]);
  }
  const seed = slotIndex * 0.61803398875;
  for (const radius of [0.28, 0.52, 0.78, 1.05, 1.34, 1.68, 2.05, 2.45, 2.9]) {
    for (let step = 0; step < 16; step += 1) {
      const angle = seed + step * Math.PI * 2 / 16;
      offsets.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
    }
  }
  return offsets.map(([x, z]) => [anchor[0] + x, anchor[1] + z] as RoadPoint);
}

/** Deterministic work reservations; calculate only when the resident roster changes. */
export function assignResidentWorkSlots(
  residents: readonly Pick<Resident, 'id' | 'village' | 'workplace'>[],
  fallbackStations: ReadonlyMap<string, RoadPoint> = new Map(),
): Map<string, ResidentWorkSlotAssignment> {
  const groups = new Map<string, typeof residents[number][]>();
  for (const resident of residents) {
    const key = `${resident.village}:${resident.workplace}`;
    const group = groups.get(key) ?? [];
    group.push(resident);
    groups.set(key, group);
  }
  const assignments = new Map<string, ResidentWorkSlotAssignment>();
  const occupiedByVillage = new Map<Resident['village'], RoadPoint[]>();
  const orderedGroups = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b, 'en'));
  for (const [, group] of orderedGroups) {
    group.sort((a, b) => a.id.localeCompare(b.id, 'en'));
    const first = group[0];
    const localWork = RESIDENT_WORK_POINTS[first.workplace];
    const sharedAnchor = localWork ? roadPointToWorld(first.village, localWork) : null;
    const occupied = occupiedByVillage.get(first.village) ?? [];
    group.forEach((resident, slotIndex) => {
      const fallback = fallbackStations.get(resident.id) ?? getResidentHomePoint({ home: '', village: resident.village });
      const anchor = sharedAnchor ?? fallback;
      const candidates = sharedAnchor ? slotCandidates(anchor, slotIndex, group.length) : [fallback, ...slotCandidates(fallback, 0, 1).slice(1)];
      let position: RoadPoint | null = null;
      for (const candidate of candidates) {
        if (!isVillageWalkablePoint(candidate, 0.34)) continue;
        if (occupied.some(other => Math.hypot(candidate[0] - other[0], candidate[1] - other[1]) < WORK_SLOT_MIN_SPACING)) continue;
        position = candidate;
        break;
      }
      const usedFallback = !position;
      if (!position) position = fallback;
      occupied.push(position);
      assignments.set(resident.id, { residentId: resident.id, workplace: resident.workplace, village: resident.village, position, slotIndex, fallback: usedFallback });
    });
    occupiedByVillage.set(first.village, occupied);
  }
  return assignments;
}

export function auditResidentWorkSlots(assignments: ReadonlyMap<string, ResidentWorkSlotAssignment>, minimumSpacing = WORK_SLOT_MIN_SPACING) {
  const values = [...assignments.values()];
  const missing: string[] = []; const blocked: string[] = []; const overlaps: [string, string, number][] = []; const fallback: string[] = [];
  for (const item of values) {
    if (!item.position.every(Number.isFinite)) missing.push(item.residentId);
    if (!isVillageWalkablePoint(item.position, 0.34)) blocked.push(item.residentId);
    if (item.fallback) fallback.push(item.residentId);
  }
  for (let i = 0; i < values.length; i++) for (let j = i + 1; j < values.length; j++) {
    const a = values[i]; const b = values[j];
    if (a.village !== b.village) continue;
    const distance = Math.hypot(a.position[0] - b.position[0], a.position[1] - b.position[1]);
    if (distance + 1e-6 < minimumSpacing) overlaps.push([a.residentId, b.residentId, distance]);
  }
  return { missing, blocked, overlaps, fallback };
}

export function getResidentDestination(activity: string, lifeStage?: Resident['lifeStage']): ResidentDestination {
  const normalized = (activity || '').toLocaleLowerCase('fr');
  // School-age children, elders and household duties stay in the domestic yard.
  if (/dort|repose|rentre|foyer|famille|voisins|commence sa journée|prépare sa journée|aide aux tâches du foyer|reste auprès|auprès de|apprend auprès/.test(normalized)) return 'home';
  if (lifeStage === 'enfant' || lifeStage === 'aîné') return 'home';
  return 'work';
}

export function buildResidentJourney(
  resident: Pick<Resident, 'home' | 'village' | 'workplace' | 'id'>,
  work: RoadPoint,
  reservedWorkPoint?: RoadPoint,
): ResidentJourney | null {
  const home = getResidentHomePoint(resident);
  const workPoint = getResidentWorkPoint(resident, work, reservedWorkPoint);
  const strategicRoute = findRoadRouteBetweenPoints(home, workPoint, {
    mode: 'pedestrian',
    maxSnapDistance: 12,
    maxCandidates: 5,
  });
  if (!strategicRoute || strategicRoute.points.length < 2 || strategicRoute.distance < 0.1) return null;

  // The road graph chooses the strategic corridor. Each individual segment
  // is then audited against the same physical obstacle registry as Rapier:
  // unobstructed road pieces stay direct, while only blocked pieces invoke
  // local A*. This catches collisions on intermediate road edges as well as
  // at home/work connectors, without running navigation inside the render tick.
  const strategicPoints = strategicRoute.points;
  const safePoints: RoadPoint[] = [];
  for (let index = 1; index < strategicPoints.length; index += 1) {
    const segmentPath = findPedestrianPath(strategicPoints[index - 1], strategicPoints[index], {
      clearance: 0.34,
      cellSize: 0.5,
      maxCells: 24000,
      searchMargin: 8,
    });
    if (!segmentPath) return null;
    for (const point of segmentPath.points) {
      const previous = safePoints[safePoints.length - 1];
      if (!previous || Math.hypot(point[0] - previous[0], point[1] - previous[1]) > 0.025) safePoints.push(point);
    }
  }
  if (safePoints.length < 2) return null;

  // Defensive final segment audit protects future edits to the road graph and
  // prevents a route from silently falling back to a straight-line shortcut across any intermediate road segment.
  for (let index = 1; index < safePoints.length; index += 1) {
    if (!isPedestrianSegmentClear(safePoints[index - 1], safePoints[index], 0.34)) return null;
  }
  const totalLength = safePoints.slice(1).reduce((sum, point, index) => {
    const previous = safePoints[index];
    return sum + Math.hypot(point[0] - previous[0], point[1] - previous[1]);
  }, 0);
  if (!Number.isFinite(totalLength) || totalLength < 0.1) return null;
  const extraDistance = totalLength - strategicRoute.distance;
  const route: RoadRoutePlan = {
    ...strategicRoute,
    points: safePoints,
    distance: totalLength,
    accessDistance: strategicRoute.accessDistance + Math.max(0, extraDistance),
    estimatedSeconds: Math.max(0, strategicRoute.estimatedSeconds + extraDistance / 1.35),
    cost: Math.max(0, strategicRoute.cost + extraDistance / 1.35),
  };
  return { home, work: workPoint, route, totalLength };
}

/** Sample a route by travelled metres. Reverse travel reuses the same path. */
export function sampleResidentJourney(journey: ResidentJourney, travelledMetres: number, destination: ResidentDestination): TravelPose {
  const points = destination === 'work' ? journey.route.points : [...journey.route.points].reverse();
  const distance = Math.max(0, Math.min(journey.totalLength, Number.isFinite(travelledMetres) ? travelledMetres : 0));
  let remaining = distance;
  for (let index = 1; index < points.length; index += 1) {
    const from = points[index - 1];
    const to = points[index];
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const length = Math.hypot(dx, dz);
    if (length < 1e-5) continue;
    if (remaining <= length || index === points.length - 1) {
      const t = Math.max(0, Math.min(1, remaining / length));
      return {
        x: from[0] + dx * t,
        z: from[1] + dz * t,
        yaw: Math.atan2(dx, dz),
        distance,
      };
    }
    remaining -= length;
  }
  const end = points[points.length - 1];
  const previous = points[Math.max(0, points.length - 2)];
  return { x: end[0], z: end[1], yaw: Math.atan2(end[0] - previous[0], end[1] - previous[1]), distance: journey.totalLength };
}

export interface ResidentMotionState {
  destination: ResidentDestination;
  travelled: number;
  travelSeconds: number;
}

export function createResidentMotionState(
  activity: string,
  lifeStage: Resident['lifeStage'],
  journey: ResidentJourney | null,
): ResidentMotionState {
  const destination = getResidentDestination(activity, lifeStage);
  return { destination, travelled: destination === 'home' && journey ? journey.totalLength : 0, travelSeconds: 0 };
}

/**
 * Advances a cached commute. Call this from the render tick with delta seconds;
 * it performs no graph search and returns null after reaching the destination.
 */
export function advanceResidentJourney(
  state: ResidentMotionState,
  activity: string,
  lifeStage: Resident['lifeStage'],
  journey: ResidentJourney | null,
  deltaSeconds: number,
  walkingSpeed = 1.22,
): { pose: TravelPose | null; destination: ResidentDestination; travelling: boolean } {
  const destination = getResidentDestination(activity, lifeStage);
  if (destination !== state.destination) {
    state.destination = destination;
    state.travelled = 0;
    state.travelSeconds = 0;
  }
  if (!journey) return { pose: null, destination, travelling: false };
  const elapsed = Number.isFinite(deltaSeconds) ? Math.max(0, Math.min(0.1, deltaSeconds)) : 0;
  const speed = Number.isFinite(walkingSpeed) ? Math.max(0.2, Math.min(2.2, walkingSpeed)) : 1.22;
  const rampProgress = Math.min(1, (state.travelSeconds + elapsed * 0.5) / 0.45);
  const step = Math.min(0.22, elapsed * speed * (0.2 + 0.8 * rampProgress));
  state.travelled = Math.min(journey.totalLength, state.travelled + step);
  state.travelSeconds += elapsed;
  const pose = sampleResidentJourney(journey, state.travelled, destination);
  return {
    pose,
    destination,
    travelling: state.travelled < journey.totalLength - 0.04,
  };
}
