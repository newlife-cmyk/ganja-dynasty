import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../core/store';
import { BUD_ACTOR_ID, BUD_BACKPACK_ID, createBasseRivePhysicalWorld } from '../simulation/physicalWorldFactory';
import { HEMP_SEED_WORLD_ITEM_ID } from '../simulation/physicalAgriculture';

describe('PlayCanvas world-item interaction command', () => {
  const originalState = useGameStore.getState();

  beforeEach(() => {
    useGameStore.setState({
      physicalWorld: createBasseRivePhysicalWorld().state,
      message: '',
    });
  });

  afterEach(() => {
    useGameStore.setState({
      physicalWorld: originalState.physicalWorld,
      message: originalState.message,
    });
  });

  it('picks the same world ItemEntity into Bud’s backpack through the authoritative transfer command', () => {
    const initialWorld = useGameStore.getState().physicalWorld;
    const item = initialWorld.items[HEMP_SEED_WORLD_ITEM_ID];
    const actor = initialWorld.actors[BUD_ACTOR_ID];
    const backpack = initialWorld.containers[BUD_BACKPACK_ID];

    expect(item?.location.kind).toBe('world');
    expect(actor).toBeDefined();
    expect(backpack).toBeDefined();
    if (!item || item.location.kind !== 'world' || !actor || !backpack) return;

    const itemId = item.id;
    const quantity = item.quantity;
    const target = item.location.position;
    // A distant player must be rejected without changing the physical world.
    useGameStore.getState().setPlayerPosition([target.x + 30, target.y, target.z]);
    const outOfRangeWorld = useGameStore.getState().physicalWorld;
    expect(useGameStore.getState().collectWorldItem(itemId)).toBe(false);
    expect(useGameStore.getState().physicalWorld).toBe(outOfRangeWorld);
    expect(useGameStore.getState().physicalWorld.items[itemId]?.location.kind).toBe('world');

    // Move the same authoritative actor into range and pick up the original stack.
    useGameStore.getState().setPlayerPosition([target.x, target.y, target.z]);
    expect(useGameStore.getState().collectWorldItem(itemId)).toBe(true);

    const after = useGameStore.getState().physicalWorld;
    expect(after.items[itemId]?.id).toBe(itemId);
    expect(after.items[itemId]?.quantity).toBe(quantity);
    expect(after.items[itemId]?.location).toEqual({ kind: 'container', containerId: BUD_BACKPACK_ID });
    expect(after.containers[BUD_BACKPACK_ID]?.itemIds).toContain(itemId);
    expect(after.containers[backpack.id]?.itemIds.filter(id => id === itemId)).toHaveLength(1);

    const committedWorld = after;
    expect(useGameStore.getState().collectWorldItem(itemId)).toBe(false);
    expect(useGameStore.getState().physicalWorld).toBe(committedWorld);
  });

  it('does not create a second item when the pickup command is replayed by ID', () => {
    const initialWorld = useGameStore.getState().physicalWorld;
    const item = initialWorld.items[HEMP_SEED_WORLD_ITEM_ID];
    if (!item || item.location.kind !== 'world') return;

    const target = item.location.position;
    useGameStore.getState().setPlayerPosition([target.x, target.y, target.z]);
    expect(useGameStore.getState().collectWorldItem(item.id)).toBe(true);

    const afterPickup = useGameStore.getState().physicalWorld;
    const itemIds = Object.keys(afterPickup.items);
    expect(useGameStore.getState().collectWorldItem(item.id)).toBe(false);
    expect(Object.keys(useGameStore.getState().physicalWorld.items)).toEqual(itemIds);
  });
});
