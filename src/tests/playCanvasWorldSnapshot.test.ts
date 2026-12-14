import { describe, expect, it } from 'vitest';
import { useGameStore } from '../core/store';
import { buildPlayCanvasWorldSnapshot } from '../engine/playcanvas/playCanvasWorldSnapshot';

describe('PlayCanvas authoritative world snapshot', () => {
  it('projects the current game zone and physical-world tick without changing them', () => {
    const state = useGameStore.getState();
    const snapshot = buildPlayCanvasWorldSnapshot(state);

    expect(snapshot.schemaVersion).toBe(1);
    expect(snapshot.zone).toBe(state.zone);
    expect(snapshot.world.version).toBe(state.physicalWorld.worldVersion);
    expect(snapshot.world.tick).toBe(state.physicalWorld.worldTick);
    expect(snapshot.metrics.residentCount).toBe(state.economy.community.residents.length);
    expect(snapshot.metrics.shipmentCount).toBe(state.economy.community.shipments.length);
    expect(useGameStore.getState()).toBe(state);
  });

  it('keeps world item identity, quantity, zone and interaction position', () => {
    const state = useGameStore.getState();
    const source = Object.values(state.physicalWorld.items).find(item => item.location.kind === 'container');
    expect(source).toBeDefined();
    if (!source) return;

    const id = 'playcanvas-snapshot-test-world-item';
    const position = { x: 14.25, y: -0.08, z: -7.5 };
    const interactionPosition = { x: 14.6, y: -0.08, z: -7.5 };
    const worldItem = {
      ...source,
      id,
      quantity: 3,
      location: { kind: 'world' as const, zoneId: 'zone_verte', position },
      interactionPosition,
    };
    const snapshot = buildPlayCanvasWorldSnapshot({
      ...state,
      physicalWorld: {
        ...state.physicalWorld,
        items: { ...state.physicalWorld.items, [id]: worldItem },
      },
    });

    expect(snapshot.items.find(item => item.id === id)).toMatchObject({
      id,
      definitionId: source.definitionId,
      quantity: 3,
      zoneId: 'zone_verte',
      position,
      interactionPosition,
      condition: source.condition,
    });
  });

  it('does not render contained or consumed stacks as world drops', () => {
    const state = useGameStore.getState();
    const snapshot = buildPlayCanvasWorldSnapshot(state);
    const worldItemIds = new Set(snapshot.items.map(item => item.id));

    for (const item of Object.values(state.physicalWorld.items)) {
      if (item.location.kind !== 'world') {
        expect(worldItemIds.has(item.id)).toBe(false);
      }
    }
  });

  it('projects container contents from real item IDs and reports positions only when authored', () => {
    const state = useGameStore.getState();
    const source = Object.values(state.physicalWorld.containers).find(container => container.position);
    expect(source).toBeDefined();
    if (!source) return;

    const snapshot = buildPlayCanvasWorldSnapshot(state);
    const projected = snapshot.containers.find(container => container.id === source.id);
    expect(projected).toBeDefined();
    expect(projected?.position).toEqual(source.position);
    expect(projected?.itemCount).toBe(source.itemIds.filter(id => {
      const item = state.physicalWorld.items[id];
      return item?.location.kind === 'container' && item.location.containerId === source.id;
    }).length);
  });

  it('projects residents as simulation data without inventing world positions', () => {
    const state = useGameStore.getState();
    const snapshot = buildPlayCanvasWorldSnapshot(state);

    expect(snapshot.residents).toHaveLength(state.economy.community.residents.length);
    for (const resident of snapshot.residents) {
      expect(resident).toMatchObject({
        id: expect.any(String),
        village: expect.any(String),
        name: expect.any(String),
        profession: expect.any(String),
      });
      expect('position' in resident).toBe(false);
    }
  });

  it('sorts entity collections deterministically by stable ID', () => {
    const state = useGameStore.getState();
    const snapshot = buildPlayCanvasWorldSnapshot(state);
    const ids = (values: readonly { id: string }[]) => values.map(value => value.id);
    expect(ids(snapshot.actors)).toEqual([...ids(snapshot.actors)].sort());
    expect(ids(snapshot.items)).toEqual([...ids(snapshot.items)].sort());
    expect(ids(snapshot.containers)).toEqual([...ids(snapshot.containers)].sort());
    expect(ids(snapshot.workstations)).toEqual([...ids(snapshot.workstations)].sort());
    expect(ids(snapshot.residents)).toEqual([...ids(snapshot.residents)].sort());
    expect(ids(snapshot.shipments)).toEqual([...ids(snapshot.shipments)].sort((a, b) => a.localeCompare(b, 'en')));
  });
});
