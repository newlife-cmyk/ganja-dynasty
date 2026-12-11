import { describe, expect, it } from 'vitest';
import {
  WORKSHOP_CAMERA_WALLS,
  WORKSHOP_DIMENSIONS,
  workshopWallBottom,
  workshopWallColliders,
} from '../world/workshopGeometry';

describe('open-front workshop geometry', () => {
  it('defines exactly three camera proxies and leaves the front open', () => {
    expect(WORKSHOP_CAMERA_WALLS.map(wall => wall.id)).toEqual(['rear', 'left', 'right']);
    expect(WORKSHOP_CAMERA_WALLS.every(wall => wall.size.every(value => value > 0))).toBe(true);
  });

  it('aligns physical wall bottoms to the stone footing for every supported scale', () => {
    for (const scale of [0.88, 0.92, 0.96, 1.04, 1.18]) {
      const walls = workshopWallColliders([4, 0, -3], scale, -0.08);
      expect(walls).toHaveLength(3);
      for (const wall of walls) {
        expect(workshopWallBottom(wall)).toBeCloseTo(-0.08 + WORKSHOP_DIMENSIONS.footingTopY * scale, 8);
      }
    }
  });

  it('keeps camera proxies and physical wall dimensions in sync', () => {
    const walls = workshopWallColliders([0, -0.08, 0], 1, -0.08);
    for (const proxy of WORKSHOP_CAMERA_WALLS) {
      const collider = walls.find(wall => wall.id === proxy.id);
      expect(collider).toBeDefined();
      expect(proxy.position).toEqual([collider!.position[0], collider!.position[1] + 0.08, collider!.position[2]]);
      expect(proxy.size).toEqual(collider!.halfExtents.map(value => value * 2));
    }
  });

  it('rejects invalid scales and non-finite world positions', () => {
    expect(() => workshopWallColliders([0, 0, 0], 0)).toThrow(RangeError);
    expect(() => workshopWallColliders([Number.NaN, 0, 0], 1)).toThrow(RangeError);
  });
});
