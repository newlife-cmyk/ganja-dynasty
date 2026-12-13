/**
 * Physical regional road graph shared by the economy, caravans and the 3D world.
 * Coordinates are metres on the continuous settlement plane. Service roads end
 * at loading yards, not at the centre of a house or a cultivated parcel.
 */
export type VillageRoadId = 'val_morne' | 'basse_rive' | 'hautes_tiges';
import { roadPointToWorld, villageForRoadNode } from './worldRegions';
export type RoadPoint = readonly [x: number, z: number];
export type RoadNodeId =
  | 'br_center' | 'br_north' | 'br_south' | 'br_west' | 'br_east' | 'br_nw' | 'br_ne' | 'br_sw' | 'br_se'
  | 'br_paper' | 'br_weave' | 'br_rope' | 'br_bakery' | 'br_habits' | 'br_homes_east'
  | 'vm_gate' | 'vm_center' | 'vm_farm' | 'vm_mill' | 'vm_north' | 'vm_drying' | 'vm_lower_plot' | 'vm_houses'
  | 'ht_gate' | 'ht_center' | 'ht_field' | 'ht_kiln' | 'ht_panel' | 'ht_east' | 'ht_south' | 'ht_houses'
  | 'br_market_junction' | 'br_market_spur_junction' | 'br_south_ht_junction' | 'br_east_home_junction'
  | 'vm_upper_service_junction' | 'vm_lower_service_junction' | 'vm_hamlet_service_junction'
  | 'ht_kiln_gate_junction' | 'ht_home_gate_junction';
export interface RoadEdge {
  id: string;
  from: RoadNodeId;
  to: RoadNodeId;
  points: readonly RoadPoint[];
  width: number;
  surface: 'packed-earth' | 'stone' | 'service';
  /** Baseline travel speed in m/s before condition and load penalties. */
  speed: number;
}
export interface RoadPathLeg { edgeId: string; forward: boolean; }
export interface RoadPath {
  from: VillageRoadId;
  to: VillageRoadId;
  legs: RoadPathLeg[];
  edgeIds: string[];
  distance: number;
  cost: number;
}
export type RoadConditionMap = Readonly<Record<string, number>>;

const LOCAL_ROAD_NODES: Readonly<Record<RoadNodeId, RoadPoint>> = {
  br_center: [0, 0], br_north: [0, -14], br_south: [0, 15], br_west: [-20, -11], br_east: [20, -10],
  br_nw: [-15, -12], br_ne: [15, -12], br_sw: [-14, 20], br_se: [15, 20],
  br_paper: [-30, -17], br_weave: [-9.7, -10], br_rope: [19.95, -1], br_bakery: [-18.65, 13.5], br_habits: [19.8, 13.5], br_homes_east: [25, 20],
  br_market_junction: [14.75, 0.75], br_market_spur_junction: [10.2, 18.4], br_south_ht_junction: [5.4545454545, 20], br_east_home_junction: [19, 20.2],
  vm_gate: [-22, 12], vm_center: [-28, 17], vm_farm: [-43, 16], vm_mill: [-16.5, 35],
  vm_north: [-36, 36], vm_drying: [-55, 8], vm_lower_plot: [-29, 36], vm_houses: [-32, 42],
  vm_upper_service_junction: [-42.2052980132, 25.7350993377],
  vm_lower_service_junction: [-41.5777777778, 33.4222222222],
  vm_hamlet_service_junction: [-34.6, 38.1],
  ht_gate: [22, -12], ht_center: [37, -25], ht_field: [45, -26], ht_kiln: [25, -42],
  ht_panel: [49, -18], ht_east: [53, -29], ht_south: [33, -42], ht_houses: [19, -17],
  ht_kiln_gate_junction: [35.5870307167, -27.9829351536],
  ht_home_gate_junction: [34.4950495050, -23.1782178218],
};

export const ROAD_NODES: Readonly<Record<RoadNodeId, RoadPoint>> = Object.fromEntries(
  (Object.entries(LOCAL_ROAD_NODES) as [RoadNodeId, RoadPoint][]).map(([id, point]) => [id, roadPointToWorld(villageForRoadNode(id), point)]),
) as Readonly<Record<RoadNodeId, RoadPoint>>;

const path = (...points: RoadPoint[]): readonly RoadPoint[] => points;

/** Base road corridors. At-grade intersections are expanded into graph nodes below. */
const LOCAL_ROAD_EDGES: readonly RoadEdge[] = [
  // Basse-Rive: the cross streets follow the workshop frontage and keep the homes clear.
  { id: 'br-main-north', from: 'br_center', to: 'br_north', points: path([0, 0], [0, -7], [0, -14]), width: 3.2, surface: 'stone', speed: 2.8 },
  { id: 'br-main-south', from: 'br_center', to: 'br_south', points: path([0, 0], [0, 8], [0, 15]), width: 3.2, surface: 'stone', speed: 2.8 },
  { id: 'br-main-west', from: 'br_center', to: 'br_west', points: path([0, 0], [-9, -11], [-20, -11]), width: 2.8, surface: 'stone', speed: 2.6 },
  { id: 'br-main-east', from: 'br_center', to: 'br_east', points: path([0, 0], [8.5, 1.5], [21, 0], [20.5, -9.5], [20, -10]), width: 2.8, surface: 'stone', speed: 2.6 },
  { id: 'br-nw-lane', from: 'br_north', to: 'br_nw', points: path([0, -14], [-15, -12]), width: 2.4, surface: 'packed-earth', speed: 2.2 },
  { id: 'br-ne-lane', from: 'br_north', to: 'br_ne', points: path([0, -14], [15, -12]), width: 2.4, surface: 'packed-earth', speed: 2.2 },
  { id: 'br-sw-lane', from: 'br_south', to: 'br_sw', points: path([0, 15], [-14, 20]), width: 2.4, surface: 'packed-earth', speed: 2.2 },
  { id: 'br-se-lane', from: 'br_south', to: 'br_se', points: path([0, 15], [15, 20]), width: 2.4, surface: 'packed-earth', speed: 2.2 },
  { id: 'br-west-val-morne', from: 'br_west', to: 'vm_gate', points: path([-20, -11], [-21, -9], [-22, 12]), width: 3.0, surface: 'packed-earth', speed: 2.5 },
  { id: 'br-north-val-morne', from: 'br_north', to: 'vm_gate', points: path([0, -14], [-23, -9.5], [-22, 12]), width: 2.5, surface: 'packed-earth', speed: 2.2 },
  // Val-Morne: lanes skirt the houses and pass the edges of the crop plots.
  { id: 'vm-gate-village', from: 'vm_gate', to: 'vm_center', points: path([-22, 12], [-28, 17]), width: 3.0, surface: 'packed-earth', speed: 2.5 },
  { id: 'vm-village-fields', from: 'vm_center', to: 'vm_farm', points: path([-28, 17], [-41.5, 12.5], [-43, 16]), width: 2.6, surface: 'packed-earth', speed: 2.2 },
  { id: 'vm-mill-service', from: 'vm_center', to: 'vm_mill', points: path([-28, 17], [-16, 32.5], [-16.5, 35]), width: 2.2, surface: 'service', speed: 1.8 },
  { id: 'vm-north-hamlet', from: 'vm_center', to: 'vm_north', points: path([-28, 17], [-34, 23], [-47.5, 27.5], [-40, 35], [-36, 36]), width: 2.4, surface: 'packed-earth', speed: 2.1 },
  { id: 'vm-drying-yard', from: 'vm_farm', to: 'vm_drying', points: path([-43, 16], [-53, 12], [-55, 8]), width: 2.0, surface: 'service', speed: 1.6 },
  { id: 'vm-lower-terrace', from: 'vm_farm', to: 'vm_lower_plot', points: path([-43, 16], [-41, 40.5], [-29, 36]), width: 2.0, surface: 'service', speed: 1.6 },
  { id: 'vm-home-lane', from: 'vm_north', to: 'vm_houses', points: path([-36, 36], [-34, 39], [-32, 42]), width: 1.9, surface: 'service', speed: 1.5 },
  // Hautes-Tiges: industrial service lanes skirt the dwellings and cultivated terrace.
  { id: 'br-east-hautes-tiges', from: 'br_east', to: 'ht_gate', points: path([20, -10], [22, -12]), width: 3.0, surface: 'packed-earth', speed: 2.5 },
  { id: 'br-south-hautes-tiges', from: 'br_south', to: 'ht_gate', points: path([0, 15], [20.5, -1], [22, -12]), width: 2.5, surface: 'packed-earth', speed: 2.2 },
  { id: 'ht-gate-village', from: 'ht_gate', to: 'ht_center', points: path([22, -12], [25.5, -5.5], [31.5, -10], [36.5, -32], [37, -25]), width: 3.0, surface: 'packed-earth', speed: 2.5 },
  { id: 'ht-field-road', from: 'ht_center', to: 'ht_field', points: path([37, -25], [45, -26]), width: 2.6, surface: 'packed-earth', speed: 2.2 },
  { id: 'ht-kiln-service', from: 'ht_center', to: 'ht_kiln', points: path([37, -25], [28, -44], [25, -42]), width: 2.0, surface: 'service', speed: 1.6 },
  { id: 'ht-panel-service', from: 'ht_center', to: 'ht_panel', points: path([37, -25], [49, -18]), width: 2.0, surface: 'service', speed: 1.6 },
  { id: 'ht-east-terrace', from: 'ht_field', to: 'ht_east', points: path([45, -26], [53, -29]), width: 2.0, surface: 'service', speed: 1.6 },
  { id: 'ht-south-hamlet', from: 'ht_field', to: 'ht_south', points: path([45, -26], [33, -42]), width: 2.2, surface: 'packed-earth', speed: 1.8 },
  { id: 'ht-home-lane', from: 'ht_center', to: 'ht_houses', points: path([37, -25], [31.5, -21], [19, -17]), width: 1.9, surface: 'service', speed: 1.5 },
  // Southern perimeter connector links the two residential/service lanes without crossing plots or workshops.
  { id: 'br-south-ring', from: 'br_sw', to: 'br_se', points: path([-14, 20], [0, 20], [15, 20]), width: 2.0, surface: 'packed-earth', speed: 1.9 },
  { id: 'br-east-residential-lane', from: 'br_se', to: 'br_homes_east', points: path([15, 20], [19, 20.2], [25, 20]), width: 1.9, surface: 'packed-earth', speed: 1.65 },
  { id: 'br-paper-loading', from: 'br_nw', to: 'br_paper', points: path([-15, -12], [-16.5, -18], [-17.2, -22.5], [-28, -23.5], [-30, -17]), width: 1.9, surface: 'service', speed: 1.5 },
  { id: 'br-market-loading', from: 'br_market_spur_junction', to: 'br_market_junction', points: path([10.2, 18.4], [9.8, 14], [9.4, 9.5], [10.0, 5.0], [11.5, 2.0], [14.75, 0.75]), width: 1.9, surface: 'service', speed: 1.5 },
  // Workshop access spurs stay outside the measured building footprints.
  { id: 'br-weaving-loading', from: 'br_west', to: 'br_weave', points: path([-20, -11], [-15.5, -10], [-9.7, -10]), width: 1.9, surface: 'service', speed: 1.45 },
  { id: 'br-rope-loading', from: 'br_east', to: 'br_rope', points: path([20, -10], [19.95, -5.5], [19.95, -1]), width: 1.9, surface: 'service', speed: 1.45 },
  { id: 'br-bakery-loading', from: 'br_sw', to: 'br_bakery', points: path([-14, 20], [-18.65, 19.4], [-18.65, 13.5]), width: 1.9, surface: 'service', speed: 1.45 },
  { id: 'br-habits-loading', from: 'br_east_home_junction', to: 'br_habits', points: path([19, 20.2], [19.8, 13.5]), width: 1.9, surface: 'service', speed: 1.45 },
] as const;

const REGIONAL_CORRIDOR_POINTS: Readonly<Record<string, readonly RoadPoint[]>> = {
  // Two separated western corridors converge only at the Val-Morne entrance.
  'br-west-val-morne': path([-20, -11], [-25, -7.5], [-34, -8.5], [-43, -21], [-57, -38], [-90, -62], [-139, -44], [-182, 4], [-219, 78], [-244, 160]),
  'br-north-val-morne': path([0, -14], [-18, -57], [-62, -100], [-118, -112], [-171, -82], [-213, -28], [-238, 65], [-244, 160]),
  // Eastern and southern feeders form the return loop around Hautes-Tiges.
  'br-east-hautes-tiges': path([20, -10], [55, -38], [98, -76], [145, -118], [193, -156], [242, -192], [245, -192]),
  'br-south-hautes-tiges': path([0, 15], [36, 48], [80, 73], [128, 80], [174, 51], [214, -2], [233, -96], [242, -155], [245, -192]),
};

function regionForEdge(edge: RoadEdge): VillageRoadId {
  return villageForRoadNode(edge.from);
}

interface RoadIntersectionSplit {
  nodeId: RoadNodeId;
  point: RoadPoint;
}

/**
 * At-grade crossings that were previously visible in the road meshes but absent
 * from the navigation graph. Each one is now a real graph node, so pedestrians
 * and freight carts can turn there instead of crossing an invisible barrier.
 * Coordinates are authored in the source region of the edge being split.
 */
const ROAD_INTERSECTION_SPLITS: Readonly<Record<string, readonly RoadIntersectionSplit[]>> = {
  'br-main-east': [{ nodeId: 'br_market_junction', point: [14.75, 0.75] }],
  'br-south-ring': [{ nodeId: 'br_south_ht_junction', point: [5.4545454545, 20] }],
  'br-se-lane': [{ nodeId: 'br_market_spur_junction', point: [10.2, 18.4] }],
  'br-south-hautes-tiges': [{ nodeId: 'br_south_ht_junction', point: [5.4545454545, 20] }],
  'br-east-residential-lane': [{ nodeId: 'br_east_home_junction', point: [19, 20.2] }],
  'vm-north-hamlet': [
    { nodeId: 'vm_upper_service_junction', point: [-42.2052980132, 25.7350993377] },
    { nodeId: 'vm_lower_service_junction', point: [-41.5777777778, 33.4222222222] },
  ],
  'vm-lower-terrace': [
    { nodeId: 'vm_upper_service_junction', point: [-42.2052980132, 25.7350993377] },
    { nodeId: 'vm_lower_service_junction', point: [-41.5777777778, 33.4222222222] },
    { nodeId: 'vm_hamlet_service_junction', point: [-34.6, 38.1] },
  ],
  'vm-home-lane': [{ nodeId: 'vm_hamlet_service_junction', point: [-34.6, 38.1] }],
  'ht-gate-village': [
    { nodeId: 'ht_home_gate_junction', point: [34.4950495050, -23.1782178218] },
    { nodeId: 'ht_kiln_gate_junction', point: [35.5870307167, -27.9829351536] },
  ],
  'ht-kiln-service': [{ nodeId: 'ht_kiln_gate_junction', point: [35.5870307167, -27.9829351536] }],
  'ht-home-lane': [{ nodeId: 'ht_home_gate_junction', point: [34.4950495050, -23.1782178218] }],
};

function projectDistanceOnPolyline(point: RoadPoint, points: readonly RoadPoint[]): { distance: number; lateral: number } {
  let travelled = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  let bestLateral = Number.POSITIVE_INFINITY;
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1];
    const b = points[index];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const length = Math.hypot(dx, dz);
    if (length <= 1e-8) continue;
    const t = Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / (length * length)));
    const projected: RoadPoint = [a[0] + dx * t, a[1] + dz * t];
    const lateral = Math.hypot(point[0] - projected[0], point[1] - projected[1]);
    if (lateral < bestLateral) {
      bestLateral = lateral;
      bestDistance = travelled + length * t;
    }
    travelled += length;
  }
  return { distance: bestDistance, lateral: bestLateral };
}

function splitRoadEdgeAtJunctions(edge: RoadEdge): RoadEdge[] {
  const sourcePoints = REGIONAL_CORRIDOR_POINTS[edge.id] ?? edge.points;
  const definitions = ROAD_INTERSECTION_SPLITS[edge.id] ?? [];
  if (!definitions.length) return [{ ...edge, points: sourcePoints }];

  const totalLength = sourcePoints.slice(1).reduce((sum, point, index) =>
    sum + Math.hypot(point[0] - sourcePoints[index][0], point[1] - sourcePoints[index][1]), 0);
  const projected = definitions.map(definition => {
    const sample = projectDistanceOnPolyline(definition.point, sourcePoints);
    if (!Number.isFinite(sample.distance) || sample.lateral > 0.035) {
      throw new Error(`Road split ${definition.nodeId} is ${sample.lateral.toFixed(3)}m away from ${edge.id}`);
    }
    return { ...definition, distance: sample.distance };
  }).sort((a, b) => a.distance - b.distance);

  for (let index = 1; index < projected.length; index += 1) {
    if (projected[index].distance - projected[index - 1].distance < 1.25) {
      throw new Error(`Road junctions are too close on ${edge.id}`);
    }
  }

  const cumulative: number[] = [0];
  for (let index = 1; index < sourcePoints.length; index += 1) {
    cumulative.push(cumulative[index - 1] + Math.hypot(
      sourcePoints[index][0] - sourcePoints[index - 1][0],
      sourcePoints[index][1] - sourcePoints[index - 1][1],
    ));
  }
  const controls = [
    { nodeId: edge.from, point: sourcePoints[0], distance: 0 },
    ...projected,
    { nodeId: edge.to, point: sourcePoints[sourcePoints.length - 1], distance: totalLength },
  ];

  return controls.slice(1).map((end, index) => {
    const start = controls[index];
    const interior = sourcePoints.filter((_, pointIndex) => {
      if (pointIndex === 0 || pointIndex === sourcePoints.length - 1) return false;
      return cumulative[pointIndex] > start.distance + 1e-5 && cumulative[pointIndex] < end.distance - 1e-5;
    });
    const points = [start.point, ...interior, end.point];
    return {
      ...edge,
      id: index === 0 ? edge.id : `${edge.id}--${end.nodeId}`,
      from: start.nodeId,
      to: end.nodeId,
      points,
    };
  });
}

const EXPANDED_LOCAL_ROAD_EDGES = LOCAL_ROAD_EDGES.flatMap(splitRoadEdgeAtJunctions);

export const ROAD_EDGES: readonly RoadEdge[] = EXPANDED_LOCAL_ROAD_EDGES.map(edge => {
  const region = regionForEdge(edge);
  const worldPoints = edge.points.map(point => roadPointToWorld(region, point));
  // Endpoints are authoritative in ROAD_NODES. The same coordinates drive
  // meshes, frontage projection and pathfinding, including inserted junctions.
  return {
    ...edge,
    points: [ROAD_NODES[edge.from], ...worldPoints.slice(1, -1), ROAD_NODES[edge.to]],
  };
});

export interface RoadJunction {
  nodeId: RoadNodeId;
  point: RoadPoint;
  edgeIds: readonly string[];
  degree: number;
}

const ROAD_NODE_CONNECTIONS = new Map<RoadNodeId, string[]>();
for (const nodeId of Object.keys(ROAD_NODES) as RoadNodeId[]) ROAD_NODE_CONNECTIONS.set(nodeId, []);
for (const edge of ROAD_EDGES) {
  ROAD_NODE_CONNECTIONS.get(edge.from)?.push(edge.id);
  ROAD_NODE_CONNECTIONS.get(edge.to)?.push(edge.id);
}

/** All real three-or-more-way junctions; used by navigation audits and 3D junction aprons. */
export const ROAD_JUNCTIONS: readonly RoadJunction[] = Object.freeze(
  [...ROAD_NODE_CONNECTIONS.entries()]
    .filter(([, edgeIds]) => edgeIds.length >= 3)
    .map(([nodeId, edgeIds]) => ({ nodeId, point: ROAD_NODES[nodeId], edgeIds, degree: edgeIds.length })),
);

export interface UnconnectedRoadIntersection {
  edgeA: string;
  edgeB: string;
  point: RoadPoint;
}

function segmentIntersection(a: RoadPoint, b: RoadPoint, c: RoadPoint, d: RoadPoint): RoadPoint | null {
  const abX = b[0] - a[0];
  const abZ = b[1] - a[1];
  const cdX = d[0] - c[0];
  const cdZ = d[1] - c[1];
  const denominator = abX * cdZ - abZ * cdX;
  if (Math.abs(denominator) < 1e-9) return null;
  const acX = c[0] - a[0];
  const acZ = c[1] - a[1];
  const t = (acX * cdZ - acZ * cdX) / denominator;
  const u = (acX * abZ - acZ * abX) / denominator;
  if (t < -1e-6 || t > 1 + 1e-6 || u < -1e-6 || u > 1 + 1e-6) return null;
  return [a[0] + abX * t, a[1] + abZ * t];
}

/**
 * Finds visual road crossings that are not graph junctions. Crossings at a
 * shared endpoint node are valid; every other centre-line intersection is a
 * topology defect and would leave carts unable to turn at a visible crossing.
 */
export function findUnconnectedRoadIntersections(edges: readonly RoadEdge[] = ROAD_EDGES): UnconnectedRoadIntersection[] {
  const issues: UnconnectedRoadIntersection[] = [];
  const seen = new Set<string>();
  for (let aIndex = 0; aIndex < edges.length; aIndex += 1) {
    const edgeA = edges[aIndex];
    for (let bIndex = aIndex + 1; bIndex < edges.length; bIndex += 1) {
      const edgeB = edges[bIndex];
      const sharedNodes = [edgeA.from, edgeA.to].filter(nodeId => nodeId === edgeB.from || nodeId === edgeB.to);
      for (let aSegment = 1; aSegment < edgeA.points.length; aSegment += 1) {
        for (let bSegment = 1; bSegment < edgeB.points.length; bSegment += 1) {
          const point = segmentIntersection(
            edgeA.points[aSegment - 1], edgeA.points[aSegment],
            edgeB.points[bSegment - 1], edgeB.points[bSegment],
          );
          if (!point) continue;
          const joinsAtSharedNode = sharedNodes.some(nodeId =>
            Math.hypot(point[0] - ROAD_NODES[nodeId][0], point[1] - ROAD_NODES[nodeId][1]) < 0.04,
          );
          if (joinsAtSharedNode) continue;
          const key = [edgeA.id, edgeB.id, point[0].toFixed(3), point[1].toFixed(3)].join('|');
          if (seen.has(key)) continue;
          seen.add(key);
          issues.push({ edgeA: edgeA.id, edgeB: edgeB.id, point });
        }
      }
    }
  }
  return issues;
}

export const VILLAGE_ROAD_NODES: Readonly<Record<VillageRoadId, RoadNodeId>> = {
  basse_rive: 'br_center',
  val_morne: 'vm_center',
  hautes_tiges: 'ht_center',
};

export function roadEdgeLength(edge: RoadEdge): number {
  let length = 0;
  for (let i = 1; i < edge.points.length; i += 1) {
    const a = edge.points[i - 1]; const b = edge.points[i];
    length += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return length;
}

function normalizedCondition(value: number | undefined): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, value as number)) : 100;
}

/** Deterministic Dijkstra; returned leg directions preserve edge orientation through the graph. */
export function findRoadPath(
  from: VillageRoadId,
  to: VillageRoadId,
  condition: RoadConditionMap = {},
  options: { allowClosed?: boolean; avoidService?: boolean } = {},
): RoadPath | null {
  const start = VILLAGE_ROAD_NODES[from]; const goal = VILLAGE_ROAD_NODES[to];
  if (start === goal) return { from, to, legs: [], edgeIds: [], distance: 0, cost: 0 };
  const distance = new Map<RoadNodeId, number>([[start, 0]]);
  const previous = new Map<RoadNodeId, { node: RoadNodeId; edge: RoadEdge; forward: boolean }>();
  const pending = new Set<RoadNodeId>(Object.keys(ROAD_NODES) as RoadNodeId[]);
  while (pending.size) {
    let current: RoadNodeId | null = null; let best = Number.POSITIVE_INFINITY;
    for (const node of pending) {
      const candidate = distance.get(node) ?? Number.POSITIVE_INFINITY;
      if (candidate < best) { best = candidate; current = node; }
    }
    if (!current || !Number.isFinite(best)) break;
    if (current === goal) break;
    pending.delete(current);
    for (const edge of ROAD_EDGES) {
      const forward = edge.from === current;
      if (!forward && edge.to !== current) continue;
      const conditionValue = normalizedCondition(condition[edge.id]);
      if (!options.allowClosed && conditionValue <= 0) continue;
      if (options.avoidService && edge.surface === 'service') continue;
      const neighbour = forward ? edge.to : edge.from;
      if (!pending.has(neighbour)) continue;
      const conditionPenalty = 1 + ((100 - conditionValue) / 100) * 1.9;
      const surfacePenalty = edge.surface === 'service' ? 1.22 : 1;
      const candidateCost = best + roadEdgeLength(edge) * conditionPenalty * surfacePenalty / Math.max(0.5, edge.speed);
      if (candidateCost < (distance.get(neighbour) ?? Number.POSITIVE_INFINITY)) {
        distance.set(neighbour, candidateCost);
        previous.set(neighbour, { node: current, edge, forward });
      }
    }
  }
  if (!previous.has(goal)) return null;
  const reverseLegs: RoadPathLeg[] = [];
  let cursor = goal;
  while (cursor !== start) {
    const step = previous.get(cursor);
    if (!step) return null;
    reverseLegs.push({ edgeId: step.edge.id, forward: step.forward });
    cursor = step.node;
  }
  const legs = reverseLegs.reverse();
  const distanceMetres = legs.reduce((sum, leg) => sum + roadEdgeLength(ROAD_EDGES.find(edge => edge.id === leg.edgeId)!), 0);
  return { from, to, legs, edgeIds: legs.map(leg => leg.edgeId), distance: distanceMetres, cost: distance.get(goal) ?? 0 };
}

export function getRoadEdgesByIds(ids: readonly string[]): RoadEdge[] {
  const lookup = new Map(ROAD_EDGES.map(edge => [edge.id, edge]));
  return ids.map(id => lookup.get(id)).filter((edge): edge is RoadEdge => Boolean(edge));
}

/** Returns a world-space point and heading on an ordered path, using saved directions when provided. */
export function pointOnRoadPath(
  edgeIds: readonly string[],
  progress: number,
  directions?: readonly boolean[],
): { x: number; z: number; yaw: number } | null {
  const t = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const edges = getRoadEdgesByIds(edgeIds);
  if (!edges.length) return null;
  const lengths = edges.map(roadEdgeLength); const total = lengths.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return null;
  let remaining = total * t;
  for (let index = 0; index < edges.length; index += 1) {
    const edge = edges[index]; const legLength = lengths[index];
    if (remaining > legLength && index < edges.length - 1) { remaining -= legLength; continue; }
    const forward = directions?.[index] ?? (index === 0 || edges[index - 1]?.to === edge.from);
    const oriented = forward ? edge.points : [...edge.points].reverse();
    let segmentRemaining = remaining;
    for (let j = 1; j < oriented.length; j += 1) {
      const a = oriented[j - 1]; const b = oriented[j];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (segmentRemaining <= length || j === oriented.length - 1) {
        const local = length > 0 ? Math.max(0, Math.min(1, segmentRemaining / length)) : 0;
        return {
          x: a[0] + (b[0] - a[0]) * local,
          z: a[1] + (b[1] - a[1]) * local,
          yaw: Math.atan2(b[0] - a[0], b[1] - a[1]),
        };
      }
      segmentRemaining -= length;
    }
  }
  const last = edges[edges.length - 1];
  const forward = directions?.[edges.length - 1] ?? true;
  const end = forward ? last.points[last.points.length - 1] : last.points[0];
  return { x: end[0], z: end[1], yaw: 0 };
}

export function distancePointToSegment(point: RoadPoint, a: RoadPoint, b: RoadPoint): number {
  const dx = b[0] - a[0]; const dz = b[1] - a[1]; const length2 = dx * dx + dz * dz;
  const t = length2 > 0 ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / length2)) : 0;
  return Math.hypot(point[0] - (a[0] + dx * t), point[1] - (a[1] + dz * t));
}

export function distanceToRoadNetwork(point: RoadPoint, edges: readonly RoadEdge[] = ROAD_EDGES): number {
  let minimum = Number.POSITIVE_INFINITY;
  for (const edge of edges) for (let i = 1; i < edge.points.length; i += 1) {
    minimum = Math.min(minimum, distancePointToSegment(point, edge.points[i - 1], edge.points[i]) - edge.width / 2);
  }
  return Math.max(0, minimum);
}

export function initialRoadConditions(): Record<string, number> {
  return Object.fromEntries(ROAD_EDGES.map(edge => [edge.id, 100]));
}

export function normalizeRoadConditions(value: unknown): Record<string, number> {
  const source = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return Object.fromEntries(ROAD_EDGES.map(edge => {
    const raw = source[edge.id];
    return [edge.id, typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 100];
  }));
}
