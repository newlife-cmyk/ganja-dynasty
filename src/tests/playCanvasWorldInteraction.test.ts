import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../core/store';
import { BUD_ACTOR_ID, BUD_BACKPACK_ID, SCRAP_WORLD_ITEM_ID, createBasseRivePhysicalWorld } from '../simulation/physicalWorldFactory';
import { HEMP_PLOT_ID, HEMP_SEED_WORLD_ITEM_ID } from '../simulation/physicalAgriculture';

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

  it('collects the authored Basse-Rive scrap pallet exactly once without losing its identity or provenance', () => {
    const initialWorld = useGameStore.getState().physicalWorld;
    const item = initialWorld.items[SCRAP_WORLD_ITEM_ID];
    const backpack = initialWorld.containers[BUD_BACKPACK_ID];
    expect(item?.location.kind).toBe('world');
    expect(item?.quantity).toBeGreaterThan(0);
    expect(backpack).toBeDefined();
    if (!item || item.location.kind !== 'world' || !backpack) return;

    const original = {
      id: item.id,
      quantity: item.quantity,
      definitionId: item.definitionId,
      provenance: [...item.provenance],
      condition: item.condition,
      lotId: item.lotId,
    };
    // The store validates real actor range and transfers the original ItemEntity.
    useGameStore.getState().setPlayerPosition([
      item.location.position.x,
      item.location.position.y,
      item.location.position.z,
    ]);
    expect(useGameStore.getState().collectWorldItem(item.id)).toBe(true);

    const committed = useGameStore.getState().physicalWorld;
    const transferred = committed.items[original.id];
    expect(transferred).toMatchObject({
      id: original.id,
      quantity: original.quantity,
      definitionId: original.definitionId,
      provenance: original.provenance,
      condition: original.condition,
      location: { kind: 'container', containerId: BUD_BACKPACK_ID },
    });
    expect(transferred.lotId).toBe(original.lotId);
    expect(committed.containers[BUD_BACKPACK_ID]?.itemIds.filter(id => id === original.id)).toHaveLength(1);
    expect(Object.values(committed.containers).filter(container => container.itemIds.includes(original.id))).toHaveLength(1);
    expect(Object.values(committed.items).filter(candidate => candidate.id === original.id)).toHaveLength(1);

    // A repeated click cannot create a duplicate or transfer the same entity twice.
    expect(useGameStore.getState().collectWorldItem(original.id)).toBe(false);
    expect(useGameStore.getState().physicalWorld).toBe(committed);
  });

  it('rejects a click on an unknown crop plot without harvesting a different nearby plot', () => {
    const world = useGameStore.getState().physicalWorld;
    const beforeItemIds = Object.keys(world.items).sort();
    const plot = world.agriculture?.plots[HEMP_PLOT_ID];
    const playerPosition = plot?.interactionPosition
      ? [plot.interactionPosition.x, plot.interactionPosition.y, plot.interactionPosition.z] as const
      : [0, 0.12, 0] as const;

    expect(useGameStore.getState().harvestHempCropAtPlot('plot:not-in-this-world', playerPosition)).toBe(false);
    expect(Object.keys(useGameStore.getState().physicalWorld.items).sort()).toEqual(beforeItemIds);
    expect(useGameStore.getState().physicalWorld.agriculture?.plots[HEMP_PLOT_ID]?.cropId).toBe(plot?.cropId);
    expect(useGameStore.getState().message).toContain('Aucune plante vivante');
  });

  it('replays the exact pickup command once without duplicating events, inventory or save state', () => {
    const initialWorld = useGameStore.getState().physicalWorld;
    const item = initialWorld.items[SCRAP_WORLD_ITEM_ID];
    if (!item || item.location.kind !== 'world') return;

    useGameStore.getState().setPlayerPosition([
      item.location.position.x,
      item.location.position.y,
      item.location.position.z,
    ]);
    expect(useGameStore.getState().collectWorldItem(item.id)).toBe(true);

    const committed = useGameStore.getState().physicalWorld;
    const pickupEvents = committed.events.filter(event => event.type === 'ItemPickedUp' && event.itemId === item.id);
    expect(pickupEvents).toHaveLength(1);
    const commandId = pickupEvents[0]?.commandId;
    expect(commandId).toBeTruthy();
    if (!commandId) return;

    const receipt = committed.receipts[commandId];
    expect(receipt).toMatchObject({
      commandId,
      success: true,
      movedItemId: item.id,
      movedQuantity: item.quantity,
      resultingWorldVersion: committed.worldVersion,
    });
    const backpackCopies = committed.containers[BUD_BACKPACK_ID]?.itemIds.filter(id => id === item.id);
    expect(backpackCopies).toHaveLength(1);
    expect(Object.values(committed.containers).filter(container => container.itemIds.includes(item.id))).toHaveLength(1);

    // The optional command ID is deliberately passed through the public store boundary.
    // This cast lets the RED test compile before the adapter exposes the additive argument.
    const collectWithCommandId = useGameStore.getState().collectWorldItem as (
      itemId: string,
      position?: readonly [number, number, number],
      replayCommandId?: string,
    ) => boolean;
    expect(collectWithCommandId(item.id, undefined, commandId)).toBe(true);
    expect(useGameStore.getState().physicalWorld).toBe(committed);
    expect(useGameStore.getState().message).toContain('déjà appliquée');

    const afterReplay = useGameStore.getState().physicalWorld;
    expect(afterReplay.events.filter(event => event.commandId === commandId)).toHaveLength(1);
    expect(afterReplay.receipts[commandId]).toEqual(receipt);
    expect(afterReplay.containers[BUD_BACKPACK_ID]?.itemIds.filter(id => id === item.id)).toHaveLength(1);
    expect(Object.values(afterReplay.items).filter(candidate => candidate.id === item.id)).toHaveLength(1);

    // A world save/load boundary retains the command receipt; replay remains a no-op.
    const restoredWorld = JSON.parse(JSON.stringify(afterReplay)) as typeof afterReplay;
    useGameStore.setState({ physicalWorld: restoredWorld });
    expect(collectWithCommandId(item.id, undefined, commandId)).toBe(true);
    expect(useGameStore.getState().physicalWorld).toBe(restoredWorld);
    expect(restoredWorld.events.filter(event => event.commandId === commandId)).toHaveLength(1);
    expect(restoredWorld.containers[BUD_BACKPACK_ID]?.itemIds.filter(id => id === item.id)).toHaveLength(1);

    // Reusing the same command ID with a different target is rejected without mutation.
    expect(collectWithCommandId(HEMP_SEED_WORLD_ITEM_ID, undefined, commandId)).toBe(false);
    expect(useGameStore.getState().physicalWorld).toBe(restoredWorld);
    expect(restoredWorld.events.filter(event => event.commandId === commandId)).toHaveLength(1);
  });
});
