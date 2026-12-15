import { afterEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../core/store';
import {
  BUD_ACTOR_ID, BUD_BACKPACK_ID, BASSE_RIVE_COURIER_ACTOR_ID, BASSE_RIVE_COURIER_CART_ID,
  createBasseRivePhysicalWorld, ensureBasseRiveCourierInfrastructure,
} from '../simulation/physicalWorldFactory';
import type { PhysicalWorldState } from '../simulation/physicalWorldCore';

const original = useGameStore.getState();

function makeCartWorld(): PhysicalWorldState {
  const world = ensureBasseRiveCourierInfrastructure(createBasseRivePhysicalWorld().state);
  const cart = world.containers[BASSE_RIVE_COURIER_CART_ID];
  const actor = world.actors[BUD_ACTOR_ID];
  const approach = cart?.interactionPosition ?? cart?.position;
  if (!cart || !approach || !actor) throw new Error('Authored physical cart fixture is incomplete.');
  return { ...world, worldVersion: world.worldVersion + 1,
    actors: { ...world.actors, [BUD_ACTOR_ID]: { ...actor, position: { ...approach } } } };
}

function addBudOwnedScrap(source: PhysicalWorldState): PhysicalWorldState {
  const backpack = source.containers[BUD_BACKPACK_ID];
  if (!backpack) throw new Error('Bud backpack fixture is missing.');
  const id = 'test:cart-transfer-scrap';
  return {
    ...source, worldVersion: source.worldVersion + 1,
    items: { ...source.items, [id]: {
      id, definitionId: 'ferraille', quantity: 3,
      location: { kind: 'container', containerId: backpack.id },
      condition: 93, ownerId: BUD_ACTOR_ID,
      provenance: ['test:physical-cart-transfer', 'lot:test-cart-01'],
      lotId: 'lot:test-cart-01', quality: 81, version: 0,
    } },
    containers: { ...source.containers,
      [backpack.id]: { ...backpack, itemIds: [...backpack.itemIds, id], version: backpack.version + 1 } },
  };
}

afterEach(() => {
  useGameStore.setState({
    physicalWorld: original.physicalWorld, zone: original.zone,
    activePhysicalCartId: null, activePhysicalPantryId: null, message: original.message,
  });
});

describe('PlayCanvas physical cart inventory', () => {
  it('creates a new cart owned by Mireille with explicit Bud access', () => {
    const world = createBasseRivePhysicalWorld().state;
    const cart = world.containers[BASSE_RIVE_COURIER_CART_ID];
    expect(cart).toMatchObject({
      kind: 'cart',
      access: { policy: 'owner', ownerId: BASSE_RIVE_COURIER_ACTOR_ID, actorIds: [BUD_ACTOR_ID] },
    });
  });

  it('migrates a legacy v14 cart during the real game save hydration path', () => {
    const source = createBasseRivePhysicalWorld().state;
    const cart = source.containers[BASSE_RIVE_COURIER_CART_ID];
    if (!cart) throw new Error('Authored physical cart fixture is missing.');
    const legacy = {
      ...source,
      containers: {
        ...source.containers,
        [cart.id]: {
          ...cart,
          access: { policy: 'owner' as const, ownerId: BASSE_RIVE_COURIER_ACTOR_ID },
        },
      },
    };
    expect(legacy.containers[cart.id]?.access).toEqual({
      policy: 'owner',
      ownerId: BASSE_RIVE_COURIER_ACTOR_ID,
    });
    useGameStore.getState().hydrate({ physicalWorld: legacy });
    const hydrated = useGameStore.getState().physicalWorld;
    expect(hydrated.schemaVersion).toBe(source.schemaVersion);
    expect(hydrated.containers[BASSE_RIVE_COURIER_CART_ID]?.access).toEqual({
      policy: 'owner',
      ownerId: BASSE_RIVE_COURIER_ACTOR_ID,
      actorIds: [BUD_ACTOR_ID],
    });
  });

  it('adds Bud access to an existing v14 cart through an additive idempotent migration', () => {
    const world = createBasseRivePhysicalWorld().state;
    const cart = world.containers[BASSE_RIVE_COURIER_CART_ID];
    if (!cart) throw new Error('Authored physical cart fixture is missing.');
    const legacy = {
      ...world,
      containers: {
        ...world.containers,
        [cart.id]: {
          ...cart,
          access: { policy: 'owner' as const, ownerId: BASSE_RIVE_COURIER_ACTOR_ID },
        },
      },
    };
    const migrated = ensureBasseRiveCourierInfrastructure(legacy);
    expect(migrated.containers[cart.id]?.access).toEqual({
      policy: 'owner',
      ownerId: BASSE_RIVE_COURIER_ACTOR_ID,
      actorIds: [BUD_ACTOR_ID],
    });
    expect(migrated.schemaVersion).toBe(world.schemaVersion);
    expect(ensureBasseRiveCourierInfrastructure(migrated)).toBe(migrated);
  });

  it('opens the actual cart as a read-only interaction for Bud in Basse-Rive', () => {
    const world = makeCartWorld();
    useGameStore.setState({ physicalWorld: world, zone: 'zone_verte', activePhysicalCartId: null });
    expect(useGameStore.getState().openPhysicalCartInventory(BASSE_RIVE_COURIER_CART_ID)).toBe(true);
    expect(useGameStore.getState().activePhysicalCartId).toBe(BASSE_RIVE_COURIER_CART_ID);
    expect(world.containers[BASSE_RIVE_COURIER_CART_ID]?.access).toMatchObject({
      policy: 'owner',
      ownerId: BASSE_RIVE_COURIER_ACTOR_ID,
      actorIds: [BUD_ACTOR_ID],
    });
    expect(useGameStore.getState().physicalWorld).toBe(world);
  });

  it('rejects unknown, non-cart, out-of-range and wrong-zone targets without changing the world', () => {
    const world = makeCartWorld();
    useGameStore.setState({ physicalWorld: world, zone: 'zone_verte', activePhysicalCartId: null });
    expect(useGameStore.getState().openPhysicalCartInventory('cart:not-found')).toBe(false);
    expect(useGameStore.getState().openPhysicalCartInventory(BUD_BACKPACK_ID)).toBe(false);
    expect(useGameStore.getState().physicalWorld).toBe(world);
    const actor = world.actors[BUD_ACTOR_ID];
    const distantWorld = { ...world, actors: { ...world.actors, [BUD_ACTOR_ID]: {
      ...actor, position: { x: actor.position.x + 50, y: actor.position.y, z: actor.position.z },
    } } };
    useGameStore.setState({ physicalWorld: distantWorld });
    expect(useGameStore.getState().openPhysicalCartInventory(BASSE_RIVE_COURIER_CART_ID)).toBe(false);
    expect(useGameStore.getState().physicalWorld).toBe(distantWorld);
    useGameStore.setState({ physicalWorld: world, zone: 'serre7' });
    expect(useGameStore.getState().openPhysicalCartInventory(BASSE_RIVE_COURIER_CART_ID)).toBe(false);
    expect(useGameStore.getState().physicalWorld).toBe(world);
  });

  it('transfers the same real ItemEntity between Bud backpack and cart exactly once', () => {
    const world = addBudOwnedScrap(makeCartWorld());
    useGameStore.setState({ physicalWorld: world, zone: 'zone_verte', activePhysicalCartId: null });
    expect(useGameStore.getState().openPhysicalCartInventory(BASSE_RIVE_COURIER_CART_ID)).toBe(true);
    const before = useGameStore.getState().physicalWorld.items['test:cart-transfer-scrap'];
    expect(before?.provenance).toEqual(['test:physical-cart-transfer', 'lot:test-cart-01']);
    expect(useGameStore.getState().transferPhysicalCartItem(before!.id, 3, 'to-cart')).toBe(true);
    const loaded = useGameStore.getState().physicalWorld;
    expect(loaded.items[before!.id]).toMatchObject({
      id: before!.id, quantity: 3, ownerId: BUD_ACTOR_ID, lotId: 'lot:test-cart-01',
      provenance: ['test:physical-cart-transfer', 'lot:test-cart-01'],
      location: { kind: 'container', containerId: BASSE_RIVE_COURIER_CART_ID },
    });
    expect(loaded.containers[BASSE_RIVE_COURIER_CART_ID]?.itemIds.filter(id => id === before!.id)).toHaveLength(1);
    expect(Object.values(loaded.containers).filter(container => container.itemIds.includes(before!.id))).toHaveLength(1);
    expect(loaded.events.filter(event => event.type === 'ItemTransferred' && event.itemId === before!.id)).toHaveLength(1);
    expect(useGameStore.getState().transferPhysicalCartItem(before!.id, 3, 'to-backpack')).toBe(true);
    const unloaded = useGameStore.getState().physicalWorld;
    expect(unloaded.items[before!.id]).toMatchObject({
      id: before!.id, quantity: 3, location: { kind: 'container', containerId: BUD_BACKPACK_ID },
    });
    expect(Object.values(unloaded.containers).filter(container => container.itemIds.includes(before!.id))).toHaveLength(1);
    expect(unloaded.events.filter(event => event.itemId === before!.id && event.type === 'ItemTransferred')).toHaveLength(2);
  });

  it('keeps reserved item quantities unavailable while permitting only the free portion', () => {
    const withScrap = addBudOwnedScrap(makeCartWorld());
    const itemId = 'test:cart-transfer-scrap';
    const reservationId = 'test:cart-transfer-reservation';
    const world = { ...withScrap, worldVersion: withScrap.worldVersion + 1,
      reservations: { ...(withScrap.reservations ?? {}), [reservationId]: {
        id: reservationId, itemId, quantity: 2, actorId: 'resident:mireille-mendiante',
        purpose: 'hauling:test-reserved-cart-cargo', createdTick: withScrap.worldTick,
      } },
    } satisfies PhysicalWorldState;
    useGameStore.setState({ physicalWorld: world, zone: 'zone_verte', activePhysicalCartId: null });
    expect(useGameStore.getState().openPhysicalCartInventory(BASSE_RIVE_COURIER_CART_ID)).toBe(true);
    expect(useGameStore.getState().transferPhysicalCartItem(itemId, 2, 'to-cart')).toBe(false);
    expect(useGameStore.getState().physicalWorld).toBe(world);
    expect(useGameStore.getState().transferPhysicalCartItem(itemId, 1, 'to-cart')).toBe(true);
    const committed = useGameStore.getState().physicalWorld;
    expect(committed.items[itemId]?.quantity).toBe(2);
    expect(committed.items[itemId]?.location).toEqual({ kind: 'container', containerId: BUD_BACKPACK_ID });
    const movedChild = Object.values(committed.items).find(item =>
      item.id !== itemId && item.parentStackId === itemId && item.location.kind === 'container'
        && item.location.containerId === BASSE_RIVE_COURIER_CART_ID);
    expect(movedChild?.quantity).toBe(1);
  });

  it('closes on leaving interaction range and on zone transition', () => {
    const world = makeCartWorld();
    useGameStore.setState({ physicalWorld: world, zone: 'zone_verte', activePhysicalCartId: null });
    expect(useGameStore.getState().openPhysicalCartInventory(BASSE_RIVE_COURIER_CART_ID)).toBe(true);
    const actor = world.actors[BUD_ACTOR_ID];
    useGameStore.getState().setPlayerPosition([actor.position.x + 5, actor.position.y, actor.position.z]);
    expect(useGameStore.getState().activePhysicalCartId).toBeNull();
    const resetWorld = makeCartWorld();
    useGameStore.setState({ physicalWorld: resetWorld, zone: 'zone_verte', activePhysicalCartId: null });
    expect(useGameStore.getState().openPhysicalCartInventory(BASSE_RIVE_COURIER_CART_ID)).toBe(true);
    useGameStore.getState().setZone('serre7');
    expect(useGameStore.getState().activePhysicalCartId).toBeNull();
  });
});
