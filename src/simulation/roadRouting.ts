/**
 * Hierarchical settlement road routing.
 *
 * Design notes:
 * - The regional graph is the strategic layer (X4-style corridors and feeders).
 * - Road profiles encode capacity, priority and permitted users (Satisfactory-style logistics).
 * - A* / Dijkstra graph traversal plans the route; local crowd steering remains a separate layer
 *   (Recast/Detour-style separation of global path planning and local avoidance).
 * - Arbitrary world positions connect to the graph through short access links, so buildings do not
 *   need to sit exactly on a road centreline.
 */
import {
  ROAD_EDGES,
  ROAD_NODES,
  VILLAGE_ROAD_NODES,
  roadEdgeLength,
  distancePointToSegment,
  type RoadConditionMap,
  type RoadEdge,
  type RoadNodeId,
  type RoadPathLeg,
  type RoadPoint,
  type VillageRoadId,
} from './roadNetwork';

export type RoadTier = 'regional' | 'main' | 'local' | 'service';
export type RoadTravelMode = 'pedestrian' | 'cart';
export type RoadDirection = 'both' | 'forward' | 'reverse';

export interface RoadProfile {
  tier: RoadTier;
  capacity: number;
  priority: number;
  pedestrianAccess: boolean;
  cartAccess: boolean;
  /** Vehicle flow direction follows the edge's from -> to point order. */
  cartDirection: RoadDirection;
  pedestrianSpeedFactor: number;
  cartSpeedFactor: number;
  /** Visual width outside the drivable surface, in metres. */
  shoulder: number;
}

export type RoadTrafficMap = Readonly<Record<string, number>>;

export interface RoadRoutingOptions {
  mode?: RoadTravelMode;
  condition?: RoadConditionMap;
  traffic?: RoadTrafficMap;
  allowClosed?: boolean;
  avoidService?: boolean;
  maxSnapDistance?: number;
  maxCandidates?: number;
}

export interface RoadRoutePlan {
  edgeIds: string[];
  legs: RoadPathLeg[];
  points: RoadPoint[];
  distance: number;
  cost: number;
  estimatedSeconds: number;
  accessDistance: number;
  tiers: Record<RoadTier, number>;
}

export interface RoadProjection {
  edgeId: string;
  point: RoadPoint;
  distance: number;
  along: number;
  segmentIndex: number;
  segmentT: number;
}

interface EdgeAdjacency {
  edge: RoadEdge;
  forward: boolean;
  next: RoadNodeId;
}

interface NodePath {
  legs: RoadPathLeg[];
  distance: number;
  seconds: number;
}

interface HeapEntry { node: RoadNodeId; score: number; }

class MinHeap {
  private items: HeapEntry[] = [];
  get size(): number { return this.items.length; }
  push(entry: HeapEntry): void {
    const items = this.items;
    items.push(entry);
    let index = items.length - 1;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (items[parent].score <= entry.score) break;
      items[index] = items[parent]; index = parent;
    }
    items[index] = entry;
  }
  pop(): HeapEntry | null {
    const items = this.items;
    if (!items.length) return null;
    const result = items[0];
    const tail = items.pop()!;
    if (items.length) {
      let index = 0;
      while (true) {
        const left = index * 2 + 1;
        const right = left + 1;
        let smallest = index;
        if (left < items.length && items[left].score < items[smallest].score) smallest = left;
        if (right < items.length && items[right].score < items[smallest].score) smallest = right;
        if (smallest === index) break;
        items[index] = items[smallest]; index = smallest;
      }
      items[index] = tail;
    }
    return result;
  }
}

function classifyEdge(edge: RoadEdge): RoadTier {
  if (edge.surface === 'service') return 'service';
  if (edge.id === 'br-west-val-morne' || edge.id === 'br-north-val-morne'
    || edge.id === 'br-east-hautes-tiges' || edge.id.startsWith('br-south-hautes-tiges')) return 'regional';
  if (edge.surface === 'stone' || edge.width >= 2.8 || edge.id.includes('gate-village')) return 'main';
  return 'local';
}

function createProfile(edge: RoadEdge): RoadProfile {
  const tier = classifyEdge(edge);
  switch (tier) {
    case 'regional': {
      // Paired regional feeders form a directional loop for loaded carts, like
      // X4's one-way highways. Pedestrians remain bidirectional on the same roads.
      const cartDirection: RoadDirection = edge.id === 'br-west-val-morne' || edge.id === 'br-east-hautes-tiges'
        ? 'forward'
        : edge.id === 'br-north-val-morne' || edge.id.startsWith('br-south-hautes-tiges')
          ? 'reverse'
          : 'both';
      return { tier, capacity: 14, priority: 4, pedestrianAccess: true, cartAccess: true, cartDirection, pedestrianSpeedFactor: 1.04, cartSpeedFactor: 1.16, shoulder: 0.5 };
    }
    case 'main':
      return { tier, capacity: 10, priority: 3, pedestrianAccess: true, cartAccess: true, cartDirection: 'both', pedestrianSpeedFactor: 1.0, cartSpeedFactor: 1.04, shoulder: 0.34 };
    case 'local':
      return { tier, capacity: 6, priority: 2, pedestrianAccess: true, cartAccess: edge.width >= 1.8, cartDirection: 'both', pedestrianSpeedFactor: 0.96, cartSpeedFactor: 0.9, shoulder: 0.2 };
    case 'service':
      return { tier, capacity: 3, priority: 1, pedestrianAccess: true, cartAccess: edge.width >= 1.8, cartDirection: 'both', pedestrianSpeedFactor: 0.86, cartSpeedFactor: 0.76, shoulder: 0.12 };
  }
}

const EDGE_BY_ID = new Map(ROAD_EDGES.map(edge => [edge.id, edge]));
const PROFILE_BY_ID = new Map(ROAD_EDGES.map(edge => [edge.id, createProfile(edge)]));
const LENGTH_BY_ID = new Map(ROAD_EDGES.map(edge => [edge.id, roadEdgeLength(edge)]));
const ADJACENCY = new Map<RoadNodeId, EdgeAdjacency[]>();
for (const node of Object.keys(ROAD_NODES) as RoadNodeId[]) ADJACENCY.set(node, []);
for (const edge of ROAD_EDGES) {
  ADJACENCY.get(edge.from)?.push({ edge, forward: true, next: edge.to });
  ADJACENCY.get(edge.to)?.push({ edge, forward: false, next: edge.from });
}

export const ROAD_PROFILES: Readonly<Record<string, RoadProfile>> = Object.freeze(
  Object.fromEntries(ROAD_EDGES.map(edge => [edge.id, PROFILE_BY_ID.get(edge.id)!])),
);

export function getRoadProfile(edgeOrId: RoadEdge | string): RoadProfile | null {
  const id = typeof edgeOrId === 'string' ? edgeOrId : edgeOrId.id;
  return PROFILE_BY_ID.get(id) ?? null;
}

/** Minimum gravel shoulder rendered on every road ribbon and junction apron. */
export const ROAD_VISUAL_MIN_SHOULDER = 0.28;

/** The one shared physical width of the visible road corridor, in metres. */
export function getRoadVisualShoulder(edgeOrId: RoadEdge | string): number {
  return Math.max(ROAD_VISUAL_MIN_SHOULDER, getRoadProfile(edgeOrId)?.shoulder ?? 0.2);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function edgeAllows(edge: RoadEdge, forward: boolean, mode: RoadTravelMode, options: RoadRoutingOptions): boolean {
  const profile = PROFILE_BY_ID.get(edge.id);
  if (!profile) return false;
  if (options.avoidService && profile.tier === 'service') return false;
  if (mode === 'pedestrian') return profile.pedestrianAccess;
  if (!profile.cartAccess) return false;
  return profile.cartDirection === 'both'
    || (profile.cartDirection === 'forward' && forward)
    || (profile.cartDirection === 'reverse' && !forward);
}

function edgeTravelSeconds(edge: RoadEdge, distance: number, mode: RoadTravelMode, options: RoadRoutingOptions): number {
  if (distance <= 0) return 0;
  const profile = PROFILE_BY_ID.get(edge.id)!;
  const conditionRaw = options.condition?.[edge.id];
  const condition = Number.isFinite(conditionRaw) ? clamp(conditionRaw as number, 0, 100) : 100;
  const occupancyRaw = options.traffic?.[edge.id];
  const occupancy = Number.isFinite(occupancyRaw) ? Math.max(0, occupancyRaw as number) : 0;
  const capacityRatio = occupancy / Math.max(1, profile.capacity);
  const congestion = 1 + Math.pow(Math.max(0, capacityRatio - 0.45), 2) * 2.4;
  const wear = 1 + ((100 - condition) / 100) * 1.8;
  const modeFactor = mode === 'cart' ? profile.cartSpeedFactor : profile.pedestrianSpeedFactor;
  const baseSpeed = Math.max(0.55, edge.speed * modeFactor);
  const serviceBias = profile.tier === 'service' && mode === 'pedestrian' ? 1.08 : 1;
  return (distance / baseSpeed) * wear * congestion * serviceBias;
}

function edgeUsable(edge: RoadEdge, forward: boolean, options: RoadRoutingOptions): boolean {
  const raw = options.condition?.[edge.id];
  const condition = Number.isFinite(raw) ? clamp(raw as number, 0, 100) : 100;
  if (!options.allowClosed && condition <= 0) return false;
  return edgeAllows(edge, forward, options.mode ?? 'pedestrian', options);
}

function findNodePath(from: RoadNodeId, to: RoadNodeId, options: RoadRoutingOptions): NodePath | null {
  const mode = options.mode ?? 'pedestrian';
  if (from === to) return { legs: [], distance: 0, seconds: 0 };
  const costs = new Map<RoadNodeId, number>([[from, 0]]);
  const previous = new Map<RoadNodeId, { node: RoadNodeId; edge: RoadEdge; forward: boolean }>();
  const heap = new MinHeap();
  heap.push({ node: from, score: 0 });
  const settled = new Set<RoadNodeId>();

  while (heap.size) {
    const entry = heap.pop()!;
    if (settled.has(entry.node)) continue;
    settled.add(entry.node);
    if (entry.node === to) break;
    const baseCost = costs.get(entry.node) ?? Number.POSITIVE_INFINITY;
    for (const adjacent of ADJACENCY.get(entry.node) ?? []) {
      const { edge, forward, next } = adjacent;
      if (settled.has(next) || !edgeUsable(edge, forward, options)) continue;
      const seconds = edgeTravelSeconds(edge, LENGTH_BY_ID.get(edge.id)!, mode, options);
      // A tiny preference for higher-order corridors breaks near-equal route ties
      // toward legible trunk roads without forcing a materially longer detour.
      const tier = PROFILE_BY_ID.get(edge.id)!.tier;
      const hierarchyBias = tier === 'regional' ? 0.985 : tier === 'main' ? 0.992 : 1;
      const candidate = baseCost + seconds * hierarchyBias;
      if (candidate + 1e-8 >= (costs.get(next) ?? Number.POSITIVE_INFINITY)) continue;
      costs.set(next, candidate);
      previous.set(next, { node: entry.node, edge, forward });
      heap.push({ node: next, score: candidate });
    }
  }

  if (!previous.has(to)) return null;
  const reverse: RoadPathLeg[] = [];
  let cursor = to;
  while (cursor !== from) {
    const step = previous.get(cursor);
    if (!step) return null;
    reverse.push({ edgeId: step.edge.id, forward: step.forward });
    cursor = step.node;
  }
  const legs = reverse.reverse();
  let distance = 0;
  let seconds = 0;
  for (const leg of legs) {
    const edge = EDGE_BY_ID.get(leg.edgeId)!;
    const length = LENGTH_BY_ID.get(edge.id)!;
    distance += length;
    seconds += edgeTravelSeconds(edge, length, mode, options);
  }
  return { legs, distance, seconds };
}

/** Strategic village-to-village route used by the freight economy and caravans. */
export function findVillageRoadPath(
  from: VillageRoadId,
  to: VillageRoadId,
  condition: RoadConditionMap = {},
  options: Omit<RoadRoutingOptions, 'condition'> = {},
): { from: VillageRoadId; to: VillageRoadId; legs: RoadPathLeg[]; edgeIds: string[]; distance: number; cost: number; estimatedSeconds: number } | null {
  const path = findNodePath(VILLAGE_ROAD_NODES[from], VILLAGE_ROAD_NODES[to], { ...options, mode: options.mode ?? 'cart', condition });
  if (!path) return null;
  return {
    from, to, legs: path.legs, edgeIds: path.legs.map(leg => leg.edgeId),
    distance: path.distance, cost: path.seconds, estimatedSeconds: path.seconds,
  };
}

function projectOnEdge(point: RoadPoint, edge: RoadEdge): RoadProjection {
  let bestDistance = Number.POSITIVE_INFINITY;
  let bestPoint: RoadPoint = edge.points[0];
  let bestAlong = 0;
  let bestIndex = 0;
  let bestT = 0;
  let cumulative = 0;
  for (let index = 1; index < edge.points.length; index += 1) {
    const a = edge.points[index - 1];
    const b = edge.points[index];
    const dx = b[0] - a[0]; const dz = b[1] - a[1];
    const segmentLength = Math.hypot(dx, dz);
    const t = segmentLength > 0
      ? clamp(((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / (segmentLength * segmentLength), 0, 1)
      : 0;
    const candidate: RoadPoint = [a[0] + dx * t, a[1] + dz * t];
    const distance = Math.hypot(point[0] - candidate[0], point[1] - candidate[1]);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestPoint = candidate;
      bestAlong = cumulative + segmentLength * t;
      bestIndex = index - 1;
      bestT = t;
    }
    cumulative += segmentLength;
  }
  return { edgeId: edge.id, point: bestPoint, distance: bestDistance, along: bestAlong, segmentIndex: bestIndex, segmentT: bestT };
}

/** Returns closest road projections, useful for door/yard access and map debug overlays. */
export function findNearestRoadProjections(
  point: RoadPoint,
  options: RoadRoutingOptions = {},
): RoadProjection[] {
  if (!Number.isFinite(point[0]) || !Number.isFinite(point[1])) return [];
  return ROAD_EDGES
    .filter(edge => edgeUsable(edge, true, options) || edgeUsable(edge, false, options))
    .map(edge => projectOnEdge(point, edge))
    .sort((a, b) => a.distance - b.distance || a.edgeId.localeCompare(b.edgeId))
    .slice(0, Math.max(1, Math.floor(options.maxCandidates ?? 4)));
}

function pointAtDistance(edge: RoadEdge, distanceAlong: number): RoadPoint {
  const total = LENGTH_BY_ID.get(edge.id)!;
  const target = clamp(distanceAlong, 0, total);
  let travelled = 0;
  for (let index = 1; index < edge.points.length; index += 1) {
    const a = edge.points[index - 1]; const b = edge.points[index];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (travelled + length >= target || index === edge.points.length - 1) {
      const t = length > 0 ? clamp((target - travelled) / length, 0, 1) : 0;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    travelled += length;
  }
  return edge.points[edge.points.length - 1];
}

/** Extracts an oriented section of a polyline using exact cumulative distances. */
function edgeSection(edge: RoadEdge, fromAlong: number, toAlong: number): RoadPoint[] {
  const total = LENGTH_BY_ID.get(edge.id)!;
  const start = clamp(fromAlong, 0, total);
  const end = clamp(toAlong, 0, total);
  const low = Math.min(start, end);
  const high = Math.max(start, end);
  const internal: { distance: number; point: RoadPoint }[] = [];
  let cumulative = 0;
  for (let index = 0; index < edge.points.length; index += 1) {
    if (index > 0) {
      const a = edge.points[index - 1]; const b = edge.points[index];
      cumulative += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    if (cumulative > low + 1e-6 && cumulative < high - 1e-6) {
      internal.push({ distance: cumulative, point: edge.points[index] });
    }
  }
  const ordered = start <= end ? internal : internal.reverse();
  return [pointAtDistance(edge, start), ...ordered.map(item => item.point), pointAtDistance(edge, end)];
}

function appendPoints(target: RoadPoint[], points: readonly RoadPoint[]): void {
  for (const point of points) {
    const last = target[target.length - 1];
    if (!last || Math.hypot(last[0] - point[0], last[1] - point[1]) > 0.015) target.push(point);
  }
}

function routeTierCounts(legs: readonly RoadPathLeg[]): Record<RoadTier, number> {
  const counts: Record<RoadTier, number> = { regional: 0, main: 0, local: 0, service: 0 };
  for (const leg of legs) {
    const profile = PROFILE_BY_ID.get(leg.edgeId);
    if (profile) counts[profile.tier] += 1;
  }
  return counts;
}

function partialEdgeCost(edge: RoadEdge, distance: number, mode: RoadTravelMode, options: RoadRoutingOptions): number {
  return edgeTravelSeconds(edge, distance, mode, options);
}

interface EndpointChoice { node: RoadNodeId; along: number; forward: boolean; distance: number; }
function startEndpointChoices(edge: RoadEdge, anchor: RoadProjection, options: RoadRoutingOptions): EndpointChoice[] {
  const length = LENGTH_BY_ID.get(edge.id)!;
  const choices: EndpointChoice[] = [
    { node: edge.from, along: 0, forward: false, distance: anchor.along },
    { node: edge.to, along: length, forward: true, distance: length - anchor.along },
  ];
  return choices.filter(choice => choice.distance < 0.015 || edgeUsable(edge, choice.forward, options));
}
function goalEndpointChoices(edge: RoadEdge, anchor: RoadProjection, options: RoadRoutingOptions): EndpointChoice[] {
  const length = LENGTH_BY_ID.get(edge.id)!;
  const choices: EndpointChoice[] = [
    { node: edge.from, along: 0, forward: true, distance: anchor.along },
    { node: edge.to, along: length, forward: false, distance: length - anchor.along },
  ];
  return choices.filter(choice => choice.distance < 0.015 || edgeUsable(edge, choice.forward, options));
}

/**
 * Route between arbitrary world coordinates. Short off-network connectors represent
 * the last few metres from a doorway/field gate to the maintained road; the strategic
 * journey itself follows the shared settlement graph.
 */
export function findRoadRouteBetweenPoints(
  start: RoadPoint,
  end: RoadPoint,
  options: RoadRoutingOptions = {},
): RoadRoutePlan | null {
  if (![...start, ...end].every(Number.isFinite)) return null;
  if (Math.hypot(end[0] - start[0], end[1] - start[1]) < 0.01) {
    return { legs: [], edgeIds: [], points: [[start[0], start[1]]], distance: 0, cost: 0, estimatedSeconds: 0, accessDistance: 0, tiers: routeTierCounts([]) };
  }
  const mode = options.mode ?? 'pedestrian';
  const maxSnap = Number.isFinite(options.maxSnapDistance) ? Math.max(0, options.maxSnapDistance as number) : 9;
  const startAnchors = findNearestRoadProjections(start, { ...options, maxCandidates: options.maxCandidates ?? 4 })
    .filter(anchor => anchor.distance <= maxSnap);
  const endAnchors = findNearestRoadProjections(end, { ...options, maxCandidates: options.maxCandidates ?? 4 })
    .filter(anchor => anchor.distance <= maxSnap);
  if (!startAnchors.length || !endAnchors.length) return null;

  let best: RoadRoutePlan | null = null;
  const consider = (legs: RoadPathLeg[], points: RoadPoint[], distance: number, seconds: number, accessDistance: number): void => {
    if (!legs.length && distance < 0.015) {
      best = { legs: [], edgeIds: [], points: [start, end], distance, cost: seconds, estimatedSeconds: seconds, accessDistance, tiers: routeTierCounts([]) };
      return;
    }
    if (best && seconds >= best.estimatedSeconds - 1e-8) return;
    best = { legs, edgeIds: legs.map(leg => leg.edgeId), points, distance, cost: seconds, estimatedSeconds: seconds, accessDistance, tiers: routeTierCounts(legs) };
  };

  for (const startAnchor of startAnchors) {
    const startEdge = EDGE_BY_ID.get(startAnchor.edgeId)!;
    const startAccess = startAnchor.distance;
    const startAccessSeconds = startAccess / (mode === 'cart' ? 1.05 : 1.35);
    for (const endAnchor of endAnchors) {
      const endEdge = EDGE_BY_ID.get(endAnchor.edgeId)!;
      const endAccess = endAnchor.distance;
      const endAccessSeconds = endAccess / (mode === 'cart' ? 1.05 : 1.35);

      // Same-corridor shortcuts are important at junctions: do not force a loop to a node
      // when two doors are already connected by the same road edge.
      if (startEdge.id === endEdge.id) {
        const delta = endAnchor.along - startAnchor.along;
        const forward = delta >= 0;
        if (edgeUsable(startEdge, forward, options)) {
          const section = edgeSection(startEdge, startAnchor.along, endAnchor.along);
          const roadDistance = Math.abs(delta);
          const legs = roadDistance > 0.015 ? [{ edgeId: startEdge.id, forward }] : [];
          const points: RoadPoint[] = [start];
          appendPoints(points, [startAnchor.point, ...section, endAnchor.point, end]);
          const accessDistance = startAccess + endAccess;
          const distance = accessDistance + roadDistance;
          const seconds = startAccessSeconds + partialEdgeCost(startEdge, roadDistance, mode, options) + endAccessSeconds;
          consider(legs, points, distance, seconds, accessDistance);
        }
      }

      const starts = startEndpointChoices(startEdge, startAnchor, options);
      const goals = goalEndpointChoices(endEdge, endAnchor, options);
      for (const startChoice of starts) for (const goalChoice of goals) {
        const middle = findNodePath(startChoice.node, goalChoice.node, options);
        if (!middle) continue;
        const startSeconds = partialEdgeCost(startEdge, startChoice.distance, mode, options);
        const goalSeconds = partialEdgeCost(endEdge, goalChoice.distance, mode, options);
        const legs: RoadPathLeg[] = [];
        if (startChoice.distance > 0.015) legs.push({ edgeId: startEdge.id, forward: startChoice.forward });
        legs.push(...middle.legs);
        if (goalChoice.distance > 0.015) legs.push({ edgeId: endEdge.id, forward: goalChoice.forward });
        const points: RoadPoint[] = [start];
        appendPoints(points, [startAnchor.point]);
        appendPoints(points, edgeSection(startEdge, startAnchor.along, startChoice.along));
        for (const leg of middle.legs) {
          const edge = EDGE_BY_ID.get(leg.edgeId)!;
          appendPoints(points, leg.forward ? [...edge.points] : [...edge.points].reverse());
        }
        appendPoints(points, edgeSection(endEdge, goalChoice.along, endAnchor.along));
        appendPoints(points, [endAnchor.point, end]);
        const accessDistance = startAccess + endAccess;
        const roadDistance = startChoice.distance + middle.distance + goalChoice.distance;
        const distance = accessDistance + roadDistance;
        const seconds = startAccessSeconds + startSeconds + middle.seconds + goalSeconds + endAccessSeconds;
        consider(legs, points, distance, seconds, accessDistance);
      }
    }
  }
  return best;
}

/** Lightweight sanity summary for development overlays and focused verification. */
export function getRoadNetworkSummary(): {
  nodes: number; edges: number; connected: boolean; tiers: Record<RoadTier, number>; isolatedNodes: RoadNodeId[];
} {
  const nodes = Object.keys(ROAD_NODES) as RoadNodeId[];
  const visited = new Set<RoadNodeId>();
  const stack: RoadNodeId[] = nodes.length ? [nodes[0]] : [];
  while (stack.length) {
    const current = stack.pop()!;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const adjacent of ADJACENCY.get(current) ?? []) if (!visited.has(adjacent.next)) stack.push(adjacent.next);
  }
  const tiers: Record<RoadTier, number> = { regional: 0, main: 0, local: 0, service: 0 };
  for (const profile of PROFILE_BY_ID.values()) tiers[profile.tier] += 1;
  const isolatedNodes = nodes.filter(node => (ADJACENCY.get(node)?.length ?? 0) === 0);
  return { nodes: nodes.length, edges: ROAD_EDGES.length, connected: visited.size === nodes.length, tiers, isolatedNodes };
}

// Keep this import used in strict TS builds and expose exact segment distance to debug tooling.
export { distancePointToSegment };
