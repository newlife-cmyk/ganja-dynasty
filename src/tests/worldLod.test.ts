import { describe, expect, it } from 'vitest';
import { isWithinWorldLod, WORLD_LOD } from '../systems/diagnostics/worldLod';

describe('world visibility LOD', () => {
  it('keeps actors in the local settlement visible and hides distant actors', () => {
    expect(isWithinWorldLod({ x: 12, z: 8 }, { x: 0, z: 0 }, WORLD_LOD.residentRadius)).toBe(true);
    expect(isWithinWorldLod({ x: 32, z: 18 }, { x: 0, z: 0 }, WORLD_LOD.residentRadius)).toBe(false);
  });
  it('uses a larger radius for architecture silhouettes', () => {
    expect(isWithinWorldLod({ x: 35, z: 15 }, { x: 0, z: 0 }, WORLD_LOD.cottageRadius)).toBe(true);
    expect(isWithinWorldLod({ x: 60, z: 0 }, { x: 0, z: 0 }, WORLD_LOD.cottageRadius)).toBe(false);
  });
  it('fails closed on invalid spatial values', () => {
    expect(isWithinWorldLod({ x: Number.NaN, z: 0 }, { x: 0, z: 0 }, 10)).toBe(false);
    expect(isWithinWorldLod({ x: 0, z: 0 }, { x: 0, z: 0 }, -1)).toBe(false);
  });
});
