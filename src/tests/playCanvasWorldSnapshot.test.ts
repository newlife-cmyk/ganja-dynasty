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

  it('projects the Serre 7 zone and quest flags without mutating the source store', () => {
    const state = useGameStore.getState();
    const greenhouseState = {
      ...state,
      zone: 'serre7' as const,
      flags: {
        ...state.flags,
        serre7_seed_planted: true,
        valve_activated: true,
      },
      quests: {
        ...state.quests,
        serre7_pompe: 'active' as const,
      },
    };

    const snapshot = buildPlayCanvasWorldSnapshot(greenhouseState);

    expect(snapshot.zone).toBe('serre7');
    expect(snapshot.greenhouse).toEqual({
      seedPlanted: true,
      valveActivated: true,
      questActive: true,
    });
    expect(useGameStore.getState()).toBe(state);
  });

  it('keeps the tutorial seed capsule in Serre 7 and excludes it from the regional snapshot', () => {
    const state = useGameStore.getState();
    const greenhouse = buildPlayCanvasWorldSnapshot({ ...state, zone: 'serre7' });
    const regional = buildPlayCanvasWorldSnapshot({ ...state, zone: 'zone_verte' });
    const capsule = greenhouse.items.find(item => item.id === 'serre7-seed-capsule-01');

    expect(capsule).toMatchObject({
      id: 'serre7-seed-capsule-01',
      definitionId: 'capsule_graines',
      zoneId: 'serre7',
    });
    expect(regional.items.find(item => item.id === 'serre7-seed-capsule-01')?.zoneId).toBe('serre7');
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

  it('projects residents at the same validated home/work stations used by the world renderer', () => {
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
      const chosen = resident.destination === 'home' ? resident.homePosition : resident.workPosition;
      expect(resident.position).toEqual(chosen);
      expect(Number.isFinite(resident.position.x)).toBe(true);
      expect(Number.isFinite(resident.position.z)).toBe(true);
      expect(resident.position.y).toBe(0);
    }
  });

  it('projects crop entities only from their real persisted plot positions', () => {
    const state = useGameStore.getState();
    const agriculture = state.physicalWorld.agriculture;
    expect(agriculture).toBeDefined();
    if (!agriculture) return;
    const plot = Object.values(agriculture.plots)[0];
    expect(plot).toBeDefined();
    if (!plot) return;

    const crop = {
      id: 'playcanvas-snapshot-crop-test',
      plotId: plot.id,
      cultivarId: 'hemp-dual-purpose',
      seedItemId: agriculture.seedSourceItemId,
      plantedByActorId: 'bud',
      plantedTick: state.physicalWorld.worldTick,
      lastGrowthTick: state.physicalWorld.worldTick,
      growthTicks: 12,
      stressTicks: 0,
      stage: 'vegetative' as const,
      quality: 76,
      yieldQuantity: 5,
      seedYieldQuantity: 3,
      version: 1,
    };
    const snapshot = buildPlayCanvasWorldSnapshot({
      ...state,
      physicalWorld: {
        ...state.physicalWorld,
        agriculture: {
          ...agriculture,
          crops: { ...agriculture.crops, [crop.id]: crop },
        },
      },
    });
    expect(snapshot.crops.find(item => item.id === crop.id)).toMatchObject({
      id: crop.id,
      plotId: plot.id,
      cultivarId: crop.cultivarId,
      stage: 'vegetative',
      position: plot.position,
      quality: 76,
      yieldQuantity: 5,
      seedYieldQuantity: 3,
    });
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

  it('projects a physical cart owner, heading and exact contained ItemEntity cargo without duplication', () => {
    const state = useGameStore.getState();
    const world = state.physicalWorld;
    const source = Object.values(world.containers).find(container => container.itemIds.length > 0);
    expect(source).toBeDefined();
    if (!source) return;
    const cargoId = source.itemIds[0];
    const cargo = world.items[cargoId];
    expect(cargo).toBeDefined();
    if (!cargo) return;
    const ownerActorId = 'resident:mireille-mendiante';
    const cargoReservation = {
      id: 'playcanvas-snapshot-cart-cargo-reservation',
      itemId: cargoId,
      quantity: 1,
      actorId: ownerActorId,
      purpose: 'playcanvas-snapshot-cart-cargo-test',
      createdTick: state.physicalWorld.worldTick,
      jobId: 'playcanvas-snapshot-cart-haul',
    };
    const reservedQuantity = cargoReservation.quantity;

    const owner = world.actors[ownerActorId];
    expect(owner).toBeDefined();
    if (!owner) return;
    const cartId = 'playcanvas-snapshot-test-physical-cart';
    const position = { x: 4.2, y: -0.08, z: 3.4 };
    const heading = 1.125;
    const cart = {
      id: cartId,
      kind: 'cart' as const,
      itemIds: [cargoId],
      capacityMassKg: 48,
      capacityVolumeLitres: 64,
      maxSlots: 16,
      access: { policy: 'owner' as const, ownerId: ownerActorId },
      position,
      interactionPosition: { x: 4.7, y: -0.08, z: 3.4 },
      version: 1,
    };
    const changedState = {
      ...state,
      physicalWorld: {
        ...world,
        actors: { ...world.actors, [ownerActorId]: { ...owner, heading } },
        items: { ...world.items, [cargoId]: { ...cargo, location: { kind: 'container' as const, containerId: cartId } } },
        containers: {
          ...world.containers,
          [source.id]: { ...source, itemIds: source.itemIds.filter(id => id !== cargoId) },
          [cartId]: cart,
        },
        reservations: { [cargoReservation.id]: cargoReservation },
      },
    };

    const snapshot = buildPlayCanvasWorldSnapshot(changedState);
    const projected = snapshot.containers.find(container => container.id === cartId);
    expect(projected).toMatchObject({
      id: cartId,
      kind: 'cart',
      ownerActorId,
      heading,
      position,
      itemCount: 1,
      quantityTotal: cargo.quantity,
    });
    expect(reservedQuantity).toBe(1);
    expect(projected?.items).toEqual([{
      id: cargoId,
      definitionId: cargo.definitionId,
      quantity: cargo.quantity,
      reservedQuantity,
      condition: cargo.condition,
      provenance: [...cargo.provenance],
      ...(cargo.ownerId ? { ownerId: cargo.ownerId } : {}),
      ...(cargo.lotId ? { lotId: cargo.lotId } : {}),
      ...(cargo.quality !== undefined ? { quality: cargo.quality } : {}),
      ...(cargo.moisturePercent !== undefined ? { moisturePercent: cargo.moisturePercent } : {}),
    }]);
    expect(projected?.contents.find(entry => entry.definitionId === cargo.definitionId)?.itemIds).toEqual([cargoId]);
    expect(snapshot.items.some(item => item.id === cargoId)).toBe(false);
    expect(snapshot.containers.flatMap(container => container.items.map(item => item.id)).filter(id => id === cargoId)).toHaveLength(1);
    expect(useGameStore.getState()).toBe(state);
  });
  it('keeps independently hired courier carts as distinct projection identities', () => {
    const state = useGameStore.getState();
    const world = state.physicalWorld;
    const firstCart = Object.values(world.containers).find(container =>
      container.kind === 'cart' && !!container.position,
    );
    expect(firstCart).toBeDefined();
    if (!firstCart?.position || firstCart.access.policy !== 'owner') return;

    const firstOwnerId = firstCart.access.ownerId;
    const firstOwner = world.actors[firstOwnerId];
    expect(firstOwner).toBeDefined();
    if (!firstOwner) return;

    const secondOwnerId = 'resident:playcanvas-second-courier-test';
    const secondCartId = 'playcanvas-snapshot-test-physical-cart-second';
    const secondPosition = {
      x: firstCart.position.x + 2,
      y: firstCart.position.y,
      z: firstCart.position.z,
    };
    const secondOwner = {
      ...firstOwner,
      id: secondOwnerId,
      position: secondPosition,
      heading: Math.PI / 2,
    };
    const secondCart = {
      ...firstCart,
      id: secondCartId,
      itemIds: [],
      access: { policy: 'owner' as const, ownerId: secondOwnerId, actorIds: ['bud'] },
      position: secondPosition,
      interactionPosition: { ...secondPosition },
      version: firstCart.version + 1,
    };
    const changedState = {
      ...state,
      physicalWorld: {
        ...world,
        actors: { ...world.actors, [secondOwnerId]: secondOwner },
        containers: { ...world.containers, [secondCartId]: secondCart },
      },
    };

    const snapshot = buildPlayCanvasWorldSnapshot(changedState);
    const cartSnapshots = snapshot.containers.filter(container =>
      container.id === firstCart.id || container.id === secondCartId,
    );

    expect(cartSnapshots).toHaveLength(2);
    expect(cartSnapshots.map(cart => cart.id)).toEqual([firstCart.id, secondCartId].sort());
    expect(new Set(cartSnapshots.map(cart => cart.id)).size).toBe(2);
    expect(cartSnapshots.find(cart => cart.id === secondCartId)).toMatchObject({
      id: secondCartId,
      kind: 'cart',
      ownerActorId: secondOwnerId,
      position: secondPosition,
      itemCount: 0,
      items: [],
    });
    expect(useGameStore.getState()).toBe(state);
  });


});