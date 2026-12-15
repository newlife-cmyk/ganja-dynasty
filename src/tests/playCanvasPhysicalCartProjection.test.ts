import { describe, expect, it } from 'vitest';
import { useGameStore } from '../core/store';
import { buildPlayCanvasWorldSnapshot } from '../engine/playcanvas/playCanvasWorldSnapshot';
import {
  BASSE_RIVE_COURIER_ACTOR_ID,
  BASSE_RIVE_COURIER_CART_ID,
  REPAIR_BENCH_INPUT_ID,
  SCRAP_WORLD_ITEM_ID,
} from '../simulation/physicalWorldFactory';

describe('PlayCanvas physical cart snapshot', () => {
  it('projects the owned cart transform, heading, active haul and exact contained ItemEntity', () => {
    const state = useGameStore.getState();
    const cart = state.physicalWorld.containers[BASSE_RIVE_COURIER_CART_ID];
    const actor = state.physicalWorld.actors[BASSE_RIVE_COURIER_ACTOR_ID];
    const scrap = state.physicalWorld.items[SCRAP_WORLD_ITEM_ID];

    expect(cart?.kind).toBe('cart');
    expect(actor).toBeDefined();
    expect(scrap).toBeDefined();
    if (!cart || !actor || !scrap) return;

    const heading = 0.73;
    const job = {
      id: 'playcanvas-cart-snapshot-haul',
      workerActorId: actor.id,
      workerContainerId: cart.id,
      itemId: scrap.id,
      quantity: scrap.quantity,
      reservationId: 'playcanvas-cart-snapshot-reservation',
      destinationContainerId: REPAIR_BENCH_INPUT_ID,
      sourcePath: [{ x: actor.position.x, y: actor.position.y, z: actor.position.z }],
      destinationPath: [{ x: 2, y: actor.position.y, z: 2 }],
      phase: 'to-destination' as const,
      pathIndex: 1,
      speedMetresPerTick: 3.2,
      createdTick: state.physicalWorld.worldTick,
      updatedTick: state.physicalWorld.worldTick + 1,
      version: 1,
    };
    const physicalWorld = {
      ...state.physicalWorld,
      actors: { ...state.physicalWorld.actors, [actor.id]: { ...actor, heading } },
      items: {
        ...state.physicalWorld.items,
        [scrap.id]: {
          ...scrap,
          ownerId: actor.id,
          location: { kind: 'container' as const, containerId: cart.id },
        },
      },
      containers: {
        ...state.physicalWorld.containers,
        [cart.id]: { ...cart, itemIds: [...cart.itemIds, scrap.id] },
      },
      haulingJobs: { ...(state.physicalWorld.haulingJobs ?? {}), [job.id]: job },
    };

    const snapshot = buildPlayCanvasWorldSnapshot({ ...state, physicalWorld });
    const projected = snapshot.containers.find(container => container.id === cart.id);

    expect(projected).toMatchObject({
      id: cart.id,
      kind: 'cart',
      ownerActorId: actor.id,
      heading,
      items: [{ id: scrap.id, definitionId: scrap.definitionId, quantity: scrap.quantity }],
      haulingJob: {
        id: job.id,
        workerActorId: actor.id,
        phase: 'to-destination',
        itemId: scrap.id,
        quantity: scrap.quantity,
      },
    });
    expect(snapshot.metrics.physicalCartCount).toBeGreaterThanOrEqual(1);
    expect(snapshot.metrics.physicalCartCargoItemCount).toBeGreaterThanOrEqual(1);
    expect(snapshot.metrics.physicalCartCargoQuantity).toBe(scrap.quantity);
    expect(snapshot.items.some(item => item.id === scrap.id)).toBe(false);
    expect(useGameStore.getState()).toBe(state);
  });

  it('keeps an empty physical cart visible without manufacturing cargo', () => {
    const state = useGameStore.getState();
    const snapshot = buildPlayCanvasWorldSnapshot(state);
    const cart = snapshot.containers.find(container => container.id === BASSE_RIVE_COURIER_CART_ID);

    expect(cart).toMatchObject({
      id: BASSE_RIVE_COURIER_CART_ID,
      kind: 'cart',
      items: [],
    });
    expect(snapshot.metrics.physicalCartCount).toBeGreaterThanOrEqual(1);
    expect(snapshot.metrics.physicalCartCargoItemCount).toBe(0);
    expect(useGameStore.getState()).toBe(state);
  });
});
