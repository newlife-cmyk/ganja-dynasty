/**
 * Physical non-food household goods commerce.
 * Definitions are catalogue entries only; stock is never fabricated by migration.
 * Residents walk on logical ticks, buy real listings with the household wallet,
 * carry the same ItemEntity home and deposit it into the household's real chest.
 */
import { executeTransferItem, getReservedItemQuantity, type ContainerEntity, type PhysicalWorldState, type PhysicalHouseholdGoodsCategory, type PhysicalHouseholdGoodsTrip, type PhysicalWorldEvent, type WorldVector3 } from './physicalWorldCore';
import type { PhysicalWorldDomainContext } from './physicalWorldCommands';
import { buyPhysicalHempListing, ensurePhysicalHempCommerceInfrastructure, getPhysicalHempMarketListings } from './physicalHempCommerce';
import { getPhysicalHouseholdGoodsCategory } from './physicalHouseholdGoodsPricing';
import { findPedestrianPath } from './localPedestrianNavigation';

export const BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID = 'basse-rive-household-goods-market';
export const BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_OWNER_ID = 'market:basse-rive-household-goods';
export const BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID = 'basse-rive-household-goods-stock';
export const BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_POSITION: WorldVector3 = { x: 10.1, y: -0.08, z: -22.0 };
export const BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_INTERACTION: WorldVector3 = { x: 10.1, y: -0.08, z: -20.95 };
const WORLD_SURFACE_Y = -0.08;
const RETRY_TICKS = 8;
const WALK_METRES_PER_TICK = 80;
const CATEGORY_ORDER: readonly PhysicalHouseholdGoodsCategory[] = ['tools', 'clothing', 'materials', 'hemp-derived'];

function slug(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 72);
}
function residentActorId(residentId: string): string { return `resident:${residentId}`; }
export function physicalHouseholdGoodsStorageId(householdId: string): string { return `household-goods-storage:${slug(householdId)}`; }
export function physicalResidentGoodsBagId(residentId: string): string { return `resident-goods-bag:${slug(residentId)}`; }

interface GoodsCatalogDefinition {
  id: string; maxStack: number; unitMassKg: number; unitVolumeLitres: number; tags: readonly string[];
}

/** No ItemEntity is created here. These definitions only allow real producer lots to enter the market. */
export const PHYSICAL_HOUSEHOLD_GOODS_CATALOG: readonly GoodsCatalogDefinition[] = [
  { id: 'marteau_charpentier', maxStack: 1, unitMassKg: 1.4, unitVolumeLitres: 1.8, tags: ['tool', 'tool:carpentry', 'household-good'] },
  { id: 'hache_bois', maxStack: 1, unitMassKg: 1.8, unitVolumeLitres: 2.2, tags: ['tool', 'tool:woodcutting', 'household-good'] },
  { id: 'outil_jardin', maxStack: 1, unitMassKg: 1.1, unitVolumeLitres: 1.5, tags: ['tool', 'tool:garden', 'household-good'] },
  { id: 'seau_arrosage_compost', maxStack: 1, unitMassKg: 0.45, unitVolumeLitres: 1.2, tags: ['tool', 'tool:water-container', 'water-container', 'household-good'] },
  { id: 'vetement', maxStack: 1, unitMassKg: 0.7, unitVolumeLitres: 2.2, tags: ['clothing', 'apparel', 'household-good', 'textile'] },
  { id: 'vetement_occasion', maxStack: 1, unitMassKg: 0.65, unitVolumeLitres: 2.0, tags: ['clothing', 'apparel', 'second-hand', 'household-good', 'textile'] },
  { id: 'fibre', maxStack: 40, unitMassKg: 0.08, unitVolumeLitres: 0.35, tags: ['material', 'fiber', 'hemp', 'household-good'] },
  { id: 'fil', maxStack: 40, unitMassKg: 0.04, unitVolumeLitres: 0.12, tags: ['material', 'textile', 'hemp', 'household-good'] },
  { id: 'toile', maxStack: 12, unitMassKg: 0.45, unitVolumeLitres: 1.8, tags: ['material', 'textile', 'hemp', 'household-good'] },
  { id: 'corde', maxStack: 20, unitMassKg: 0.3, unitVolumeLitres: 0.7, tags: ['material', 'fiber', 'hemp', 'household-good'] },
  { id: 'bloc_chanvre', maxStack: 12, unitMassKg: 3.2, unitVolumeLitres: 4.0, tags: ['material', 'building-material', 'hemp', 'household-good'] },
  { id: 'isolant_chanvre', maxStack: 12, unitMassKg: 1.2, unitVolumeLitres: 6.0, tags: ['material', 'building-material', 'hemp', 'household-good'] },
  { id: 'panneau', maxStack: 8, unitMassKg: 2.6, unitVolumeLitres: 5.0, tags: ['material', 'building-material', 'hemp', 'household-good'] },
  { id: 'element_charpente', maxStack: 8, unitMassKg: 2.0, unitVolumeLitres: 3.0, tags: ['material', 'building-material', 'wood', 'household-good'] },
  { id: 'manche_outil', maxStack: 6, unitMassKg: 0.65, unitVolumeLitres: 1.1, tags: ['material', 'tool-component', 'wood', 'household-good'] },
  { id: 'huile_chanvre', maxStack: 8, unitMassKg: 0.55, unitVolumeLitres: 0.65, tags: ['hemp-derived', 'cosmetic', 'hemp', 'household-good'] },
  { id: 'savon', maxStack: 12, unitMassKg: 0.12, unitVolumeLitres: 0.16, tags: ['hemp-derived', 'cosmetic', 'hemp', 'household-good'] },
  { id: 'baume', maxStack: 8, unitMassKg: 0.18, unitVolumeLitres: 0.2, tags: ['hemp-derived', 'cosmetic', 'hemp', 'household-good'] },
];

const GOODS_BUY_PRICES: Readonly<Record<string, number>> = {
  marteau_charpentier: 420, hache_bois: 480, outil_jardin: 300, seau_arrosage_compost: 180, cle_mecanique: 340, vetement: 560, vetement_occasion: 270,
  fibre: 22, fil: 38, toile: 145, corde: 95, bloc_chanvre: 180, isolant_chanvre: 210,
  panneau: 260, element_charpente: 190, manche_outil: 75, huile_chanvre: 250, huile_chanvre_physique: 275, savon: 115, baume: 175,
  fibre_bast_longue_chanvre_physique: 92, etoupe_chanvre_physique: 48, chenevotte_teillage_chanvre_physique: 28, poussiere_teillage_chanvre_physique: 8,
  'fibre_bast_brisée_chanvre_physique': 54, fibre_bast_teillée_chanvre_physique: 75, etoupe_teillage_chanvre_physique: 32,
  fines_scutching_chanvre_physique: 5, fibre_bast_peignee_longue_chanvre_physique: 128, etoupe_peignage_chanvre_physique: 28,
  fines_peignage_chanvre_physique: 4,
  fil_fin_chanvre_physique: 190, fil_standard_chanvre_physique: 145, dechets_filature_chanvre_physique: 5,
  cordage_fin_chanvre_physique: 245, cordage_standard_chanvre_physique: 205, dechets_torsion_chanvre_physique: 6,
  fibre_courte_cardee_chanvre_physique: 44, fines_cardage_chanvre_physique: 3, pate_papier_chanvre_humide_physique: 18,
  feuille_papier_chanvre_a4_physique: 26, chutes_papier_chanvre_physiques: 2,
};
const GOODS_SELL_PRICES: Readonly<Record<string, number>> = {
  marteau_charpentier: 650, hache_bois: 720, outil_jardin: 460, seau_arrosage_compost: 260, cle_mecanique: 510, vetement: 850, vetement_occasion: 430,
  fibre: 36, fil: 62, toile: 225, corde: 150, bloc_chanvre: 280, isolant_chanvre: 330,
  panneau: 410, element_charpente: 300, manche_outil: 120, huile_chanvre: 390, huile_chanvre_physique: 420, savon: 180, baume: 270,
  fibre_bast_longue_chanvre_physique: 145, etoupe_chanvre_physique: 78, chenevotte_teillage_chanvre_physique: 46, poussiere_teillage_chanvre_physique: 14,
  'fibre_bast_brisée_chanvre_physique': 84, fibre_bast_teillée_chanvre_physique: 118, etoupe_teillage_chanvre_physique: 52,
  fines_scutching_chanvre_physique: 9, fibre_bast_peignee_longue_chanvre_physique: 205, etoupe_peignage_chanvre_physique: 46,
  fines_peignage_chanvre_physique: 7,
  fil_fin_chanvre_physique: 295, fil_standard_chanvre_physique: 225, dechets_filature_chanvre_physique: 9,
  cordage_fin_chanvre_physique: 380, cordage_standard_chanvre_physique: 315, dechets_torsion_chanvre_physique: 11,
  fibre_courte_cardee_chanvre_physique: 68, fines_cardage_chanvre_physique: 5, pate_papier_chanvre_humide_physique: 28,
  feuille_papier_chanvre_a4_physique: 42, chutes_papier_chanvre_physiques: 4,
};

/** Idempotent migration: creates an empty stall, catalog definitions and household containers only. */
export function ensurePhysicalHouseholdGoodsInfrastructure(source: PhysicalWorldState): PhysicalWorldState {
  let state = ensurePhysicalHempCommerceInfrastructure(source);
  if (!state.householdFood) return state;
  const definitions = { ...state.definitions };
  let changed = state !== source;
  for (const definition of PHYSICAL_HOUSEHOLD_GOODS_CATALOG) {
    if (!definitions[definition.id]) { definitions[definition.id] = definition; changed = true; }
  }
  const actors = { ...state.actors };
  const containers = { ...state.containers };
  const commerce = state.commerce!;
  const markets = { ...commerce.markets };
  const priorMarket = markets[BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID];
  if (!actors[BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_OWNER_ID]) {
    actors[BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_OWNER_ID] = {
      id: BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_OWNER_ID,
      position: { ...BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_POSITION }, interactionRangeMetres: 2.5,
    };
    changed = true;
  }
  if (!containers[BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID]) {
    containers[BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID] = {
      id: BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID, kind: 'market', itemIds: [],
      capacityMassKg: 1_200, capacityVolumeLitres: 1_600, maxSlots: 240, access: { policy: 'open' },
      position: { ...BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_POSITION },
      interactionPosition: { ...BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_INTERACTION }, version: 0,
    };
    changed = true;
  }
  if (!priorMarket) {
    const hempMarket = markets['basse-rive-hemp-market'];
    const treasuryAllocation = Math.min(50_000, hempMarket?.treasuryMinorUnits ?? 0);
    if (hempMarket && treasuryAllocation > 0) markets[hempMarket.id] = {
      ...hempMarket, treasuryMinorUnits: hempMarket.treasuryMinorUnits - treasuryAllocation, version: hempMarket.version + 1,
    };
    markets[BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID] = {
      id: BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID, ownerActorId: BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_OWNER_ID,
      stockContainerId: BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID,
      position: { ...BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_POSITION }, treasuryMinorUnits: treasuryAllocation,
      buyPricesMinorUnits: GOODS_BUY_PRICES, sellPricesMinorUnits: GOODS_SELL_PRICES,
      marketKind: 'household-goods', pricingPolicy: 'quality-seasonal', version: 0,
    };
    changed = true;
  } else if (priorMarket.marketKind !== 'household-goods' || priorMarket.pricingPolicy !== 'quality-seasonal') {
    markets[priorMarket.id] = { ...priorMarket, marketKind: 'household-goods', pricingPolicy: 'quality-seasonal', version: priorMarket.version + 1 };
    changed = true;
  }

  const householdHomes: Record<string, NonNullable<PhysicalWorldState['householdGoods']>['households'][string]> = {
    ...(state.householdGoods?.households ?? {}),
  };
  for (const household of Object.values(state.householdFood.households).sort((a, b) => a.id.localeCompare(b.id))) {
    const storageContainerId = householdHomes[household.id]?.storageContainerId ?? physicalHouseholdGoodsStorageId(household.id);
    const pantry = containers[household.pantryContainerId];
    const priorStorage = containers[storageContainerId];
    if (!priorStorage) {
      const position = pantry?.position ?? household.position;
      containers[storageContainerId] = {
        id: storageContainerId, kind: 'chest', itemIds: [], capacityMassKg: 180, capacityVolumeLitres: 260,
        maxSlots: 96, access: { policy: 'allowlist', actorIds: household.residentIds.map(residentActorId) },
        position: { x: position.x + 0.38, y: position.y, z: position.z },
        interactionPosition: { ...(pantry?.interactionPosition ?? household.position) }, version: 0,
      };
      changed = true;
    }
    for (const residentId of household.residentIds) {
      const actorId = residentActorId(residentId);
      const bagId = physicalResidentGoodsBagId(residentId);
      if (!containers[bagId]) {
        const actor = actors[actorId];
        const position = actor?.position ?? household.position;
        containers[bagId] = {
          id: bagId, kind: 'basket', itemIds: [], capacityMassKg: 24, capacityVolumeLitres: 32,
          maxSlots: 8, access: { policy: 'owner', ownerId: actorId },
          position: { ...position }, interactionPosition: { ...position }, version: 0,
        };
        changed = true;
      }
    }
    const priorHome = householdHomes[household.id];
    if (!priorHome) {
      householdHomes[household.id] = { householdId: household.id, storageContainerId, version: 0 };
      changed = true;
    } else if (priorHome.storageContainerId !== storageContainerId) {
      householdHomes[household.id] = { ...priorHome, storageContainerId, version: priorHome.version + 1 };
      changed = true;
    }
  }

  const existingHouseholdIds = Object.keys(householdHomes);
  for (const householdId of existingHouseholdIds) {
    if (!state.householdFood.households[householdId]) { delete householdHomes[householdId]; changed = true; }
  }
  if (!changed && state.householdGoods && Object.keys(state.householdGoods.households).length === Object.keys(householdHomes).length) return state;
  return {
    ...state, worldVersion: state.worldVersion + 1, definitions, actors, containers,
    commerce: { ...commerce, markets, walletsMinorUnits: { ...commerce.walletsMinorUnits } },
    householdGoods: { households: householdHomes },
  };
}

export interface PhysicalHouseholdGoodsShortage {
  householdId: string;
  category: PhysicalHouseholdGoodsCategory;
  targetQuantity: number;
  availableQuantity: number;
  missingQuantity: number;
}
export interface PhysicalHouseholdGoodsPlan { shortages: readonly PhysicalHouseholdGoodsShortage[]; }
export interface PhysicalHouseholdGoodsTickResult {
  state: PhysicalWorldState;
  startedTripIds: readonly string[];
  deliveredItemIds: readonly string[];
  shortages: readonly PhysicalHouseholdGoodsShortage[];
}

function targetForCategory(category: PhysicalHouseholdGoodsCategory, householdSize: number): number {
  if (category === 'tools') return Math.max(1, Math.ceil(householdSize / 3));
  if (category === 'clothing') return Math.max(1, householdSize);
  if (category === 'materials') return Math.max(1, Math.ceil(householdSize / 2));
  return Math.max(1, Math.ceil(householdSize / 3));
}
function categoryCount(state: PhysicalWorldState, containerId: string, category: PhysicalHouseholdGoodsCategory): number {
  const container = state.containers[containerId];
  if (!container) return 0;
  return container.itemIds.reduce((sum, itemId) => {
    const item = state.items[itemId];
    if (!item || item.location.kind !== 'container' || item.location.containerId !== containerId) return sum;
    return getPhysicalHouseholdGoodsCategory(state.definitions[item.definitionId]) === category ? sum + item.quantity : sum;
  }, 0);
}

export function buildPhysicalHouseholdGoodsPlan(state: PhysicalWorldState): PhysicalHouseholdGoodsPlan {
  const shortages: PhysicalHouseholdGoodsShortage[] = [];
  for (const household of Object.values(state.householdFood?.households ?? {}).sort((a, b) => a.id.localeCompare(b.id))) {
    const home = state.householdGoods?.households[household.id];
    if (!home || household.shoppingMode !== 'paid-market') continue;
    for (const category of CATEGORY_ORDER) {
      const targetQuantity = targetForCategory(category, household.residentIds.length);
      const availableQuantity = categoryCount(state, home.storageContainerId, category);
      const missingQuantity = Math.max(0, targetQuantity - availableQuantity);
      if (missingQuantity > 0) shortages.push({ householdId: household.id, category, targetQuantity, availableQuantity, missingQuantity });
    }
  }
  return { shortages };
}

function goodsPath(start: WorldVector3, end: WorldVector3): WorldVector3[] | null {
  if (![start.x, start.y, start.z, end.x, end.y, end.z].every(Number.isFinite)) return null;
  if (Math.hypot(start.x - end.x, start.z - end.z) < 0.045) return [{ ...start }];
  const route = findPedestrianPath([start.x, start.z], [end.x, end.z], { clearance: 0.34, cellSize: 0.5, maxCells: 24_000, searchMargin: 8 });
  if (!route || route.points.length < 1) return null;
  const points: WorldVector3[] = [{ ...start }];
  for (const [x, z] of route.points) {
    const point = { x, y: WORLD_SURFACE_Y, z };
    const previous = points[points.length - 1];
    if (Math.hypot(previous.x - point.x, previous.z - point.z) > 0.045) points.push(point);
  }
  const last = points[points.length - 1];
  if (Math.hypot(last.x - end.x, last.z - end.z) > 0.045) points.push({ ...end });
  else points[points.length - 1] = { ...end };
  return points;
}

function updateGoodsHome(
  source: PhysicalWorldState,
  householdId: string,
  update: (home: NonNullable<PhysicalWorldState['householdGoods']>['households'][string]) => NonNullable<PhysicalWorldState['householdGoods']>['households'][string],
): PhysicalWorldState {
  const goods = source.householdGoods;
  const home = goods?.households[householdId];
  if (!goods || !home) return source;
  const next = update(home);
  return { ...source, worldVersion: source.worldVersion + 1,
    householdGoods: { ...goods, households: { ...goods.households, [householdId]: next } } };
}

function appendGoodsEvent(
  source: PhysicalWorldState,
  type: 'HouseholdGoodsOrderStarted' | 'HouseholdGoodsOrderFailed' | 'HouseholdGoodsDelivered',
  commandId: string,
  actorId: string,
  householdId: string,
  entityIds: readonly string[],
  itemId?: string,
  quantity?: number,
): PhysicalWorldState {
  const eventId = `event:${commandId}`;
  if (source.events.some(event => event.eventId === eventId)) return source;
  const event: PhysicalWorldEvent = {
    schemaVersion: 1, eventId, commandId, sequence: source.events.length + 1, worldTick: source.worldTick,
    type, actorId, entityIds: [...entityIds, householdId], ...(itemId ? { itemId } : {}), ...(quantity ? { quantity } : {}),
  };
  return { ...source, worldVersion: source.worldVersion + 1, events: [...source.events, event] };
}

function moveGoodsResident(
  source: PhysicalWorldState,
  residentId: string,
  bagContainerId: string,
  path: readonly WorldVector3[],
  pathIndex: number,
): { state: PhysicalWorldState; pathIndex: number; arrived: boolean } {
  const actorId = residentActorId(residentId);
  const actor = source.actors[actorId];
  if (!actor || path.length < 1) return { state: source, pathIndex, arrived: false };
  let position = { ...actor.position };
  let heading = actor.heading ?? 0;
  let index = Math.max(0, Math.min(pathIndex, path.length));
  let remaining = WALK_METRES_PER_TICK;
  while (index < path.length && remaining > 0.001) {
    const target = path[index];
    const dx = target.x - position.x;
    const dz = target.z - position.z;
    const distance = Math.hypot(dx, dz);
    if (distance <= 0.045) { position = { ...target }; index += 1; continue; }
    heading = Math.atan2(dx, dz);
    if (distance <= remaining) { position = { ...target }; remaining -= distance; index += 1; }
    else { const ratio = remaining / distance; position = { x: position.x + dx * ratio, y: WORLD_SURFACE_Y, z: position.z + dz * ratio }; remaining = 0; }
  }
  const bag = source.containers[bagContainerId];
  return {
    state: { ...source, worldVersion: source.worldVersion + 1,
      actors: { ...source.actors, [actorId]: { ...actor, position, heading } },
      ...(bag ? { containers: { ...source.containers, [bag.id]: { ...bag, position: { ...position }, interactionPosition: { ...position }, version: bag.version + 1 } } } : {}),
    }, pathIndex: index, arrived: index >= path.length,
  };
}

function advanceExistingGoodsTrips(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
): { state: PhysicalWorldState; delivered: string[] } {
  let state = source;
  const delivered: string[] = [];
  const householdIds = Object.keys(state.householdGoods?.households ?? {}).sort();
  for (const householdId of householdIds) {
    let home = state.householdGoods?.households[householdId];
    let trip: PhysicalHouseholdGoodsTrip | undefined = home?.shoppingTrip;
    const household = state.householdFood?.households[householdId];
    if (!home || !trip || !household) continue;
    const actorId = residentActorId(trip.residentId);
    const actor = state.actors[actorId];
    const bag = state.containers[trip.bagContainerId];
    const storage = state.containers[trip.storageContainerId];
    const market = state.commerce?.markets[BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID];
    if (!actor || !bag || !storage || !market) {
      state = updateGoodsHome(state, householdId, current => ({ ...current, shoppingTrip: undefined, version: current.version + 1 }));
      continue;
    }
    if (trip.status === 'to-market') {
      const moved = moveGoodsResident(state, trip.residentId, trip.bagContainerId, trip.path, trip.pathIndex);
      state = moved.state;
      state = updateGoodsHome(state, householdId, current => ({ ...current,
        shoppingTrip: { ...trip!, pathIndex: moved.pathIndex }, version: current.version + 1 }));
      if (!moved.arrived) continue;
      home = state.householdGoods!.households[householdId];
      trip = home.shoppingTrip!;
      const transactionId = `household-goods-order:${householdId}:${trip.startedTick}:${trip.listingId}`;
      const bought = buyPhysicalHempListing(state, {
        transactionId, actorId, walletAccountId: household.walletAccountId, itemOwnerId: household.id,
        listingId: trip.listingId, quantity: trip.quantity, destinationContainerId: trip.bagContainerId,
        expectedWorldVersion: state.worldVersion,
      }, context);
      if (!bought.ok) {
        state = updateGoodsHome(state, householdId, current => ({ ...current, shoppingTrip: undefined,
          lastShoppingAttemptTick: state.worldTick, version: current.version + 1 }));
        state = appendGoodsEvent(state, 'HouseholdGoodsOrderFailed', `household-goods-failed:${householdId}:${trip.startedTick}`,
          actorId, householdId, [market.stockContainerId, trip.bagContainerId]);
        continue;
      }
      const itemId = bought.receipt.movedItemId ?? bought.state.commerce?.transactions[transactionId]?.itemId;
      if (!itemId) {
        state = updateGoodsHome(bought.state, householdId, current => ({ ...current, shoppingTrip: undefined, version: current.version + 1 }));
        continue;
      }
      state = bought.state;
      const transaction = state.commerce?.transactions[transactionId];
      state = updateGoodsHome(state, householdId, current => ({ ...current, shoppingTrip: {
        ...trip!, status: 'returning-home', itemId, path: trip!.returnPath, pathIndex: 1,
        totalPriceMinorUnits: transaction?.totalPriceMinorUnits ?? trip!.quantity * (state.commerce?.listings[trip!.listingId]?.unitPriceMinorUnits ?? 0),
      }, version: current.version + 1 }));
      continue;
    }

    const moved = moveGoodsResident(state, trip.residentId, trip.bagContainerId, trip.path, trip.pathIndex);
    state = moved.state;
    state = updateGoodsHome(state, householdId, current => ({ ...current,
      shoppingTrip: { ...trip!, pathIndex: moved.pathIndex }, version: current.version + 1 }));
    if (!moved.arrived) continue;
    home = state.householdGoods!.households[householdId];
    trip = home.shoppingTrip!;
    const item = trip.itemId ? state.items[trip.itemId] : undefined;
    if (!item || item.location.kind !== 'container' || item.location.containerId !== trip.bagContainerId) {
      state = updateGoodsHome(state, householdId, current => ({ ...current, shoppingTrip: undefined, version: current.version + 1 }));
      continue;
    }
    const delegatedContext: PhysicalWorldDomainContext = {
      ...context,
      canTransferOwnedItem: (candidateActor, candidateItem, sourceContainer) =>
        (candidateActor.id === actorId && candidateItem.ownerId === household.id && sourceContainer?.id === trip!.bagContainerId)
        || context.canTransferOwnedItem?.(candidateActor, candidateItem, sourceContainer) === true,
    };
    const snapshot = state;
    const transferState = updateGoodsHome(state, householdId, current => ({ ...current, shoppingTrip: undefined, version: current.version + 1 }));
    const transfer = executeTransferItem(transferState, {
      type: 'transfer-item', commandId: `household-goods-deliver:${householdId}:${trip.startedTick}:${item.id}`,
      actorId, itemId: item.id, quantity: item.quantity, destinationContainerId: trip.storageContainerId,
      expectedWorldVersion: transferState.worldVersion,
    }, delegatedContext);
    if (!transfer.ok) {
      state = updateGoodsHome(snapshot, householdId, current => ({ ...current, shoppingTrip: trip, version: current.version + 1 }));
      continue;
    }
    state = transfer.state;
    state = appendGoodsEvent(state, 'HouseholdGoodsDelivered', `household-goods-delivered:${householdId}:${trip.startedTick}:${item.id}`,
      actorId, householdId, [trip.bagContainerId, trip.storageContainerId, item.id], item.id, transfer.receipt.movedQuantity ?? item.quantity);
    delivered.push(item.id);
  }
  return { state, delivered };
}

function scheduleGoodsTrips(
  source: PhysicalWorldState,
  unavailableResidentIds: readonly string[] = [],
): { state: PhysicalWorldState; started: string[] } {
  let state = source;
  const started: string[] = [];
  const unavailable = new Set(unavailableResidentIds);
  const planned = new Map<string, number>();
  const households = Object.values(state.householdFood?.households ?? {})
    .filter(household => household.shoppingMode === 'paid-market' && !state.householdGoods?.households[household.id]?.shoppingTrip)
    .sort((a, b) => a.id.localeCompare(b.id));
  for (const initialHousehold of households) {
    const household = state.householdFood?.households[initialHousehold.id];
    const home = state.householdGoods?.households[initialHousehold.id];
    const storage = home ? state.containers[home.storageContainerId] : undefined;
    const market = state.commerce?.markets[BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID];
    const walletAccountId = household?.walletAccountId;
    const wallet = walletAccountId ? state.commerce?.walletsMinorUnits[walletAccountId] ?? 0 : 0;
    if (!household || !home || !storage?.position || !market || !walletAccountId) continue;
    if (state.worldTick - (home.lastShoppingAttemptTick ?? -RETRY_TICKS) < RETRY_TICKS) continue;
    const shortages = CATEGORY_ORDER.map(category => {
      const targetQuantity = targetForCategory(category, household.residentIds.length);
      const availableQuantity = categoryCount(state, storage.id, category);
      return { category, missingQuantity: Math.max(0, targetQuantity - availableQuantity) };
    }).filter(shortage => shortage.missingQuantity > 0);
    if (!shortages.length) continue;
    let selected: { listingId: string; category: PhysicalHouseholdGoodsCategory; quantity: number; itemMassKg: number; itemVolumeLitres: number } | null = null;
    for (const shortage of shortages) {
      const candidates = getPhysicalHempMarketListings(state, BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID)
        .map(listing => ({ listing, item: state.items[listing.itemId], category: listing.category
          ?? getPhysicalHouseholdGoodsCategory(state.definitions[state.items[listing.itemId]?.definitionId ?? '']) }))
        .filter(candidate => candidate.item && candidate.category === shortage.category
          && candidate.listing.quantity > 0 && getReservedItemQuantity(state, candidate.item.id) === 0
          && (!candidate.item.foodFreshness || candidate.item.foodFreshness.expiresAtTick > state.worldTick)
          && candidate.listing.unitPriceMinorUnits > 0)
        .sort((a, b) => a.listing.unitPriceMinorUnits - b.listing.unitPriceMinorUnits
          || (b.listing.qualityPercent ?? 0) - (a.listing.qualityPercent ?? 0) || a.listing.createdTick - b.listing.createdTick);
      const offer = candidates.find(candidate => candidate.item && wallet >= candidate.listing.unitPriceMinorUnits
        && candidate.listing.quantity - (planned.get(candidate.listing.id) ?? 0) > 0);
      if (!offer?.item) continue;
      const definition = state.definitions[offer.item.definitionId];
      const availableQuantity = Math.min(shortage.missingQuantity,
        offer.listing.quantity - (planned.get(offer.listing.id) ?? 0), Math.floor(wallet / offer.listing.unitPriceMinorUnits));
      if (availableQuantity < 1) continue;
      selected = { listingId: offer.listing.id, category: shortage.category, quantity: availableQuantity,
        itemMassKg: definition.unitMassKg, itemVolumeLitres: definition.unitVolumeLitres };
      break;
    }
    if (!selected) {
      state = updateGoodsHome(state, household.id, current => ({ ...current, lastShoppingAttemptTick: state.worldTick, version: current.version + 1 }));
      continue;
    }
    const shoppers = household.residentIds.map(residentId => {
      const actorId = residentActorId(residentId);
      const actor = state.actors[actorId];
      const bag = state.containers[physicalResidentGoodsBagId(residentId)];
      const need = state.householdFood!.residents[residentId];
      const foodTripBusy = Object.values(state.householdFood!.households).some(candidate => candidate.shoppingTrip?.residentId === residentId);
      const haulingBusy = Object.values(state.haulingJobs ?? {}).some(job => job.workerActorId === actorId && ['to-source', 'to-destination', 'blocked'].includes(job.phase));
      const otherGoodsTrip = Object.values(state.householdGoods?.households ?? {}).some(candidate => candidate.shoppingTrip?.residentId === residentId);
      return { residentId, actorId, actor, bag, need, busy: foodTripBusy || haulingBusy || otherGoodsTrip || !!need?.mealJourney };
    }).filter(candidate => candidate.actor && candidate.bag && candidate.need && candidate.bag.itemIds.length === 0
      && !candidate.busy && !unavailable.has(candidate.residentId))
      .sort((a, b) => (a.need?.hunger ?? 100) - (b.need?.hunger ?? 100) || a.residentId.localeCompare(b.residentId));
    const shopper = shoppers[0];
    if (!shopper?.actor || !shopper.bag) continue;
    const carryQuantity = Math.min(selected.quantity,
      Math.floor(shopper.bag.capacityMassKg / selected.itemMassKg),
      Math.floor(shopper.bag.capacityVolumeLitres / selected.itemVolumeLitres), shopper.bag.maxSlots);
    if (carryQuantity < 1) continue;
    const outbound = goodsPath(shopper.actor.position, BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_INTERACTION);
    const returnPath = goodsPath(BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_INTERACTION, storage.interactionPosition ?? storage.position!);
    if (!outbound || !returnPath) {
      state = updateGoodsHome(state, household.id, current => ({ ...current, lastShoppingAttemptTick: state.worldTick, version: current.version + 1 }));
      continue;
    }
    const trip: PhysicalHouseholdGoodsTrip = {
      status: 'to-market', residentId: shopper.residentId, listingId: selected.listingId, category: selected.category,
      bagContainerId: shopper.bag.id, storageContainerId: storage.id, quantity: carryQuantity,
      path: outbound, pathIndex: 1, returnPath, startedTick: state.worldTick,
    };
    state = updateGoodsHome(state, household.id, current => ({ ...current,
      shoppingTrip: trip, lastShoppingAttemptTick: state.worldTick, version: current.version + 1 }));
    state = appendGoodsEvent(state, 'HouseholdGoodsOrderStarted', `household-goods-start:${household.id}:${state.worldTick}:${selected.listingId}`,
      shopper.actorId, household.id, [storage.id, market.id, shopper.bag.id]);
    planned.set(selected.listingId, (planned.get(selected.listingId) ?? 0) + carryQuantity);
    started.push(`${household.id}:${selected.category}:${selected.listingId}`);
  }
  return { state, started };
}

export function advancePhysicalHouseholdGoods(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
  unavailableResidentIds: readonly string[] = [],
): PhysicalHouseholdGoodsTickResult {
  if (!source.householdGoods || !source.householdFood) return { state: source, startedTripIds: [], deliveredItemIds: [], shortages: [] };
  const advanced = advanceExistingGoodsTrips(source, context);
  const scheduled = scheduleGoodsTrips(advanced.state, unavailableResidentIds);
  return {
    state: scheduled.state, startedTripIds: scheduled.started, deliveredItemIds: advanced.delivered,
    shortages: buildPhysicalHouseholdGoodsPlan(scheduled.state).shortages,
  };
}
