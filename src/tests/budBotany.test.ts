import { describe, expect, it } from 'vitest';
import {
  BUD_CALYX_TIPS,
  BUD_HEAD_RADII,
  BUD_FLOWER_CLUSTERS,
  BUD_PISTILS,
  BUD_TRICHOMES,
  createBotanicalSurfacePoints,
  createCalyxTips,
  createClusterPistils,
  createClusterTrichomes,
  isBudFaceSurfaceReserved,
} from '../entities/player/budBotany';

describe('Bud — anatomie botanique de la tête-fleur', () => {
  it('construit une couronne dense de calices et des pointes secondaires instanciables', () => {
    expect(BUD_FLOWER_CLUSTERS).toHaveLength(76);
    expect(BUD_CALYX_TIPS).toHaveLength(304);
    // 1,520 candidates are sampled (20 per cluster); one is excluded by the facial clearance mask.
    expect(BUD_TRICHOMES.length).toBe(1519);
    expect(BUD_PISTILS.length).toBeGreaterThan(220);
    expect(BUD_PISTILS.length).toBeLessThanOrEqual(228);
  });

  it('garde réellement la zone frontale du visage libre pour les yeux et la bouche', () => {
    const frontPoints = BUD_FLOWER_CLUSTERS.filter(point => point.position[2] / BUD_HEAD_RADII.z >= 0.62);
    expect(frontPoints.length).toBeGreaterThan(0);
    for (const point of frontPoints) {
      const [x, y, z] = point.position;
      expect(isBudFaceSurfaceReserved(x, y, z, 0.018)).toBe(false);
      const left = ((x + 0.142) / 0.123) ** 2 + ((y - 0.055) / 0.086) ** 2;
      const right = ((x - 0.142) / 0.123) ** 2 + ((y - 0.055) / 0.086) ** 2;
      const mouth = (x / 0.223) ** 2 + ((y + 0.183) / 0.13) ** 2;
      expect(left >= 1 && right >= 1 && mouth >= 1).toBe(true);
    }
  });

  it('keeps every secondary botanical detail outside the expanded face volume', () => {
    for (const point of [...BUD_FLOWER_CLUSTERS, ...BUD_CALYX_TIPS, ...BUD_TRICHOMES, ...BUD_PISTILS]) {
      expect(isBudFaceSurfaceReserved(...point.position, 0.045)).toBe(false);
    }
  });

  it('produit des normales unitaires pour les bractées, trichomes et pistils', () => {
    for (const point of [...BUD_FLOWER_CLUSTERS, ...BUD_TRICHOMES, ...BUD_PISTILS]) {
      expect(Math.hypot(...point.normal)).toBeCloseTo(1, 6);
    }
  });

  it('génère les mêmes distributions pour une même graine', () => {
    expect(createBotanicalSurfacePoints(30, 77, 0.01)).toEqual(createBotanicalSurfacePoints(30, 77, 0.01));
    expect(createBotanicalSurfacePoints(30, 77, 0.01)).not.toEqual(createBotanicalSurfacePoints(30, 78, 0.01));
  });

  it('rejette les paramètres de génération hors limites', () => {
    expect(() => createBotanicalSurfacePoints(-1, 1, 0)).toThrow(RangeError);
    expect(() => createBotanicalSurfacePoints(12, 1, -0.1)).toThrow(RangeError);
    expect(() => createCalyxTips(BUD_FLOWER_CLUSTERS, 9)).toThrow(RangeError);
    expect(() => createClusterTrichomes(BUD_FLOWER_CLUSTERS, 129)).toThrow(RangeError);
    expect(() => createClusterPistils(BUD_FLOWER_CLUSTERS, 13)).toThrow(RangeError);
  });
});
