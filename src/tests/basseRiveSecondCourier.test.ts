import { afterEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../core/store';
import { resolvePhysicalCartOwnerLabel } from '../ui/PhysicalCartInventoryPanel';
import { buildPlayCanvasWorldSnapshot } from '../engine/playcanvas/playCanvasWorldSnapshot';
import {
  advanceRecruitmentArrivals,
  buildRecruitmentOffice,
  getRecruitmentPosts,
  hireItinerantForPost,
  HIRING_SIGNING_BONUS,
} from '../simulation/villageEmployment';
import { initialVillageWorld } from '../simulation/villages';
import {
  BASSE_RIVE_COURIER_CART_ID,
  BASSE_RIVE_COURIER_RESIDENT_ID,
  BUD_ACTOR_ID,
  createBasseRivePhysicalWorld,
} from '../simulation/physicalWorldFactory';
import { getResidentHomePoint } from '../simulation/residentTravel';
import { dispatchPhysicalHaulingRequests } from '../simulation/physicalHaulingScheduler';
import { advancePhysicalHaulingJobs } from '../simulation/physicalWorldHauling';
import { createBasseRivePhysicalCommandContext } from '../simulation/physicalWorldSpatial';
import {
  BASSE_RIVE_LOGISTICS_DISPATCHER_ID,
  REPAIR_BENCH_INPUT_ID,
  SCRAP_WORLD_ITEM_ID,
} from '../simulation/physicalWorldFactory';
import { createSave, migrateSave, SAVE_KEY, SAVE_VERSION, writeSaveRecoverably } from '../systems/save/saveGame';

const original = useGameStore.getState();
const COURIER_POST_ID = 'br-coursier';

afterEach(() => {
  useGameStore.setState({
    economy: original.economy,
    physicalWorld: original.physicalWorld,
    zone: original.zone,
    activePhysicalCartId: null,
    activePhysicalPantryId: null,
    message: original.message,
  });
});

describe('Basse-Rive second physical courier', () => {
  it('offers two real courier vacancies and hires the caravan candidate without duplicating residents', () => {
    const office = buildRecruitmentOffice(initialVillageWorld(), 'basse_rive', 1);
    expect(office.success).toBe(true);

    const post = getRecruitmentPosts(office.world, 'basse_rive')
      .find(entry => entry.post.id === COURIER_POST_ID);
    expect(post).toMatchObject({ assigned: 0, remaining: 2 });
    expect(post?.post.workplace).toBe('Marché du Chanvre');

    const first = hireItinerantForPost(office.world, 'basse_rive', COURIER_POST_ID, 1);
    expect(first.success).toBe(true);
    expect(first.world.residents.filter(resident => resident.employmentPostId === COURIER_POST_ID))
      .toHaveLength(1);
    expect(first.world.residents.find(resident => resident.id === 'mireille-mendiante')?.residentType)
      .toBe('permanent');

    advanceRecruitmentArrivals(first.world, 8, 7);
    const caravanCandidate = first.world.residents.find(resident => resident.id === 'voyageur-basse_rive-8');
    expect(caravanCandidate).toMatchObject({
      residentType: 'itinerant',
      village: 'basse_rive',
      home: 'Maison du Moulin',
    });

    const second = hireItinerantForPost(first.world, 'basse_rive', COURIER_POST_ID, 8);
    expect(second.success).toBe(true);
    expect(second.world.residents.filter(resident => resident.employmentPostId === COURIER_POST_ID))
      .toHaveLength(2);
    expect(second.world.residents.filter(resident => resident.id === 'voyageur-basse_rive-8'))
      .toHaveLength(1);
    expect(second.world.residents.find(resident => resident.id === 'voyageur-basse_rive-8')?.profession as string)
      .toBe('coursier');
    expect(getRecruitmentPosts(second.world, 'basse_rive')
      .find(entry => entry.post.id === COURIER_POST_ID)).toMatchObject({ assigned: 2, remaining: 0 });
  });

  it('provisions the second owned cart only after the public hire action and persists its owner in PlayCanvas/UI', () => {
    const base = useGameStore.getState();
    const office = buildRecruitmentOffice(initialVillageWorld(), 'basse_rive', 1);
    expect(office.success).toBe(true);
    const physical = createBasseRivePhysicalWorld().state;
    const initialCartIds = Object.values(physical.containers)
      .filter(container => container.kind === 'cart')
      .map(container => container.id);
    expect(initialCartIds).toEqual(['mireille-push-cart']);

    useGameStore.setState({
      economy: { ...base.economy, day: 1, community: office.world },
      physicalWorld: physical,
      zone: 'zone_verte',
      activePhysicalCartId: null,
    });

    expect(useGameStore.getState().hireResidentForPost('basse_rive', COURIER_POST_ID)).toBe(true);
    const afterFirstHire = useGameStore.getState();
    expect(Object.values(afterFirstHire.physicalWorld.containers).filter(container => container.kind === 'cart'))
      .toHaveLength(1);

    const community = afterFirstHire.economy.community;
    advanceRecruitmentArrivals(community, 8, 7);
    useGameStore.setState({
      economy: { ...useGameStore.getState().economy, day: 8, community },
    });

    expect(useGameStore.getState().hireResidentForPost('basse_rive', COURIER_POST_ID)).toBe(true);
    const hiredState = useGameStore.getState();
    const secondCourier = hiredState.economy.community.residents
      .find(resident => resident.id === 'voyageur-basse_rive-8');
    expect(secondCourier).toBeDefined();
    if (!secondCourier) throw new Error('The public recruitment action did not retain the caravan resident.');

    const actorId = `resident:${secondCourier.id}`;
    const cartId = `basse-rive-courier-cart:${secondCourier.id}`;
    const actor = hiredState.physicalWorld.actors[actorId];
    const cart = hiredState.physicalWorld.containers[cartId];
    expect(actor).toBeDefined();
    expect(cart).toMatchObject({
      id: cartId,
      kind: 'cart',
      access: { policy: 'owner', ownerId: actorId, actorIds: [BUD_ACTOR_ID] },
      position: expect.objectContaining({ y: -0.08 }),
      interactionPosition: actor?.position,
      itemIds: [],
      capacityMassKg: 80,
      capacityVolumeLitres: 160,
      maxSlots: 16,
    });
    const [homeX, homeZ] = getResidentHomePoint(secondCourier);
    expect(actor?.position).toMatchObject({ x: homeX, y: -0.08, z: homeZ });
    expect(cart?.position?.z).not.toBeCloseTo(actor?.position.z ?? 0, 3);

    const snapshot = buildPlayCanvasWorldSnapshot(hiredState);
    expect(snapshot.metrics.physicalCartCount).toBe(2);
    expect(snapshot.containers.filter(container => container.kind === 'cart').map(container => container.id))
      .toEqual(['basse-rive-courier-cart:voyageur-basse_rive-8', 'mireille-push-cart']);
    expect(snapshot.containers.find(container => container.id === cartId)?.ownerActorId).toBe(actorId);

    const cartOwnerId = cart.access.policy === 'owner' ? cart.access.ownerId : undefined;
    expect(resolvePhysicalCartOwnerLabel(cartOwnerId, hiredState.economy.community.residents))
      .toBe(secondCourier.name);
    expect(resolvePhysicalCartOwnerLabel(`resident:${BASSE_RIVE_COURIER_RESIDENT_ID}`, hiredState.economy.community.residents))
      .not.toBe(secondCourier.name);

    const schemaVersion = hiredState.physicalWorld.schemaVersion;
    useGameStore.getState().hydrate({ physicalWorld: hiredState.physicalWorld });
    const restored = useGameStore.getState().physicalWorld;
    expect(restored.schemaVersion).toBe(schemaVersion);
    expect(restored.actors[actorId]).toEqual(actor);
    expect(restored.containers[cartId]).toEqual(cart);
    expect(restored.containers[BASSE_RIVE_COURIER_CART_ID]).toBeDefined();
  });

  it('keeps the second Basse-Rive courier signing bonus affordable through the first real caravan week', () => {
    const base = useGameStore.getState();
    const office = buildRecruitmentOffice(initialVillageWorld(), 'basse_rive', 1);
    expect(office.success).toBe(true);
    if (!office.success) throw new Error('Basse-Rive recruitment office setup failed.');

    useGameStore.setState({
      economy: { ...base.economy, day: 1, hour: 6, community: office.world },
      physicalWorld: createBasseRivePhysicalWorld().state,
      zone: 'zone_verte',
      activePhysicalCartId: null,
    });

    // The first resident is hired by the same public action used by EmploymentBoard.
    expect(useGameStore.getState().hireResidentForPost('basse_rive', COURIER_POST_ID)).toBe(true);

    let candidate = useGameStore.getState().economy.community.residents
      .find(resident => resident.id === 'voyageur-basse_rive-8');
    let advancedHours = 0;
    while (!candidate && advancedHours < 180) {
      useGameStore.getState().advanceWorldHour();
      advancedHours += 1;
      candidate = useGameStore.getState().economy.community.residents
        .find(resident => resident.id === 'voyageur-basse_rive-8');
    }

    expect(candidate).toBeDefined();
    expect(advancedHours).toBeLessThanOrEqual(180);
    const beforeSecondHire = useGameStore.getState();
    const settlement = beforeSecondHire.economy.community.settlements.basse_rive;
    expect(settlement.housing).toBeGreaterThan(settlement.population);
    expect(settlement.treasury).toBeGreaterThanOrEqual(HIRING_SIGNING_BONUS);
    expect(beforeSecondHire.hireResidentForPost('basse_rive', COURIER_POST_ID)).toBe(true);

    const afterSecondHire = useGameStore.getState();
    expect(afterSecondHire.economy.community.residents
      .find(resident => resident.id === 'voyageur-basse_rive-8')?.profession).toBe('coursier');
    expect(Object.values(afterSecondHire.physicalWorld.containers)
      .filter(container => container.kind === 'cart')).toHaveLength(2);
  });

  it('dispatches two reserved portions to two hired couriers and resumes both carts after a v14 save/load', () => {
    const base = useGameStore.getState();
    const office = buildRecruitmentOffice(initialVillageWorld(), 'basse_rive', 1);
    expect(office.success).toBe(true);
    if (!office.success) throw new Error('Basse-Rive recruitment office setup failed.');

    useGameStore.setState({
      economy: { ...base.economy, day: 1, community: office.world },
      physicalWorld: createBasseRivePhysicalWorld().state,
      zone: 'zone_verte',
      activePhysicalCartId: null,
    });

    // Both residents are hired through the same public action used by the employment UI.
    expect(useGameStore.getState().hireResidentForPost('basse_rive', COURIER_POST_ID)).toBe(true);
    const firstHire = useGameStore.getState();
    const community = firstHire.economy.community;
    advanceRecruitmentArrivals(community, 8, 7);
    useGameStore.setState({ economy: { ...firstHire.economy, day: 8, community } });
    expect(useGameStore.getState().hireResidentForPost('basse_rive', COURIER_POST_ID)).toBe(true);

    const hired = useGameStore.getState();
    const secondResident = hired.economy.community.residents.find(resident => resident.id === 'voyageur-basse_rive-8');
    expect(secondResident?.profession).toBe('coursier');
    const secondActorId = 'resident:voyageur-basse_rive-8';
    const secondCartId = 'basse-rive-courier-cart:voyageur-basse_rive-8';
    const firstActorId = `resident:${BASSE_RIVE_COURIER_RESIDENT_ID}`;
    const firstCartId = BASSE_RIVE_COURIER_CART_ID;
    let world = hired.physicalWorld;

    expect(world.items[SCRAP_WORLD_ITEM_ID]).toMatchObject({
      quantity: 2,
      location: { kind: 'world', zoneId: 'zone_verte' },
    });
    expect(world.containers[firstCartId]?.access).toMatchObject({ policy: 'owner', ownerId: firstActorId });
    expect(world.containers[secondCartId]?.access).toMatchObject({ policy: 'owner', ownerId: secondActorId });

    const courierIds = new Set([firstActorId, secondActorId]);
    const unavailableResidents = Object.keys(world.actors)
      .filter(actorId => actorId.startsWith('resident:') && !courierIds.has(actorId));
    const context = createBasseRivePhysicalCommandContext();
    const dispatch = dispatchPhysicalHaulingRequests(world, BASSE_RIVE_LOGISTICS_DISPATCHER_ID, [
      {
        id: 'basse-rive-two-couriers-scrap-a',
        jobId: 'basse-rive-two-couriers-scrap-a',
        reservationId: 'basse-rive-two-couriers-scrap-a-reservation',
        itemId: SCRAP_WORLD_ITEM_ID,
        quantity: 1,
        destinationContainerId: REPAIR_BENCH_INPUT_ID,
        priority: 100,
        createdTick: world.worldTick,
        speedMetresPerTick: 3.4,
        sourceApproach: [5, 1.85],
        destinationApproach: [3.5, 2],
      },
      {
        id: 'basse-rive-two-couriers-scrap-b',
        jobId: 'basse-rive-two-couriers-scrap-b',
        reservationId: 'basse-rive-two-couriers-scrap-b-reservation',
        itemId: SCRAP_WORLD_ITEM_ID,
        quantity: 1,
        destinationContainerId: REPAIR_BENCH_INPUT_ID,
        priority: 99,
        createdTick: world.worldTick,
        speedMetresPerTick: 3.4,
        sourceApproach: [5, 1.85],
        destinationApproach: [3.5, 2],
      },
      {
        id: 'basse-rive-two-couriers-scrap-overbook',
        jobId: 'basse-rive-two-couriers-scrap-overbook',
        reservationId: 'basse-rive-two-couriers-scrap-overbook-reservation',
        itemId: SCRAP_WORLD_ITEM_ID,
        quantity: 1,
        destinationContainerId: REPAIR_BENCH_INPUT_ID,
        priority: 98,
        createdTick: world.worldTick,
        speedMetresPerTick: 3.4,
        sourceApproach: [5, 1.85],
        destinationApproach: [3.5, 2],
      },
    ], context, 3, unavailableResidents);

    expect(dispatch.assigned).toHaveLength(2);
    expect(dispatch.failures).toEqual([expect.objectContaining({
      requestId: 'basse-rive-two-couriers-scrap-overbook',
      code: 'ITEM_UNAVAILABLE',
    })]);
    expect(new Set(dispatch.assigned.map(assignment => assignment.workerActorId))).toEqual(courierIds);
    world = dispatch.state;

    const activeJobIds = dispatch.assigned.map(assignment => assignment.jobId);
    for (const assignment of dispatch.assigned) {
      const job = world.haulingJobs?.[assignment.jobId];
      expect(job).toMatchObject({
        phase: 'to-source',
        workerActorId: assignment.workerActorId,
        quantity: 1,
        destinationContainerId: REPAIR_BENCH_INPUT_ID,
      });
      const workerCart = world.containers[job!.workerContainerId];
      expect(workerCart).toMatchObject({
        kind: 'cart',
        access: { policy: 'owner', ownerId: assignment.workerActorId },
      });
    }
    const reservationsBeforeSave = Object.values(world.reservations ?? {})
      .filter(reservation => activeJobIds.includes(reservation.jobId ?? ''));
    expect(reservationsBeforeSave).toHaveLength(2);
    expect(reservationsBeforeSave.reduce((sum, reservation) => sum + reservation.quantity, 0)).toBe(2);

    // The logical workforce state must follow every assigned worker, not just Mireille.
    useGameStore.setState({ economy: hired.economy, physicalWorld: world, zone: 'zone_verte' });
    useGameStore.getState().advanceWorldHour();
    const firstTick = useGameStore.getState();
    expect(firstTick.economy.community.residents.find(resident => resident.id === BASSE_RIVE_COURIER_RESIDENT_ID)?.workforceState)
      .toBe('hauling');
    expect(firstTick.economy.community.residents.find(resident => resident.id === secondResident?.id)?.workforceState)
      .toBe('hauling');
    world = firstTick.physicalWorld;

    // Advance only until both couriers have picked up their reserved portions.
    // The following save therefore captures two live, cargo-bearing cart journeys.
    for (let tick = 0; tick < 12; tick += 1) {
      const jobs = activeJobIds.map(id => world.haulingJobs?.[id]);
      if (jobs.every(job => job?.phase === 'to-destination')) break;
      const advanced = advancePhysicalHaulingJobs(world, context);
      expect(advanced.failures).toEqual([]);
      world = advanced.state;
    }
    const outboundJobs = activeJobIds.map(id => world.haulingJobs?.[id]);
    expect(outboundJobs.every(job => job?.phase === 'to-destination')).toBe(true);
    for (const job of outboundJobs) {
      expect(job).toBeDefined();
      if (!job) throw new Error('Missing persisted courier job.');
      expect(world.containers[job.workerContainerId]?.itemIds).toContain(job.itemId);
    }

    useGameStore.setState({ economy: firstTick.economy, physicalWorld: world, zone: 'zone_verte' });
    const midRouteStorage = new Map<string, string>();
    const storage = {
      getItem: (key: string) => midRouteStorage.get(key) ?? null,
      setItem: (key: string, value: string) => { midRouteStorage.set(key, value); },
      removeItem: (key: string) => { midRouteStorage.delete(key); },
    };
    writeSaveRecoverably(storage, createSave([0, -0.08, 5]));
    const midRouteSerialized = storage.getItem(SAVE_KEY);
    expect(midRouteSerialized).toBeDefined();
    const midRouteSave = migrateSave(JSON.parse(midRouteSerialized ?? 'null'));
    expect(midRouteSave?.version).toBe(SAVE_VERSION);
    expect(midRouteSave?.physicalWorld?.haulingJobs).toMatchObject({
      [activeJobIds[0]]: { phase: 'to-destination' },
      [activeJobIds[1]]: { phase: 'to-destination' },
    });
    expect(midRouteSave?.physicalWorld?.containers[secondCartId]?.access)
      .toMatchObject({ policy: 'owner', ownerId: secondActorId });
    if (!midRouteSave?.physicalWorld || !midRouteSave.economy) {
      throw new Error('The active two-courier save could not be migrated.');
    }

    // Hydrate the exact serialized v14 world and continue the persisted A* paths.
    useGameStore.getState().hydrate({
      economy: midRouteSave.economy,
      physicalWorld: midRouteSave.physicalWorld,
    });
    world = useGameStore.getState().physicalWorld;
    for (let tick = 0; tick < 24; tick += 1) {
      if (activeJobIds.every(id => world.haulingJobs?.[id]?.phase === 'completed')) break;
      const advanced = advancePhysicalHaulingJobs(world, context);
      expect(advanced.failures).toEqual([]);
      world = advanced.state;
    }

    expect(activeJobIds.every(id => world.haulingJobs?.[id]?.phase === 'completed')).toBe(true);
    const deliveredItems = world.containers[REPAIR_BENCH_INPUT_ID]?.itemIds ?? [];
    expect(deliveredItems).toHaveLength(2);
    expect(new Set(deliveredItems).size).toBe(2);
    for (const id of activeJobIds) {
      const job = world.haulingJobs?.[id];
      expect(job?.phase).toBe('completed');
      expect(world.containers[job!.workerContainerId]?.itemIds).toHaveLength(0);
    }
    expect(Object.values(world.reservations ?? {}).filter(reservation => activeJobIds.includes(reservation.jobId ?? '')))
      .toHaveLength(0);
    const scrapUnitsAfterDelivery = Object.values(world.items)
      .filter(item => item.definitionId === 'ferraille')
      .reduce((sum, item) => sum + item.quantity, 0);
    expect(scrapUnitsAfterDelivery).toBe(2);

    // Let the store observe both completed jobs; neither resident may remain stuck in "hauling".
    useGameStore.setState({ physicalWorld: world });
    useGameStore.getState().advanceWorldHour();
    const deliveredState = useGameStore.getState();
    expect(deliveredState.economy.community.residents.find(resident => resident.id === BASSE_RIVE_COURIER_RESIDENT_ID)?.workforceState)
      .toBe('off_shift');
    expect(deliveredState.economy.community.residents.find(resident => resident.id === secondResident?.id)?.workforceState)
      .toBe('off_shift');
    world = deliveredState.physicalWorld;

    // A second v14 round-trip must preserve completed jobs, both owner links and delivered cargo.
    writeSaveRecoverably(storage, createSave([0, -0.08, 5]));
    const deliveredSave = migrateSave(JSON.parse(storage.getItem(SAVE_KEY) ?? 'null'));
    expect(deliveredSave?.version).toBe(SAVE_VERSION);
    if (!deliveredSave?.physicalWorld || !deliveredSave.economy) {
      throw new Error('The completed two-courier save could not be migrated.');
    }
    useGameStore.getState().hydrate({
      economy: deliveredSave.economy,
      physicalWorld: deliveredSave.physicalWorld,
    });
    const restoredState = useGameStore.getState();
    const restored = restoredState.physicalWorld;
    expect(restoredState.economy.community.residents.find(resident => resident.id === BASSE_RIVE_COURIER_RESIDENT_ID)?.workforceState)
      .toBe('off_shift');
    expect(restoredState.economy.community.residents.find(resident => resident.id === secondResident?.id)?.workforceState)
      .toBe('off_shift');
    expect(activeJobIds.every(id => restored.haulingJobs?.[id]?.phase === 'completed')).toBe(true);
    expect(restored.containers[REPAIR_BENCH_INPUT_ID]?.itemIds).toEqual(deliveredItems);
    expect(restored.containers[firstCartId]?.access).toMatchObject({ policy: 'owner', ownerId: firstActorId });
    expect(restored.containers[secondCartId]?.access).toMatchObject({ policy: 'owner', ownerId: secondActorId });
    expect(Object.values(restored.items)
      .filter(item => item.definitionId === 'ferraille')
      .reduce((sum, item) => sum + item.quantity, 0)).toBe(2);
  });

});
