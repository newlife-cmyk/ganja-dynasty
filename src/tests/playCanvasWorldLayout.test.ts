import { describe, expect, it } from 'vitest';
import { ROAD_EDGES } from '../simulation/roadNetwork';
import { BASSE_RIVE_SOLID_OBSTACLES, BASSE_RIVE_WORKSHOPS, VILLAGE_BUILDINGS, VILLAGE_PLOTS } from '../simulation/villageLayout';
import { OPEN_WORLD_BOUNDS, WORLD_REGIONS } from '../simulation/worldRegions';
import { buildPlayCanvasRegionalWorldLayout } from '../engine/playcanvas/playCanvasWorldLayout';

describe('PlayCanvas production regional layout adapter', () => {
  it('uses the same open-world bounds and regional centres as the simulation', () => {
    const layout = buildPlayCanvasRegionalWorldLayout();
    expect(layout.bounds).toEqual(OPEN_WORLD_BOUNDS);
    for (const [id, region] of Object.entries(WORLD_REGIONS)) {
      expect(layout.regions[id as keyof typeof WORLD_REGIONS]).toMatchObject({
        x: region.worldCenter[0],
        z: region.worldCenter[1],
        label: region.label,
        biome: region.biome,
      });
    }
  });

  it('projects every authored road edge with every point, width and surface unchanged', () => {
    const layout = buildPlayCanvasRegionalWorldLayout();
    expect(layout.roads).toHaveLength(ROAD_EDGES.length);
    for (const road of ROAD_EDGES) {
      const projected = layout.roads.find(item => item.id === road.id);
      expect(projected).toBeDefined();
      expect(projected?.width).toBe(road.width);
      expect(projected?.surface).toBe(road.surface);
      expect(projected?.points).toEqual(road.points);
      expect(projected?.points.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('projects all homes and industrial buildings from actual validated world placements', () => {
    const layout = buildPlayCanvasRegionalWorldLayout();
    expect(layout.buildings).toHaveLength(VILLAGE_BUILDINGS.length);
    expect(layout.buildings.map(item => item.id)).toEqual(VILLAGE_BUILDINGS.map(item => item.id).sort((a,b)=>a.localeCompare(b,'en')));
    for (const building of VILLAGE_BUILDINGS) {
      const projected = layout.buildings.find(item => item.id === building.id);
      expect(projected).toMatchObject({
        village: building.village,
        kind: building.kind,
        x: building.position[0],
        z: building.position[1],
        yaw: building.yaw,
        scale: building.scale,
      });
      expect(projected?.halfWidth).toBeGreaterThan(0);
      expect(projected?.halfDepth).toBeGreaterThan(0);
    }
  });

  it('projects all specialized Basse-Rive workshops from their real frontages', () => {
    const layout = buildPlayCanvasRegionalWorldLayout();
    expect(layout.workshops).toHaveLength(BASSE_RIVE_WORKSHOPS.length);
    for (const workshop of BASSE_RIVE_WORKSHOPS) {
      const projected = layout.workshops.find(item => item.id === workshop.id);
      expect(projected).toMatchObject({
        x: workshop.position[0],
        z: workshop.position[1],
        yaw: workshop.yaw,
        halfWidth: workshop.halfWidth,
        halfDepth: workshop.halfDepth,
      });
      expect(workshop.frontage).not.toBeNull();
    }
  });

  it('projects every authored Basse-Rive collision obstacle with the same half extents and ground offset', () => {
    const layout = buildPlayCanvasRegionalWorldLayout();
    const source = BASSE_RIVE_SOLID_OBSTACLES;
    expect(layout.obstacles).toHaveLength(source.length);
    for (const obstacle of source) {
      const projected = layout.obstacles.find(item => item.id === obstacle.id);
      expect(projected).toMatchObject({
        x: obstacle.position[0],
        y: -0.08 + obstacle.centerYOffset,
        z: obstacle.position[1],
        halfWidth: obstacle.halfWidth,
        halfHeight: obstacle.halfHeight,
        halfDepth: obstacle.halfDepth,
      });
    }
  });

  it('projects every authored crop plot without shifting its village coordinates', () => {
    const layout = buildPlayCanvasRegionalWorldLayout();
    expect(layout.cropPlots).toHaveLength(VILLAGE_PLOTS.length);
    for (const plot of VILLAGE_PLOTS) {
      expect(layout.cropPlots.find(item => item.id === plot.id)).toMatchObject({
        village: plot.village,
        x: plot.center[0],
        z: plot.center[1],
        rows: plot.rows,
        columns: plot.columns,
      });
    }
  });
});
