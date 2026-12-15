import * as THREE from 'three';

export const BUD_MOUTH_CENTER_Y = -0.183;
export const BUD_MOUTH_WIDTH = 0.19;
export const BUD_MOUTH_HEIGHT = 0.092;
const HEAD_RADII = { x: 0.3672, y: 0.3816, z: 0.324 } as const;

/**
 * Front surface of Bud's lobed flower head. The low-amplitude radial term uses
 * the same botanical relief as the calyx clusters instead of assuming a flat
 * face or an unrelated sphere.
 */
export function getBudFlowerSurfaceZ(x: number, y: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 0;
  const nx = x / HEAD_RADII.x; const ny = y / HEAD_RADII.y;
  const radialSquared = 1 - nx * nx - ny * ny;
  if (radialSquared <= 0) return 0;
  const angle = Math.atan2(ny, nx);
  const relief = 1 + 0.012 * Math.cos(angle * 7 + 0.32) + 0.006 * Math.cos(angle * 13 - 0.18);
  return HEAD_RADII.z * Math.sqrt(radialSquared) * relief;
}

export function getBudMouthSurfacePoint(x: number, y: number, offset = 0.006): [number, number, number] {
  return [x, y, getBudFlowerSurfaceZ(x, y) + Math.max(0, offset)];
}

/** Maps the restrained facial pose to a stable, normalized jaw-opening influence. */
export function getBudMouthOpenInfluence(mouthOpen: number): number {
  if (!Number.isFinite(mouthOpen)) return 0;
  return Math.max(0, Math.min(1, (mouthOpen - 0.12) / 0.2));
}

/**
 * The jaw is animated with a tiny Object3D transform instead of GPU morph
 * targets. This keeps these procedural meshes on the ordinary BufferGeometry
 * path and avoids depending on browser-specific morph attribute uploads.
 */
export function getBudMouthOpeningTransform(influence: number): { scaleY: number; offsetY: number } {
  const amount = Number.isFinite(influence) ? Math.max(0, Math.min(1, influence)) : 0;
  const scaleY = 1 + amount * 0.5;
  return { scaleY, offsetY: amount === 0 ? 0 : BUD_MOUTH_CENTER_Y * (1 - scaleY) };
}

/** A curved aperture mesh projected vertex-by-vertex onto the flower surface. */
export function createBudMouthApertureGeometry(width = 0.158, height = 0.054, segmentsX = 36, segmentsY = 12): THREE.BufferGeometry {
  const positions: number[] = []; const indices: number[] = [];
  for (let iy = 0; iy <= segmentsY; iy += 1) {
    const v = (iy / segmentsY) * 2 - 1;
    for (let ix = 0; ix <= segmentsX; ix += 1) {
      const u = (ix / segmentsX) * 2 - 1;
      const x = u * width;
      const sideTaper = Math.sqrt(Math.max(0, 1 - u * u));
      const y = BUD_MOUTH_CENTER_Y + v * height * sideTaper;
      const [px, py, pz] = getBudMouthSurfacePoint(x, y, 0.008);
      positions.push(px, py, pz);
      if (ix < segmentsX && iy < segmentsY) {
        const a = iy * (segmentsX + 1) + ix;
        const b = a + segmentsX + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

/** Continuous lip band whose outer and inner contours both follow the face relief. */
export function createBudMouthRimGeometry(segments = 64): THREE.BufferGeometry {
  const positions: number[] = []; const indices: number[] = [];
  const innerWidth = 0.16; const innerHeight = 0.057;
  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    const c = Math.cos(angle); const s = Math.sin(angle);
    const outer = getBudMouthSurfacePoint(c * BUD_MOUTH_WIDTH, BUD_MOUTH_CENTER_Y + s * BUD_MOUTH_HEIGHT, 0.012);
    const inner = getBudMouthSurfacePoint(c * innerWidth, BUD_MOUTH_CENTER_Y + s * innerHeight, 0.014);
    positions.push(...outer, ...inner);
    if (i < segments) {
      const a = i * 2; const b = a + 2;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

export function getBudMouthTeeth(): Array<[number, number, number]> {
  return [-0.072, -0.024, 0.024, 0.072].map(x => getBudMouthSurfacePoint(x, BUD_MOUTH_CENTER_Y + 0.035, 0.021));
}

export function isBudMouthGeometryFinite(geometry: THREE.BufferGeometry): boolean {
  const position = geometry.getAttribute('position');
  if (!position || position.count === 0) return false;
  for (let i = 0; i < position.count; i += 1) {
    if (![position.getX(i), position.getY(i), position.getZ(i)].every(Number.isFinite)) return false;
  }
  return true;
}
