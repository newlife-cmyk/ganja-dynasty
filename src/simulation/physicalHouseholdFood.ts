/**
 * Physical household meal service for Basse-Rive.
 * Food remains ItemEntity stock: the cooperative kitchen/market supplies a real
 * pantry, and residents consume from that pantry through the domain command.
 */
import { executeConsumeItem, type PhysicalWorldDomainResult } from './physicalWorldCommands';
import { executeTransferItem } from './physicalWorldCore';
import { getResidentHomePoint } from './residentTravel';
import { getPhysicalHouseholdPantryLayout } from './physicalHouseholdPantryLayout';
import { getReservedItemQuantity, type ContainerEntity, type PhysicalHouseholdFoodNeed,
  type PhysicalResidentMealJourney, type PhysicalHouseholdShoppingTrip, type PhysicalWorldEvent, type PhysicalWorldState, type WorldVector3 } from './physicalWorldCore';
import type { PhysicalWorldDomainContext } from './physicalWorldCommands';
import type { PhysicalHaulRequest } from './physicalHaulingScheduler';
import { HEMP_SEED_GALETTE_ID, HEMP_SEED_KITCHEN_OUTPUT_ID, HEMP_LOGISTICS_DISPATCHER_ID } from './physicalHempIndustry';
import {
  BASSE_RIVE_HEMP_MARKET_CONTAINER_ID, BASSE_RIVE_HEMP_MARKET_ID, BASSE_RIVE_HEMP_MARKET_INTERACTION,
  ensurePhysicalHempCommerceInfrastructure, getPhysicalHempMarketListings, buyPhysicalHempListing,
} from './physicalHempCommerce';
import { findPedestrianPath } from './localPedestrianNavigation';
import { getPhysicalHouseholdDiningSeat, PHYSICAL_HOUSEHOLD_DINING_SEATS, PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION } from './physicalHouseholdDiningLayout';

export const PHYSICAL_FOOD_SPOILED_GALETTE_ID = 'galette_chanvre_perimee_compost';
const SPOILED_FOOD_DEFINITION_PREFIX = 'denree_perimee_';
export const PHYSICAL_FOOD_MEAL_HOURS = new Set([7, 13, 19]);
const WORLD_SURFACE_Y = -0.08;
const ACTIVE_HAUL_PHASES = new Set(['to-source', 'to-destination', 'blocked']);
// Physical world automation advances on hourly sim ticks; the render layer eases
// each authoritative movement to make the walk visible between those ticks.
const RESIDENT_MEAL_WALK_METRES_PER_TICK = 80;
const RESIDENT_MEAL_EATING_TICKS = 1;
const HOUSEHOLD_OPENING_WALLET_MINOR_UNITS = 800;
const HOUSEHOLD_SHOPPING_RETRY_TICKS = 6;
const HOUSEHOLD_SHOPPING_MAX_CARRY_MEALS = 2;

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
function residentMealTrayId(residentId: string): string { return `resident-meal-tray:${slug(residentId)}`; }
function householdWalletActorId(householdId: string): string { return `household-wallet:${slug(householdId)}`; }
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

function findAffordableHouseholdFoodListing(
  state: PhysicalWorldState,
  household: NonNullable<PhysicalWorldState['householdFood']>['households'][string],
): { listingId: string; quantity: number; unitPriceMinorUnits: number; expiresAtTick: number } | null {
  const wallet = household.walletAccountId ? state.commerce?.walletsMinorUnits[household.walletAccountId] ?? 0 : 0;
  if (wallet < 1) return null;
  return getPhysicalHempMarketListings(state, BASSE_RIVE_HEMP_MARKET_ID)
    .flatMap(listing => {
      const item = state.items[listing.itemId];
      const definition = item ? state.definitions[item.definitionId] : undefined;
      const availableQuantity = item ? item.quantity - getReservedItemQuantity(state, item.id) : 0;
      if (!item || !definition?.tags.includes('food') || !definition.tags.includes('meal')
          || !isUsableMeal(state, item.id) || availableQuantity < 1 || listing.unitPriceMinorUnits < 1
          || listing.unitPriceMinorUnits > wallet) return [];
      const affordableQuantity = Math.min(listing.quantity, availableQuantity,
        Math.floor(wallet / listing.unitPriceMinorUnits), HOUSEHOLD_SHOPPING_MAX_CARRY_MEALS);
      if (affordableQuantity < 1) return [];
      return [{ listingId: listing.id, quantity: affordableQuantity, unitPriceMinorUnits: listing.unitPriceMinorUnits,
        expiresAtTick: item.foodFreshness?.expiresAtTick ?? Number.MAX_SAFE_INTEGER }];
    })
    .sort((a, b) => a.unitPriceMinorUnits - b.unitPriceMinorUnits || a.expiresAtTick - b.expiresAtTick || a.listingId.localeCompare(b.listingId))[0] ?? null;
}

/** Additive/idempotent migration. It creates pantry containers and resident actors, never food. */
export function ensurePhysicalHouseholdFoodInfrastructure(
  initial: PhysicalWorldState,
  residentSeeds: readonly PhysicalFoodResidentSeed[],
): PhysicalWorldState {
  const source = ensurePhysicalHempCommerceInfrastructure(initial);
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
  const commerceWallets = { ...(source.commerce?.walletsMinorUnits ?? {}) };
  const commerceMarkets = { ...(source.commerce?.markets ?? {}) };
  const fundingEvents: PhysicalWorldEvent[] = [];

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
    const walletAccountId = priorHousehold?.walletAccountId ?? householdWalletActorId(householdId);
    if (!actors[walletAccountId]) {
      actors[walletAccountId] = { id: walletAccountId, position: { ...interactionPosition }, interactionRangeMetres: 1.2 };
      changed = true;
    }
    let walletFundingInitialized = priorHousehold?.walletFundingInitialized === true;
    let walletOpeningBalanceMinorUnits = priorHousehold?.walletOpeningBalanceMinorUnits;
    if (!walletFundingInitialized) {
      const existingWallet = commerceWallets[walletAccountId];
      if (Number.isSafeInteger(existingWallet) && existingWallet >= 0) {
        walletOpeningBalanceMinorUnits = walletOpeningBalanceMinorUnits ?? existingWallet;
      } else {
        const market = commerceMarkets[BASSE_RIVE_HEMP_MARKET_ID];
        const funded = Math.min(HOUSEHOLD_OPENING_WALLET_MINOR_UNITS, Math.max(0, market?.treasuryMinorUnits ?? 0));
        commerceWallets[walletAccountId] = funded;
        walletOpeningBalanceMinorUnits = funded;
        if (market && funded > 0) {
          const nextMarket = { ...market, treasuryMinorUnits: market.treasuryMinorUnits - funded, version: market.version + 1 };
          commerceMarkets[market.id] = nextMarket;
          const commandId = `household-wallet:fund:${householdId}`;
          const eventId = `event:${commandId}`;
          if (!source.events.some(event => event.eventId === eventId)) fundingEvents.push({
            schemaVersion: 1, eventId, commandId, sequence: source.events.length + fundingEvents.length + 1,
            worldTick: source.worldTick, type: 'HouseholdWalletFunded', actorId: market.ownerActorId,
            entityIds: [householdId, walletAccountId, market.id], amountMinorUnits: funded,
          });
        }
      }
      walletFundingInitialized = true;
      changed = true;
    }
    if (!Number.isSafeInteger(commerceWallets[walletAccountId])) { commerceWallets[walletAccountId] = 0; changed = true; }
    const nextHousehold = {
      id: householdId, villageId: 'basse_rive', homeName, residentIds: memberIds,
      pantryContainerId, position: { ...interactionPosition }, walletAccountId, walletFundingInitialized,
      walletOpeningBalanceMinorUnits: walletOpeningBalanceMinorUnits ?? commerceWallets[walletAccountId],
      shoppingMode: priorHousehold?.shoppingMode ?? 'paid-market' as const,
      allowCooperativeRations: priorHousehold?.allowCooperativeRations ?? true,
      ...(priorHousehold?.lastShoppingAttemptTick !== undefined ? { lastShoppingAttemptTick: priorHousehold.lastShoppingAttemptTick } : {}),
      ...(priorHousehold?.shoppingTrip ? { shoppingTrip: priorHousehold.shoppingTrip } : {}),
      version: priorHousehold?.version ?? 0,
    };
    const householdChanged = !priorHousehold || priorHousehold.residentIds.join('|') !== memberIds.join('|')
      || priorHousehold.walletAccountId !== nextHousehold.walletAccountId
      || priorHousehold.walletFundingInitialized !== nextHousehold.walletFundingInitialized
      || priorHousehold.walletOpeningBalanceMinorUnits !== nextHousehold.walletOpeningBalanceMinorUnits
      || priorHousehold.shoppingMode !== nextHousehold.shoppingMode
      || priorHousehold.allowCooperativeRations !== nextHousehold.allowCooperativeRations;
    households[householdId] = { ...nextHousehold, version: householdChanged ? (priorHousehold?.version ?? -1) + 1 : priorHousehold!.version };
    if (householdChanged) changed = true;
    for (const member of members) {
      const actorId = residentActorId(member.id);
      if (!actors[actorId]) {
        actors[actorId] = { id: actorId, position: { ...interactionPosition }, interactionRangeMetres: 1.8 };
        changed = true;
      }
      const trayId = residentMealTrayId(member.id);
      if (!containers[trayId]) {
        const actorPosition = actors[actorId].position;
        containers[trayId] = {
          id: trayId, kind: 'generic', itemIds: [], capacityMassKg: 2.5, capacityVolumeLitres: 4,
          maxSlots: 4, allowedTags: ['food'], access: { policy: 'owner', ownerId: actorId },
          position: { ...actorPosition }, interactionPosition: { ...actorPosition }, version: 0,
        };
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
    commerce: source.commerce ? { ...source.commerce, walletsMinorUnits: commerceWallets, markets: commerceMarkets } : source.commerce,
    events: fundingEvents.length ? [...source.events, ...fundingEvents.map((event, index) => ({ ...event, sequence: source.events.length + index + 1 }))] : source.events,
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

/** Plans physical cooperative rations only when no affordable paid-market offer is available. Paid mode uses resident shopping trips. */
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
    if (!pantry?.position || household.shoppingTrip) continue;
    const hungryCount = needs.filter(need => need.hunger >= 35).length;
    const targetMeals = Math.max(1, Math.min(household.residentIds.length, hungryCount));
    const carriedMeals = household.residentIds.reduce((sum, residentId) => {
      const journey = service.residents[residentId]?.mealJourney;
      if (!journey || journey.status === 'returning-home') return sum;
      const item = state.items[journey.itemId];
      return item?.location.kind === 'container' && item.location.containerId === journey.trayContainerId && isUsableMeal(state, item.id)
        ? sum + 1 : sum;
    }, 0);
    const buffered = foodCount(state, pantry.id) + carriedMeals;
    const inbound = Object.values(state.haulingJobs ?? {}).reduce((sum, job) => {
      if (job.destinationContainerId !== pantry.id || !ACTIVE_HAUL_PHASES.has(job.phase)) return sum;
      const item = state.items[job.itemId];
      const definition = item ? state.definitions[item.definitionId] : undefined;
      return definition?.tags.includes('food') && definition.tags.includes('meal') ? sum + job.quantity : sum;
    }, 0);
    let missing = Math.max(0, targetMeals - buffered - inbound);
    if (missing <= 0) continue;
    const affordableListing = household.shoppingMode === 'paid-market' ? findAffordableHouseholdFoodListing(state, household) : null;
    if (affordableListing) continue;
    if (household.shoppingMode === 'paid-market' && household.allowCooperativeRations === false) {
      shortages.push({ householdId: household.id, missingMeals: missing, availableMeals: 0 });
      continue;
    }
    const pantryApproach = pantry.interactionPosition ?? pantry.position!;
    const candidates = Object.values(state.items).flatMap(item => {
      const definition = state.definitions[item.definitionId];
      if (!definition?.tags.includes('food') || !definition.tags.includes('meal') || getReservedItemQuantity(state, item.id) > 0
          || activeItemIds.has(item.id) || plannedSourceItemIds.has(item.id)
          || (item.foodFreshness && item.foodFreshness.expiresAtTick <= state.worldTick)
          || item.location.kind !== 'container') return [];
      const source = state.containers[item.location.containerId];
      if (!source || !['market', 'workbench-output'].includes(source.kind) || source.id === pantry.id || !source.position) return [];
      if (source.kind === 'market' && Object.values(state.commerce?.listings ?? {}).some(listing => listing.itemId === item.id)) return [];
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

function updatePhysicalHousehold(
  source: PhysicalWorldState,
  householdId: string,
  update: (household: NonNullable<PhysicalWorldState['householdFood']>['households'][string]) => NonNullable<PhysicalWorldState['householdFood']>['households'][string],
): PhysicalWorldState {
  const service = source.householdFood;
  const current = service?.households[householdId];
  if (!service || !current) return source;
  const next = update(current);
  if (next === current) return source;
  return { ...source, worldVersion: source.worldVersion + 1,
    householdFood: { ...service, households: { ...service.households, [householdId]: next }, lastServiceTick: source.worldTick } };
}

/** Residents make a real market trip, pay from their shared household purse, carry the purchased ItemEntity home and stock the pantry. */
function advanceExistingHouseholdShoppingTrips(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
): PhysicalWorldState {
  let state = source;
  const householdIds = Object.keys(state.householdFood?.households ?? {}).sort((a, b) => a.localeCompare(b));
  for (const householdId of householdIds) {
    let household = state.householdFood?.households[householdId];
    let trip = household?.shoppingTrip;
    if (!household || !trip) continue;
    const actorId = residentActorId(trip.residentId);
    const actor = state.actors[actorId];
    const tray = state.containers[trip.trayContainerId];
    const market = state.commerce?.markets[BASSE_RIVE_HEMP_MARKET_ID];
    const pantry = state.containers[household.pantryContainerId];
    if (!actor || !tray || !market || !pantry) {
      state = updatePhysicalHousehold(state, householdId, current => ({ ...current, shoppingTrip: undefined, version: current.version + 1 }));
      continue;
    }

    if (trip.status === 'to-market') {
      const moved = moveAlongPath(state, trip.residentId, trip.trayContainerId, trip.path, trip.pathIndex);
      state = moved.state;
      const advancedTrip: PhysicalHouseholdShoppingTrip = { ...trip, pathIndex: moved.pathIndex };
      state = updatePhysicalHousehold(state, householdId, current => ({ ...current, shoppingTrip: advancedTrip, version: current.version + 1 }));
      if (!moved.arrived) continue;
      household = state.householdFood!.households[householdId];
      trip = household.shoppingTrip!;
      const transactionId = `household-food-order:${householdId}:${trip.startedTick}:${trip.listingId}`;
      const bought = buyPhysicalHempListing(state, {
        transactionId, actorId, walletAccountId: household.walletAccountId,
        itemOwnerId: household.id, listingId: trip.listingId, quantity: trip.quantity,
        destinationContainerId: trip.trayContainerId, expectedWorldVersion: state.worldVersion,
      }, context);
      if (!bought.ok) {
        state = updatePhysicalHousehold(state, householdId, current => ({ ...current,
          shoppingTrip: undefined, lastShoppingAttemptTick: state.worldTick, version: current.version + 1 }));
        state = appendSystemFoodEvent(state, 'HouseholdFoodOrderFailed', `household-food-order-failed:${householdId}:${trip.startedTick}`,
          actorId, undefined, [householdId, trip.listingId]);
        continue;
      }
      const movedItemId = bought.receipt.movedItemId ?? state.commerce?.transactions[transactionId]?.itemId;
      if (!movedItemId) {
        state = updatePhysicalHousehold(bought.state, householdId, current => ({ ...current,
          shoppingTrip: undefined, lastShoppingAttemptTick: bought.state.worldTick, version: current.version + 1 }));
        continue;
      }
      state = bought.state;
      const returnTrip: PhysicalHouseholdShoppingTrip = {
        ...trip, status: 'returning-home', itemId: movedItemId, path: trip.returnPath, pathIndex: 1,
        totalPriceMinorUnits: state.commerce?.transactions[transactionId]?.totalPriceMinorUnits ?? trip.quantity * (state.commerce?.listings[trip.listingId]?.unitPriceMinorUnits ?? 0),
      };
      state = updatePhysicalHousehold(state, householdId, current => ({ ...current, shoppingTrip: returnTrip, version: current.version + 1 }));
      continue;
    }

    const returningTrip = trip;
    const moved = moveAlongPath(state, returningTrip.residentId, returningTrip.trayContainerId, returningTrip.path, returningTrip.pathIndex);
    state = moved.state;
    state = updatePhysicalHousehold(state, householdId, current => ({ ...current,
      shoppingTrip: { ...returningTrip, pathIndex: moved.pathIndex }, version: current.version + 1 }));
    if (!moved.arrived) continue;
    household = state.householdFood!.households[householdId];
    trip = household.shoppingTrip!;
    const item = trip.itemId ? state.items[trip.itemId] : undefined;
    if (!item || item.location.kind !== 'container' || item.location.containerId !== trip.trayContainerId) {
      state = updatePhysicalHousehold(state, householdId, current => ({ ...current, shoppingTrip: undefined, version: current.version + 1 }));
      continue;
    }
    const delegatedContext: PhysicalWorldDomainContext = {
      ...context,
      canTransferOwnedItem: (candidateActor, candidateItem, sourceContainer) =>
        (candidateActor.id === actorId && candidateItem.ownerId === household.id && sourceContainer?.id === trip!.trayContainerId)
        || context.canTransferOwnedItem?.(candidateActor, candidateItem, sourceContainer) === true,
    };
    // The item-location invariant requires a returning trip to retain its parcel in the tray.
    // Clear the journey synchronously around the atomic tray→pantry transaction, then restore it
    // unchanged if the transfer cannot commit (for example, a temporarily full pantry).
    const transferSnapshot = state;
    const transferState = updatePhysicalHousehold(state, householdId, current => ({ ...current, shoppingTrip: undefined, version: current.version + 1 }));
    const delivered = executeTransferItem(transferState, {
      type: 'transfer-item', commandId: `household-food-deliver:${householdId}:${trip.startedTick}:${item.id}`,
      actorId, itemId: item.id, quantity: item.quantity, destinationContainerId: pantry.id,
      expectedWorldVersion: transferState.worldVersion,
    }, delegatedContext);
    if (!delivered.ok) {
      state = updatePhysicalHousehold(transferSnapshot, householdId, current => ({ ...current, shoppingTrip: trip, version: current.version + 1 }));
      continue;
    }
    state = delivered.state;
    state = appendSystemFoodEvent(state, 'HouseholdFoodDelivered', `household-food-delivered:${householdId}:${trip.startedTick}:${item.id}`,
      actorId, item.id, [householdId, pantry.id, trip.trayContainerId], delivered.receipt.movedQuantity ?? item.quantity);
  }
  return state;
}

function scheduleHouseholdShoppingTrips(source: PhysicalWorldState, unavailableResidentIds: readonly string[] = []): PhysicalWorldState {
  let state = source;
  const households = Object.values(state.householdFood?.households ?? {})
    .filter(household => household.shoppingMode === 'paid-market' && !household.shoppingTrip)
    .sort((a, b) => a.id.localeCompare(b.id));
  const plannedListingQuantities = new Map<string, number>();
  const unavailableResidents = new Set(unavailableResidentIds);
  for (const initialHousehold of households) {
    const household = state.householdFood?.households[initialHousehold.id];
    if (!household || household.shoppingTrip || household.walletAccountId === undefined) continue;
    if (state.worldTick - (household.lastShoppingAttemptTick ?? -HOUSEHOLD_SHOPPING_RETRY_TICKS) < HOUSEHOLD_SHOPPING_RETRY_TICKS) continue;
    const pantry = state.containers[household.pantryContainerId];
    const market = state.commerce?.markets[BASSE_RIVE_HEMP_MARKET_ID];
    if (!pantry?.position || !market) continue;
    const needs = household.residentIds.map(id => state.householdFood?.residents[id]).filter((need): need is PhysicalHouseholdFoodNeed => !!need);
    const hungryCount = needs.filter(need => need.hunger >= 35).length;
    if (hungryCount < 1) continue;
    const targetMeals = Math.min(HOUSEHOLD_SHOPPING_MAX_CARRY_MEALS, Math.max(1, hungryCount));
    const inbound = Object.values(state.haulingJobs ?? {}).reduce((sum, job) => {
      if (job.destinationContainerId !== pantry.id || !ACTIVE_HAUL_PHASES.has(job.phase)) return sum;
      const item = state.items[job.itemId];
      return item && state.definitions[item.definitionId]?.tags.includes('meal') ? sum + job.quantity : sum;
    }, 0);
    const available = foodCount(state, pantry.id) + inbound;
    const missing = Math.max(0, targetMeals - available);
    if (missing < 1) continue;
    const listing = findAffordableHouseholdFoodListing(state, household);
    if (!listing) continue;
    const alreadyPlanned = plannedListingQuantities.get(listing.listingId) ?? 0;
    const quantity = Math.min(missing, listing.quantity - alreadyPlanned, HOUSEHOLD_SHOPPING_MAX_CARRY_MEALS);
    if (quantity < 1) continue;
    const shoppers = household.residentIds.map(residentId => {
      const actorId = residentActorId(residentId);
      const need = state.householdFood!.residents[residentId];
      const actor = state.actors[actorId];
      const tray = state.containers[residentMealTrayId(residentId)];
      const busy = Object.values(state.haulingJobs ?? {}).some(job => job.workerActorId === actorId && ACTIVE_HAUL_PHASES.has(job.phase))
        || Object.values(state.householdGoods?.households ?? {}).some(candidate => candidate.shoppingTrip?.residentId === residentId);
      return { residentId, actorId, need, actor, tray, busy };
    }).filter(candidate => !!candidate.need && !!candidate.actor && !!candidate.tray && !candidate.busy
      && !unavailableResidents.has(candidate.residentId)
      && !candidate.need.mealJourney && candidate.tray.itemIds.length === 0)
      .sort((a, b) => a.need!.hunger - b.need!.hunger || a.residentId.localeCompare(b.residentId));
    const shopper = shoppers[0];
    if (!shopper?.actor || !shopper.tray) continue;
    const item = state.items[state.commerce!.listings[listing.listingId].itemId];
    const definition = item ? state.definitions[item.definitionId] : undefined;
    if (!item || !definition) continue;
    const carryQuantity = Math.min(quantity,
      Math.floor(shopper.tray.capacityMassKg / definition.unitMassKg),
      Math.floor(shopper.tray.capacityVolumeLitres / definition.unitVolumeLitres));
    if (carryQuantity < 1) continue;
    const outbound = worldPath(shopper.actor.position, BASSE_RIVE_HEMP_MARKET_INTERACTION);
    const returnPath = worldPath(BASSE_RIVE_HEMP_MARKET_INTERACTION, pantry.interactionPosition ?? pantry.position!);
    if (!outbound || !returnPath || outbound.length < 1 || returnPath.length < 1) {
      state = updatePhysicalHousehold(state, household.id, current => ({ ...current, lastShoppingAttemptTick: state.worldTick, version: current.version + 1 }));
      continue;
    }
    const trip: PhysicalHouseholdShoppingTrip = {
      status: 'to-market', residentId: shopper.residentId, listingId: listing.listingId,
      trayContainerId: shopper.tray.id, quantity: carryQuantity, path: outbound, pathIndex: 1,
      returnPath, startedTick: state.worldTick,
    };
    state = updatePhysicalHousehold(state, household.id, current => ({ ...current,
      shoppingTrip: trip, lastShoppingAttemptTick: state.worldTick, version: current.version + 1 }));
    state = appendSystemFoodEvent(state, 'HouseholdFoodOrderStarted',
      `household-food-order-start:${household.id}:${state.worldTick}:${listing.listingId}`,
      shopper.actorId, undefined, [household.id, listing.listingId, pantry.id, market.id]);
    plannedListingQuantities.set(listing.listingId, alreadyPlanned + carryQuantity);
  }
  return state;
}

function appendSystemFoodEvent(
  source: PhysicalWorldState,
  type: PhysicalWorldEvent['type'],
  commandId: string,
  actorId: string,
  itemId?: string,
  entityIds: readonly string[] = [],
  quantity = 1,
): PhysicalWorldState {
  const eventId = `event:${commandId}`;
  if (source.events.some(event => event.eventId === eventId)) return source;
  const event: PhysicalWorldEvent = {
    schemaVersion: 1, eventId, commandId, sequence: source.events.length + 1,
    worldTick: source.worldTick, type, actorId,
    ...(itemId ? { itemId, quantity } : {}),
    ...(entityIds.length ? { entityIds } : {}),
  };
  return { ...source, worldVersion: source.worldVersion + 1, events: [...source.events, event] };
}

function appendFoodConsumedEvent(
  source: PhysicalWorldState,
  result: Extract<PhysicalWorldDomainResult, { ok: true }>,
  residentId: string,
  householdId: string,
  itemId: string,
  quantity: number,
  trayContainerId: string,
): PhysicalWorldState {
  const commandId = result.receipt.commandId;
  const pantryContainerId = result.state.householdFood?.households[householdId]?.pantryContainerId;
  const event: PhysicalWorldEvent = {
    schemaVersion: 1, eventId: `event:${commandId}:food`, commandId,
    sequence: result.state.events.length + 1, worldTick: result.state.worldTick,
    type: 'FoodConsumed', actorId: residentActorId(residentId), itemId, quantity,
    entityIds: [itemId, trayContainerId, ...(pantryContainerId ? [pantryContainerId] : [])],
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

function worldPath(start: WorldVector3, end: WorldVector3): WorldVector3[] | null {
  if (![start.x, start.y, start.z, end.x, end.y, end.z].every(Number.isFinite)) return null;
  if (Math.hypot(start.x - end.x, start.z - end.z) < 0.045) return [{ ...start }];
  const route = findPedestrianPath([start.x, start.z], [end.x, end.z], {
    clearance: 0.34, cellSize: 0.5, maxCells: 24_000, searchMargin: 8,
  });
  if (!route || route.points.length < 1) return null;
  const points: WorldVector3[] = [{ ...start }];
  for (const [x, z] of route.points) {
    const next = { x, y: WORLD_SURFACE_Y, z };
    const previous = points[points.length - 1];
    if (Math.hypot(previous.x - next.x, previous.z - next.z) > 0.045) points.push(next);
  }
  const last = points[points.length - 1];
  if (Math.hypot(last.x - end.x, last.z - end.z) > 0.045) points.push({ ...end });
  else points[points.length - 1] = { ...end };
  return points;
}

function reversePathWithJoin(first: readonly WorldVector3[], second: readonly WorldVector3[]): WorldVector3[] {
  const output = [...first].reverse().map(point => ({ ...point }));
  for (const point of [...second].reverse().slice(1)) {
    const previous = output[output.length - 1];
    if (!previous || Math.hypot(previous.x - point.x, previous.z - point.z) > 0.045) output.push({ ...point });
  }
  return output;
}

function moveAlongPath(
  source: PhysicalWorldState,
  residentId: string,
  trayContainerId: string,
  path: readonly WorldVector3[],
  pathIndex: number,
): { state: PhysicalWorldState; pathIndex: number; arrived: boolean } {
  const actorId = residentActorId(residentId);
  const actor = source.actors[actorId];
  if (!actor || path.length < 1) return { state: source, pathIndex, arrived: false };
  let position = { ...actor.position };
  let heading = actor.heading ?? 0;
  let index = Math.max(0, Math.min(pathIndex, path.length));
  let remaining = RESIDENT_MEAL_WALK_METRES_PER_TICK;
  while (index < path.length && remaining > 0.001) {
    const target = path[index];
    const dx = target.x - position.x;
    const dz = target.z - position.z;
    const distance = Math.hypot(dx, dz);
    if (distance <= 0.045) {
      position = { ...target };
      index += 1;
      continue;
    }
    heading = Math.atan2(dx, dz);
    if (distance <= remaining) {
      position = { ...target };
      remaining -= distance;
      index += 1;
    } else {
      const ratio = remaining / distance;
      position = { x: position.x + dx * ratio, y: WORLD_SURFACE_Y, z: position.z + dz * ratio };
      remaining = 0;
    }
  }
  const tray = source.containers[trayContainerId];
  return {
    state: {
      ...source,
      worldVersion: source.worldVersion + 1,
      actors: { ...source.actors, [actorId]: { ...actor, position, heading } },
      ...(tray ? { containers: { ...source.containers, [tray.id]: {
        ...tray, position: { ...position }, interactionPosition: { ...position }, version: tray.version + 1,
      } } } : {}),
    },
    pathIndex: index,
    arrived: index >= path.length,
  };
}

function updateResidentFoodNeed(
  source: PhysicalWorldState,
  residentId: string,
  update: (need: PhysicalHouseholdFoodNeed) => PhysicalHouseholdFoodNeed,
): PhysicalWorldState {
  const service = source.householdFood;
  const current = service?.residents[residentId];
  if (!service || !current) return source;
  const next = update(current);
  if (next === current) return source;
  return {
    ...source, worldVersion: source.worldVersion + 1,
    householdFood: { ...service, residents: { ...service.residents, [residentId]: next }, lastServiceTick: source.worldTick },
  };
}

function markResidentMealMissed(source: PhysicalWorldState, residentId: string, reason: string): PhysicalWorldState {
  const need = source.householdFood?.residents[residentId];
  if (!need) return source;
  const nextHealth = need.hunger >= 90 ? Math.max(0, need.health - 0.5) : need.health;
  const commandId = `household-food:missed:${source.worldTick}:${residentId}:${reason}`;
  let state = updateResidentFoodNeed(source, residentId, current => ({
    ...current, missedMeals: current.missedMeals + 1, version: current.version + 1,
  }));
  state = appendSystemFoodEvent(state, 'ResidentMealMissed', commandId, residentActorId(residentId));
  return updateResidentFoodNeed(state, residentId, current => current.health === nextHealth
    ? current : { ...current, health: nextHealth, version: current.version + 1 });
}

function isUsableMeal(state: PhysicalWorldState, itemId: string): boolean {
  const item = state.items[itemId];
  const definition = item ? state.definitions[item.definitionId] : undefined;
  return !!item && !!definition?.tags.includes('food') && definition.tags.includes('meal')
    && (!item.foodFreshness || item.foodFreshness.expiresAtTick > state.worldTick);
}

function transferMealToResidentTray(
  source: PhysicalWorldState,
  householdId: string,
  residentId: string,
  itemId: string,
  trayContainerId: string,
  context: PhysicalWorldDomainContext,
): { state: PhysicalWorldState; movedItemId?: string; error?: string } {
  const household = source.householdFood?.households[householdId];
  const actorId = residentActorId(residentId);
  const pantry = household ? source.containers[household.pantryContainerId] : undefined;
  const item = source.items[itemId];
  const actor = source.actors[actorId];
  const tray = source.containers[trayContainerId];
  if (!household || !pantry || !item || !actor || !tray || item.location.kind !== 'container'
      || item.location.containerId !== pantry.id || !isUsableMeal(source, itemId)) return { state: source, error: 'Precondition: item, pantry, actor, tray or freshness check failed.' };
  const residentContext: PhysicalWorldDomainContext = {
    ...context,
    canTransferOwnedItem: (candidateActor, candidateItem, sourceContainer) =>
      (candidateActor.id === actorId && sourceContainer?.id === pantry.id
        && !!source.definitions[candidateItem.definitionId]?.tags.includes('food'))
      || context.canTransferOwnedItem?.(candidateActor, candidateItem, sourceContainer) === true,
  };
  const transfer = executeTransferItem(source, {
    type: 'transfer-item', commandId: `household-food:tray:${source.worldTick}:${residentId}:${itemId}`,
    actorId, itemId, quantity: 1, destinationContainerId: tray.id,
    expectedWorldVersion: source.worldVersion,
  }, residentContext);
  return transfer.ok ? { state: transfer.state, movedItemId: transfer.receipt.movedItemId ?? itemId }
    : { state: source, error: transfer.error.message };
}

function advanceExistingResidentMealJourneys(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
): PhysicalWorldState {
  let state = source;
  const residentIds = Object.keys(state.householdFood?.residents ?? {}).sort((a, b) => a.localeCompare(b));
  for (const residentId of residentIds) {
    let need = state.householdFood?.residents[residentId];
    let journey = need?.mealJourney;
    if (!need || !journey) continue;
    const actorId = residentActorId(residentId);
    const actor = state.actors[actorId];
    const household = state.householdFood?.households[need.householdId];
    if (!actor || !household) {
      state = updateResidentFoodNeed(state, residentId, current => ({ ...current, mealJourney: undefined, version: current.version + 1 }));
      continue;
    }

    if (journey.status === 'to-pantry') {
      const pantry = state.containers[household.pantryContainerId];
      const item = state.items[journey.itemId];
      if (!pantry || !item || item.location.kind !== 'container' || item.location.containerId !== pantry.id || !isUsableMeal(state, item.id)) {
        state = markResidentMealMissed(state, residentId, 'meal-unavailable-before-pickup');
        state = updateResidentFoodNeed(state, residentId, current => ({ ...current, mealJourney: undefined, version: current.version + 1 }));
        continue;
      }
      const moved = moveAlongPath(state, residentId, journey.trayContainerId, journey.path, journey.pathIndex);
      state = moved.state;
      journey = { ...journey, pathIndex: moved.pathIndex };
      state = updateResidentFoodNeed(state, residentId, current => ({ ...current, mealJourney: journey, version: current.version + 1 }));
      if (!moved.arrived) continue;
      // Keep the command snapshot valid while the same ItemEntity changes from
      // pantry to carried tray. This temporary claim removal is synchronous;
      // the journey is restored immediately from the command receipt.
      const pickupState = updateResidentFoodNeed(state, residentId, current => ({
        ...current, mealJourney: undefined, version: current.version + 1,
      }));
      const transfer = transferMealToResidentTray(pickupState, need.householdId, residentId, journey.itemId, journey.trayContainerId, context);
      if (!transfer.movedItemId) {
        state = markResidentMealMissed(state, residentId, `meal-pickup-rejected:${transfer.error ?? 'unknown'}`);
        state = updateResidentFoodNeed(state, residentId, current => ({ ...current, mealJourney: undefined, version: current.version + 1 }));
        continue;
      }
      state = transfer.state;
      const nextJourney: PhysicalResidentMealJourney = {
        ...journey, status: 'to-table', itemId: transfer.movedItemId,
        path: journey.tablePath, pathIndex: 1,
      };
      state = updateResidentFoodNeed(state, residentId, current => ({ ...current, mealJourney: nextJourney, version: current.version + 1 }));
      continue;
    }

    if (journey.status === 'to-table') {
      const item = state.items[journey.itemId];
      if (!item || item.location.kind !== 'container' || item.location.containerId !== journey.trayContainerId) {
        state = markResidentMealMissed(state, residentId, 'meal-item-left-tray');
        const returnJourney = { ...journey, status: 'returning-home' as const, path: journey.returnPath, pathIndex: 1 };
        state = updateResidentFoodNeed(state, residentId, current => ({ ...current, mealJourney: returnJourney, version: current.version + 1 }));
        continue;
      }
      const moved = moveAlongPath(state, residentId, journey.trayContainerId, journey.path, journey.pathIndex);
      state = moved.state;
      const nextJourney: PhysicalResidentMealJourney = moved.arrived
        ? { ...journey, pathIndex: moved.pathIndex, status: 'eating', eatUntilTick: state.worldTick + RESIDENT_MEAL_EATING_TICKS }
        : { ...journey, pathIndex: moved.pathIndex };
      if (moved.arrived) {
        // The carried tray is a real ContainerEntity. Set it down on this resident's
        // authored table place in the simulation tick; the renderer only projects it.
        const seat = getPhysicalHouseholdDiningSeat(journey.seatId);
        const tray = state.containers[journey.trayContainerId];
        if (seat && tray) {
          const tablePosition = {
            x: PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.x + seat.plateOffset.x,
            y: PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.y + seat.plateOffset.y,
            z: PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.z + seat.plateOffset.z,
          };
          state = {
            ...state,
            worldVersion: state.worldVersion + 1,
            containers: { ...state.containers, [tray.id]: {
              ...tray, position: tablePosition, interactionPosition: { ...seat.position }, version: tray.version + 1,
            } },
          };
        }
      }
      state = updateResidentFoodNeed(state, residentId, current => ({ ...current, mealJourney: nextJourney, version: current.version + 1 }));
      if (moved.arrived) {
        state = appendSystemFoodEvent(state, 'ResidentMealArrived',
          `household-food:arrived:${state.worldTick}:${residentId}:${journey.itemId}`, actorId, journey.itemId,
          [journey.trayContainerId, journey.itemId]);
      }
      continue;
    }

    if (journey.status === 'eating') {
      if (state.worldTick < (journey.eatUntilTick ?? state.worldTick + 1)) continue;
      const item = state.items[journey.itemId];
      if (!item || item.location.kind !== 'container' || item.location.containerId !== journey.trayContainerId || !isUsableMeal(state, item.id)) {
        const returnJourney = { ...journey, status: 'returning-home' as const, path: journey.returnPath, pathIndex: 1 };
        state = updateResidentFoodNeed(state, residentId, current => ({ ...current, mealJourney: returnJourney, version: current.version + 1 }));
        continue;
      }
      const commandId = `household-food:consume:${state.worldTick}:${residentId}:${item.id}`;
      const consumeState = updateResidentFoodNeed(state, residentId, current => ({
        ...current, mealJourney: undefined, version: current.version + 1,
      }));
      const householdConsumeContext: PhysicalWorldDomainContext = {
        ...context,
        canTransferOwnedItem: (candidateActor, candidateItem, sourceContainer) =>
          (candidateActor.id === actorId && candidateItem.ownerId === need.householdId && sourceContainer?.id === journey.trayContainerId)
          || context.canTransferOwnedItem?.(candidateActor, candidateItem, sourceContainer) === true,
      };
      const result = executeConsumeItem(consumeState, {
        type: 'consume-item', commandId, actorId, itemId: item.id, sourceContainerId: journey.trayContainerId,
        quantity: 1, reason: 'household-meal-at-communal-table', expectedWorldVersion: consumeState.worldVersion,
      }, householdConsumeContext);
      if (!result.ok) {
        state = markResidentMealMissed(state, residentId, `meal-consume-rejected:${result.error.message}`);
        const returnJourney = { ...journey, status: 'returning-home' as const, path: journey.returnPath, pathIndex: 1 };
        state = updateResidentFoodNeed(state, residentId, current => ({ ...current, mealJourney: returnJourney, version: current.version + 1 }));
        continue;
      }
      const consumedItemId = result.receipt.movedItemId ?? item.id;
      state = appendFoodConsumedEvent(result.state, result, residentId, need.householdId, consumedItemId, 1, journey.trayContainerId);
      const definition = state.definitions[item.definitionId];
      const nutrition = Math.max(1, Math.min(70, definition?.nutrition ?? 24));
      const latestNeed = state.householdFood!.residents[residentId];
      const nextNeed: PhysicalHouseholdFoodNeed = {
        ...latestNeed,
        hunger: Math.max(0, latestNeed.hunger - nutrition),
        health: Math.min(100, latestNeed.health + 0.25),
        mealsConsumed: latestNeed.mealsConsumed + 1,
        lastMealTick: state.worldTick,
        lastMealItemId: consumedItemId,
        mealJourney: { ...journey, itemId: consumedItemId, status: 'returning-home', path: journey.returnPath, pathIndex: 1 },
        version: latestNeed.version + 1,
      };
      state = updateResidentFoodNeed(state, residentId, () => nextNeed);
      continue;
    }

    if (journey.status === 'returning-home') {
      const moved = moveAlongPath(state, residentId, journey.trayContainerId, journey.path, journey.pathIndex);
      state = moved.state;
      if (moved.arrived) {
        state = updateResidentFoodNeed(state, residentId, current => ({ ...current, mealJourney: undefined, version: current.version + 1 }));
      } else {
        const nextJourney = { ...journey, pathIndex: moved.pathIndex };
        state = updateResidentFoodNeed(state, residentId, current => ({ ...current, mealJourney: nextJourney, version: current.version + 1 }));
      }
    }
  }
  return state;
}

/** Advances real resident meal journeys. Only a resident who reaches the communal table can consume the reserved item. */
function scheduleResidentMeals(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
): { state: PhysicalWorldState; missedMealResidentIds: string[] } {
  let state = source;
  const missedMealResidentIds: string[] = [];
  const service = state.householdFood;
  if (!service) return { state, missedMealResidentIds };
  const activeSeats = new Set(Object.values(service.residents).flatMap(need => need.mealJourney ? [need.mealJourney.seatId] : []));
  const activeMealItems = new Map<string, number>();
  for (const need of Object.values(service.residents)) if (need.mealJourney) {
    activeMealItems.set(need.mealJourney.itemId, (activeMealItems.get(need.mealJourney.itemId) ?? 0) + 1);
  }
  const households = Object.values(service.households).map(household => ({
    household,
    needs: household.residentIds.map(id => state.householdFood!.residents[id]).filter((need): need is PhysicalHouseholdFoodNeed => !!need),
  })).sort((a, b) => {
    const ah = Math.max(0, ...a.needs.map(need => need.hunger));
    const bh = Math.max(0, ...b.needs.map(need => need.hunger));
    return bh - ah || a.household.id.localeCompare(b.household.id);
  });

  for (const { household, needs } of households) {
    const pantry = state.containers[household.pantryContainerId];
    const pantryAccess = pantry?.interactionPosition ?? pantry?.position;
    if (!pantry || !pantryAccess) continue;
    for (const need of [...needs].sort((a, b) => b.hunger - a.hunger || a.residentId.localeCompare(b.residentId))) {
      const shoppingResident = Object.values(state.householdFood?.households ?? {}).some(candidate => candidate.shoppingTrip?.residentId === need.residentId)
        || Object.values(state.householdGoods?.households ?? {}).some(candidate => candidate.shoppingTrip?.residentId === need.residentId);
      if (need.hunger < 30 || need.mealJourney || shoppingResident) continue;
      const actorId = residentActorId(need.residentId);
      const actor = state.actors[actorId];
      const trayId = residentMealTrayId(need.residentId);
      const tray = state.containers[trayId];
      const workerBusy = Object.values(state.haulingJobs ?? {}).some(job => job.workerActorId === actorId && ACTIVE_HAUL_PHASES.has(job.phase));
      const shoppingBusy = Object.values(state.householdFood?.households ?? {}).some(candidate => candidate.shoppingTrip?.residentId === need.residentId)
        || Object.values(state.householdGoods?.households ?? {}).some(candidate => candidate.shoppingTrip?.residentId === need.residentId);
      if (!actor || !tray || workerBusy || shoppingBusy) continue;
      const candidate = pantry.itemIds.map(id => state.items[id]).filter((item): item is NonNullable<typeof item> => !!item)
        .filter(item => item.location.kind === 'container' && item.location.containerId === pantry.id && isUsableMeal(state, item.id)
          && item.quantity - getReservedItemQuantity(state, item.id) - (activeMealItems.get(item.id) ?? 0) > 0)
        .sort((a, b) => (a.foodFreshness?.expiresAtTick ?? Number.MAX_SAFE_INTEGER)
          - (b.foodFreshness?.expiresAtTick ?? Number.MAX_SAFE_INTEGER) || a.id.localeCompare(b.id))[0];
      if (!candidate) {
        state = markResidentMealMissed(state, need.residentId, 'no-food-in-pantry');
        missedMealResidentIds.push(need.residentId);
        continue;
      }
      const freeSeats = PHYSICAL_HOUSEHOLD_DINING_SEATS.filter(seat => !activeSeats.has(seat.id));
      let selected: { seatId: string; toPantry: WorldVector3[]; toTable: WorldVector3[]; returnPath: WorldVector3[]; score: number } | null = null;
      for (const seat of freeSeats) {
        const toPantry = worldPath(actor.position, pantryAccess);
        const toTable = worldPath(pantryAccess, seat.position);
        if (!toPantry || !toTable || toTable.length < 2) continue;
        const returnPath = reversePathWithJoin(toTable, toPantry);
        if (returnPath.length < 2) continue;
        const length = (points: readonly WorldVector3[]) => points.slice(1).reduce((sum, point, index) =>
          sum + Math.hypot(point.x - points[index].x, point.z - points[index].z), 0);
        const score = length(toPantry) + length(toTable);
        if (!selected || score < selected.score || (score === selected.score && seat.id.localeCompare(selected.seatId) < 0)) {
          selected = { seatId: seat.id, toPantry, toTable, returnPath, score };
        }
      }
      if (!selected) {
        state = markResidentMealMissed(state, need.residentId, 'no-accessible-dining-seat');
        missedMealResidentIds.push(need.residentId);
        continue;
      }
      const journey: PhysicalResidentMealJourney = {
        status: 'to-pantry', itemId: candidate.id, trayContainerId: tray.id, seatId: selected.seatId,
        path: selected.toPantry, pathIndex: 1, tablePath: selected.toTable, returnPath: selected.returnPath,
        startedTick: state.worldTick,
      };
      state = updateResidentFoodNeed(state, need.residentId, current => ({ ...current, mealJourney: journey, version: current.version + 1 }));
      state = appendSystemFoodEvent(state, 'ResidentMealStarted',
        `household-food:start:${state.worldTick}:${need.residentId}:${candidate.id}`, actorId, candidate.id,
        [pantry.id, tray.id, candidate.id]);
      activeSeats.add(selected.seatId);
      activeMealItems.set(candidate.id, (activeMealItems.get(candidate.id) ?? 0) + 1);
    }
  }
  return { state, missedMealResidentIds };
}

/** Advances hunger and persisted resident journeys; renderer frames never advance needs or consume items. */
export function advancePhysicalHouseholdFood(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
  worldHourOfDay?: number,
  unavailableResidentIds: readonly string[] = [],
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

  state = advanceExistingHouseholdShoppingTrips(state, context);
  state = scheduleHouseholdShoppingTrips(state, unavailableResidentIds);
  const beforeConsumed = new Set(state.events.filter(event => event.type === 'FoodConsumed').map(event => event.eventId));
  state = advanceExistingResidentMealJourneys(state, context);
  for (const event of state.events) if (event.type === 'FoodConsumed' && event.itemId && !beforeConsumed.has(event.eventId)) consumedItemIds.push(event.itemId);

  if (worldHourOfDay !== undefined && PHYSICAL_FOOD_MEAL_HOURS.has(worldHourOfDay)) {
    const scheduled = scheduleResidentMeals(state, context);
    state = scheduled.state;
    missedMealResidentIds.push(...scheduled.missedMealResidentIds);
  }
  return { state, consumedItemIds, spoiledItemIds: spoiled.spoiledItemIds, missedMealResidentIds };
}
