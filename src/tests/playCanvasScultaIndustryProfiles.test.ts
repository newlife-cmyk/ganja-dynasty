import { describe, expect, it } from 'vitest';
import {
  getScultaIndustryOutputContainerIds,
  resolveScultaWorkstationModelKey,
  SCULTA_INDUSTRIAL_AUTHORED_BOUNDS_METRES,
  SCULTA_INDUSTRIAL_VISUAL_PROFILES,
} from '../engine/playcanvas/playCanvasScultaProfiles';

describe('PlayCanvas Sculta industrial visual profiles', () => {
  it('matches only existing physical workstation business tags', () => {
    expect(resolveScultaWorkstationModelKey(['hemp-seed-press'])).toBe('hempSeedOilPress');
    expect(resolveScultaWorkstationModelKey(['hemp-stalk-decortication'])).toBe('hempFiberDecorticator');
    expect(resolveScultaWorkstationModelKey(['hemp-stalk-breaking'])).toBe('hempFiberDecorticator');
    expect(resolveScultaWorkstationModelKey(['hemp-stalk-drying'])).toBe('hempDryingRack');
    expect(resolveScultaWorkstationModelKey(['generic-workbench', 'unknown-machine'])).toBeNull();
  });

  it('binds storage crates only to real output containers of supported physical stations', () => {
    const ids = getScultaIndustryOutputContainerIds([
      { tags: ['hemp-seed-press'], outputContainerId: 'oil-output' },
      { tags: ['hemp-stalk-decortication'], outputContainerId: 'fibre-output' },
      { tags: ['hemp-stalk-drying'], outputContainerId: 'dried-stalk-output' },
      { tags: ['generic-workbench'], outputContainerId: 'ordinary-output' },
      { tags: ['hemp-seed-press'], outputContainerId: 'oil-output' },
    ]);

    expect([...ids].sort()).toEqual(['dried-stalk-output', 'fibre-output', 'oil-output']);
    expect(ids.has('ordinary-output')).toBe(false);
  });

  it('keeps industrial machine models inside their existing 0.84 × 0.64 m station footprints', () => {
    for (const key of ['hempSeedOilPress', 'hempFiberDecorticator', 'hempDryingRack'] as const) {
      const [width, , depth] = SCULTA_INDUSTRIAL_AUTHORED_BOUNDS_METRES[key];
      const scaledWidth = width * SCULTA_INDUSTRIAL_VISUAL_PROFILES[key].scale;
      const scaledDepth = depth * SCULTA_INDUSTRIAL_VISUAL_PROFILES[key].scale;

      expect(scaledWidth, key + ' width').toBeLessThanOrEqual(0.84);
      expect(scaledDepth, key + ' depth').toBeLessThanOrEqual(0.64);
      expect(SCULTA_INDUSTRIAL_VISUAL_PROFILES[key].yawOffsetRadians).toBeCloseTo(Math.PI, 8);
    }
  });

  it('keeps the Sculta crate inside the existing output-container marker bounds', () => {
    const [width, , depth] = SCULTA_INDUSTRIAL_AUTHORED_BOUNDS_METRES.hempStorageCrate;
    const profile = SCULTA_INDUSTRIAL_VISUAL_PROFILES.hempStorageCrate;

    expect(width * profile.scale).toBeLessThanOrEqual(0.72);
    expect(depth * profile.scale).toBeLessThanOrEqual(0.58);
    expect(profile.yawOffsetRadians).toBeCloseTo(Math.PI, 8);
  });
});
