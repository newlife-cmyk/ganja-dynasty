import type { InventoryStack } from '../systems/inventory/inventory';
import type { PhysicalWorldState, ItemEntity, ItemDefinition, PhysicalInstallSocket, ContainerEntity, PhysicalActor, WorldVector3 } from './physicalWorldCore';
import type { Resident } from './villages';
import { BASSE_RIVE_COURIER_POST_ID } from './villageEmployment';
import { getResidentHomePoint } from './residentTravel';
import { getFootprintRoadCorridorClearance, isPedestrianObstacleFreePoint } from './villageLayout';
import {
  createDefaultPhysicalAgricultureState,
  ensurePhysicalAgricultureInfrastructure,
  HEMP_FRESH_STALK_DEFINITION_ID,
  HEMP_SEED_DEFINITION_ID,
  HEMP_SEED_POSITION,
  HEMP_SEED_WORLD_ITEM_ID,
} from './physicalAgriculture';
import { ensurePhysicalHempIndustryInfrastructure } from './physicalHempIndustry';
import { ensurePhysicalHempCommerceInfrastructure } from './physicalHempCommerce';
import { ensurePhysicalOrganicCompostInfrastructure } from './physicalOrganicCompost';
import { ensurePhysicalHempConstructionInfrastructure } from './physicalHempConstruction';
import { ensurePhysicalLimeIndustryInfrastructure } from './physicalLimeIndustry';
// Keep this authored world position aligned with WORLD_SURFACE_Y in scaleContract.
const WORLD_SURFACE_Y = -0.08;

export const PHYSICAL_WORLD_SCHEMA_VERSION = 1 as const;
export const BUD_ACTOR_ID = 'bud';
export const BUD_BACKPACK_ID = 'bud-backpack';
export const REPAIR_BENCH_ID = 'basse-rive-repair-bench';
export const REPAIR_BENCH_AUTOMATION_ACTOR_ID = `automation:${REPAIR_BENCH_ID}`;
export const REPAIR_BENCH_INPUT_ID = 'basse-rive-repair-bench-input';
export const REPAIR_BENCH_OUTPUT_ID = 'basse-rive-repair-bench-output';
export const REPAIR_BENCH_TOOLS_ID = 'basse-rive-repair-bench-tools';
export const REPAIR_RECIPE_ID = 'basse-rive-relay-kit-recipe';
export const REPAIR_RELAY_SOCKET_ID = 'basse-rive-relay-core-socket';
export const REPAIR_RELAY_TARGET_ID = 'basse-rive-relay';
export const SCRAP_WORLD_ITEM_ID = 'basse-rive-scrap-pile-01';
export const GREENHOUSE_CAPSULE_WORLD_ITEM_ID = 'serre7-seed-capsule-01';
export const REPAIR_WRENCH_ITEM_ID = 'basse-rive-repair-wrench';
export const REPAIR_WORK_ORDER_ID = 'basse-rive-relay-repair-order';
export const BASSE_RIVE_COURIER_RESIDENT_ID = 'mireille-mendiante';
export const BASSE_RIVE_COURIER_ACTOR_ID = `resident:${BASSE_RIVE_COURIER_RESIDENT_ID}`;
export const BASSE_RIVE_COURIER_BASKET_ID = 'mireille-carry-basket';
export const BASSE_RIVE_COURIER_CART_ID = 'mireille-push-cart';
export const BASSE_RIVE_COURIER_CART_TRAILING_METRES = 0.85;
export const BASSE_RIVE_LOGISTICS_DISPATCHER_ID = 'automation:basse-rive-logistics';
export const BASSE_RIVE_SCRAP_HAUL_JOB_ID = 'basse-rive-scrap-courier-job';
export const BASSE_RIVE_SCRAP_HAUL_RESERVATION_ID = 'basse-rive-scrap-courier-reservation';

export const BASSE_RIVE_REPAIR_POSITIONS = {
  scrap: { x: 5, y: WORLD_SURFACE_Y + 0.9, z: 1 } satisfies WorldVector3,
  bench: { x: 2, y: WORLD_SURFACE_Y + 0.5, z: 2 } satisfies WorldVector3,
  relay: { x: 9, y: WORLD_SURFACE_Y + 0.75, z: 0 } satisfies WorldVector3,
  playerSpawn: { x: 0, y: 0.65, z: 5.2 } satisfies WorldVector3,
  greenhouseCapsule: { x: 2.8, y: WORLD_SURFACE_Y + 0.34, z: -3.8 } satisfies WorldVector3,
} as const;

export interface PhysicalWorldMigrationOptions {
  legacyInventory?: readonly InventoryStack[];
  districtScrapCollected?: boolean;
  districtRelayRepaired?: boolean;
  greenhouseCapsuleCollected?: boolean;
  playerPosition?: WorldVector3;
  startingBudBalanceMinorUnits?: number;
}

export interface PhysicalWorldMigrationResult {
  state: PhysicalWorldState;
  remainingLegacyInventory: InventoryStack[];
}

const definitions: Record<string, ItemDefinition> = {
  ferraille: { id: 'ferraille', maxStack: 20, unitMassKg: 1, unitVolumeLitres: 0.5, tags: ['material', 'metal', 'salvage'] },
  capsule_graines: { id: 'capsule_graines', maxStack: 20, unitMassKg: 0.2, unitVolumeLitres: 0.2, tags: ['bio', 'seed', 'repair-input'] },
  [HEMP_SEED_DEFINITION_ID]: { id: HEMP_SEED_DEFINITION_ID, maxStack: 30, unitMassKg: 0.025, unitVolumeLitres: 0.035, tags: ['bio', 'seed', 'hemp', 'agriculture-input'] },
  [HEMP_FRESH_STALK_DEFINITION_ID]: { id: HEMP_FRESH_STALK_DEFINITION_ID, maxStack: 12, unitMassKg: 0.45, unitVolumeLitres: 0.85, tags: ['material', 'bio', 'hemp', 'fresh-biomass', 'harvest'] },
  kit_reparation: { id: 'kit_reparation', maxStack: 1, unitMassKg: 2.2, unitVolumeLitres: 1.2, tags: ['component', 'relay-repair'] },
  cle_mecanique: { id: 'cle_mecanique', maxStack: 1, unitMassKg: 0.9, unitVolumeLitres: 1.1, tags: ['tool', 'tool:repair'] },
} as const;

function containedItem(
  id: string,
  definitionId: string,
  quantity: number,
  containerId: string,
  provenance: readonly string[],
  ownerId?: string,
): ItemEntity {
  return {
    id, definitionId, quantity, location: { kind: 'container', containerId },
    condition: 100, ...(ownerId ? { ownerId } : {}), provenance, version: 0,
  };
}

function courierHomePosition(): WorldVector3 {
  const [x, z] = getResidentHomePoint({ id: BASSE_RIVE_COURIER_RESIDENT_ID, home: 'Maison du Moulin', village: 'basse_rive' });
  return { x, y: WORLD_SURFACE_Y, z };
}

function courierCartPosition(workerPosition: WorldVector3, heading = 0): WorldVector3 {
  const trailingDistance = BASSE_RIVE_COURIER_CART_TRAILING_METRES;
  return {
    x: workerPosition.x - Math.sin(heading) * trailingDistance,
    y: workerPosition.y,
    z: workerPosition.z - Math.cos(heading) * trailingDistance,
  };
}

const COURIER_CART_MIN_CENTRE_SEPARATION_METRES = 1.72;
const COURIER_CART_PARKING_CLEARANCE_METRES = 0.85;

/**
 * Find a repeatable parking point for a newly hired courier.
 *
 * The PlayCanvas cart collider has a 0.52 × 0.62 m half-footprint. A 1.72 m
 * centre separation keeps the bounding circles apart regardless of cart yaw;
 * the village-layout query also rejects road corridors and building/yard
 * footprints. Recruitment fails closed if the settlement has no safe slot.
 */
function findCourierCartParkingPosition(
  source: PhysicalWorldState,
  workerPosition: WorldVector3,
): WorldVector3 | null {
  const occupied = Object.values(source.containers)
    .filter((container): container is ContainerEntity & { position: WorldVector3 } =>
      container.kind === 'cart' && !!container.position
    )
    .map(container => container.position);
  const radii = [1.8, 2.1, 2.4, 2.7, 3.0, 3.3, 3.6] as const;
  const angleSteps = 24;

  // Start with the side of the door, then fan around the resident in a stable order.
  for (const radius of radii) {
    for (let step = 0; step < angleSteps; step += 1) {
      const angle = -Math.PI / 2 + step * (Math.PI * 2 / angleSteps);
      const candidate: WorldVector3 = {
        x: workerPosition.x + Math.cos(angle) * radius,
        y: WORLD_SURFACE_Y,
        z: workerPosition.z + Math.sin(angle) * radius,
      };
      const footprint: [number, number] = [candidate.x, candidate.z];
      if (!isPedestrianObstacleFreePoint(footprint, COURIER_CART_PARKING_CLEARANCE_METRES)) continue;
      // Check the complete collision rectangle against road corridors. Requiring
      // the cart centre to be off every road shoulder was too strict for this
      // compact residential block and rejected all otherwise-safe yard slots.
      if (getFootprintRoadCorridorClearance(footprint, 0.52, 0.62, 0) < 0.05) continue;
      if (occupied.some(position => Math.hypot(
        candidate.x - position.x,
        candidate.z - position.z,
      ) < COURIER_CART_MIN_CENTRE_SEPARATION_METRES)) continue;
      return candidate;
    }
  }
  return null;
}

/**
 * Provision a courier's owned cart only after the authoritative recruitment action
 * has promoted a real Basse-Rive itinerant to the br-coursier post. This operation
 * is additive and idempotent so save hydration never invents new workers or carts.
 */
export function provisionBasseRiveCourierCartForResident(
  source: PhysicalWorldState,
  resident: Pick<Resident, 'id' | 'village' | 'residentType' | 'profession' | 'employmentPostId' | 'home'>,
): PhysicalWorldState | null {
  if (!resident.id.trim() || resident.village !== 'basse_rive'
      || resident.residentType !== 'permanent' || resident.profession !== 'coursier'
      || resident.employmentPostId !== BASSE_RIVE_COURIER_POST_ID) return null;
  // Mireille's original basket/cart are a legacy authored fixture and must not be duplicated.
  if (resident.id === BASSE_RIVE_COURIER_RESIDENT_ID) return source;

  const actorId = `resident:${resident.id}`;
  const cartId = `basse-rive-courier-cart:${resident.id}`;
  const existingActor = source.actors[actorId];
  const existingCart = source.containers[cartId];
  if (existingActor || existingCart) {
    // A partial or differently-owned pair is a data conflict, not an invitation to overwrite it.
    if (!existingActor || !existingCart || existingCart.kind !== 'cart'
        || existingCart.access.policy !== 'owner' || existingCart.access.ownerId !== actorId
        || !existingCart.access.actorIds?.includes(BUD_ACTOR_ID)) return null;
    return source;
  }
  if (source.containers[cartId] || source.actors[actorId]) return null;

  const [homeX, homeZ] = getResidentHomePoint(resident);
  const position: WorldVector3 = { x: homeX, y: WORLD_SURFACE_Y, z: homeZ };
  const cartPosition = findCourierCartParkingPosition(source, position);
  if (!cartPosition) return null;
  const actor: PhysicalActor = {
    id: actorId,
    position,
    interactionRangeMetres: 1.8,
  };
  const cart: ContainerEntity = {
    id: cartId,
    kind: 'cart',
    itemIds: [],
    capacityMassKg: 80,
    capacityVolumeLitres: 160,
    maxSlots: 16,
    access: { policy: 'owner', ownerId: actorId, actorIds: [BUD_ACTOR_ID] },
    position: cartPosition,
    interactionPosition: { ...position },
    version: 0,
  };
  return {
    ...source,
    worldVersion: source.worldVersion + 1,
    actors: { ...source.actors, [actorId]: actor },
    containers: { ...source.containers, [cartId]: cart },
  };
}

/** Additive migration for preview.15 saves created before physical courier jobs existed. */
export function ensureBasseRiveCourierInfrastructure(source: PhysicalWorldState, startingBudBalanceMinorUnits = 800): PhysicalWorldState {
  const hasActor = !!source.actors[BASSE_RIVE_COURIER_ACTOR_ID];
  const hasDispatcher = !!source.actors[BASSE_RIVE_LOGISTICS_DISPATCHER_ID];
  const hasBasket = !!source.containers[BASSE_RIVE_COURIER_BASKET_ID];
  const existingCart = source.containers[BASSE_RIVE_COURIER_CART_ID];
  const hasCart = existingCart?.kind === 'cart'
    && existingCart.access.policy === 'owner'
    && existingCart.access.ownerId === BASSE_RIVE_COURIER_ACTOR_ID
    && existingCart.access.actorIds?.includes(BUD_ACTOR_ID) === true
    && !!existingCart.position && !!existingCart.interactionPosition;
  const hasJobMap = !!source.haulingJobs;
  const repairWorkstation = source.workstations?.[REPAIR_BENCH_ID];
  const hasSupplyPolicy = !!repairWorkstation?.autoSupply;
  const inputContainer = source.containers[REPAIR_BENCH_INPUT_ID];
  const hasInputInteractionPoint = !!inputContainer?.interactionPosition;
  const agricultureReady = !!source.agriculture?.plots?.['basse-rive-hemp-pilot-plot']
    && !!source.definitions[HEMP_SEED_DEFINITION_ID]
    && !!source.definitions[HEMP_FRESH_STALK_DEFINITION_ID]
    && source.agriculture.seedSourceItemId === HEMP_SEED_WORLD_ITEM_ID;
  if (hasActor && hasDispatcher && hasBasket && hasCart && hasJobMap && hasSupplyPolicy && hasInputInteractionPoint && agricultureReady) {
    return ensurePhysicalLimeIndustryInfrastructure(ensurePhysicalHempConstructionInfrastructure(ensurePhysicalHempCommerceInfrastructure(ensurePhysicalOrganicCompostInfrastructure(ensurePhysicalHempIndustryInfrastructure(ensurePhysicalAgricultureInfrastructure(source))), startingBudBalanceMinorUnits)));
  }
  const actorPosition = source.actors[BASSE_RIVE_COURIER_ACTOR_ID]?.position ?? courierHomePosition();
  const nextContainers: Record<string, ContainerEntity> = {
    ...source.containers,
    [BASSE_RIVE_COURIER_BASKET_ID]: source.containers[BASSE_RIVE_COURIER_BASKET_ID] ?? {
      id: BASSE_RIVE_COURIER_BASKET_ID, kind: 'basket', itemIds: [], capacityMassKg: 12, capacityVolumeLitres: 16,
      maxSlots: 8, access: { policy: 'owner', ownerId: BASSE_RIVE_COURIER_ACTOR_ID }, version: 0,
    },
    [BASSE_RIVE_COURIER_CART_ID]: {
      ...(existingCart ?? {}),
      id: BASSE_RIVE_COURIER_CART_ID,
      kind: 'cart',
      itemIds: existingCart?.itemIds ?? [],
      capacityMassKg: existingCart?.capacityMassKg ?? 80,
      capacityVolumeLitres: existingCart?.capacityVolumeLitres ?? 160,
      maxSlots: existingCart?.maxSlots ?? 16,
      access: { policy: 'owner', ownerId: BASSE_RIVE_COURIER_ACTOR_ID, actorIds: [BUD_ACTOR_ID] },
      position: existingCart?.position ?? courierCartPosition(actorPosition, source.actors[BASSE_RIVE_COURIER_ACTOR_ID]?.heading ?? 0),
      interactionPosition: existingCart?.interactionPosition ?? { ...actorPosition },
      version: (existingCart?.version ?? 0) + (hasCart ? 0 : 1),
    },
  };
  if (inputContainer) nextContainers[REPAIR_BENCH_INPUT_ID] = {
    ...inputContainer, interactionPosition: inputContainer.interactionPosition ?? { x: 3.5, y: WORLD_SURFACE_Y, z: 2 },
  };
  const migrated = {
    ...ensurePhysicalAgricultureInfrastructure({ ...source,
    worldVersion: source.worldVersion + 1,
    definitions: { ...source.definitions, ...Object.fromEntries(Object.entries(definitions).filter(([id]) => id === HEMP_SEED_DEFINITION_ID || id === HEMP_FRESH_STALK_DEFINITION_ID)) },
    items: source.items[HEMP_SEED_WORLD_ITEM_ID] || source.agriculture !== undefined ? source.items : { ...source.items, [HEMP_SEED_WORLD_ITEM_ID]: {
      id: HEMP_SEED_WORLD_ITEM_ID, definitionId: HEMP_SEED_DEFINITION_ID, quantity: 6,
      location: { kind: 'world' as const, zoneId: 'zone_verte', position: { ...HEMP_SEED_POSITION } },
      interactionPosition: { x: HEMP_SEED_POSITION.x, y: WORLD_SURFACE_Y, z: HEMP_SEED_POSITION.z + 0.72 },
      condition: 100, quality: 78, lotId: 'lot:basse-rive:starter-hemp-seed',
      provenance: ['quest-supply:basse-rive-hemp-seed-sack', 'cultivar:fibre-val-morne-01'], version: 0,
    } },
    agriculture: {
      seedSourceItemId: source.agriculture?.seedSourceItemId ?? HEMP_SEED_WORLD_ITEM_ID,
      plots: {
        ...createDefaultPhysicalAgricultureState().plots,
        ...(source.agriculture?.plots ?? {}),
      },
      crops: source.agriculture?.crops ?? {},
    },
    }),
    actors: {
      ...source.actors,
      [BASSE_RIVE_COURIER_ACTOR_ID]: source.actors[BASSE_RIVE_COURIER_ACTOR_ID]
        ?? { id: BASSE_RIVE_COURIER_ACTOR_ID, position: actorPosition, interactionRangeMetres: 1.8 },
      [BASSE_RIVE_LOGISTICS_DISPATCHER_ID]: source.actors[BASSE_RIVE_LOGISTICS_DISPATCHER_ID]
        ?? { id: BASSE_RIVE_LOGISTICS_DISPATCHER_ID, position: { ...BASSE_RIVE_REPAIR_POSITIONS.bench }, interactionRangeMetres: 4 },
    },
    containers: nextContainers,
    haulingJobs: source.haulingJobs ?? {},
    ...(repairWorkstation ? { workstations: { ...(source.workstations ?? {}), [REPAIR_BENCH_ID]: {
      ...repairWorkstation,
      autoSupply: repairWorkstation.autoSupply ?? {
        enabled: true, recipeId: REPAIR_RECIPE_ID, targetBatches: 1, priority: 80,
        dispatcherActorId: BASSE_RIVE_LOGISTICS_DISPATCHER_ID, inputDefinitionIds: ['ferraille'],
        sourceContainerKinds: ['chest', 'shelf', 'generic', 'cargo'], activationQuestId: 'district_relay', autoStart: true,
      },
    } } } : {}),
  };
  return ensurePhysicalLimeIndustryInfrastructure(ensurePhysicalHempCommerceInfrastructure(ensurePhysicalHempConstructionInfrastructure(ensurePhysicalOrganicCompostInfrastructure(ensurePhysicalHempIndustryInfrastructure(migrated))), startingBudBalanceMinorUnits));
}

/**
 * Creates the authored physical slice for Basse-Rive. This is a content factory,
 * not a spawn-on-render helper: its IDs and world placement are persisted.
 */
export function createBasseRivePhysicalWorld(options: PhysicalWorldMigrationOptions = {}): PhysicalWorldMigrationResult {
  const sourceInventory = (options.legacyInventory ?? []).filter(item =>
    item && typeof item.id === 'string' && Number.isSafeInteger(item.count) && item.count > 0,
  );
  const migratedIds = new Set(['ferraille', 'capsule_graines', 'kit_reparation']);
  const rawTotals = new Map<string, number>();
  for (const entry of sourceInventory) {
    if (!migratedIds.has(entry.id)) continue;
    rawTotals.set(entry.id, (rawTotals.get(entry.id) ?? 0) + entry.count);
  }
  const totals = new Map([...rawTotals].map(([id, count]) => [id, Math.min(9_999, count)]));
  const items: Record<string, ItemEntity> = {};
  const backpackItemIds: string[] = [];
  const installSockets: Record<string, PhysicalInstallSocket> = {};
  const remainingLegacyInventory = sourceInventory
    .filter(item => !migratedIds.has(item.id))
    .map(item => ({ ...item }));

  // Split legacy counts into valid physical stacks. Preserve overflow in legacy
  // inventory instead of silently losing it if a future definition caps lower.
  for (const definitionId of migratedIds) {
    let remaining = totals.get(definitionId) ?? 0;
    if (remaining < 1) continue;
    const definition = definitions[definitionId];
    let stackIndex = 0;
    while (remaining > 0) {
      stackIndex += 1;
      const quantity = Math.min(remaining, definition.maxStack);
      const id = `legacy-${definitionId.replaceAll('_', '-')}-stack-${stackIndex}`;
      items[id] = containedItem(id, definitionId, quantity, BUD_BACKPACK_ID,
        ['legacy-inventory:v14', 'migration:physical-world-v1'], BUD_ACTOR_ID);
      backpackItemIds.push(id);
      remaining -= quantity;
    }
  }
  for (const [id, rawCount] of rawTotals) {
    const overflow = rawCount - (totals.get(id) ?? 0);
    if (overflow > 0) remainingLegacyInventory.push({ id, count: overflow });
  }

  const legacyScrapCount = Math.min(2, totals.get('ferraille') ?? 0);
  const legacyCapsuleCount = Math.min(2, totals.get('capsule_graines') ?? 0);
  const remainingScrapOnWorld = Math.max(0, 2 - legacyScrapCount);
  const remainingCapsulesOnWorld = Math.max(0, 2 - legacyCapsuleCount);

  if (!options.districtScrapCollected && remainingScrapOnWorld > 0) {
    items[SCRAP_WORLD_ITEM_ID] = {
      id: SCRAP_WORLD_ITEM_ID, definitionId: 'ferraille', quantity: remainingScrapOnWorld,
      location: { kind: 'world', zoneId: 'zone_verte', position: { ...BASSE_RIVE_REPAIR_POSITIONS.scrap } },
      interactionPosition: { x: 5, y: WORLD_SURFACE_Y, z: 1.85 },
      condition: 100, provenance: ['world-node:basse-rive-scrap-pallet', 'quest:district-relay'], version: 0,
    };
  }

  if (!options.greenhouseCapsuleCollected && remainingCapsulesOnWorld > 0) {
    items[GREENHOUSE_CAPSULE_WORLD_ITEM_ID] = {
      id: GREENHOUSE_CAPSULE_WORLD_ITEM_ID, definitionId: 'capsule_graines', quantity: remainingCapsulesOnWorld,
      location: { kind: 'world', zoneId: 'serre7', position: { ...BASSE_RIVE_REPAIR_POSITIONS.greenhouseCapsule } },
      condition: 100, provenance: ['world-node:serre7-seed-cabinet', 'quest:first-markers'], version: 0,
    };
  }

  items[REPAIR_WRENCH_ITEM_ID] = containedItem(REPAIR_WRENCH_ITEM_ID, 'cle_mecanique', 1, REPAIR_BENCH_TOOLS_ID,
    ['building:basse-rive-repair-bench', 'starter-tool:repair'], undefined);

  const repairedFromLegacy = options.districtRelayRepaired === true;
  let installedItemId: string | undefined;
  if (repairedFromLegacy) {
    installedItemId = 'legacy-installed-relay-core';
    items[installedItemId] = {
      id: installedItemId, definitionId: 'kit_reparation', quantity: 1,
      location: { kind: 'installed', targetEntityId: REPAIR_RELAY_TARGET_ID, slotId: 'signal-core' },
      condition: 100, ownerId: BUD_ACTOR_ID,
      provenance: ['legacy-save:v14', 'migration:relay-already-repaired'], version: 0,
    };
  }

  installSockets[REPAIR_RELAY_SOCKET_ID] = {
    id: REPAIR_RELAY_SOCKET_ID, targetEntityId: REPAIR_RELAY_TARGET_ID, slotId: 'signal-core',
    position: { ...BASSE_RIVE_REPAIR_POSITIONS.relay }, requiredTags: ['relay-repair'],
    access: { policy: 'open' }, ...(installedItemId ? { installedItemId } : {}), version: 0,
  };

  const state: PhysicalWorldState = {
    schemaVersion: PHYSICAL_WORLD_SCHEMA_VERSION,
    worldVersion: 0,
    worldTick: 0,
    definitions,
    actors: {
      [BUD_ACTOR_ID]: { id: BUD_ACTOR_ID, position: { ...(options.playerPosition ?? BASSE_RIVE_REPAIR_POSITIONS.playerSpawn) }, interactionRangeMetres: 3.5 },
      [REPAIR_BENCH_AUTOMATION_ACTOR_ID]: { id: REPAIR_BENCH_AUTOMATION_ACTOR_ID, position: { ...BASSE_RIVE_REPAIR_POSITIONS.bench }, interactionRangeMetres: 3.5 },
      [BASSE_RIVE_COURIER_ACTOR_ID]: { id: BASSE_RIVE_COURIER_ACTOR_ID, position: courierHomePosition(), interactionRangeMetres: 1.8 },
      [BASSE_RIVE_LOGISTICS_DISPATCHER_ID]: { id: BASSE_RIVE_LOGISTICS_DISPATCHER_ID, position: { ...BASSE_RIVE_REPAIR_POSITIONS.bench }, interactionRangeMetres: 4 },
    },
    items: {
      ...items,
      [HEMP_SEED_WORLD_ITEM_ID]: {
        id: HEMP_SEED_WORLD_ITEM_ID, definitionId: HEMP_SEED_DEFINITION_ID, quantity: 6,
        location: { kind: 'world', zoneId: 'zone_verte', position: { ...HEMP_SEED_POSITION } },
        interactionPosition: { x: HEMP_SEED_POSITION.x, y: WORLD_SURFACE_Y, z: HEMP_SEED_POSITION.z + 0.72 },
        condition: 100, quality: 78, lotId: 'lot:basse-rive:starter-hemp-seed',
        provenance: ['world-node:basse-rive-hemp-seed-sack', 'cultivar:fibre-val-morne-01'], version: 0,
      },
    },
    containers: {
      [BUD_BACKPACK_ID]: {
        id: BUD_BACKPACK_ID, kind: 'backpack', itemIds: backpackItemIds,
        capacityMassKg: 28, capacityVolumeLitres: 42, maxSlots: 24,
        access: { policy: 'owner', ownerId: BUD_ACTOR_ID }, version: 0,
      },
      [BASSE_RIVE_COURIER_BASKET_ID]: {
        id: BASSE_RIVE_COURIER_BASKET_ID, kind: 'basket', itemIds: [], capacityMassKg: 12, capacityVolumeLitres: 16,
        maxSlots: 8, access: { policy: 'owner', ownerId: BASSE_RIVE_COURIER_ACTOR_ID }, version: 0,
      },
      [BASSE_RIVE_COURIER_CART_ID]: {
        id: BASSE_RIVE_COURIER_CART_ID, kind: 'cart', itemIds: [],
        capacityMassKg: 80, capacityVolumeLitres: 160, maxSlots: 16,
        access: { policy: 'owner', ownerId: BASSE_RIVE_COURIER_ACTOR_ID, actorIds: [BUD_ACTOR_ID] },
        position: courierCartPosition(courierHomePosition()),
        interactionPosition: courierHomePosition(), version: 0,
      },
      [REPAIR_BENCH_INPUT_ID]: {
        id: REPAIR_BENCH_INPUT_ID, kind: 'workbench-input', itemIds: [],
        capacityMassKg: 30, capacityVolumeLitres: 30, maxSlots: 12,
        access: { policy: 'open' }, allowedTags: ['material', 'metal', 'bio', 'repair-input'],
        position: { ...BASSE_RIVE_REPAIR_POSITIONS.bench },
        interactionPosition: { x: 3.5, y: WORLD_SURFACE_Y, z: 2 }, version: 0,
      },
      [REPAIR_BENCH_OUTPUT_ID]: {
        id: REPAIR_BENCH_OUTPUT_ID, kind: 'workbench-output', itemIds: [],
        capacityMassKg: 24, capacityVolumeLitres: 24, maxSlots: 8,
        access: { policy: 'open' }, allowedTags: ['component'],
        position: { ...BASSE_RIVE_REPAIR_POSITIONS.bench }, version: 0,
      },
      [REPAIR_BENCH_TOOLS_ID]: {
        id: REPAIR_BENCH_TOOLS_ID, kind: 'chest', itemIds: [REPAIR_WRENCH_ITEM_ID],
        capacityMassKg: 18, capacityVolumeLitres: 20, maxSlots: 8,
        access: { policy: 'open' }, allowedTags: ['tool'],
        position: { ...BASSE_RIVE_REPAIR_POSITIONS.bench }, version: 0,
      },
    },
    receipts: {}, events: [], reservations: {}, installSockets,
    workstations: {
      [REPAIR_BENCH_ID]: {
        id: REPAIR_BENCH_ID, tags: ['repair', 'handcraft'], position: { ...BASSE_RIVE_REPAIR_POSITIONS.bench },
        inputContainerId: REPAIR_BENCH_INPUT_ID, outputContainerId: REPAIR_BENCH_OUTPUT_ID,
        toolContainerId: REPAIR_BENCH_TOOLS_ID, access: { policy: 'open' }, active: true, condition: 100, version: 0,
        autoSupply: {
          enabled: true, recipeId: REPAIR_RECIPE_ID, targetBatches: 1, priority: 80,
          dispatcherActorId: BASSE_RIVE_LOGISTICS_DISPATCHER_ID,
          inputDefinitionIds: ['ferraille'], sourceContainerKinds: ['chest', 'shelf', 'generic', 'cargo'],
          activationQuestId: 'district_relay', autoStart: true,
        },
      },
    },
    recipes: {
      [REPAIR_RECIPE_ID]: {
        id: REPAIR_RECIPE_ID, stationTags: ['repair', 'handcraft'],
        inputs: [{ definitionId: 'ferraille', quantity: 2 }, { definitionId: 'capsule_graines', quantity: 1 }],
        outputs: [{ definitionId: 'kit_reparation', quantity: 1 }],
        requiredToolTags: ['tool:repair'], toolWearPerBatch: 1, durationTicks: 2,
        massBalance: { mode: 'conserved' },
      },
    },
    workOrders: {},
    haulingJobs: {},
    agriculture: createDefaultPhysicalAgricultureState(),
  };
  const withAgriculture = ensurePhysicalAgricultureInfrastructure(state);
  return { state: ensurePhysicalLimeIndustryInfrastructure(ensurePhysicalHempCommerceInfrastructure(ensurePhysicalHempConstructionInfrastructure(ensurePhysicalOrganicCompostInfrastructure(ensurePhysicalHempIndustryInfrastructure(withAgriculture))), options.startingBudBalanceMinorUnits ?? 800)), remainingLegacyInventory };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/** Strict JSON boundary: malformed physical save data is rejected, not guessed. */
export function isValidPhysicalWorldState(value: unknown): value is PhysicalWorldState {
  if (!isRecord(value)) return false;
  if (value.schemaVersion !== PHYSICAL_WORLD_SCHEMA_VERSION) return false;
  if (!isRecord(value.definitions) || !isRecord(value.actors) || !isRecord(value.items)
      || !isRecord(value.containers) || !isRecord(value.receipts) || !Array.isArray(value.events)) return false;
  if (!Number.isSafeInteger(value.worldVersion) || Number(value.worldVersion) < 0
      || !Number.isSafeInteger(value.worldTick) || Number(value.worldTick) < 0) return false;
  for (const optionalMap of ['reservations', 'installSockets', 'constructionSites', 'constructionWorkerJobs', 'workstations', 'recipes', 'workOrders', 'haulingJobs'] as const) {
    if (value[optionalMap] !== undefined && !isRecord(value[optionalMap])) return false;
  }
  if (value.agriculture !== undefined) {
    if (!isRecord(value.agriculture) || typeof value.agriculture.seedSourceItemId !== 'string'
        || !isRecord(value.agriculture.plots) || !isRecord(value.agriculture.crops)) return false;
  }
  if (value.householdFood !== undefined) {
    const food = value.householdFood;
    if (!isRecord(food) || !isRecord(food.households) || !isRecord(food.residents)
        || !Number.isSafeInteger(food.lastServiceTick) || Number(food.lastServiceTick) < 0) return false;
  }
  if (value.organicCompost !== undefined) {
    if (!isRecord(value.organicCompost) || !isRecord(value.organicCompost.batches)) return false;
  }
  if (value.limeIndustry !== undefined) {
    if (!isRecord(value.limeIndustry) || !isRecord(value.limeIndustry.quarry) || !isRecord(value.limeIndustry.workerJobs)
        || (value.limeIndustry.fuelQuarantineRecords !== undefined && !isRecord(value.limeIndustry.fuelQuarantineRecords))
        || (value.limeIndustry.fuelTreatmentJobs !== undefined && !isRecord(value.limeIndustry.fuelTreatmentJobs))
        || (value.limeIndustry.equipmentIncidents !== undefined && !isRecord(value.limeIndustry.equipmentIncidents))
        || (value.limeIndustry.maintenanceJobs !== undefined && !isRecord(value.limeIndustry.maintenanceJobs))
        || typeof value.limeIndustry.starterToolSeeded !== 'boolean') return false;
  }
  if (value.commerce !== undefined) {
    const commerce = value.commerce;
    if (!isRecord(commerce) || !isRecord(commerce.walletsMinorUnits) || !isRecord(commerce.markets)
        || !isRecord(commerce.listings) || !isRecord(commerce.transactions)) return false;
  }
  return true;
}
