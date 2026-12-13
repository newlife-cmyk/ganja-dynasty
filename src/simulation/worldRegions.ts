import type { RoadPoint, VillageRoadId } from './roadNetwork';

/**
 * Continuous regional map coordinate contract. Each settlement is authored in
 * its original, easy-to-edit local coordinates; one transform moves every
 * road, house, field, station and landmark together into the open world.
 * Distances are metres. This preserves intra-village spacing and old save data.
 */
export const WORLD_REGIONS: Readonly<Record<VillageRoadId, {
  localCenter: RoadPoint;
  worldCenter: RoadPoint;
  biome: 'river-valley' | 'agricultural-basin' | 'upland-terrace';
  label: string;
}>> = {
  basse_rive: {
    localCenter: [0, 0], worldCenter: [0, 0],
    biome: 'river-valley', label: 'Basse-Rive',
  },
  val_morne: {
    localCenter: [-28, 17], worldCenter: [-250, 165],
    biome: 'agricultural-basin', label: 'Val-Morne',
  },
  hautes_tiges: {
    localCenter: [37, -25], worldCenter: [260, -205],
    biome: 'upland-terrace', label: 'Hautes-Tiges',
  },
};

export const OPEN_WORLD_BOUNDS = {
  minX: -380,
  maxX: 380,
  minZ: -310,
  maxZ: 310,
  width: 760,
  depth: 620,
  recommendedViewDistance: 900,
} as const;

export function villageForRoadNode(nodeId: string): VillageRoadId {
  if (nodeId.startsWith('vm_')) return 'val_morne';
  if (nodeId.startsWith('ht_')) return 'hautes_tiges';
  return 'basse_rive';
}

export function worldOffsetForVillage(village: VillageRoadId): RoadPoint {
  const region = WORLD_REGIONS[village];
  return [region.worldCenter[0] - region.localCenter[0], region.worldCenter[1] - region.localCenter[1]];
}

export function roadPointToWorld(village: VillageRoadId, point: RoadPoint): RoadPoint {
  const [offsetX, offsetZ] = worldOffsetForVillage(village);
  return [point[0] + offsetX, point[1] + offsetZ];
}

export function roadPointToLocal(village: VillageRoadId, point: RoadPoint): RoadPoint {
  const [offsetX, offsetZ] = worldOffsetForVillage(village);
  return [point[0] - offsetX, point[1] - offsetZ];
}

export function getWorldRegionCenter(village: VillageRoadId): RoadPoint {
  return [...WORLD_REGIONS[village].worldCenter] as RoadPoint;
}

export function isInsideOpenWorld(point: RoadPoint, margin = 0): boolean {
  return Number.isFinite(point[0]) && Number.isFinite(point[1])
    && point[0] >= OPEN_WORLD_BOUNDS.minX + margin
    && point[0] <= OPEN_WORLD_BOUNDS.maxX - margin
    && point[1] >= OPEN_WORLD_BOUNDS.minZ + margin
    && point[1] <= OPEN_WORLD_BOUNDS.maxZ - margin;
}
