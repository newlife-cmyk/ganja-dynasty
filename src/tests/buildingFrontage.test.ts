import { describe, expect, it } from 'vitest';
import { COTTAGE_GEOMETRY } from '../world/architecture/houseGeometry';
import { distancePointToSegment, ROAD_EDGES } from '../simulation/roadNetwork';
import { getRoadVisualShoulder } from '../simulation/roadRouting';
import {
  BASSE_RIVE_WORKSHOPS,
  VILLAGE_BUILDINGS,
  VILLAGE_PLOTS,
  getBuildingDoorstep,
  getBuildingEntryPath,
  getBuildingFootprintHalfExtents,
  getWorkshopEntryPath,
  validateVillageLayout,
} from '../simulation/villageLayout';

function distanceToRectangle(
  point: readonly [number, number],
  center: readonly [number, number],
  halfWidth: number,
  halfDepth: number,
  yaw = 0,
): number {
  const dx = point[0] - center[0];
  const dz = point[1] - center[1];
  const localX = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
  const localZ = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
  return Math.hypot(
    Math.max(0, Math.abs(localX) - halfWidth),
    Math.max(0, Math.abs(localZ) - halfDepth),
  );
}

function expectPathClearOfStructures(
  path: { from: readonly [number, number]; to: readonly [number, number] },
  ownerId: string,
) {
  const samples = 32;
  for (let index = 1; index < samples; index += 1) {
    const t = index / samples;
    const point: [number, number] = [
      path.from[0] + (path.to[0] - path.from[0]) * t,
      path.from[1] + (path.to[1] - path.from[1]) * t,
    ];
    for (const building of VILLAGE_BUILDINGS) {
      if (building.id === ownerId) continue;
      const [halfWidth, halfDepth] = getBuildingFootprintHalfExtents(building);
      expect(
        distanceToRectangle(point, building.position, halfWidth + 0.39, halfDepth + 0.39, building.yaw),
        `${ownerId} path avoids ${building.id}`,
      ).toBeGreaterThan(0);
    }
    for (const workshop of BASSE_RIVE_WORKSHOPS) {
      if (workshop.id === ownerId) continue;
      expect(
        distanceToRectangle(point, workshop.position, workshop.halfWidth + 0.39, workshop.halfDepth + 0.39, workshop.yaw),
        `${ownerId} path avoids ${workshop.id}`,
      ).toBeGreaterThan(0);
    }
    for (const plot of VILLAGE_PLOTS) {
      expect(
        distanceToRectangle(
          point,
          plot.center,
          plot.columns * 0.82 / 2 + 0.84,
          plot.rows * 0.9 / 2 + 0.84,
        ),
        `${ownerId} path avoids ${plot.id}`,
      ).toBeGreaterThan(0);
    }
  }
}

describe('frontages villageoises et chemins de seuil', () => {
  it('uses the exact collider footprint as the residential placement contract', () => {
    for (const building of VILLAGE_BUILDINGS.filter(entry => entry.kind === 'home')) {
      const [halfWidth, halfDepth] = getBuildingFootprintHalfExtents(building);
      expect(halfWidth).toBeCloseTo(COTTAGE_GEOMETRY.halfWidth * building.scale, 8);
      expect(halfDepth).toBeCloseTo(COTTAGE_GEOMETRY.halfDepth * building.scale, 8);
    }
  });

  it('gives every home and yard a finite threshold-to-verge access path', () => {
    for (const building of VILLAGE_BUILDINGS) {
      const path = getBuildingEntryPath(building);
      expect(path, `${building.id} has a road access path`).not.toBeNull();
      expect(path!.from.every(Number.isFinite), `${building.id} threshold is finite`).toBe(true);
      expect(path!.to.every(Number.isFinite), `${building.id} verge point is finite`).toBe(true);
      expect(path!.from).toEqual(getBuildingDoorstep(building, 0.16));
      const edge = ROAD_EDGES.find(candidate => candidate.id === path!.roadId)!;
      const roadDistance = Math.min(...edge.points.slice(1).map((point, index) =>
        distancePointToSegment(path!.to, edge.points[index], point),
      ));
      expect(roadDistance).toBeCloseTo(edge.width / 2 + getRoadVisualShoulder(edge) + 0.2, 4);
      expectPathClearOfStructures(path!, building.id);
    }
  });

  it('gives all four Basse-Rive workshops loading aprons clear of neighbouring structures', () => {
    expect(BASSE_RIVE_WORKSHOPS).toHaveLength(4);
    for (const workshop of BASSE_RIVE_WORKSHOPS) {
      const path = getWorkshopEntryPath(workshop);
      expect(path, `${workshop.id} has a loading apron`).not.toBeNull();
      expect(path!.from.every(Number.isFinite)).toBe(true);
      expect(path!.to.every(Number.isFinite)).toBe(true);
      const edge = ROAD_EDGES.find(candidate => candidate.id === path!.roadId)!;
      const roadDistance = Math.min(...edge.points.slice(1).map((point, index) =>
        distancePointToSegment(path!.to, edge.points[index], point),
      ));
      expect(roadDistance).toBeCloseTo(edge.width / 2 + getRoadVisualShoulder(edge) + 0.2, 4);
      expectPathClearOfStructures(path!, workshop.id);
    }
  });

  it('keeps the complete settlement layout free of known road and building conflicts', () => {
    expect(validateVillageLayout()).toEqual([]);
  });
});
