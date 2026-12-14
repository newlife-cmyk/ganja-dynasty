import { WORLD_SURFACE_Y } from '../../systems/assets/worldScaleConstants';

export interface PlayCanvasGreenhousePlantLayout {
  id: string;
  index: number;
  x: number;
  z: number;
  scale: number;
}

export interface PlayCanvasGreenhouseWallLayout {
  id: 'north' | 'west' | 'east';
  position: readonly [number, number, number];
  halfExtents: readonly [number, number, number];
}

/**
 * Authoritative rendering-side copy of the original Serre 7 authored layout.
 * All coordinates remain metres in the same world frame as v14 saves.
 * No gameplay state, quest flag or ItemEntity is created by this module.
 */
export const PLAYCANVAS_GREENHOUSE_LAYOUT = {
  bounds: {
    width: 22,
    depth: 22,
    minX: -11,
    maxX: 11,
    minZ: -11,
    maxZ: 11,
  },
  floor: {
    center: [0, WORLD_SURFACE_Y, 0] as const,
    halfExtents: [11, 0.12, 11] as const,
  },
  walls: [
    {
      id: 'north',
      position: [0, WORLD_SURFACE_Y + 3, -8] as const,
      halfExtents: [9, 3, 0.125] as const,
    },
    {
      id: 'west',
      position: [-8, WORLD_SURFACE_Y + 2, 0] as const,
      halfExtents: [0.125, 2, 9] as const,
    },
    {
      id: 'east',
      position: [8, WORLD_SURFACE_Y + 2, 0] as const,
      halfExtents: [0.125, 2, 9] as const,
    },
  ] satisfies readonly PlayCanvasGreenhouseWallLayout[],
  plantBed: [-2.8, WORLD_SURFACE_Y + 0.04, -2.2] as const,
  valve: [4.1, 0.05, -4.9] as const,
  exit: {
    center: [0, WORLD_SURFACE_Y, 8.95] as const,
    pillarsX: [-2.15, 2.15] as const,
    pillarY: 2.05,
    pillarHalfExtents: [0.14, 2.05, 0.16] as const,
    lintelY: 4,
    lintelHalfExtents: [2.25, 0.14, 0.17] as const,
    clearWidth: 3.7,
  },
  plants: Array.from({ length: 34 }, (_, index): PlayCanvasGreenhousePlantLayout => ({
    id: `serre7-plant-${index + 1}`,
    index,
    x: (index % 9 - 4) * 1.25,
    z: Math.floor(index / 9) * -1.6 - 2,
    scale: 0.7 + (index % 4) * 0.13,
  })),
} as const;
