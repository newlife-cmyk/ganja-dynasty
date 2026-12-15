const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const fract = (value: number) => value - Math.floor(value);

function latticeValue(x: number, z: number, salt: number): number {
  return fract(Math.sin(x * 127.1 + z * 311.7 + salt * 74.7) * 43758.5453123);
}

function smoothNoise(x: number, z: number, salt: number): number {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const tx = x - x0;
  const tz = z - z0;
  const sx = tx * tx * (3 - 2 * tx);
  const sz = tz * tz * (3 - 2 * tz);
  const a = latticeValue(x0, z0, salt);
  const b = latticeValue(x0 + 1, z0, salt);
  const c = latticeValue(x0, z0 + 1, salt);
  const d = latticeValue(x0 + 1, z0 + 1, salt);
  const top = a + (b - a) * sx;
  const bottom = c + (d - c) * sx;
  return top + (bottom - top) * sz;
}

/**
 * Deterministic low-frequency colour breakup for the regional terrain.
 * The values are linear vertex colours multiplied by the packed-earth PBR
 * maps; this changes neither the physical heightfield nor navigation plane.
 *
 * positions is a flat XYZ attribute from a subdivided PlaneGeometry.
 */
export function createTerrainVertexColors(positions: ArrayLike<number>): Float32Array {
  if (positions.length % 3 !== 0) {
    throw new RangeError('Terrain positions must contain complete XYZ vertices.');
  }

  const colors = new Float32Array(positions.length);
  for (let offset = 0; offset < positions.length; offset += 3) {
    const x = positions[offset];
    const z = positions[offset + 1];
    if (!Number.isFinite(x) || !Number.isFinite(z)) {
      throw new TypeError('Terrain vertex positions must be finite.');
    }

    const macro = smoothNoise(x * 0.009, z * 0.009, 3) - 0.5;
    const meso = smoothNoise(x * 0.037, z * 0.037, 11) - 0.5;
    const fine = smoothNoise(x * 0.16, z * 0.16, 29) - 0.5;
    colors[offset] = clamp01(0.86 + macro * 0.11 + meso * 0.045 + fine * 0.016);
    colors[offset + 1] = clamp01(0.89 + macro * 0.12 + meso * 0.052 + fine * 0.018);
    colors[offset + 2] = clamp01(0.78 + macro * 0.075 + meso * 0.034 + fine * 0.014);
  }
  return colors;
}
