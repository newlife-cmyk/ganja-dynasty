import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createLeafletGeometry } from '../world/plantGeometry';

describe('geometry des folioles de chanvre', () => {
  let geometry: THREE.BufferGeometry | undefined;
  afterEach(() => {
    geometry?.dispose();
    geometry = undefined;
  });

  it('produit une silhouette pointue, aplatie et bornée', () => {
    geometry = createLeafletGeometry();
    const positions = geometry.getAttribute('position');
    expect(positions.count).toBe(13 * 7);
    expect(geometry.index?.count).toBe(12 * 6 * 6);
    expect(geometry.boundingBox).toBeNull();
    geometry.computeBoundingBox();
    expect(geometry.boundingBox?.min.y).toBeCloseTo(-0.5, 5);
    expect(geometry.boundingBox?.max.y).toBeCloseTo(0.5, 5);
    expect(geometry.boundingBox?.max.x).toBeGreaterThan(0.15);
    expect(geometry.boundingBox?.max.z).toBeGreaterThan(0.02);
  });

  it('fournit des UV et des normales finies pour le matériau double-face', () => {
    geometry = createLeafletGeometry();
    const positions = geometry.getAttribute('position');
    const uvs = geometry.getAttribute('uv');
    const normals = geometry.getAttribute('normal');
    expect(uvs.count).toBe(positions.count);
    expect(normals.count).toBe(positions.count);
    for (let index = 0; index < normals.count; index += 1) {
      expect(Number.isFinite(normals.getX(index))).toBe(true);
      expect(Number.isFinite(normals.getY(index))).toBe(true);
      expect(Number.isFinite(normals.getZ(index))).toBe(true);
    }
  });
});
