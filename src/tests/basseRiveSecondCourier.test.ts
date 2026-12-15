import { afterEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../core/store';
import { resolvePhysicalCartOwnerLabel } from '../ui/PhysicalCartInventoryPanel';
import { buildPlayCanvasWorldSnapshot } from '../engine/playcanvas/playCanvasWorldSnapshot';
import {
  advanceRecruitmentArrivals,
  buildRecruitmentOffice,
  getRecruitmentPosts,
  hireItinerantForPost,
} from '../simulation/villageEmployment';
import { initialVillageWorld } from '../simulation/villages';
import {
  BASSE_RIVE_COURIER_CART_ID,
  BASSE_RIVE_COURIER_RESIDENT_ID,
  BUD_ACTOR_ID,
  createBasseRivePhysicalWorld,
} from '../simulation/physicalWorldFactory';
import { getResidentHomePoint } from '../simulation/residentTravel';
import { getFootprintRoadCorridorClearance, isPedestrianObstacleFreePoint } from '../simulation/villageLayout';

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
    const firstCart = hiredState.physicalWorld.containers[BASSE_RIVE_COURIER_CART_ID];
    if (!firstCart?.position || !cart?.position) throw new Error('Both courier carts need authored parking positions.');
    const parkingSeparation = Math.hypot(
      cart.position.x - firstCart.position.x,
      cart.position.z - firstCart.position.z,
    );
    expect(parkingSeparation).toBeGreaterThanOrEqual(1.7);
    expect(isPedestrianObstacleFreePoint([cart.position.x, cart.position.z], 0.85)).toBe(true);
    expect(getFootprintRoadCorridorClearance([cart.position.x, cart.position.z], 0.52, 0.62, 0)).toBeGreaterThanOrEqual(0.05);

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
});
