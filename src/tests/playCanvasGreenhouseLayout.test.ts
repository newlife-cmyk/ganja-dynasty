import { describe, expect, it } from 'vitest';
import { WORLD_SURFACE_Y } from '../systems/assets/worldScaleConstants';
import { PLAYCANVAS_GREENHOUSE_LAYOUT } from '../engine/playcanvas/playCanvasGreenhouseLayout';
import { WORLD_PORTALS } from '../world/worldNavigation';

describe('PlayCanvas Serre 7 authored geometry contract', () => {
  it('preserves the 22 metre greenhouse floor and the exact 34 source plant placements', () => {
    const layout = PLAYCANVAS_GREENHOUSE_LAYOUT;
    expect(layout.bounds).toMatchObject({ width: 22, depth: 22, minX: -11, maxX: 11, minZ: -11, maxZ: 11 });
    expect(layout.floor.center).toEqual([0, WORLD_SURFACE_Y, 0]);
    expect(layout.floor.halfExtents).toEqual([11, 0.12, 11]);
    expect(layout.plants).toHaveLength(34);
    expect(layout.plants[0]).toMatchObject({ id: 'serre7-plant-1', index: 0, x: -5, z: -2, scale: 0.7 });
    expect(layout.plants[33]).toMatchObject({ id: 'serre7-plant-34', index: 33, x: 2.5, scale: 0.83 });
    expect(layout.plants[33].z).toBeCloseTo(-6.8, 10);
    expect(new Set(layout.plants.map(plant => plant.id)).size).toBe(34);
    expect(layout.plants.every(plant => Math.abs(plant.x) <= 5 && plant.z <= -2 && plant.scale >= 0.7 && plant.scale <= 1.09)).toBe(true);
  });

  it('keeps the south exit physically open with only north, west and east wall colliders', () => {
    const layout = PLAYCANVAS_GREENHOUSE_LAYOUT;
    expect(layout.walls.map(wall => wall.id)).toEqual(['north', 'west', 'east']);
    expect(layout.walls.map(wall => wall.id)).not.toContain('south');
    expect(layout.exit.clearWidth).toBeGreaterThan(3.5);
    expect(layout.exit.pillarsX).toEqual([-2.15, 2.15]);
    expect(WORLD_PORTALS.greenhouseExit.minZ).toBeGreaterThan(8);
  });

  it('preserves the authored seed bed, valve and portal coordinate contract', () => {
    expect(PLAYCANVAS_GREENHOUSE_LAYOUT.plantBed).toEqual([-2.8, WORLD_SURFACE_Y + 0.04, -2.2]);
    expect(PLAYCANVAS_GREENHOUSE_LAYOUT.valve).toEqual([4.1, 0.05, -4.9]);
    expect(PLAYCANVAS_GREENHOUSE_LAYOUT.exit.center).toEqual([0, WORLD_SURFACE_Y, 8.95]);
  });
});
