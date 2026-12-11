import * as THREE from 'three';
import type { RoadEdge, RoadJunction, RoadPoint } from '../simulation/roadNetwork';
import { createRoadJunctionMeshData } from '../simulation/roadJunctionGeometry';

/**
 * Builds one continuous, UV-scaled road ribbon from a polyline. Shared miter
 * vertices keep corners sealed and remove the stacked-disc look of per-segment
 * planes. UVs are measured in metres so one tile has a consistent world scale.
 */
export function createRoadRibbonGeometry(
  sourcePoints: readonly RoadPoint[],
  width: number,
  tileWorldSize = 4,
): THREE.BufferGeometry {
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(tileWorldSize) || tileWorldSize <= 0) {
    throw new RangeError('Road ribbon dimensions must be finite and positive');
  }
  const points = sourcePoints.filter((point, index) =>
    point.every(Number.isFinite) && (index === 0 || Math.hypot(point[0] - sourcePoints[index - 1][0], point[1] - sourcePoints[index - 1][1]) > 1e-4),
  );
  if (points.length < 2) throw new RangeError('A road ribbon requires at least two distinct points');

  const half = width * 0.5;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let travelled = 0;

  for (let index = 0; index < points.length; index += 1) {
    const point = points[index];
    const previous = points[Math.max(0, index - 1)];
    const next = points[Math.min(points.length - 1, index + 1)];
    const prevLength = Math.hypot(point[0] - previous[0], point[1] - previous[1]) || 1;
    const nextLength = Math.hypot(next[0] - point[0], next[1] - point[1]) || 1;
    const prevTangent: RoadPoint = [(point[0] - previous[0]) / prevLength, (point[1] - previous[1]) / prevLength];
    const nextTangent: RoadPoint = [(next[0] - point[0]) / nextLength, (next[1] - point[1]) / nextLength];
    const prevNormal: RoadPoint = [-prevTangent[1], prevTangent[0]];
    const nextNormal: RoadPoint = [-nextTangent[1], nextTangent[0]];
    let miterX = index === 0 ? nextNormal[0] : index === points.length - 1 ? prevNormal[0] : prevNormal[0] + nextNormal[0];
    let miterZ = index === 0 ? nextNormal[1] : index === points.length - 1 ? prevNormal[1] : prevNormal[1] + nextNormal[1];
    let miterLength = Math.hypot(miterX, miterZ);
    if (miterLength < 1e-4) {
      miterX = nextNormal[0] || prevNormal[0]; miterZ = nextNormal[1] || prevNormal[1]; miterLength = 1;
    }
    miterX /= miterLength;
    miterZ /= miterLength;
    const denominator = index === 0 || index === points.length - 1
      ? 1
      : Math.max(0.35, Math.abs(miterX * nextNormal[0] + miterZ * nextNormal[1]));
    // Clamp acute intersections: bevel-like corners are preferable to spikes.
    const offset = Math.min(half / denominator, half * 2.45);
    const leftX = point[0] + miterX * offset;
    const leftZ = point[1] + miterZ * offset;
    const rightX = point[0] - miterX * offset;
    const rightZ = point[1] - miterZ * offset;

    positions.push(leftX, 0, leftZ, rightX, 0, rightZ);
    uvs.push(0, travelled / tileWorldSize, width / tileWorldSize, travelled / tileWorldSize);
    if (index < points.length - 1) {
      const a = points[index]; const b = points[index + 1];
      travelled += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    if (index > 0) {
      const base = index * 2;
      const previousBase = base - 2;
      // Top-facing winding (+Y) for Three.js' Y-up world.
      indices.push(previousBase, base, base + 1, previousBase, base + 1, previousBase + 1);
    }
  }

  // Correct the final V coordinate after cumulative distance has been computed.
  const totalLength = points.slice(1).reduce((sum, point, index) =>
    sum + Math.hypot(point[0] - points[index][0], point[1] - points[index][1]), 0);
  uvs[uvs.length - 3] = totalLength / tileWorldSize;
  uvs[uvs.length - 2] = width / tileWorldSize;
  uvs[uvs.length - 1] = totalLength / tileWorldSize;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}


/** Builds all road junction aprons into one lightweight BufferGeometry. */
export function createRoadJunctionsGeometry(
  junctions: readonly RoadJunction[],
  roads: readonly RoadEdge[],
  shoulderByEdge: Readonly<Record<string, number>> = {},
  tileWorldSize = 3.5,
): THREE.BufferGeometry {
  const data = createRoadJunctionMeshData(junctions, roads, shoulderByEdge, tileWorldSize);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uvs, 2));
  geometry.setIndex(data.indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
