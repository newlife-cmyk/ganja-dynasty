import type { RoadEdge, RoadJunction, RoadPoint } from './roadNetwork';

export interface RoadJunctionMeshData {
  positions: number[];
  uvs: number[];
  indices: number[];
  junctionCount: number;
}

interface Vertex2D { x: number; z: number; }

function cross2D(origin: Vertex2D, a: Vertex2D, b: Vertex2D): number {
  return (a.x - origin.x) * (b.z - origin.z) - (a.z - origin.z) * (b.x - origin.x);
}

function convexHull(points: readonly Vertex2D[]): Vertex2D[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.z - b.z);
  const unique = sorted.filter((point, index) => index === 0
    || Math.hypot(point.x - sorted[index - 1].x, point.z - sorted[index - 1].z) > 1e-4);
  if (unique.length <= 2) return unique;
  const lower: Vertex2D[] = [];
  for (const point of unique) {
    while (lower.length >= 2 && cross2D(lower[lower.length - 2], lower[lower.length - 1], point) <= 1e-6) lower.pop();
    lower.push(point);
  }
  const upper: Vertex2D[] = [];
  for (let index = unique.length - 1; index >= 0; index -= 1) {
    const point = unique[index];
    while (upper.length >= 2 && cross2D(upper[upper.length - 2], upper[upper.length - 1], point) <= 1e-6) upper.pop();
    upper.push(point);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

/**
 * Pure mesh-data builder for at-grade road junction aprons. Keeping this
 * independent of Three.js lets the topology, winding and UV contracts be
 * tested without WebGL or the rendering dependency tree.
 */
export function createRoadJunctionMeshData(
  junctions: readonly RoadJunction[],
  roads: readonly RoadEdge[],
  shoulderByEdge: Readonly<Record<string, number>> = {},
  tileWorldSize = 3.5,
): RoadJunctionMeshData {
  if (!Number.isFinite(tileWorldSize) || tileWorldSize <= 0) {
    throw new RangeError('Junction texture scale must be finite and positive');
  }
  const roadById = new Map(roads.map(road => [road.id, road]));
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let junctionCount = 0;

  for (const junction of junctions) {
    if (!junction.point.every(Number.isFinite) || junction.edgeIds.length < 3) continue;
    const boundary: Vertex2D[] = [];
    for (const edgeId of junction.edgeIds) {
      const road = roadById.get(edgeId);
      if (!road || road.points.length < 2) continue;
      const atStart = road.from === junction.nodeId;
      const atEnd = road.to === junction.nodeId;
      if (!atStart && !atEnd) continue;
      const endpoint = atStart ? road.points[0] : road.points[road.points.length - 1];
      const adjacent = atStart ? road.points[1] : road.points[road.points.length - 2];
      const dx = adjacent[0] - endpoint[0];
      const dz = adjacent[1] - endpoint[1];
      const length = Math.hypot(dx, dz);
      if (length <= 1e-4) continue;
      const halfWidth = road.width * 0.5 + Math.max(0.1, shoulderByEdge[edgeId] ?? 0.28);
      const normalX = -dz / length;
      const normalZ = dx / length;
      boundary.push(
        { x: junction.point[0] + normalX * halfWidth, z: junction.point[1] + normalZ * halfWidth },
        { x: junction.point[0] - normalX * halfWidth, z: junction.point[1] - normalZ * halfWidth },
      );
    }
    const hull = convexHull(boundary);
    if (hull.length < 3) continue;

    const base = positions.length / 3;
    positions.push(junction.point[0], 0, junction.point[1]);
    uvs.push(junction.point[0] / tileWorldSize, junction.point[1] / tileWorldSize);
    for (const vertex of hull) {
      positions.push(vertex.x, 0, vertex.z);
      uvs.push(vertex.x / tileWorldSize, vertex.z / tileWorldSize);
    }
    for (let index = 0; index < hull.length; index += 1) {
      const current = base + 1 + index;
      const next = base + 1 + ((index + 1) % hull.length);
      // Hull order is CCW in X/Z; reverse it for an upward-facing (+Y) fan.
      indices.push(base, next, current);
    }
    junctionCount += 1;
  }

  return { positions, uvs, indices, junctionCount };
}

/** Exact signed twice-area of an X/Z triangle; positive means upward winding in Y-up space. */
export function triangleNormalY(
  a: RoadPoint,
  b: RoadPoint,
  c: RoadPoint,
): number {
  const abX = b[0] - a[0];
  const abZ = b[1] - a[1];
  const acX = c[0] - a[0];
  const acZ = c[1] - a[1];
  return abZ * acX - abX * acZ;
}
