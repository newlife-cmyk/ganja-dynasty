import { describe, expect, it } from 'vitest';
import { createTreeCanopyGeometry, TREE_CANOPY_SPECIES } from '../world/treeCanopyGeometry';

describe('instanced forest canopy geometry', () => {
  it.each(TREE_CANOPY_SPECIES)('builds finite indexed canopy geometry for species %s', species => {
    const geometry = createTreeCanopyGeometry(species);
    const positions = geometry.getAttribute('position');
    const normals = geometry.getAttribute('normal');
    const colors = geometry.getAttribute('color');
    expect(positions.count).toBeGreaterThan(500);
    expect(normals.count).toBe(positions.count);
    expect(colors.count).toBe(positions.count);
    expect(geometry.index?.count).toBeGreaterThan(positions.count);
    for (const attribute of [positions, normals, colors]) {
      for (let index = 0; index < attribute.array.length; index += 1) {
        expect(Number.isFinite(attribute.array[index])).toBe(true);
      }
    }
    expect(geometry.boundingBox).not.toBeNull();
    expect(geometry.boundingBox!.min.y).toBeLessThan(2.2);
    expect(geometry.boundingBox!.max.y).toBeGreaterThan(4.2);
    geometry.dispose();
  });

  it('creates three distinct silhouette profiles for woodland variety', () => {
    const bounds = TREE_CANOPY_SPECIES.map(species => {
      const geometry = createTreeCanopyGeometry(species);
      const box = geometry.boundingBox!;
      const result = {
        width: box.max.x - box.min.x,
        height: box.max.y - box.min.y,
        depth: box.max.z - box.min.z,
      };
      geometry.dispose();
      return result;
    });
    expect(bounds[1].width).toBeGreaterThan(bounds[2].width);
    expect(bounds[2].height).toBeGreaterThan(bounds[0].height);
    expect(bounds[0]).not.toEqual(bounds[1]);
  });
});
