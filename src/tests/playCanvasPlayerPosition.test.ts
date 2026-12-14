import { describe, expect, it } from 'vitest';
import { useGameStore } from '../core/store';
import { BUD_ACTOR_ID } from '../simulation/physicalWorldFactory';

function positionOf(): [number, number, number] {
  const position = useGameStore.getState().physicalWorld.actors[BUD_ACTOR_ID].position;
  return [position.x, position.y, position.z];
}

describe('PlayCanvas player position authority', () => {
  it('writes movement to the existing persistent Bud actor without changing items or jobs', () => {
    const state = useGameStore.getState();
    const worldBefore = state.physicalWorld;
    const original = positionOf();
    const next: [number, number, number] = [original[0] + 1.25, original[1], original[2] - 0.75];

    try {
      state.setPlayerPosition(next);
      const worldAfter = useGameStore.getState().physicalWorld;
      const actor = worldAfter.actors[BUD_ACTOR_ID];

      expect(actor.id).toBe(BUD_ACTOR_ID);
      expect(actor.position).toEqual({ x: next[0], y: next[1], z: next[2] });
      expect(worldAfter.worldVersion).toBe(worldBefore.worldVersion + 1);
      expect(worldAfter.items).toBe(worldBefore.items);
      expect(worldAfter.containers).toBe(worldBefore.containers);
      expect(worldAfter.workOrders).toBe(worldBefore.workOrders);
    } finally {
      useGameStore.getState().setPlayerPosition(original);
    }
  });

  it('does not churn world snapshots for sub-threshold movement samples', () => {
    const state = useGameStore.getState();
    const original = positionOf();
    const worldBefore = state.physicalWorld;

    try {
      state.setPlayerPosition([original[0] + 0.025, original[1], original[2]]);
      expect(useGameStore.getState().physicalWorld).toBe(worldBefore);
    } finally {
      useGameStore.getState().setPlayerPosition(original);
    }
  });

  it('ignores invalid coordinates without changing the authoritative world', () => {
    const state = useGameStore.getState();
    const worldBefore = state.physicalWorld;

    state.setPlayerPosition([Number.NaN, 0, 0] as unknown as readonly [number, number, number]);
    expect(useGameStore.getState().physicalWorld).toBe(worldBefore);

    state.setPlayerPosition([0, Number.POSITIVE_INFINITY, 0] as unknown as readonly [number, number, number]);
    expect(useGameStore.getState().physicalWorld).toBe(worldBefore);
  });
});
