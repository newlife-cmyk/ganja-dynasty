import { VILLAGE_BUILDINGS } from './villageLayout';

const WORLD_SURFACE_Y = -0.08;

export const HOUSEHOLD_PANTRY_BUILDING_BY_HOME: Readonly<Record<string, string>> = Object.freeze({
  'Maison du Marché': 'br-house-market',
  'Maison des Berges': 'br-house-river',
  'Maison du Four': 'br-house-oven',
  'Chambre Haute': 'br-house-east',
  'Maison du Moulin': 'br-house-garden',
  'Logis de la Maison des Métiers': 'br-house-garden',
});

export interface PhysicalHouseholdPantryLayout {
  building: (typeof VILLAGE_BUILDINGS)[number];
  scale: number;
  localFurniturePosition: [number, number, number];
  worldPosition: { x: number; y: number; z: number };
}

/** Resolve the actual pantry furniture transform from the authoritative cottage placement. */
export function getPhysicalHouseholdPantryLayout(homeName: string): PhysicalHouseholdPantryLayout | null {
  const buildingId = HOUSEHOLD_PANTRY_BUILDING_BY_HOME[homeName];
  if (!buildingId) return null;
  const building = VILLAGE_BUILDINGS.find(candidate => candidate.id === buildingId && candidate.village === 'basse_rive');
  if (!building) return null;

  // Local cottage coordinates: rear-left interior, clear of the +Z doorway and central walking lane.
  const localFurniturePosition: [number, number, number] = [-1.48, .03, -1.25];
  const scale = building.scale ?? 1;
  const localX = localFurniturePosition[0] * scale;
  const localZ = localFurniturePosition[2] * scale;
  const cosine = Math.cos(building.yaw);
  const sine = Math.sin(building.yaw);
  return {
    building,
    scale,
    localFurniturePosition,
    worldPosition: {
      x: building.position[0] + cosine * localX + sine * localZ,
      y: WORLD_SURFACE_Y + .72 * scale,
      z: building.position[1] - sine * localX + cosine * localZ,
    },
  };
}
