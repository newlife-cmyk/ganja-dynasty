import { describe, expect, it } from 'vitest';
import { createTerrainVertexColors } from '../world/terrainSurface';

describe('regional terrain surface variation', () => {
  it('creates one finite linear RGB triplet per vertex', () => {
    const positions = new Float32Array([
      -20, -10, 0,
      0, 0, 0,
      20, 10, 0,
    ]);
    const colors = createTerrainVertexColors(positions);
    expect(colors).toHaveLength(positions.length);
    expect([...colors].every(value => Number.isFinite(value) && value >= 0 && value <= 1)).toBe(true);
  });

  it('is deterministic and creates subtle spatial variation', () => {
    const positions = new Float32Array([
      -120, -80, 0,
      -20, 15, 0,
      40, 100, 0,
      180, 220, 0,
    ]);
    const first = createTerrainVertexColors(positions);
    const second = createTerrainVertexColors(positions);
    expect([...first]).toEqual([...second]);
    expect(new Set([...first]).size).toBeGreaterThan(3);
  });

  it('rejects malformed or non-finite vertex data', () => {
    expect(() => createTerrainVertexColors(new Float32Array([0, 1]))).toThrow(RangeError);
    expect(() => createTerrainVertexColors(new Float32Array([0, Number.NaN, 0]))).toThrow(TypeError);
  });
});
