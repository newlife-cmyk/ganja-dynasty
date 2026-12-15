import * as THREE from 'three';

export type ForestTreeSpecies = 0 | 1 | 2;

interface CanopyLobe {
  center: readonly [number, number, number];
  radii: readonly [number, number, number];
  yaw: number;
}

interface CanopyProfile {
  color: string;
  lobes: readonly CanopyLobe[];
}

const CANOPY_PROFILES: readonly CanopyProfile[] = [
  {
    color: '#456f43',
    lobes: [
      { center: [0, 2.78, 0], radii: [1.15, 1.05, 1.08], yaw: 0.12 },
      { center: [-0.78, 2.55, 0.12], radii: [0.78, 0.82, 0.78], yaw: 0.42 },
      { center: [0.76, 2.63, -0.16], radii: [0.82, 0.86, 0.8], yaw: -0.36 },
      { center: [-0.28, 3.38, 0.22], radii: [0.86, 0.88, 0.83], yaw: 0.2 },
      { center: [0.47, 3.76, -0.08], radii: [0.68, 0.72, 0.66], yaw: 0.68 },
      { center: [-1.0, 3.02, -0.46], radii: [0.55, 0.58, 0.58], yaw: -0.3 },
      { center: [0.96, 3.14, 0.5], radii: [0.56, 0.59, 0.55], yaw: 0.72 },
    ],
  },
  {
    color: '#587a47',
    lobes: [
      { center: [0, 2.9, 0], radii: [1.32, 1.04, 1.18], yaw: 0.08 },
      { center: [-0.92, 2.65, 0.15], radii: [0.76, 0.82, 0.8], yaw: 0.5 },
      { center: [0.92, 2.68, -0.2], radii: [0.82, 0.82, 0.78], yaw: -0.42 },
      { center: [-0.45, 3.45, -0.05], radii: [0.94, 0.88, 0.84], yaw: 0.28 },
      { center: [0.46, 3.52, 0.12], radii: [0.9, 0.9, 0.86], yaw: -0.2 },
      { center: [0.05, 4.12, -0.03], radii: [0.62, 0.64, 0.62], yaw: 0.1 },
      { center: [-1.03, 3.25, -0.5], radii: [0.5, 0.56, 0.53], yaw: 0.7 },
    ],
  },
  {
    color: '#365b3d',
    lobes: [
      { center: [0, 2.35, 0], radii: [0.94, 0.86, 0.94], yaw: 0.08 },
      { center: [0.02, 2.92, 0.02], radii: [0.78, 0.82, 0.8], yaw: 0.42 },
      { center: [-0.04, 3.48, 0.01], radii: [0.61, 0.75, 0.62], yaw: -0.35 },
      { center: [0.02, 4.03, -0.02], radii: [0.43, 0.65, 0.44], yaw: 0.2 },
      { center: [0, 4.5, 0], radii: [0.22, 0.38, 0.23], yaw: 0.5 },
      { center: [-0.48, 2.95, 0.15], radii: [0.48, 0.6, 0.5], yaw: -0.6 },
      { center: [0.45, 3.4, -0.18], radii: [0.4, 0.55, 0.42], yaw: 0.75 },
    ],
  },
];

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/**
 * Builds a higher-resolution, wind-shaped canopy once per species. Low-frequency
 * silhouette breaks and fine surface variation keep it from reading as a stack
 * of smooth balls. Geometry is shared by InstancedMesh batches: one instance per tree.
 */
export function createTreeCanopyGeometry(species: ForestTreeSpecies): THREE.BufferGeometry {
  const profile = CANOPY_PROFILES[species];
  if (!profile) throw new RangeError(`Unsupported forest tree species: ${species}`);

  const source = new THREE.SphereGeometry(1, 20, 14);
  const sourcePositions = source.getAttribute('position');
  const sourceNormals = source.getAttribute('normal');
  const sourceIndices = source.getIndex();
  if (!sourceIndices) {
    source.dispose();
    throw new Error('Canopy source geometry must be indexed.');
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const baseColor = new THREE.Color(profile.color);

  profile.lobes.forEach((lobe, lobeIndex) => {
    const [cx, cy, cz] = lobe.center;
    const [rx, ry, rz] = lobe.radii;
    const cosYaw = Math.cos(lobe.yaw);
    const sinYaw = Math.sin(lobe.yaw);
    const vertexOffset = positions.length / 3;

    for (let vertex = 0; vertex < sourcePositions.count; vertex += 1) {
      const nx = sourceNormals.getX(vertex);
      const ny = sourceNormals.getY(vertex);
      const nz = sourceNormals.getZ(vertex);
      const broadBreakup = Math.sin(nx * 3.1 + ny * 2.7 + lobeIndex * 0.7)
        * Math.cos(nz * 3.6 - ny * 2.4);
      const leafBreakup = Math.sin(nx * 11.7 + nz * 8.9 + lobeIndex * 1.7)
        * Math.cos(ny * 10.4 - nz * 6.2);
      const crownRaggedness = Math.max(0, ny)
        * Math.sin(lobeIndex * 1.37 + nx * 4.8 + nz * 3.9);
      const organic = 1 + broadBreakup * 0.055 + leafBreakup * 0.022 + crownRaggedness * 0.018;
      const localX = nx * rx * organic;
      const localZ = nz * rz * organic;
      const rotatedX = localX * cosYaw + localZ * sinYaw;
      const rotatedZ = -localX * sinYaw + localZ * cosYaw;

      positions.push(cx + rotatedX, cy + ny * ry * organic, cz + rotatedZ);

      const normalX = nx / rx;
      const normalY = ny / ry;
      const normalZ = nz / rz;
      const rotatedNormalX = normalX * cosYaw + normalZ * sinYaw;
      const rotatedNormalZ = -normalX * sinYaw + normalZ * cosYaw;
      const normalLength = Math.hypot(rotatedNormalX, normalY, rotatedNormalZ) || 1;
      normals.push(rotatedNormalX / normalLength, normalY / normalLength, rotatedNormalZ / normalLength);

      const fleck = Math.sin(vertex * 0.73 + lobeIndex * 1.91) * 0.05;
      const light = clamp(0.82 + Math.max(0, ny) * 0.16 + fleck + (lobeIndex % 3) * 0.012, 0.68, 1.08);
      colors.push(baseColor.r * light, baseColor.g * light, baseColor.b * light);
    }

    for (let index = 0; index < sourceIndices.count; index += 1) {
      indices.push(sourceIndices.getX(index) + vertexOffset);
    }
  });

  source.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export const TREE_CANOPY_SPECIES: readonly ForestTreeSpecies[] = [0, 1, 2];
