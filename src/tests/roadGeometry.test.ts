import { describe, expect, it } from 'vitest';
import { ROAD_EDGES, ROAD_JUNCTIONS } from '../simulation/roadNetwork';
import { getRoadProfile } from '../simulation/roadRouting';
import { createRoadJunctionMeshData, triangleNormalY } from '../simulation/roadJunctionGeometry';

describe('jonctions routières et tablier PBR', () => {
  const data = createRoadJunctionMeshData(
    ROAD_JUNCTIONS,
    ROAD_EDGES,
    Object.fromEntries(ROAD_EDGES.map(edge => [edge.id, getRoadProfile(edge)?.shoulder ?? 0.28])),
  );

  it('fusionne toutes les jonctions dans une géométrie compacte', () => {
    expect(data.junctionCount).toBe(ROAD_JUNCTIONS.length);
    expect(data.positions.length).toBeGreaterThan(0);
    expect(data.uvs).toHaveLength(data.positions.length / 3 * 2);
    expect(data.indices.length % 3).toBe(0);
    expect(data.indices.length).toBeGreaterThan(ROAD_JUNCTIONS.length * 6);
  });

  it('oriente toutes les faces vers le haut et rejette les triangles dégénérés', () => {
    for (let index = 0; index < data.indices.length; index += 3) {
      const a = data.indices[index] * 3;
      const b = data.indices[index + 1] * 3;
      const c = data.indices[index + 2] * 3;
      const normalY = triangleNormalY(
        [data.positions[a], data.positions[a + 2]],
        [data.positions[b], data.positions[b + 2]],
        [data.positions[c], data.positions[c + 2]],
      );
      expect(normalY).toBeGreaterThan(1e-5);
    }
  });

  it('conserve des positions, UV et indices finis', () => {
    expect(data.positions.every(Number.isFinite)).toBe(true);
    expect(data.uvs.every(Number.isFinite)).toBe(true);
    expect(data.indices.every(index => Number.isInteger(index) && index >= 0 && index < data.positions.length / 3)).toBe(true);
  });

  it('refuse une échelle de texture invalide', () => {
    expect(() => createRoadJunctionMeshData(ROAD_JUNCTIONS, ROAD_EDGES, {}, 0)).toThrow(RangeError);
    expect(() => createRoadJunctionMeshData(ROAD_JUNCTIONS, ROAD_EDGES, {}, Number.NaN)).toThrow(RangeError);
  });
});
