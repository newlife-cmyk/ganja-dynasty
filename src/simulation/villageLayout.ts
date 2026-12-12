/** Static placement contract for homes, agricultural plots, industrial yards and resident stations. */
import type { VillageRoadId, RoadPoint } from './roadNetwork';
import { ROAD_EDGES, distancePointToSegment, type RoadEdge } from './roadNetwork';
import { getBuildingRoadAccess, type BuildingRoadAccess } from './buildingRoadAccess';
import { getRoadVisualShoulder } from './roadRouting';
import { roadPointToWorld } from './worldRegions';
import { COTTAGE_GEOMETRY } from '../world/architecture/houseGeometry';
import { HEMP_PAPER_WATER_RESERVOIR_LAYOUT, HEMP_SEED_PROCESSING_LAYOUT } from './physicalHempIndustryLayout';
import { HEMP_LIME_CONSTRUCTION_SOLID_OBSTACLES } from './physicalHempConstructionLayout';
import { PHYSICAL_LIME_INDUSTRY_SOLID_OBSTACLES } from './physicalLimeIndustryLayout';
import { PHYSICAL_HOUSEHOLD_DINING_BENCHES, PHYSICAL_HOUSEHOLD_DINING_TABLE_BOUNDS, PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION } from './physicalHouseholdDiningLayout';

export interface VillageBuildingPlacement { id: string; village: VillageRoadId; position: RoadPoint; scale: number; kind: 'home' | 'teilleuse' | 'drying' | 'paper' | 'hemp-lime'; yaw: number; frontage: BuildingRoadAccess | null; }
export interface VillagePlotPlacement { id: string; village: VillageRoadId; center: RoadPoint; rows: number; columns: number; }
export interface ResidentStation { id: string; village: VillageRoadId; position: RoadPoint; heading: number; }
export interface CraftWorkshopPlacement { id: string; village: 'basse_rive'; position: RoadPoint; halfWidth: number; halfDepth: number; yaw: number; frontage: BuildingRoadAccess | null; }

/** Thirteen homes and four specialized yards across the three connected villages. */
type LocalVillageBuildingPlacement = Omit<VillageBuildingPlacement, 'yaw' | 'frontage'>;

const LOCAL_VILLAGE_BUILDINGS: readonly LocalVillageBuildingPlacement[] = [
  { id: 'vm-house-roots', village: 'val_morne', position: [-38, 19.5], scale: 1, kind: 'home' },
  { id: 'vm-house-well', village: 'val_morne', position: [-29, 26], scale: .92, kind: 'home' },
  { id: 'vm-house-traveller', village: 'val_morne', position: [-37.4, 30.4], scale: .82, kind: 'home' },
  { id: 'vm-house-north', village: 'val_morne', position: [-47, 39], scale: .84, kind: 'home' },
  { id: 'vm-house-west', village: 'val_morne', position: [-49.2, 23.2], scale: .8, kind: 'home' },
  { id: 'br-house-market', village: 'basse_rive', position: [-7, -1], scale: .92, kind: 'home' },
  { id: 'br-house-river', village: 'basse_rive', position: [8, -4.2], scale: 1.18, kind: 'home' },
  { id: 'br-house-garden', village: 'basse_rive', position: [-5, 5.5], scale: .82, kind: 'home' },
  { id: 'br-house-oven', village: 'basse_rive', position: [5, 5.55], scale: .78, kind: 'home' },
  { id: 'br-house-east', village: 'basse_rive', position: [23.65, 16.2], scale: .82, kind: 'home' },
  { id: 'ht-house-upper', village: 'hautes_tiges', position: [29, -25], scale: 1, kind: 'home' },
  { id: 'ht-house-lookout', village: 'hautes_tiges', position: [38, -18], scale: .9, kind: 'home' },
  { id: 'ht-house-terrace', village: 'hautes_tiges', position: [27, -12.5], scale: .84, kind: 'home' },
  { id: 'vm-teilleuse', village: 'val_morne', position: [-23, 34], scale: 1, kind: 'teilleuse' },
  { id: 'vm-drying-yard', village: 'val_morne', position: [-47, 8], scale: 1, kind: 'drying' },
  { id: 'br-paper-mill', village: 'basse_rive', position: [-23, -17], scale: .94, kind: 'paper' },
  { id: 'br-hemp-lime-yard', village: 'basse_rive', position: [25, -21], scale: 1, kind: 'hemp-lime' },
] as const;

export const VILLAGE_BUILDINGS: readonly VillageBuildingPlacement[] = LOCAL_VILLAGE_BUILDINGS.map(building => {
  const position = roadPointToWorld(building.village, building.position);
  const frontage = getBuildingRoadAccess(position, building.village, building.kind === 'home' ? 'residential' : 'industry');
  return { ...building, position, yaw: frontage?.yaw ?? 0, frontage };
});

/** Doorstep immediately outside the cottage threshold, pointing toward its actual road frontage. */
export function getBuildingDoorstep(building: VillageBuildingPlacement, extraDistance = 0.42): RoadPoint {
  const [, halfDepth] = getBuildingFootprintHalfExtents(building);
  const distance = halfDepth + Math.max(0, extraDistance);
  return [
    building.position[0] + Math.sin(building.yaw) * distance,
    building.position[1] + Math.cos(building.yaw) * distance,
  ];
}

/** Short stone/gravel access path from the door to the verge, never through the road centre. */
export function getBuildingEntryPath(building: VillageBuildingPlacement): { from: RoadPoint; to: RoadPoint; roadId: string } | null {
  const frontage = building.frontage;
  if (!frontage) return null;
  const edge = ROAD_EDGES.find(candidate => candidate.id === frontage.roadId);
  if (!edge) return null;
  const doorstep = getBuildingDoorstep(building, 0.16);
  const dx = building.position[0] - frontage.point[0];
  const dz = building.position[1] - frontage.point[1];
  const length = Math.hypot(dx, dz) || 1;
  const vergeDistance = edge.width / 2 + getRoadVisualShoulder(edge) + 0.2;
  const verge: RoadPoint = [frontage.point[0] + dx / length * vergeDistance, frontage.point[1] + dz / length * vergeDistance];
  return { from: doorstep, to: verge, roadId: edge.id };
}

/** Loading apron from a workshop's open facade to the outer gravel verge. */
export function getWorkshopEntryPath(workshop: CraftWorkshopPlacement): { from: RoadPoint; to: RoadPoint; roadId: string } | null {
  const frontage = workshop.frontage;
  if (!frontage) return null;
  const edge = ROAD_EDGES.find(candidate => candidate.id === frontage.roadId);
  if (!edge) return null;
  const depth = workshop.halfDepth;
  const from: RoadPoint = [
    workshop.position[0] + Math.sin(workshop.yaw) * (depth + 0.18),
    workshop.position[1] + Math.cos(workshop.yaw) * (depth + 0.18),
  ];
  const dx = workshop.position[0] - frontage.point[0];
  const dz = workshop.position[1] - frontage.point[1];
  const length = Math.hypot(dx, dz) || 1;
  const vergeDistance = edge.width / 2 + getRoadVisualShoulder(edge) + 0.2;
  const to: RoadPoint = [frontage.point[0] + dx / length * vergeDistance, frontage.point[1] + dz / length * vergeDistance];
  return { from, to, roadId: edge.id };
}

/** Four plots; service lanes approach their loading edges without crossing the planted footprint. */
const LOCAL_BASSE_RIVE_WORKSHOPS = [
  { id: 'br-weaving-workshop', village: 'basse_rive' as const, position: [-15, -4.5] as RoadPoint, halfWidth: 3.96, halfDepth: 3.64 },
  { id: 'br-rope-workshop', village: 'basse_rive' as const, position: [13.8, -5] as RoadPoint, halfWidth: 3.65, halfDepth: 3.36 },
  { id: 'br-bakery-workshop', village: 'basse_rive' as const, position: [-14, 13] as RoadPoint, halfWidth: 3.35, halfDepth: 3.08 },
  { id: 'br-lime-workshop', village: 'basse_rive' as const, position: [15, 9.5] as RoadPoint, halfWidth: 3.50, halfDepth: 3.22 },
] as const;

export const BASSE_RIVE_WORKSHOPS: readonly CraftWorkshopPlacement[] = LOCAL_BASSE_RIVE_WORKSHOPS.map(workshop => {
  const position = roadPointToWorld(workshop.village, workshop.position);
  const frontage = getBuildingRoadAccess(position, workshop.village, 'industry');
  return { ...workshop, position, frontage, yaw: frontage?.yaw ?? 0 };
});

const LOCAL_VILLAGE_PLOTS: readonly VillagePlotPlacement[] = [
  { id: 'vm-tiges', village: 'val_morne', center: [-34, 7.75], rows: 7, columns: 9 },
  { id: 'vm-lower', village: 'val_morne', center: [-34, 28.5], rows: 4, columns: 6 },
  { id: 'br-tissage', village: 'basse_rive', center: [-9, -19], rows: 5, columns: 7 },
  { id: 'ht-terraces', village: 'hautes_tiges', center: [50, -36], rows: 4, columns: 6 },
] as const;

export const VILLAGE_PLOTS: readonly VillagePlotPlacement[] = LOCAL_VILLAGE_PLOTS.map(plot => ({
  ...plot, center: roadPointToWorld(plot.village, plot.center),
}));

/**
 * Authored solid colliders for Basse-Rive props and tavern walls. This is the
 * single source of truth for both Rapier collision and pedestrian navigation;
 * otherwise NPCs can route through a collider that the player physically hits.
 * Elevated tavern lintel is intentionally excluded from the 2D ground navmesh.
 */
export interface VillageSolidObstacle {
  id: string;
  position: RoadPoint;
  halfWidth: number;
  halfDepth: number;
  halfHeight: number;
  centerYOffset: number;
}

const LOCAL_BASSE_RIVE_SOLID_OBSTACLES: readonly VillageSolidObstacle[] = [
  { id: 'br-cooperative-dining-table', position: [PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.x, PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.z],
    halfWidth: PHYSICAL_HOUSEHOLD_DINING_TABLE_BOUNDS.halfWidth, halfDepth: PHYSICAL_HOUSEHOLD_DINING_TABLE_BOUNDS.halfDepth,
    halfHeight: PHYSICAL_HOUSEHOLD_DINING_TABLE_BOUNDS.halfHeight, centerYOffset: PHYSICAL_HOUSEHOLD_DINING_TABLE_BOUNDS.centerYOffset },
  ...PHYSICAL_HOUSEHOLD_DINING_BENCHES.map(bench => ({ id: bench.id, position: [bench.position.x, bench.position.z] as RoadPoint,
    halfWidth: bench.halfWidth, halfDepth: bench.halfDepth, halfHeight: bench.halfHeight, centerYOffset: bench.centerYOffset })),
  { id: 'br-tavern-south-wall', position: [0, -9.55], halfWidth: 2.1, halfDepth: .07, halfHeight: 1.35, centerYOffset: 1.35 },
  { id: 'br-tavern-west-wall', position: [-2.05, -8], halfWidth: .07, halfDepth: 1.6, halfHeight: 1.35, centerYOffset: 1.35 },
  { id: 'br-tavern-east-wall', position: [2.05, -8], halfWidth: .07, halfDepth: 1.6, halfHeight: 1.35, centerYOffset: 1.35 },
  { id: 'br-tavern-front-left', position: [-1.325, -6.45], halfWidth: .775, halfDepth: .07, halfHeight: 1.35, centerYOffset: 1.35 },
  { id: 'br-tavern-front-right', position: [1.325, -6.45], halfWidth: .775, halfDepth: .07, halfHeight: 1.35, centerYOffset: 1.35 },
  { id: 'br-nora-low-crate', position: [-3, -2], halfWidth: 1.05, halfDepth: .525, halfHeight: .09, centerYOffset: .70 },
  { id: 'br-scrap-pallet', position: [5, 1], halfWidth: .5, halfDepth: .4, halfHeight: .45, centerYOffset: .45 },
  { id: 'br-craft-table', position: [6.1, 1.2], halfWidth: .5, halfDepth: .4, halfHeight: .45, centerYOffset: .45 },
  { id: 'br-repair-workbench', position: [2, 2], halfWidth: .9, halfDepth: .6, halfHeight: .5, centerYOffset: .50 },
  { id: 'br-workshop-barrel', position: [3.8, -5.6], halfWidth: .62, halfDepth: .62, halfHeight: .325, centerYOffset: .325 },
  { id: 'br-hemp-roll-rack', position: [10, 3.5], halfWidth: 1.2, halfDepth: .28, halfHeight: .26, centerYOffset: .26 },
  { id: 'br-hemp-market-stall', position: [7.2, -22], halfWidth: .72, halfDepth: .48, halfHeight: .95, centerYOffset: .95 },
  { id: 'br-compost-equipment-rack', position: [7.0, -29.1], halfWidth: .42, halfDepth: .26, halfHeight: .62, centerYOffset: .62 },
  { id: 'br-relay-post', position: [9, 0], halfWidth: .225, halfDepth: .225, halfHeight: 1.15, centerYOffset: 1.15 },
  ...HEMP_SEED_PROCESSING_LAYOUT.flatMap(station => [
    { id: `${station.id}-machine-solid`, position: station.position as RoadPoint, halfWidth: station.machineHalfWidth, halfDepth: station.machineHalfDepth, halfHeight: .42, centerYOffset: .42 },
    { id: `${station.id}-input-solid`, position: station.input.position as RoadPoint, halfWidth: station.input.halfWidth, halfDepth: station.input.halfDepth, halfHeight: .20, centerYOffset: .20 },
    { id: `${station.id}-output-solid`, position: station.output.position as RoadPoint, halfWidth: station.output.halfWidth, halfDepth: station.output.halfDepth, halfHeight: .20, centerYOffset: .20 },
  ]),
  { id: 'br-paper-water-reservoir', position: HEMP_PAPER_WATER_RESERVOIR_LAYOUT.position as RoadPoint, halfWidth: HEMP_PAPER_WATER_RESERVOIR_LAYOUT.halfWidth, halfDepth: HEMP_PAPER_WATER_RESERVOIR_LAYOUT.halfDepth, halfHeight: .38, centerYOffset: .38 },
  // Physical masonry well next to the compost yard. Its north-side interaction apron remains walkable.
  { id: 'br-compost-water-well', position: [5.7, -27.45], halfWidth: .48, halfDepth: .48, halfHeight: .42, centerYOffset: .42 },
];

export const BASSE_RIVE_SOLID_OBSTACLES: readonly VillageSolidObstacle[] = [
  ...LOCAL_BASSE_RIVE_SOLID_OBSTACLES.map(obstacle => ({
    ...obstacle,
    position: roadPointToWorld('basse_rive', obstacle.position),
  })),
  ...HEMP_LIME_CONSTRUCTION_SOLID_OBSTACLES.map(obstacle => ({ ...obstacle, position: obstacle.position as RoadPoint })),
  ...PHYSICAL_LIME_INDUSTRY_SOLID_OBSTACLES.map(obstacle => ({ ...obstacle, position: obstacle.position as RoadPoint })),
];

/** One non-overlapping work/idle station per resident, ordered to match the village roster. */
export const RESIDENT_STATIONS: Readonly<Record<VillageRoadId, readonly ResidentStation[]>> = {
  val_morne: [
    [-52, 18], [-50.25, 27], [-44.5, 36.5], [-38, 42], [-29, 44], [-18, 40],
    [-18.75, 25], [-21.5, 16.75], [-58, 1], [-53.64, 33.65], [-42, 5.75], [-30, 33.75],
  ].map(([x, z], index) => ({ id: `vm-station-${index + 1}`, village: 'val_morne', position: roadPointToWorld('val_morne', [x, z]), heading: (index % 4) * Math.PI / 2 })),
  basse_rive: [
    [-30, -27], [-22, -27], [-12, -28], [4, -26], [13.46, -23.85], [23, -24], [32, -6.75],
    [26.75, 1.25], [24, 4.65], [22, 25], [10, 29], [-2, 29], [-15, 26], [-29, 13.75],
  ].map(([x, z], index) => ({ id: `br-station-${index + 1}`, village: 'basse_rive', position: roadPointToWorld('basse_rive', [x, z]), heading: (index % 4) * Math.PI / 2 })),
  hautes_tiges: [
    [17, -43], [26, -46], [37, -47], [42.5, -38.7], [57, -34], [58, -22],
    [49, -9], [37, -5], [10, -12], [16, -20], [20.1, -38.2],
  ].map(([x, z], index) => ({ id: `ht-station-${index + 1}`, village: 'hautes_tiges', position: roadPointToWorld('hautes_tiges', [x, z]), heading: (index % 4) * Math.PI / 2 })),
};

export function getResidentStation(village: VillageRoadId, index: number): ResidentStation {
  const stations = RESIDENT_STATIONS[village];
  return stations[((Math.max(0, Math.floor(index)) % stations.length) + stations.length) % stations.length];
}

export interface LayoutIssue {
  code: 'duplicate-station' | 'station-road-clearance' | 'home-road-clearance' | 'yard-road-clearance' | 'workshop-road-clearance' | 'plot-road-clearance' | 'missing-road-frontage' | 'frontage-too-far';
  id: string;
  otherId?: string;
  actual: number;
  required: number;
}

export function getBuildingFootprintHalfExtents(building: VillageBuildingPlacement): [number, number] {
  if (building.kind === 'home') return [COTTAGE_GEOMETRY.halfWidth * building.scale, COTTAGE_GEOMETRY.halfDepth * building.scale];
  if (building.kind === 'teilleuse') return [3.45, 3.45];
  if (building.kind === 'drying') return [4.5, 2.9];
  if (building.kind === 'paper') return [4.0, 3.3];
  return [3.8, 2.9];
}

function cross2(a: RoadPoint, b: RoadPoint, c: RoadPoint): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function segmentsIntersect(a: RoadPoint, b: RoadPoint, c: RoadPoint, d: RoadPoint): boolean {
  const epsilon = 1e-8;
  const abC = cross2(a, b, c); const abD = cross2(a, b, d);
  const cdA = cross2(c, d, a); const cdB = cross2(c, d, b);
  if (((abC > epsilon && abD < -epsilon) || (abC < -epsilon && abD > epsilon))
    && ((cdA > epsilon && cdB < -epsilon) || (cdA < -epsilon && cdB > epsilon))) return true;
  const onSegment = (p: RoadPoint, q: RoadPoint, r: RoadPoint) =>
    Math.abs(cross2(p, q, r)) <= epsilon
    && r[0] >= Math.min(p[0], q[0]) - epsilon && r[0] <= Math.max(p[0], q[0]) + epsilon
    && r[1] >= Math.min(p[1], q[1]) - epsilon && r[1] <= Math.max(p[1], q[1]) + epsilon;
  return onSegment(a, b, c) || onSegment(a, b, d) || onSegment(c, d, a) || onSegment(c, d, b);
}

function segmentSegmentDistance(a: RoadPoint, b: RoadPoint, c: RoadPoint, d: RoadPoint): number {
  if (segmentsIntersect(a, b, c, d)) return 0;
  return Math.min(
    distancePointToSegment(a, c, d), distancePointToSegment(b, c, d),
    distancePointToSegment(c, a, b), distancePointToSegment(d, a, b),
  );
}

function pointAabbDistance(point: RoadPoint, halfWidth: number, halfDepth: number): number {
  return Math.hypot(Math.max(0, Math.abs(point[0]) - halfWidth), Math.max(0, Math.abs(point[1]) - halfDepth));
}

/** Exact 2D distance between a road centreline segment and an axis-aligned footprint. */
function segmentAabbDistance(a: RoadPoint, b: RoadPoint, halfWidth: number, halfDepth: number): number {
  if (pointAabbDistance(a, halfWidth, halfDepth) === 0 || pointAabbDistance(b, halfWidth, halfDepth) === 0) return 0;
  const topLeft: RoadPoint = [-halfWidth, -halfDepth];
  const topRight: RoadPoint = [halfWidth, -halfDepth];
  const bottomRight: RoadPoint = [halfWidth, halfDepth];
  const bottomLeft: RoadPoint = [-halfWidth, halfDepth];
  return Math.min(
    segmentSegmentDistance(a, b, topLeft, topRight),
    segmentSegmentDistance(a, b, topRight, bottomRight),
    segmentSegmentDistance(a, b, bottomRight, bottomLeft),
    segmentSegmentDistance(a, b, bottomLeft, topLeft),
  );
}

function roadCorridorHalfWidth(edge: RoadEdge): number {
  return edge.width / 2 + getRoadVisualShoulder(edge);
}

/** Signed clearance from a point to the outside edge of every rendered road ribbon. */
export function getRoadCorridorClearance(point: RoadPoint): number {
  if (!point.every(Number.isFinite)) return Number.NEGATIVE_INFINITY;
  let minimum = Number.POSITIVE_INFINITY;
  for (const edge of ROAD_EDGES) {
    const halfWidth = roadCorridorHalfWidth(edge);
    for (let index = 1; index < edge.points.length; index += 1) {
      minimum = Math.min(minimum, distancePointToSegment(point, edge.points[index - 1], edge.points[index]) - halfWidth);
    }
  }
  return minimum;
}

/**
 * Signed clearance between an oriented rectangular structure footprint and the
 * visible road ribbons, including their PBR gravel shoulders. Unlike a sampled
 * grid this computes the exact 2D segment-to-oriented-box distance.
 */
export function getFootprintRoadCorridorClearance(
  center: RoadPoint,
  halfWidth: number,
  halfDepth: number,
  yaw = 0,
): number {
  if (![...center, halfWidth, halfDepth, yaw].every(Number.isFinite) || halfWidth < 0 || halfDepth < 0) return Number.NEGATIVE_INFINITY;
  const cosine = Math.cos(yaw); const sine = Math.sin(yaw);
  const toLocal = (point: RoadPoint): RoadPoint => {
    const dx = point[0] - center[0]; const dz = point[1] - center[1];
    return [cosine * dx - sine * dz, sine * dx + cosine * dz];
  };
  let minimum = Number.POSITIVE_INFINITY;
  for (const edge of ROAD_EDGES) {
    const roadHalfWidth = roadCorridorHalfWidth(edge);
    for (let index = 1; index < edge.points.length; index += 1) {
      const a = toLocal(edge.points[index - 1]);
      const b = toLocal(edge.points[index]);
      minimum = Math.min(minimum, segmentAabbDistance(a, b, halfWidth, halfDepth) - roadHalfWidth);
      if (minimum < -0.001) return minimum;
    }
  }
  return minimum;
}

function plotRoadClearance(plot: VillagePlotPlacement): number {
  const halfWidth = plot.columns * .82 / 2 + .45;
  const halfDepth = plot.rows * .9 / 2 + .45;
  return getFootprintRoadCorridorClearance(plot.center, halfWidth, halfDepth);
}

export function validateVillageLayout(minStationSpacing = 3.7, stationRoadClearance = 0.9, structureRoadClearance = 0.35): LayoutIssue[] {
  const issues: LayoutIssue[] = [];
  for (const village of ['val_morne', 'basse_rive', 'hautes_tiges'] as const) {
    const stations = RESIDENT_STATIONS[village];
    for (let i = 0; i < stations.length; i += 1) {
      const station = stations[i];
      const clearance = getRoadCorridorClearance(station.position);
      if (clearance < stationRoadClearance) issues.push({ code: 'station-road-clearance', id: station.id, actual: clearance, required: stationRoadClearance });
      if (!isVillageWalkablePoint(station.position, 0.34)) {
        issues.push({ code: 'station-road-clearance', id: station.id, actual: 0, required: 0.34 });
      }
      for (let j = i + 1; j < stations.length; j += 1) {
        const other = stations[j];
        const distance = Math.hypot(station.position[0] - other.position[0], station.position[1] - other.position[1]);
        if (distance < minStationSpacing) issues.push({ code: 'duplicate-station', id: station.id, otherId: other.id, actual: distance, required: minStationSpacing });
      }
    }
  }
  for (const building of VILLAGE_BUILDINGS) {
    const [halfWidth, halfDepth] = getBuildingFootprintHalfExtents(building);
    const clearance = getFootprintRoadCorridorClearance(building.position, halfWidth, halfDepth, building.yaw);
    if (!building.frontage) issues.push({ code: 'missing-road-frontage', id: building.id, actual: Number.POSITIVE_INFINITY, required: 1 });
    else if (building.frontage.distance > (building.kind === 'home' ? 6.5 : 8)) issues.push({ code: 'frontage-too-far', id: building.id, actual: building.frontage.distance, required: building.kind === 'home' ? 6.5 : 8 });
    if (clearance < structureRoadClearance) {
      issues.push({ code: building.kind === 'home' ? 'home-road-clearance' : 'yard-road-clearance', id: building.id, actual: clearance, required: structureRoadClearance });
    }
  }
  for (const workshop of BASSE_RIVE_WORKSHOPS) {
    const clearance = getFootprintRoadCorridorClearance(workshop.position, workshop.halfWidth, workshop.halfDepth, workshop.yaw);
    if (!workshop.frontage || workshop.frontage.distance > 12) issues.push({ code: 'missing-road-frontage', id: workshop.id, actual: workshop.frontage?.distance ?? Number.POSITIVE_INFINITY, required: 12 });
    if (clearance < structureRoadClearance) issues.push({ code: 'workshop-road-clearance', id: workshop.id, actual: clearance, required: structureRoadClearance });
  }
  for (const plot of VILLAGE_PLOTS) {
    const clearance = plotRoadClearance(plot);
    if (clearance < structureRoadClearance) issues.push({ code: 'plot-road-clearance', id: plot.id, actual: clearance, required: structureRoadClearance });
  }
  return issues;
}

function distanceToRectangle(point: RoadPoint, center: RoadPoint, halfWidth: number, halfDepth: number, yaw = 0): number {
  const dx = point[0] - center[0];
  const dz = point[1] - center[1];
  const localX = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
  const localZ = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
  const outsideX = Math.max(0, Math.abs(localX) - halfWidth);
  const outsideZ = Math.max(0, Math.abs(localZ) - halfDepth);
  return Math.hypot(outsideX, outsideZ);
}

/**
 * Pedestrian collision query: roads remain traversable, while buildings,
 * workshops and crop plots are treated as solid, clearance-expanded obstacles.
 */
export function isPedestrianObstacleFreePoint(point: RoadPoint, clearance = 0.34): boolean {
  if (!Number.isFinite(point[0]) || !Number.isFinite(point[1]) || !Number.isFinite(clearance)) return false;
  const required = Math.max(0, clearance);
  for (const building of VILLAGE_BUILDINGS) {
    const [halfWidth, halfDepth] = getBuildingFootprintHalfExtents(building);
    if (distanceToRectangle(point, building.position, halfWidth, halfDepth, building.yaw) < required) return false;
  }
  for (const workshop of BASSE_RIVE_WORKSHOPS) {
    if (distanceToRectangle(point, workshop.position, workshop.halfWidth, workshop.halfDepth, workshop.yaw) < required) return false;
  }
  for (const plot of VILLAGE_PLOTS) {
    const halfWidth = plot.columns * 0.82 / 2 + 0.45;
    const halfDepth = plot.rows * 0.9 / 2 + 0.45;
    if (distanceToRectangle(point, plot.center, halfWidth, halfDepth) < required) return false;
  }
  for (const obstacle of BASSE_RIVE_SOLID_OBSTACLES) {
    if (distanceToRectangle(point, obstacle.position, obstacle.halfWidth, obstacle.halfDepth) < required) return false;
  }
  return true;
}

/**
 * Legacy strict point query used for work stations that must stay off road
 * shoulders. Pedestrian route planning uses isPedestrianObstacleFreePoint so
 * residents may legitimately cross or follow a public road.
 */
export function isVillageWalkablePoint(point: RoadPoint, clearance = 0.34): boolean {
  return Number.isFinite(clearance)
    && getRoadCorridorClearance(point) >= Math.max(0, clearance)
    && isPedestrianObstacleFreePoint(point, clearance);
}
