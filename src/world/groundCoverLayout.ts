import { distanceToRoadNetwork } from '../simulation/roadNetwork';
import { BASSE_RIVE_WORKSHOPS, VILLAGE_BUILDINGS, VILLAGE_PLOTS } from '../simulation/villageLayout';
import { WORLD_REGIONS } from '../simulation/worldRegions';
import { createWorldForestLayout } from './forestLayout';

export interface GroundCoverPlacement { x: number; z: number; scale: number; yaw: number; }
export interface WorldGroundCoverLayout {
  grass: GroundCoverPlacement[];
  shrubs: GroundCoverPlacement[];
  stones: GroundCoverPlacement[];
}

/** Deterministic decorative scatter; it never enters a road, building or crop plot. */
export function createWorldGroundCoverLayout(): WorldGroundCoverLayout {
  const grass: GroundCoverPlacement[] = [];
  const shrubs: GroundCoverPlacement[] = [];
  const stones: GroundCoverPlacement[] = [];
  const hash = (x: number, z: number, salt: number) => {
    const value = Math.sin(x * 127.1 + z * 311.7 + salt * 74.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const buildingKeepouts = [
    ...VILLAGE_BUILDINGS.map(item => ({ x: item.position[0], z: item.position[1], r: item.kind === 'home' ? 7.2 : 9.5 })),
    ...BASSE_RIVE_WORKSHOPS.map(item => ({ x: item.position[0], z: item.position[1], r: 8.5 })),
  ];
  const plotKeepouts = VILLAGE_PLOTS.map(plot => ({
    x: plot.center[0], z: plot.center[1],
    rx: plot.columns * 0.41 + 2.4, rz: plot.rows * 0.45 + 2.4,
  }));
  for (const region of Object.values(WORLD_REGIONS)) {
    const [cx, cz] = region.worldCenter;
    for (let gx = -92; gx <= 92; gx += 4.25) {
      for (let gz = -92; gz <= 92; gz += 4.25) {
        const wx = cx + gx + (hash(gx, gz, 1) - 0.5) * 2.1;
        const wz = cz + gz + (hash(gx, gz, 2) - 0.5) * 2.1;
        if (Math.hypot(wx - cx, wz - cz) > 96) continue;
        if (distanceToRoadNetwork([wx, wz]) < 4.1) continue;
        if (buildingKeepouts.some(item => Math.hypot(wx - item.x, wz - item.z) < item.r)) continue;
        if (plotKeepouts.some(item => Math.abs(wx - item.x) < item.rx && Math.abs(wz - item.z) < item.rz)) continue;
        const roll = hash(gx, gz, 3);
        const entry = { x: wx, z: wz, scale: 0.68 + hash(gx, gz, 4) * 0.9, yaw: hash(gx, gz, 5) * Math.PI * 2 };
        if (roll < 0.69) grass.push(entry);
        else if (roll < 0.83) shrubs.push({ ...entry, scale: 0.62 + entry.scale * 0.55 });
        else if (roll < 0.91) stones.push({ ...entry, scale: 0.42 + entry.scale * 0.48 });
      }
    }
  }
  const woodland = createWorldForestLayout();
  woodland.forEach((tree, index) => {
    for (let tuft = 0; tuft < 2; tuft += 1) {
      const angle = hash(index, tuft, 17) * Math.PI * 2;
      const radius = 2.2 + hash(index, tuft, 18) * 2.8;
      const x = tree.x + Math.cos(angle) * radius;
      const z = tree.z + Math.sin(angle) * radius;
      if (distanceToRoadNetwork([x, z]) < 5.2) continue;
      if (hash(index, tuft, 19) > 0.68) shrubs.push({ x, z, scale: 0.55 + hash(index, tuft, 20) * 0.6, yaw: angle });
    }
  });
  return { grass, shrubs, stones };
}

export function isGroundCoverPlacementSafe(item: GroundCoverPlacement): boolean {
  if (!Number.isFinite(item.x) || !Number.isFinite(item.z) || !Number.isFinite(item.scale) || !Number.isFinite(item.yaw)) return false;
  if (distanceToRoadNetwork([item.x, item.z]) < 4.1) return false;
  if (VILLAGE_BUILDINGS.some(building => Math.hypot(item.x - building.position[0], item.z - building.position[1]) < (building.kind === 'home' ? 7.2 : 9.5))) return false;
  if (BASSE_RIVE_WORKSHOPS.some(workshop => Math.hypot(item.x - workshop.position[0], item.z - workshop.position[1]) < 8.5)) return false;
  return !VILLAGE_PLOTS.some(plot => Math.abs(item.x - plot.center[0]) < plot.columns * 0.41 + 2.4 && Math.abs(item.z - plot.center[1]) < plot.rows * 0.45 + 2.4);
}
