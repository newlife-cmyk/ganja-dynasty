/** Deterministic botanical surface distribution for Bud's cannabis inflorescence. */
export interface BotanicalSurfacePoint {
  position: [number, number, number];
  normal: [number, number, number];
  size: number;
  tint: number;
  phase: number;
}

export const BUD_HEAD_RADII = { x: 0.3672, y: 0.3816, z: 0.324 } as const;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export function isBudFaceSurfaceReserved(x: number, y: number, z: number, padding: number): boolean {
  if (![x, y, z, padding].every(Number.isFinite) || padding < 0) return false;
  // z is measured in metres; normalize by the flower depth radius before testing
  // whether a point belongs to the forward facial hemisphere.
  if (z / BUD_HEAD_RADII.z < 0.62) return false;
  const leftEye = ((x + 0.142) / (0.105 + padding)) ** 2 + ((y - 0.055) / (0.068 + padding)) ** 2;
  const rightEye = ((x - 0.142) / (0.105 + padding)) ** 2 + ((y - 0.055) / (0.068 + padding)) ** 2;
  const mouth = (x / (0.205 + padding)) ** 2 + ((y + 0.183) / (0.112 + padding)) ** 2;
  return leftEye < 1 || rightEye < 1 || mouth < 1;
}

export function createBotanicalSurfacePoints(
  count: number,
  seed: number,
  padding: number,
): BotanicalSurfacePoint[] {
  if (!Number.isInteger(count) || count < 0 || count > 10000) {
    throw new RangeError('count must be an integer between 0 and 10000');
  }
  if (!Number.isFinite(seed) || !Number.isFinite(padding) || padding < 0) {
    throw new RangeError('seed and padding must be finite; padding cannot be negative');
  }

  const points: BotanicalSurfacePoint[] = [];
  const randomUnit = (value: number) => {
    const n = Math.sin(value * 127.1 + seed * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  };
  const maxAttempts = Math.max(count * 5, count + 32);

  for (let index = 0; index < maxAttempts && points.length < count; index += 1) {
    const y = 1 - 2 * ((index + 0.5) / maxAttempts);
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const angle = index * GOLDEN_ANGLE + seed * 0.013;
    const nx = Math.cos(angle) * ring;
    const nz = Math.sin(angle) * ring;
    const x = nx * BUD_HEAD_RADII.x;
    const py = y * BUD_HEAD_RADII.y;
    const z = nz * BUD_HEAD_RADII.z;
    if (isBudFaceSurfaceReserved(x, py, z, padding)) continue;

    const normalRaw: [number, number, number] = [nx / BUD_HEAD_RADII.x, y / BUD_HEAD_RADII.y, nz / BUD_HEAD_RADII.z];
    const normalLength = Math.hypot(...normalRaw) || 1;
    const normal = normalRaw.map((component) => component / normalLength) as [number, number, number];
    const jitter = (randomUnit(index + 1) - 0.5) * 0.014;
    points.push({
      position: [x + normal[0] * jitter, py + normal[1] * jitter, z + normal[2] * jitter],
      normal,
      size: 0.72 + randomUnit(index + 9) * 0.58,
      tint: randomUnit(index + 19),
      phase: randomUnit(index + 29) * Math.PI * 2,
    });
  }

  return points;
}

export function createCalyxTips(clusters: BotanicalSurfacePoint[], tipsPerCluster = 4) {
  if (!Number.isInteger(tipsPerCluster) || tipsPerCluster < 1 || tipsPerCluster > 8) {
    throw new RangeError('tipsPerCluster must be between 1 and 8');
  }
  return clusters.flatMap((cluster, clusterIndex) => {
    const [nx, ny, nz] = cluster.normal;
    const tangentA: [number, number, number] = [nz, 0, -nx];
    const tangentLength = Math.hypot(...tangentA) || 1;
    tangentA[0] /= tangentLength; tangentA[2] /= tangentLength;
    const tangentB: [number, number, number] = [
      ny * tangentA[2] - nz * tangentA[1],
      nz * tangentA[0] - nx * tangentA[2],
      nx * tangentA[1] - ny * tangentA[0],
    ];
    return Array.from({ length: tipsPerCluster }, (_, tipIndex) => {
      const angle = (tipIndex / tipsPerCluster) * Math.PI * 2 + cluster.phase;
      const spread = 0.026 * cluster.size;
      const tx = tangentA[0] * Math.cos(angle) + tangentB[0] * Math.sin(angle);
      const ty = tangentA[1] * Math.cos(angle) + tangentB[1] * Math.sin(angle);
      const tz = tangentA[2] * Math.cos(angle) + tangentB[2] * Math.sin(angle);
      const normal: [number, number, number] = [nx + tx * 0.32, ny + ty * 0.32, nz + tz * 0.32];
      const length = Math.hypot(...normal) || 1;
      normal[0] /= length; normal[1] /= length; normal[2] /= length;
      return {
        position: [
          cluster.position[0] + tx * spread + nx * 0.09,
          cluster.position[1] + ty * spread + ny * 0.09,
          cluster.position[2] + tz * spread + nz * 0.09,
        ] as [number, number, number],
        normal,
        size: 0.6 + ((clusterIndex + tipIndex * 3) % 7) * 0.075,
      };
    });
  });
}

/** Trichomes sit on the outer skin of each calyx cluster, not buried in the core. */
export function createClusterTrichomes(clusters: BotanicalSurfacePoint[], perCluster = 20): BotanicalSurfacePoint[] {
  if (!Number.isInteger(perCluster) || perCluster < 0 || perCluster > 128) {
    throw new RangeError('perCluster must be an integer between 0 and 128');
  }
  return clusters.flatMap((cluster, clusterIndex) => {
    const [nx, ny, nz] = cluster.normal;
    const tangentA: [number, number, number] = [nz, 0, -nx];
    const tangentLength = Math.hypot(...tangentA) || 1;
    tangentA[0] /= tangentLength; tangentA[2] /= tangentLength;
    const tangentB: [number, number, number] = [
      ny * tangentA[2] - nz * tangentA[1],
      nz * tangentA[0] - nx * tangentA[2],
      nx * tangentA[1] - ny * tangentA[0],
    ];
    return Array.from({ length: perCluster }, (_, index) => {
      const y = 1 - 2 * ((index + 0.5) / perCluster);
      const ring = Math.sqrt(Math.max(0, 1 - y * y));
      const angle = index * GOLDEN_ANGLE + cluster.phase;
      const x = Math.cos(angle) * ring;
      const z = Math.sin(angle) * ring;
      const localNormal: [number, number, number] = [
        tangentA[0] * x + nx * y + tangentB[0] * z,
        tangentA[1] * x + ny * y + tangentB[1] * z,
        tangentA[2] * x + nz * y + tangentB[2] * z,
      ];
      const normalLength = Math.hypot(...localNormal) || 1;
      const normal = localNormal.map((component) => component / normalLength) as [number, number, number];
      const jitter = Math.sin((clusterIndex + 1) * 19.19 + index * 7.13) * 0.0015;
      return {
        position: [
          cluster.position[0] + tangentA[0] * x * 0.073 * cluster.size + nx * y * 0.096 * cluster.size + tangentB[0] * z * 0.074 * cluster.size + normal[0] * jitter,
          cluster.position[1] + tangentA[1] * x * 0.073 * cluster.size + ny * y * 0.096 * cluster.size + tangentB[1] * z * 0.074 * cluster.size + normal[1] * jitter,
          cluster.position[2] + tangentA[2] * x * 0.073 * cluster.size + nz * y * 0.096 * cluster.size + tangentB[2] * z * 0.074 * cluster.size + normal[2] * jitter,
        ] as [number, number, number],
        normal,
        size: 0.65 + ((clusterIndex * 11 + index * 7) % 13) * 0.055,
        tint: ((clusterIndex + index * 3) % 17) / 17,
        phase: angle,
      };
    });
  });
}

/** Sparse amber stigmas emerge from the upper half of the flower clusters. */
export function createClusterPistils(clusters: BotanicalSurfacePoint[], perCluster = 3): BotanicalSurfacePoint[] {
  if (!Number.isInteger(perCluster) || perCluster < 0 || perCluster > 12) {
    throw new RangeError('perCluster must be an integer between 0 and 12');
  }
  return clusters.flatMap((cluster, clusterIndex) => {
    const [nx, ny, nz] = cluster.normal;
    const tangentA: [number, number, number] = [nz, 0, -nx];
    const tangentLength = Math.hypot(...tangentA) || 1;
    tangentA[0] /= tangentLength; tangentA[2] /= tangentLength;
    const tangentB: [number, number, number] = [
      ny * tangentA[2] - nz * tangentA[1],
      nz * tangentA[0] - nx * tangentA[2],
      nx * tangentA[1] - ny * tangentA[0],
    ];
    return Array.from({ length: perCluster }, (_, index) => {
      const angle = index * 2.3999632297 + cluster.phase + clusterIndex * 0.71;
      const x = Math.cos(angle) * 0.47;
      const z = Math.sin(angle) * 0.47;
      const y = Math.sqrt(1 - x * x - z * z);
      const normalRaw: [number, number, number] = [
        tangentA[0] * x + nx * y + tangentB[0] * z,
        tangentA[1] * x + ny * y + tangentB[1] * z,
        tangentA[2] * x + nz * y + tangentB[2] * z,
      ];
      const length = Math.hypot(...normalRaw) || 1;
      const normal = normalRaw.map((component) => component / length) as [number, number, number];
      return {
        position: [
          cluster.position[0] + normal[0] * 0.087,
          cluster.position[1] + normal[1] * 0.087,
          cluster.position[2] + normal[2] * 0.087,
        ] as [number, number, number],
        normal,
        size: 0.72 + ((clusterIndex * 5 + index * 3) % 9) * 0.09,
        tint: 0.3 + ((clusterIndex + index) % 7) / 12,
        phase: angle,
      };
    });
  });
}

const FACE_DETAIL_CLEARANCE = 0.068;
const BUD_BASE_CLUSTERS = createBotanicalSurfacePoints(76, 11, FACE_DETAIL_CLEARANCE);

function outsideFace<T extends { position: [number, number, number] }>(points: T[]): T[] {
  return points.filter(point => !isBudFaceSurfaceReserved(...point.position, 0.045));
}

export const BUD_FLOWER_CLUSTERS = BUD_BASE_CLUSTERS;
export const BUD_CALYX_TIPS = outsideFace(createCalyxTips(BUD_FLOWER_CLUSTERS, 4));
export const BUD_TRICHOMES = outsideFace(createClusterTrichomes(BUD_FLOWER_CLUSTERS, 20));
export const BUD_PISTILS = outsideFace(createClusterPistils(BUD_FLOWER_CLUSTERS, 3));
