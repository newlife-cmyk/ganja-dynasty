import { describe, expect, it } from 'vitest';
import { COTTAGE_GEOMETRY, cottageWallColliders } from '../world/architecture/houseGeometry';

describe('shared cottage wall collision layout', () => {
  it('creates five wall segments and keeps the central entrance open', () => {
    const walls = cottageWallColliders([0, 0, 0]);
    expect(walls).toHaveLength(5);
    const left = walls.find(wall => wall.id === 'front-left');
    const right = walls.find(wall => wall.id === 'front-right');
    expect(left).toBeDefined();
    expect(right).toBeDefined();
    const leftInnerEdge = left!.position[0] + left!.halfExtents[0];
    const rightInnerEdge = right!.position[0] - right!.halfExtents[0];
    expect(rightInnerEdge - leftInnerEdge).toBeCloseTo(COTTAGE_GEOMETRY.doorwayWidth, 6);
  });

  it('scales positions and extents uniformly', () => {
    const base = cottageWallColliders([0, 0, 0], 1);
    const scaled = cottageWallColliders([10, 0, 20], 2);
    expect(scaled[0].halfExtents[0]).toBe(base[0].halfExtents[0] * 2);
    expect(scaled[0].position[2]).toBeCloseTo(20 + base[0].position[2] * 2, 6);
    expect(scaled[3].position[0]).toBeCloseTo(10 + base[3].position[0] * 2, 6);
  });

  it('matches the visible wall bottom and top', () => {
    const surface = -0.08;
    const wall = cottageWallColliders([0, 0, 0], 1, surface)[0];
    expect(wall.position[1] - wall.halfExtents[1]).toBeCloseTo(surface, 6);
    expect(wall.position[1] + wall.halfExtents[1]).toBeCloseTo(surface + 2.83, 6);
  });

  it('rejects invalid transforms', () => {
    expect(() => cottageWallColliders([0, 0, 0], 0)).toThrow(RangeError);
    expect(() => cottageWallColliders([0, Number.NaN, 0])).toThrow(RangeError);
    expect(() => cottageWallColliders([0, 0, 0], 1, Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});
