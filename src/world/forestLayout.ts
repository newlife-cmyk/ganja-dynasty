import { distanceToRoadNetwork, type RoadPoint } from '../simulation/roadNetwork';
import { OPEN_WORLD_BOUNDS, WORLD_REGIONS } from '../simulation/worldRegions';

export interface ForestTreePlacement {
  id: number;
  x: number;
  z: number;
  scale: number;
  yaw: number;
  species: 0 | 1 | 2;
}

/** Deterministic woodland belt framing the playable region without blocking roads or settlements. */
export function createWorldForestLayout(): ForestTreePlacement[] {
  const result: ForestTreePlacement[] = [];
  const { minX, maxX, minZ, maxZ } = OPEN_WORLD_BOUNDS;
  const spacing = 9.2;
  const hash = (x: number, z: number, salt: number) => {
    const value = Math.sin(x * 127.1 + z * 311.7 + salt * 74.7) * 43758.5453;
    return value - Math.floor(value);
  };
  for (let x = minX + 13; x <= maxX - 13; x += spacing) {
    for (let z = minZ + 13; z <= maxZ - 13; z += spacing) {
      const edgeDepth = Math.min(x - minX, maxX - x, z - minZ, maxZ - z);
      if (edgeDepth > 38 || edgeDepth < 12) continue;
      const jitterX = (hash(x, z, 1) - 0.5) * 4.4;
      const jitterZ = (hash(x, z, 2) - 0.5) * 4.4;
      const px = x + jitterX;
      const pz = z + jitterZ;
      if (distanceToRoadNetwork([px, pz]) < 11.5) continue;
      const nearSettlement = Object.values(WORLD_REGIONS).some(region =>
        Math.hypot(px - region.worldCenter[0], pz - region.worldCenter[1]) < 76,
      );
      if (nearSettlement) continue;
      if (result.some(tree => Math.hypot(tree.x - px, tree.z - pz) < 5.2)) continue;
      const seed = hash(x, z, 3);
      result.push({
        id: result.length,
        x: px,
        z: pz,
        scale: 0.78 + seed * 0.62,
        yaw: hash(x, z, 4) * Math.PI * 2,
        species: Math.floor(hash(x, z, 5) * 3) as 0 | 1 | 2,
      });
    }
  }
  return result;
}

export function isForestTreePlacementSafe(tree: ForestTreePlacement): boolean {
  const point: RoadPoint = [tree.x, tree.z];
  return Number.isFinite(tree.x) && Number.isFinite(tree.z)
    && distanceToRoadNetwork(point) >= 11.5
    && tree.scale >= 0.78 && tree.scale <= 1.4
    && tree.x > OPEN_WORLD_BOUNDS.minX && tree.x < OPEN_WORLD_BOUNDS.maxX
    && tree.z > OPEN_WORLD_BOUNDS.minZ && tree.z < OPEN_WORLD_BOUNDS.maxZ;
}
