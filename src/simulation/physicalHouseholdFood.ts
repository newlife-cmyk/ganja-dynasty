/**
 * Physical household meal service for Basse-Rive.
 * Food remains ItemEntity stock: the cooperative kitchen/market supplies a real
 * pantry, and residents consume from that pantry through the domain command.
 */
import { executeConsumeItem, type PhysicalWorldDomainResult } from './physicalWorldCommands';
import { getResidentHomePoint } from './residentTravel';
import { getPhysicalHouseholdPantryLayout } from './physicalHouseholdPantryLayout';
import { getReservedItemQuantity, type ContainerEntity, type PhysicalHouseholdFoodNeed,
  type PhysicalWorldEvent, type PhysicalWorldState, type WorldVector3 } from './physicalWorldCore';
import type { PhysicalWorldDomainContext } from './physicalWorldCommands';
import type { PhysicalHaulRequest } from './physicalHaulingScheduler';
import { HEMP_SEED_GALETTE_ID, HEMP_SEED_KITCHEN_OUTPUT_ID, HEMP_LOGISTICS_DISPATCHER_ID } from './physicalHempIndustry';
import { BASSE_RIVE_HEMP_MARKET_CONTAINER_ID } from './physicalHempCommerce';

export const PHYSICAL_FOOD_SPOILED_GALETTE_ID = 'galette_chanvre_perimee_compost';
const SPOILED_FOOD_DEFINITION_PREFIX = 'denree_perimee_';
export const PHYSICAL_FOOD_MEAL_HOURS = new Set([7, 13, 19]);
const WORLD_SURFACE_Y = -0.08;
const ACTIVE_HAUL_PHASES = new Set(['to-source', 'to-destination', 'blocked']);

export interface PhysicalFoodResidentSeed {
  id: string;
  village: string;
  home: string;
  residentType?: string;
  needs?: { hunger?: number; health?: number };
  meals?: number;
}

export interface PhysicalHouseholdFoodPlan {
  requests: readonly PhysicalHaulRequest[];
  shortages: readonly { householdId: string; missingMeals: number; availableMeals: number }[];
}

export interface PhysicalHouseholdFoodTickResult {
  state: PhysicalWorldState;
  consumedItemIds: readonly string[];
  spoiledItemIds: readonly string[];
  missedMealResidentIds: readonly string[];
}

function clampNeed(value: number | undefined, fallback: number): number {
  return Math.max(0, Math.min(100, Number.isFinite(value) ? Number(value) : fallback));
}
function slug(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 72);
}
function residentActorId(residentId: string): string { return `resident:${residentId}`; }
function spoiledFoodDefinitionId(definitionId: string): string {
  return definitionId === HEMP_SEED_GALETTE_ID ? PHYSICAL_FOOD_SPOILED_GALETTE_ID : `${SPOILED_FOOD_DEFINITION_PREFIX}${slug(definitionId)}`;
}
function foodCount(state: PhysicalWorldState, containerId: string): number {
  const container = state.containers[containerId];
  if (!container) return 0;
  return container.itemIds.reduce((sum, id) => {
    const item = state.items[id];
    const definition = item ? state.definitions[item.definitionId] : undefined;
    if (!item || !definition?.tags.includes('food') || !definition.tags.includes('meal')
        || item.location.kind !== 'container' || item.location.containerId !== containerId
        || (item.foodFreshness && item.foodFreshness.expiresAtTick <= state.worldTick)) return sum;
    return sum + item.quantity;
  }, 0);
}

/** Additive/idempotent migration. It creates pantry containers and resident actors, never food. */
export function ensurePhysicalHouseholdFoodInfrastructure(
  source: PhysicalWorldState,
  residentSeeds: readonly PhysicalFoodResidentSeed[],
): PhysicalWorldState {
  const eligible = residentSeeds.filter(resident => resident.village === 'basse_rive'
    && !!resident.id && !!resident.home)
    .sort((a, b) => a.home.localeCompare(b.home, 'fr') || a.id.localeCompare(b.id, 'en'));
  const grouped = new Map<string, PhysicalFoodResidentSeed[]>();
  for (const resident of eligible) {
    const group = grouped.get(resident.home) ?? [];
    group.push(resident);
    grouped.set(resident.home, group);
  }

  let changed = false;
  const actors = { ...source.actors };
  const containers = { ...source.containers };
  const serviceActorId = 'automation:food-service';
  if (!actors[serviceActorId]) {
    const servicePosition = actors[HEMP_LOGISTICS_DISPATCHER_ID]?.position ?? { x: 7.2, y: WORLD_SURFACE_Y, z: -22 };
    actors[serviceActorId] = { id: serviceActorId, position: { ...servicePosition }, interactionRangeMetres: 1 };
    changed = true;
  }
  const households: Record<string, NonNullable<PhysicalWorldState['householdFood']>['households'][string]> = { ...(source.householdFood?.households ?? {}) };
  const residents: Record<string, PhysicalHouseholdFoodNeed> = { ...(source.householdFood?.residents ?? {}) };

  for (const [homeName, members] of [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b, 'fr'))) {
    const householdId = `household-food:${slug(homeName)}`;
    const pantryContainerId = `household-food-pantry:${slug(homeName)}`;
    const [x, z] = getResidentHomePoint({ id: members[0].id, home: homeName, village: 'basse_rive' });
    const interactionPosition: WorldVector3 = { x, y: WORLD_SURFACE_Y, z };
    const pantryLayout = getPhysicalHouseholdPantryLayout(homeName);
    const pantryPosition: WorldVector3 = pantryLayout?.worldPosition ?? interactionPosition;
    const memberIds = members.map(member => member.id);
    const priorHousehold = households[householdId];
    const existingPantry = containers[pantryContainerId];
    if (!existingPantry) {
      const pantry: ContainerEntity = {
        id: pantryContainerId, kind: 'shelf', itemIds: [], capacityMassKg: 48, capacityVolumeLitres: 64,
        maxSlots: 48, access: { policy: 'open' }, position: { ...pantryPosition }, interactionPosition: { ...interactionPosition }, version: 0,
      };
      containers[pantry.id] = pantry;
      changed = true;
    } else {
      // Preview.18 stored the container at the door. Move only the container transform;
      // preserve its identity, stock, permissions and capacity while keeping the doorway as access point.
      const samePosition = (a: WorldVector3 | undefined, b: WorldVector3) => !!a
        && Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.001;
      if (!samePosition(existingPantry.position, pantryPosition) || !samePosition(existingPantry.interactionPosition, interactionPosition)) {
        containers[pantryContainerId] = {
          ...existingPantry,
          position: { ...pantryPosition },
          interactionPosition: { ...interactionPosition },
          version: existingPantry.version + 1,
        };
        changed = true;
      }
    }
    if (!priorHousehold || priorHousehold.residentIds.join('|') !== memberIds.join('|')) {
      households[householdId] = {
        id: householdId, villageId: 'basse_rive', homeName, residentIds: memberIds,
        pantryContainerId, position: { ...interactionPosition }, version: (priorHousehold?.version ?? -1) + 1,
      };
      changed = true;
    }
    for (const member of members) {
      const actorId = residentActorId(member.id);
      if (!actors[actorId]) {
        actors[actorId] = { id: actorId, position: { ...interactionPosition }, interactionRangeMetres: 1.8 };
        changed = true;
      }
      const priorNeed = residents[member.id];
      if (!priorNeed) {
        residents[member.id] = {
          residentId: member.id, householdId, hunger: clampNeed(member.needs?.hunger, 18),
          health: clampNeed(member.needs?.health, 100), mealsConsumed: Math.max(0, Math.floor(member.meals ?? 0)),
          missedMeals: 0, lastMealTick: source.worldTick, version: 0,
        };
        changed = true;
      } else if (priorNeed.householdId !== householdId) {
        residents[member.id] = { ...priorNeed, householdId, version: priorNeed.version + 1 };
        changed = true;
      }
    }
  }
  const definitions = { ...source.definitions };
  for (const definition of Object.values(source.definitions)) {
    if (!definition.tags.includes('food') || !definition.tags.includes('perishable')) continue;
    const wasteId = spoiledFoodDefinitionId(definition.id);
    if (definitions[wasteId]) continue;
    definitions[wasteId] = {
      id: wasteId, maxStack: definition.maxStack, unitMassKg: definition.unitMassKg,
      unitVolumeLitres: definition.unitVolumeLitres,
      tags: ['material', 'organic-waste', 'food-waste', 'compost-input', ...(definition.tags.includes('hemp') ? ['hemp'] : [])],
    };
    changed = true;
  }
  const priorFood = source.householdFood;
  if (!changed && priorFood && Object.keys(priorFood.households).length === Object.keys(households).length
      && Object.keys(priorFood.residents).length === Object.keys(residents).length) return source;
  return {
    ...source, worldVersion: source.worldVersion + 1, definitions, actors, containers,
    householdFood: { households, residents, lastServiceTick: priorFood?.lastServiceTick ?? source.worldTick },
  };
}

/** Convert expired prepared galettes into a compostable ItemEntity without changing its identity. */
function spoilExpiredMeals(source: PhysicalWorldState): { state: PhysicalWorldState; spoiledItemIds: string[] } {
  const expired = Object.values(source.items).filter(item => {
    const definition = source.definitions[item.definitionId];
    return !!definition?.tags.includes('food') && definition.tags.includes('perishable')
      && item.location.kind !== 'consumed' && item.location.kind !== 'destroyed'
      && item.foodFreshness && item.foodFreshness.spoiledAtTick === undefined
      && item.foodFreshness.expiresAtTick <= source.worldTick;
  }).sort((a, b) => a.id.localeCompare(b.id));
  if (expired.length === 0) return { state: source, spoiledItemIds: [] };
  const items = { ...source.items };
  const events: PhysicalWorldEvent[] = [];
  const commerce = source.commerce ? { ...source.commerce, listings: { ...source.commerce.listings }, markets: { ...source.commerce.markets } } : undefined;
  const touchedMarkets = new Set<string>();
  for (const item of expired) {
    const commandId = `food-spoil:${item.id}:${item.foodFreshness!.expiresAtTick}`;
    const eventId = `event:${commandId}`;
    items[item.id] = {
      ...item,
      definitionId: spoiledFoodDefinitionId(item.definitionId),
      foodFreshness: { ...item.foodFreshness!, spoiledAtTick: source.worldTick, originalDefinitionId: item.definitionId },
      provenance: [...new Set([...item.provenance, `food-spoiled:${source.worldTick}`, `compost-source:${item.definitionId}`])],
      version: item.version + 1,
    };
    if (commerce) {
      for (const [listingId, listing] of Object.entries(commerce.listings)) {
        if (listing.itemId !== item.id) continue;
        delete commerce.listings[listingId];
        touchedMarkets.add(listing.marketId);
      }
    }
    events.push({ schemaVersion: 1, eventId, commandId, sequence: source.events.length + events.length + 1,
      worldTick: source.worldTick, type: 'FoodSpoiled', actorId: 'automation:food-service', itemId: item.id,
      quantity: item.quantity, entityIds: [item.id, ...(item.location.kind === 'container' ? [item.location.containerId] : [])] });
  }
  if (commerce) for (const marketId of touchedMarkets) {
    const market = commerce.markets[marketId];
    if (market) commerce.markets[marketId] = { ...market, version: market.version + 1 };
  }
  return { state: { ...source, worldVersion: source.worldVersion + 1, items, ...(commerce ? { commerce } : {}), events: [...source.events, ...events] }, spoiledItemIds: expired.map(item => item.id) };
}

/** Plans one or two real meal units for hungry households. This function only emits haul intentions. */
export function buildPhysicalHouseholdFoodPlan(state: PhysicalWorldState): PhysicalHouseholdFoodPlan {
  const requests: PhysicalHaulRequest[] = [];
  const shortages: { householdId: string; missingMeals: number; availableMeals: number }[] = [];
  const service = state.householdFood;
  if (!service) return { requests, shortages };
  const activeItemIds = new Set(Object.values(state.haulingJobs ?? {}).filter(job => ACTIVE_HAUL_PHASES.has(job.phase)).map(job => job.itemId));
  const plannedSourceItemIds = new Set<string>();
  const households = Object.values(service.households).map(household => {
    const needs = household.residentIds.map(id => service.residents[id]).filter((need): need is PhysicalHouseholdFoodNeed => !!need);
    const highestHunger = needs.reduce((max, need) => Math.max(max, need.hunger), 0);
    return { household, needs, highestHunger };
  }).filter(entry => entry.highestHunger >= 45)
    .sort((a, b) => b.highestHunger - a.highestHunger || a.household.id.localeCompare(b.household.id));

  for (const { household, needs, highestHunger } of households) {
    const pantry = state.containers[household.pantryContainerId];
    if (!pantry?.position) continue;
    const hungryCount = needs.filter(need => need.hunger >= 35).length;
    const targetMeals = Math.max(1, Math.min(2, hungryCount));
    const buffered = foodCount(state, pantry.id);
    const inbound = Object.values(state.haulingJobs ?? {}).reduce((sum, job) => {
      if (job.destinationContainerId !== pantry.id || !ACTIVE_HAUL_PHASES.has(job.phase)) return sum;
      const item = state.items[job.itemId];
      const definition = item ? state.definitions[item.definitionId] : undefined;
      return definition?.tags.includes('food') && definition.tags.includes('meal') ? sum + job.quantity : sum;
    }, 0);
    let missing = Math.max(0, targetMeals - buffered - inbound);
    if (missing <= 0) continue;
    const pantryApproach = pantry.interactionPosition ?? pantry.position!;
    const candidates = Object.values(state.items).flatMap(item => {
      const definition = state.definitions[item.definitionId];
      if (!definition?.tags.includes('food') || !definition.tags.includes('meal') || getReservedItemQuantity(state, item.id) > 0
          || activeItemIds.has(item.id) || plannedSourceItemIds.has(item.id)
          || (item.foodFreshness && item.foodFreshness.expiresAtTick <= state.worldTick)
          || item.location.kind !== 'container') return [];
      const source = state.containers[item.location.containerId];
      if (!source || !['market', 'workbench-output'].includes(source.kind) || source.id === pantry.id || !source.position) return [];
      return [{ item, source, position: source.interactionPosition ?? source.position }];
    }).sort((a, b) => Math.hypot(a.position.x - pantryApproach.x, a.position.z - pantryApproach.z)
      - Math.hypot(b.position.x - pantryApproach.x, b.position.z - pantryApproach.z) || a.item.id.localeCompare(b.item.id));
    let availableMeals = 0;
    for (const candidate of candidates) {
      availableMeals += candidate.item.quantity;
      if (missing <= 0) continue;
      const quantity = Math.min(missing, candidate.item.quantity);
      if (quantity < 1) continue;
      const requestId = `household-meal:${household.id}:${candidate.item.id}:${state.worldTick}`;
      plannedSourceItemIds.add(candidate.item.id);
      requests.push({
        id: requestId, jobId: `haul:${requestId}`, reservationId: `reservation:${requestId}`,
        itemId: candidate.item.id, quantity, sourceContainerId: candidate.source.id,
        destinationContainerId: pantry.id, sourceApproach: [candidate.position.x, candidate.position.z],
        destinationApproach: [pantry.interactionPosition!.x, pantry.interactionPosition!.z],
        priority: Math.min(110, 70 + Math.round(highestHunger * 0.45)), createdTick: state.worldTick,
        speedMetresPerTick: 3.4, dispatcherActorId: HEMP_LOGISTICS_DISPATCHER_ID,
      });
      missing -= quantity;
    }
    if (missing > 0) shortages.push({ householdId: household.id, missingMeals: missing, availableMeals });
  }
  return { requests, shortages };
}

function appendFoodConsumedEvent(
  source: PhysicalWorldState,
  result: Extract<PhysicalWorldDomainResult, { ok: true }>,
  residentId: string,
  householdId: string,
  itemId: string,
  quantity: number,
): PhysicalWorldState {
  const commandId = result.receipt.commandId;
  const pantryContainerId = result.state.householdFood?.households[householdId]?.pantryContainerId;
  const event: PhysicalWorldEvent = {
    schemaVersion: 1, eventId: `event:${commandId}:food`, commandId,
    sequence: result.state.events.length + 1, worldTick: result.state.worldTick,
    type: 'FoodConsumed', actorId: residentActorId(residentId), itemId, quantity,
    entityIds: [itemId, ...(pantryContainerId ? [pantryContainerId] : [])],
  };
  const receipt = result.state.receipts[commandId];
  return {
    ...result.state, worldVersion: result.state.worldVersion + 1,
    events: [...result.state.events, event],
    receipts: { ...result.state.receipts, [commandId]: {
      ...receipt, eventIds: [...receipt.eventIds, event.eventId], resultingWorldVersion: result.state.worldVersion + 1,
    } },
  };
}

/** Advances household hunger, spoils old meals and consumes real meals from each home's pantry at meal hours. */
export function advancePhysicalHouseholdFood(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
  worldHourOfDay?: number,
): PhysicalHouseholdFoodTickResult {
  if (!source.householdFood) return { state: source, consumedItemIds: [], spoiledItemIds: [], missedMealResidentIds: [] };
  let state = source;
  const consumedItemIds: string[] = [];
  const missedMealResidentIds: string[] = [];
  const spoiled = spoilExpiredMeals(state);
  state = spoiled.state;
  const foodService = state.householdFood!;
  const residents: Record<string, PhysicalHouseholdFoodNeed> = { ...foodService.residents };
  for (const [residentId, need] of Object.entries(residents)) {
    residents[residentId] = { ...need, hunger: Math.min(100, need.hunger + 3), version: need.version + 1 };
  }
  state = { ...state, worldVersion: state.worldVersion + 1, householdFood: { ...foodService, residents, lastServiceTick: state.worldTick } };

  if (worldHourOfDay !== undefined && PHYSICAL_FOOD_MEAL_HOURS.has(worldHourOfDay)) {
    const households = Object.values(state.householdFood!.households).sort((a, b) => {
      const hungerA = Math.max(0, ...a.residentIds.map(id => state.householdFood!.residents[id]?.hunger ?? 0));
      const hungerB = Math.max(0, ...b.residentIds.map(id => state.householdFood!.residents[id]?.hunger ?? 0));
      return hungerB - hungerA || a.id.localeCompare(b.id);
    });
    for (const household of households) {
      const pantry = state.containers[household.pantryContainerId];
      if (!pantry) continue;
      const members = household.residentIds.map(id => state.householdFood!.residents[id]).filter((need): need is PhysicalHouseholdFoodNeed => !!need)
        .sort((a, b) => b.hunger - a.hunger || a.residentId.localeCompare(b.residentId));
      for (const need of members) {
        if (need.hunger < 30) continue;
        const item = pantry.itemIds.map(id => state.items[id]).filter((candidate): candidate is NonNullable<typeof candidate> => !!candidate)
          .filter(candidate => {
            const definition = state.definitions[candidate.definitionId];
            return candidate.location.kind === 'container' && candidate.location.containerId === pantry.id
              && definition?.tags.includes('food') && definition.tags.includes('meal')
              && (!candidate.foodFreshness || candidate.foodFreshness.expiresAtTick > state.worldTick);
          }).sort((a, b) => (a.foodFreshness?.expiresAtTick ?? Number.MAX_SAFE_INTEGER)
            - (b.foodFreshness?.expiresAtTick ?? Number.MAX_SAFE_INTEGER) || a.id.localeCompare(b.id))[0];
        if (!item) {
          missedMealResidentIds.push(need.residentId);
          const currentNeed = state.householdFood!.residents[need.residentId];
          const missedNeed = { ...currentNeed, missedMeals: currentNeed.missedMeals + 1,
            health: currentNeed.hunger >= 90 ? Math.max(0, currentNeed.health - 0.5) : currentNeed.health,
            version: currentNeed.version + 1 };
          residents[need.residentId] = missedNeed;
          state = { ...state, worldVersion: state.worldVersion + 1,
            householdFood: { ...state.householdFood!, residents: { ...state.householdFood!.residents, [need.residentId]: missedNeed } } };
          continue;
        }
        const actorId = residentActorId(need.residentId);
        const commandId = `household-food:consume:${state.worldTick}:${need.residentId}:${item.id}`;
        const residentContext: PhysicalWorldDomainContext = {
          ...context,
          canTransferOwnedItem: (actor, candidate, sourceContainer) =>
            (actor.id === actorId && sourceContainer?.id === pantry.id && !!candidate.ownerId?.startsWith('market:'))
            || context.canTransferOwnedItem?.(actor, candidate, sourceContainer) === true,
        };
        const result = executeConsumeItem(state, {
          type: 'consume-item', commandId, actorId, itemId: item.id, sourceContainerId: pantry.id,
          quantity: 1, reason: 'household-meal', expectedWorldVersion: state.worldVersion,
        }, residentContext);
        if (!result.ok) continue;
        const consumedItemId = result.receipt.movedItemId ?? item.id;
        state = appendFoodConsumedEvent(result.state, result, need.residentId, household.id, consumedItemId, 1);
        const definition = state.definitions[item.definitionId];
        const nutrition = Math.max(1, Math.min(70, definition?.nutrition ?? 24));
        const latestNeed = state.householdFood!.residents[need.residentId];
        const nextNeed = { ...latestNeed, hunger: Math.max(0, latestNeed.hunger - nutrition), health: Math.min(100, latestNeed.health + 0.25),
          mealsConsumed: latestNeed.mealsConsumed + 1, lastMealTick: state.worldTick, lastMealItemId: consumedItemId, version: latestNeed.version + 1 };
        residents[need.residentId] = nextNeed;
        const nextResidents = { ...state.householdFood!.residents, [need.residentId]: nextNeed };
        state = { ...state, worldVersion: state.worldVersion + 1, householdFood: { ...state.householdFood!, residents: nextResidents, lastServiceTick: state.worldTick } };
        consumedItemIds.push(consumedItemId);
      }
    }
  }
  return { state, consumedItemIds, spoiledItemIds: spoiled.spoiledItemIds, missedMealResidentIds };
}
