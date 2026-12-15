import { ROAD_EDGES } from '../../simulation/roadNetwork';
import {
  BASSE_RIVE_SOLID_OBSTACLES,
  BASSE_RIVE_WORKSHOPS,
  getBuildingFootprintHalfExtents,
  VILLAGE_BUILDINGS,
  VILLAGE_PLOTS,
} from '../../simulation/villageLayout';
import { OPEN_WORLD_BOUNDS, WORLD_REGIONS } from '../../simulation/worldRegions';
import { WORLD_SURFACE_Y } from '../../systems/assets/worldScaleConstants';

export interface PlayCanvasRoadRibbon {
  id: string;
  surface: 'packed-earth' | 'stone' | 'service';
  width: number;
  speed: number;
  points: readonly (readonly [number, number])[];
}

export interface PlayCanvasBuildingPlacement {
  id: string;
  village: keyof typeof WORLD_REGIONS;
  kind: 'home' | 'teilleuse' | 'drying' | 'paper' | 'hemp-lime';
  x: number;
  z: number;
  yaw: number;
  scale: number;
  halfWidth: number;
  halfDepth: number;
}

export interface PlayCanvasWorkshopPlacement {
  id: string;
  x: number;
  z: number;
  yaw: number;
  halfWidth: number;
  halfDepth: number;
}

export interface PlayCanvasStaticObstaclePlacement {
  id: string;
  x: number;
  y: number;
  z: number;
  halfWidth: number;
  halfHeight: number;
  halfDepth: number;
}

export interface PlayCanvasCropPlotPlacement {
  id: string;
  village: keyof typeof WORLD_REGIONS;
  x: number;
  z: number;
  rows: number;
  columns: number;
}

export interface PlayCanvasRegionalWorldLayout {
  bounds: typeof OPEN_WORLD_BOUNDS;
  regions: Readonly<Record<keyof typeof WORLD_REGIONS, { x: number; z: number; label: string; biome: string }>>;
  roads: readonly PlayCanvasRoadRibbon[];
  buildings: readonly PlayCanvasBuildingPlacement[];
  workshops: readonly PlayCanvasWorkshopPlacement[];
  cropPlots: readonly PlayCanvasCropPlotPlacement[];
  obstacles: readonly PlayCanvasStaticObstaclePlacement[];
}

/**
 * A read-only renderer adapter over the authored regional layout.
 * Road centre-lines, building frontages and field extents remain owned by the
 * simulation/world-layout modules so graphics can never move or reassign them.
 */
export function buildPlayCanvasRegionalWorldLayout(): PlayCanvasRegionalWorldLayout {
  return {
    bounds: OPEN_WORLD_BOUNDS,
    regions: Object.fromEntries(Object.entries(WORLD_REGIONS).map(([id, region]) => [id, {
      x: region.worldCenter[0],
      z: region.worldCenter[1],
      label: region.label,
      biome: region.biome,
    }])) as PlayCanvasRegionalWorldLayout['regions'],
    roads: ROAD_EDGES.map(edge => ({
      id: edge.id,
      surface: edge.surface,
      width: edge.width,
      speed: edge.speed,
      points: edge.points.map(point => [point[0], point[1]] as const),
    })).sort((left, right) => left.id.localeCompare(right.id, 'en')),
    buildings: VILLAGE_BUILDINGS.map(building => {
      const [halfWidth, halfDepth] = getBuildingFootprintHalfExtents(building);
      return {
        id: building.id,
        village: building.village,
        kind: building.kind,
        x: building.position[0],
        z: building.position[1],
        yaw: building.yaw,
        scale: building.scale,
        halfWidth,
        halfDepth,
      };
    }).sort((left, right) => left.id.localeCompare(right.id, 'en')),
    workshops: BASSE_RIVE_WORKSHOPS.map(workshop => ({
      id: workshop.id,
      x: workshop.position[0],
      z: workshop.position[1],
      yaw: workshop.yaw,
      halfWidth: workshop.halfWidth,
      halfDepth: workshop.halfDepth,
    })).sort((left, right) => left.id.localeCompare(right.id, 'en')),
    cropPlots: VILLAGE_PLOTS.map(plot => ({
      id: plot.id,
      village: plot.village,
      x: plot.center[0],
      z: plot.center[1],
      rows: plot.rows,
      columns: plot.columns,
    })).sort((left, right) => left.id.localeCompare(right.id, 'en')),
    obstacles: BASSE_RIVE_SOLID_OBSTACLES.map(obstacle => ({
      id: obstacle.id,
      x: obstacle.position[0],
      y: WORLD_SURFACE_Y + obstacle.centerYOffset,
      z: obstacle.position[1],
      halfWidth: obstacle.halfWidth,
      halfHeight: obstacle.halfHeight,
      halfDepth: obstacle.halfDepth,
    })).sort((left, right) => left.id.localeCompare(right.id, 'en')),
  };
}
