/**
 * Browser-side, obstacle-aware local pedestrian pathfinder.
 *
 * The regional road graph remains the long-distance planner. This module owns
 * the last-mile geometry: it routes around rotated buildings, workshop yards
 * and planted footprints on a deterministic 2D grid. Roads are traversable by
 * pedestrians; their visible shoulders are not treated as solid walls.
 *
 * It is deliberately CPU-only, deterministic and independent of WebGL/Rapier,
 * so it can also be exercised by Node verification scripts.
 */
import type { RoadPoint } from './roadNetwork';
import { isPedestrianObstacleFreePoint } from './villageLayout';

export interface PedestrianPathOptions {
  clearance?: number;
  cellSize?: number;
  maxCells?: number;
  /** Extra search margin around the direct start/end corridor. */
  searchMargin?: number;
}

export interface PedestrianPathResult {
  points: RoadPoint[];
  distance: number;
  expandedNodes: number;
  usedGrid: boolean;
}

interface HeapEntry { index: number; score: number; }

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
      items[index] = items[parent];
      index = parent;
    }
    items[index] = entry;
  }
  pop(): HeapEntry | null {
    const items = this.items;
    if (!items.length) return null;
    const first = items[0];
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
        items[index] = items[smallest];
        index = smallest;
      }
      items[index] = tail;
    }
    return first;
  }
}

const PATH_CACHE_LIMIT = 384;
const pathCache = new Map<string, PedestrianPathResult | null>();

function pointDistance(a: RoadPoint, b: RoadPoint): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function polylineDistance(points: readonly RoadPoint[]): number {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) total += pointDistance(points[index - 1], points[index]);
  return total;
}

/** Checks a complete segment, not only its destination cell. */
export function isPedestrianSegmentClear(a: RoadPoint, b: RoadPoint, clearance = 0.38, sampleSpacing = 0.16): boolean {
  if (![...a, ...b, clearance, sampleSpacing].every(Number.isFinite) || clearance < 0 || sampleSpacing <= 0) return false;
  if (!isPedestrianObstacleFreePoint(a, clearance) || !isPedestrianObstacleFreePoint(b, clearance)) return false;
  const length = pointDistance(a, b);
  const samples = Math.max(1, Math.ceil(length / sampleSpacing));
  for (let index = 1; index < samples; index += 1) {
    const alpha = index / samples;
    const point: RoadPoint = [a[0] + (b[0] - a[0]) * alpha, a[1] + (b[1] - a[1]) * alpha];
    if (!isPedestrianObstacleFreePoint(point, clearance)) return false;
  }
  return true;
}

function cacheKey(start: RoadPoint, end: RoadPoint, clearance: number, cellSize: number, maxCells: number, searchMargin: number): string {
  const q = (value: number) => Math.round(value * 100) / 100;
  const a = `${q(start[0])},${q(start[1])}`;
  const b = `${q(end[0])},${q(end[1])}`;
  return `${a}>${b}|${clearance.toFixed(2)}|${cellSize.toFixed(2)}|${maxCells}|${searchMargin.toFixed(1)}`;
}

function remember(key: string, value: PedestrianPathResult | null): void {
  pathCache.delete(key);
  pathCache.set(key, value);
  while (pathCache.size > PATH_CACHE_LIMIT) pathCache.delete(pathCache.keys().next().value as string);
}

function createPathResult(points: RoadPoint[], expandedNodes: number, usedGrid: boolean): PedestrianPathResult {
  return { points, distance: polylineDistance(points), expandedNodes, usedGrid };
}

function smoothPath(points: RoadPoint[], clearance: number): RoadPoint[] {
  if (points.length <= 2) return points;
  const smoothed: RoadPoint[] = [points[0]];
  let anchor = 0;
  while (anchor < points.length - 1) {
    let next = points.length - 1;
    while (next > anchor + 1 && !isPedestrianSegmentClear(points[anchor], points[next], clearance)) next -= 1;
    smoothed.push(points[next]);
    anchor = next;
  }
  return smoothed;
}

function routeOnGrid(start: RoadPoint, end: RoadPoint, options: Required<PedestrianPathOptions>): PedestrianPathResult | null {
  const { clearance, cellSize, maxCells, searchMargin } = options;
  const minX = Math.floor((Math.min(start[0], end[0]) - searchMargin) / cellSize) * cellSize;
  const minZ = Math.floor((Math.min(start[1], end[1]) - searchMargin) / cellSize) * cellSize;
  const maxX = Math.ceil((Math.max(start[0], end[0]) + searchMargin) / cellSize) * cellSize;
  const maxZ = Math.ceil((Math.max(start[1], end[1]) + searchMargin) / cellSize) * cellSize;
  const width = Math.floor((maxX - minX) / cellSize + 0.5) + 1;
  const height = Math.floor((maxZ - minZ) / cellSize + 0.5) + 1;
  const count = width * height;
  if (!Number.isSafeInteger(count) || count > maxCells || width < 3 || height < 3) return null;

  const toIndex = (x: number, z: number) => z * width + x;
  const toGrid = (point: RoadPoint) => ({
    x: Math.max(0, Math.min(width - 1, Math.round((point[0] - minX) / cellSize))),
    z: Math.max(0, Math.min(height - 1, Math.round((point[1] - minZ) / cellSize))),
  });
  const toPoint = (index: number): RoadPoint => {
    const x = index % width;
    const z = Math.floor(index / width);
    return [minX + x * cellSize, minZ + z * cellSize];
  };
  const walkability = new Int8Array(count);
  const isWalkable = (x: number, z: number): boolean => {
    if (x < 0 || z < 0 || x >= width || z >= height) return false;
    const index = toIndex(x, z);
    const cached = walkability[index];
    if (cached !== 0) return cached === 1;
    const walkable = isPedestrianObstacleFreePoint(toPoint(index), clearance);
    walkability[index] = walkable ? 1 : -1;
    return walkable;
  };
  const segmentClear = (a: RoadPoint, b: RoadPoint) => isPedestrianSegmentClear(a, b, clearance, Math.min(0.16, cellSize * 0.35));

  const nearestCell = (point: RoadPoint): number | null => {
    const grid = toGrid(point);
    const origin = toPoint(toIndex(grid.x, grid.z));
    if (isWalkable(grid.x, grid.z) && segmentClear(point, origin)) return toIndex(grid.x, grid.z);
    let best: { index: number; distance: number } | null = null;
    for (let radius = 1; radius <= 5; radius += 1) {
      for (let dz = -radius; dz <= radius; dz += 1) for (let dx = -radius; dx <= radius; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== radius) continue;
        const x = grid.x + dx; const z = grid.z + dz;
        if (!isWalkable(x, z)) continue;
        const index = toIndex(x, z);
        const candidate = toPoint(index);
        if (!segmentClear(point, candidate)) continue;
        const distance = pointDistance(point, candidate);
        if (!best || distance < best.distance) best = { index, distance };
      }
      const selected = best as { index: number; distance: number } | null;
      if (selected !== null) return selected.index;
    }
    return null;
  };

  const startIndex = nearestCell(start);
  const goalIndex = nearestCell(end);
  if (startIndex === null || goalIndex === null) return null;
  if (startIndex === goalIndex) {
    const points = [start, toPoint(startIndex), end].filter((point, index, list) => index === 0 || pointDistance(point, list[index - 1]) > 0.05);
    return points.slice(1).every((point, index) => segmentClear(points[index], point))
      ? createPathResult(points, 0, true) : null;
  }

  const scores = new Float64Array(count);
  scores.fill(Number.POSITIVE_INFINITY);
  const parents = new Int32Array(count);
  parents.fill(-1);
  const closed = new Uint8Array(count);
  const goalPoint = toPoint(goalIndex);
  const heuristic = (index: number): number => pointDistance(toPoint(index), goalPoint);
  const open = new MinHeap();
  scores[startIndex] = 0;
  open.push({ index: startIndex, score: heuristic(startIndex) });
  const directions = [
    [-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1],
    [-1, -1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [1, 1, Math.SQRT2],
  ] as const;
  let expandedNodes = 0;
  let found = false;
  while (open.size && expandedNodes < maxCells) {
    const current = open.pop()!;
    if (closed[current.index]) continue;
    if (current.index === goalIndex) { found = true; break; }
    closed[current.index] = 1;
    expandedNodes += 1;
    const cx = current.index % width;
    const cz = Math.floor(current.index / width);
    const currentPoint = toPoint(current.index);
    for (const [dx, dz, cost] of directions) {
      const nx = cx + dx; const nz = cz + dz;
      if (!isWalkable(nx, nz)) continue;
      if (dx !== 0 && dz !== 0 && (!isWalkable(cx + dx, cz) || !isWalkable(cx, cz + dz))) continue;
      const nextIndex = toIndex(nx, nz);
      if (closed[nextIndex]) continue;
      const nextPoint = toPoint(nextIndex);
      if (!segmentClear(currentPoint, nextPoint)) continue;
      const tentative = scores[current.index] + cost * cellSize;
      if (tentative + 1e-8 >= scores[nextIndex]) continue;
      scores[nextIndex] = tentative;
      parents[nextIndex] = current.index;
      open.push({ index: nextIndex, score: tentative + heuristic(nextIndex) });
    }
  }
  if (!found) return null;
  const reverse: RoadPoint[] = [];
  let cursor = goalIndex;
  reverse.push(toPoint(cursor));
  while (cursor !== startIndex) {
    cursor = parents[cursor];
    if (cursor < 0) return null;
    reverse.push(toPoint(cursor));
  }
  reverse.reverse();
  const smooth = smoothPath(reverse, clearance);
  const points: RoadPoint[] = [start];
  if (pointDistance(start, smooth[0]) > 0.05) points.push(smooth[0]);
  for (let index = 1; index < smooth.length; index += 1) points.push(smooth[index]);
  if (pointDistance(points[points.length - 1], end) > 0.05) points.push(end);
  else points[points.length - 1] = end;
  for (let index = 1; index < points.length; index += 1) if (!segmentClear(points[index - 1], points[index])) return null;
  return createPathResult(points, expandedNodes, true);
}

/**
 * Deterministic local A* path. A direct, fully sampled connector is returned
 * when safe; otherwise an eight-neighbour grid search and line-of-sight
 * smoothing produce a short, collision-free corridor.
 */
export function findPedestrianPath(start: RoadPoint, end: RoadPoint, options: PedestrianPathOptions = {}): PedestrianPathResult | null {
  if (![...start, ...end].every(Number.isFinite)) return null;
  const clearance = Number.isFinite(options.clearance) ? Math.max(0.1, options.clearance as number) : 0.38;
  const cellSize = Number.isFinite(options.cellSize) ? Math.max(0.25, Math.min(1, options.cellSize as number)) : 0.5;
  const maxCells = Number.isSafeInteger(options.maxCells) ? Math.max(512, Math.min(48000, options.maxCells as number)) : 24000;
  const searchMargin = Number.isFinite(options.searchMargin) ? Math.max(3, Math.min(18, options.searchMargin as number)) : 6;
  const key = cacheKey(start, end, clearance, cellSize, maxCells, searchMargin);
  if (pathCache.has(key)) {
    const cached = pathCache.get(key);
    if (cached) {
      const points = cached.points.map(point => [point[0], point[1]] as RoadPoint);
      // Cache keys are quantized for reuse, but callers must always receive
      // their exact requested endpoints. Revalidate the two changed segments
      // before accepting a nearby cached path.
      points[0] = [start[0], start[1]];
      points[points.length - 1] = [end[0], end[1]];
      const safe = points.length >= 2 && points.slice(1).every((point, index) =>
        isPedestrianSegmentClear(points[index], point, clearance, Math.min(0.16, cellSize * 0.35)));
      if (safe) {
        const result = createPathResult(points, cached.expandedNodes, cached.usedGrid);
        remember(key, result);
        return { ...result, points: [...result.points] };
      }
    }
    // Negative or endpoint-stale entries are recalculated rather than turning
    // a coarse cache bucket into a false unreachable result.
    pathCache.delete(key);
  }
  if (!isPedestrianObstacleFreePoint(start, clearance) || !isPedestrianObstacleFreePoint(end, clearance)) {
    return null;
  }
  if (isPedestrianSegmentClear(start, end, clearance)) {
    const direct = createPathResult([start, end], 0, false);
    remember(key, direct);
    return { ...direct, points: [...direct.points] };
  }
  const margins = [searchMargin, Math.min(18, searchMargin * 2)];
  let result: PedestrianPathResult | null = null;
  for (const margin of [...new Set(margins)]) {
    result = routeOnGrid(start, end, { clearance, cellSize, maxCells, searchMargin: margin });
    if (result) break;
  }
  if (result) remember(key, result);
  return result ? { ...result, points: [...result.points] } : null;
}

export function clearPedestrianPathCache(): void {
  pathCache.clear();
}

export function getPedestrianPathCacheSummary(): { entries: number; capacity: number } {
  return { entries: pathCache.size, capacity: PATH_CACHE_LIMIT };
}
