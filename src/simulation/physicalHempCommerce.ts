/**
 * Authoritative physical hemp marketplace.
 * Items remain ItemEntity records; sales move them through the real market
 * container and integer-minor-unit purses. This module is deliberately UI-free.
 */
import { executeTransferItem, type TransferValidationContext } from './physicalWorldCore';
import type {
  CommandReceipt, ContainerEntity, PhysicalHempCommerceState, PhysicalHempMarketEntity,
  PhysicalHempMarketListing, PhysicalWorldEvent, PhysicalWorldFailure, PhysicalWorldState,
  TransferItemResult, WorldVector3, PhysicalHouseholdGoodsCategory,
} from './physicalWorldCore';
import {
  HEMP_SEED_BUTTER_ID, HEMP_SEED_CAKE_ID, HEMP_SEED_HEARTS_ID, HEMP_SEED_HULL_FLOUR_ID,
  HEMP_SEED_HULLS_ID, HEMP_SEED_OIL_ID, HEMP_SEED_PROCESSING_FINES_ID, HEMP_SEED_PROTEIN_FLOUR_ID,
  HEMP_SEED_GALETTE_ID,
} from './physicalHempIndustry';
import { getPhysicalHouseholdGoodsCategory, quotePhysicalHouseholdGoods } from './physicalHouseholdGoodsPricing';
import { HEMP_LIME_BINDER_ID, HEMP_LIME_CURED_BLOCK_ID } from './physicalHempConstruction';

export const BASSE_RIVE_HEMP_MARKET_ID = 'basse-rive-hemp-market';
export const BASSE_RIVE_HEMP_MARKET_OWNER_ID = 'market:basse-rive-cooperative';
export const BASSE_RIVE_HEMP_MARKET_CONTAINER_ID = 'basse-rive-hemp-market-stock';
export const BASSE_RIVE_HEMP_MARKET_POSITION: WorldVector3 = { x: 7.2, y: -0.08, z: -22.0 };
export const BASSE_RIVE_HEMP_MARKET_INTERACTION: WorldVector3 = { x: 7.2, y: -0.08, z: -20.95 };
export const PHYSICAL_HEMP_CURRENCY_MINOR_PER_TOKEN = 100;
export const PHYSICAL_HEMP_MAX_POCKET_BALANCE_MINOR_UNITS = 99_999_900;

const buyPrices: Readonly<Record<string, number>> = {
  [HEMP_SEED_HEARTS_ID]: 190,
  [HEMP_SEED_HULLS_ID]: 28,
  [HEMP_SEED_OIL_ID]: 340,
  [HEMP_SEED_CAKE_ID]: 92,
  [HEMP_SEED_BUTTER_ID]: 295,
  [HEMP_SEED_PROTEIN_FLOUR_ID]: 165,
  [HEMP_SEED_HULL_FLOUR_ID]: 85,
  [HEMP_SEED_PROCESSING_FINES_ID]: 8,
  [HEMP_SEED_GALETTE_ID]: 95,
  [HEMP_LIME_BINDER_ID]: 620,
  [HEMP_LIME_CURED_BLOCK_ID]: 410,
};
const sellPrices: Readonly<Record<string, number>> = {
  [HEMP_SEED_HEARTS_ID]: 250,
  [HEMP_SEED_HULLS_ID]: 42,
  [HEMP_SEED_OIL_ID]: 455,
  [HEMP_SEED_CAKE_ID]: 125,
  [HEMP_SEED_BUTTER_ID]: 395,
  [HEMP_SEED_PROTEIN_FLOUR_ID]: 225,
  [HEMP_SEED_HULL_FLOUR_ID]: 118,
  [HEMP_SEED_PROCESSING_FINES_ID]: 15,
  [HEMP_SEED_GALETTE_ID]: 145,
  [HEMP_LIME_BINDER_ID]: 760,
  [HEMP_LIME_CURED_BLOCK_ID]: 560,
};

function validId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 160;
}
function stableHash(value: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return hash.toString(16).padStart(16, '0');
}
function fail(state: PhysicalWorldState, commandId: string, code: PhysicalWorldFailure['code'], message: string): TransferItemResult {
  return { ok: false, state, error: { commandId, success: false, code, message } };
}
function addEvent(
  transferred: TransferItemResult & { ok: true },
  commandId: string,
  actorId: string,
  eventType: 'MarketItemListed' | 'MarketItemPurchased',
  itemId: string,
  market: PhysicalHempMarketEntity,
  amountMinorUnits?: number,
  walletAccountId?: string,
  itemOwnerId?: string,
): PhysicalWorldState {
  const priorReceipt = transferred.state.receipts[commandId];
  const event: PhysicalWorldEvent = {
    schemaVersion: 1,
    eventId: `event:${commandId}:market`,
    commandId,
    sequence: transferred.state.events.length + 1,
    worldTick: transferred.state.worldTick,
    type: eventType,
    actorId,
    itemId,
    quantity: transferred.receipt.movedQuantity ?? 0,
    entityIds: [itemId, market.id, market.stockContainerId, ...(walletAccountId ? [walletAccountId] : []), ...(itemOwnerId ? [itemOwnerId] : [])],
    ...(amountMinorUnits !== undefined ? { amountMinorUnits } : {}),
  };
  const receipt: CommandReceipt = {
    ...priorReceipt,
    eventIds: [...priorReceipt.eventIds, event.eventId],
    resultingWorldVersion: transferred.state.worldVersion + 1,
    affectedEntityIds: [...new Set([...(priorReceipt.affectedEntityIds ?? []), itemId, market.id, market.stockContainerId])],
  };
  return {
    ...transferred.state,
    worldVersion: transferred.state.worldVersion + 1,
    receipts: { ...transferred.state.receipts, [commandId]: receipt },
    events: [...transferred.state.events, event],
  };
}

function replayTransaction(state: PhysicalWorldState, transactionId: string, command: object): TransferItemResult | null {
  const transaction = state.commerce?.transactions[transactionId];
  if (!transaction) return null;
  if (transaction.commandFingerprint !== JSON.stringify(command)) {
    return fail(state, transaction.commandId, 'COMMAND_ID_REUSED', 'Cette référence de transaction a déjà été utilisée avec une autre commande commerciale.');
  }
  const receipt = state.receipts[transaction.commandId];
  if (!receipt) return fail(state, transaction.commandId, 'WORLD_INVARIANT_FAILED', 'Transaction commerciale sans reçu autoritaire.');
  return { ok: true, state, receipt: { ...receipt, replayed: true } };
}

function withCommerce(state: PhysicalWorldState, commerce: PhysicalHempCommerceState): PhysicalWorldState {
  return { ...state, commerce };
}

/** Additive, idempotent market migration. It creates an empty stall, never merchandise. */
export function ensurePhysicalHempCommerceInfrastructure(
  source: PhysicalWorldState,
  startingBudBalanceMinorUnits = 800,
): PhysicalWorldState {
  const validStartingBalance = Number.isSafeInteger(startingBudBalanceMinorUnits) && startingBudBalanceMinorUnits >= 0
    ? Math.min(PHYSICAL_HEMP_MAX_POCKET_BALANCE_MINOR_UNITS, startingBudBalanceMinorUnits) : 800;
  const prior = source.commerce;
  const alreadyReady = !!prior?.markets?.[BASSE_RIVE_HEMP_MARKET_ID]
    && !!source.containers[BASSE_RIVE_HEMP_MARKET_CONTAINER_ID]
    && !!source.actors[BASSE_RIVE_HEMP_MARKET_OWNER_ID]
    && Number.isSafeInteger(prior.walletsMinorUnits.bud);
  if (alreadyReady) return source;

  const marketContainer: ContainerEntity = source.containers[BASSE_RIVE_HEMP_MARKET_CONTAINER_ID] ?? {
    id: BASSE_RIVE_HEMP_MARKET_CONTAINER_ID,
    kind: 'market',
    itemIds: [],
    capacityMassKg: 220,
    capacityVolumeLitres: 260,
    maxSlots: 96,
    access: { policy: 'open' },
    position: { ...BASSE_RIVE_HEMP_MARKET_POSITION },
    interactionPosition: { ...BASSE_RIVE_HEMP_MARKET_INTERACTION },
    version: 0,
  };
  const ownerActor = source.actors[BASSE_RIVE_HEMP_MARKET_OWNER_ID]
    ?? { id: BASSE_RIVE_HEMP_MARKET_OWNER_ID, position: { ...BASSE_RIVE_HEMP_MARKET_POSITION }, interactionRangeMetres: 2.5 };
  const market: PhysicalHempMarketEntity = prior?.markets?.[BASSE_RIVE_HEMP_MARKET_ID] ?? {
    id: BASSE_RIVE_HEMP_MARKET_ID,
    ownerActorId: BASSE_RIVE_HEMP_MARKET_OWNER_ID,
    stockContainerId: BASSE_RIVE_HEMP_MARKET_CONTAINER_ID,
    position: { ...BASSE_RIVE_HEMP_MARKET_POSITION },
    treasuryMinorUnits: 250_000,
    buyPricesMinorUnits: buyPrices,
    sellPricesMinorUnits: sellPrices,
    version: 0,
  };
  return {
    ...source,
    worldVersion: source.worldVersion + 1,
    actors: { ...source.actors, [ownerActor.id]: ownerActor },
    containers: { ...source.containers, [marketContainer.id]: marketContainer },
    commerce: {
      walletsMinorUnits: { ...(prior?.walletsMinorUnits ?? {}), bud: prior?.walletsMinorUnits?.bud ?? validStartingBalance },
      markets: { ...(prior?.markets ?? {}), [market.id]: market },
      listings: prior?.listings ?? {},
      transactions: prior?.transactions ?? {},
    },
  };
}

export interface SellPhysicalHempItemCommand {
  transactionId: string;
  actorId: string;
  itemId: string;
  quantity: number;
  sourceContainerId: string;
  marketId: string;
  expectedWorldVersion: number;
  /** One-based in-game day for explicit seasonal pricing; omitted legacy commands stay fixed-price. */
  dayOfYear?: number;
}

/** Producer sells a real stack to the cooperative; the market pays and lists the exact moved lot. */
export function sellPhysicalHempItem(
  source: PhysicalWorldState,
  command: SellPhysicalHempItemCommand,
  context: TransferValidationContext,
): TransferItemResult {
  if (!validId(command.transactionId) || !validId(command.actorId) || !validId(command.itemId)
      || !validId(command.sourceContainerId) || !validId(command.marketId)
      || !Number.isSafeInteger(command.quantity) || command.quantity < 1) {
    return fail(source, `hemp-market:${command.transactionId}:sell`, 'INVALID_COMMAND', 'Commande de vente physique invalide ou périmée.');
  }
  const commandId = `hemp-market:${command.transactionId}:sell`;
  const replay = replayTransaction(source, command.transactionId, command);
  if (replay) return replay;
  if (command.expectedWorldVersion !== source.worldVersion) return fail(source, commandId, 'STALE_WORLD_VERSION', 'Le monde a changé ; la vente doit être recalculée.');
  const commerce = source.commerce;
  const market = commerce?.markets[command.marketId];
  const actor = source.actors[command.actorId];
  const item = source.items[command.itemId];
  if (!commerce || !market) return fail(source, commandId, 'MARKET_NOT_FOUND', 'Comptoir physique introuvable.');
  if (!actor || !item || item.location.kind !== 'container' || item.location.containerId !== command.sourceContainerId) {
    return fail(source, commandId, 'ITEM_NOT_FOUND', 'Le produit n’est pas présent dans le conteneur source.');
  }
  const baseBuyPrice = market.buyPricesMinorUnits[item.definitionId];
  if (!Number.isSafeInteger(baseBuyPrice) || baseBuyPrice < 1) return fail(source, commandId, 'MARKET_OUT_OF_STOCK', 'Le comptoir ne rachète pas cette catégorie de produit.');
  const dayOfYear = command.dayOfYear ?? Math.floor(source.worldTick / 24) + 1;
  const qualityQuote = market.pricingPolicy === 'quality-seasonal'
    ? quotePhysicalHouseholdGoods(item, source.definitions[item.definitionId], baseBuyPrice, dayOfYear) : null;
  if (market.pricingPolicy === 'quality-seasonal' && !qualityQuote) return fail(source, commandId, 'MARKET_OUT_OF_STOCK', 'Ce comptoir n’accepte pas cette catégorie de biens.');
  const unitPrice = qualityQuote?.unitPriceMinorUnits ?? baseBuyPrice;
  if (command.quantity > item.quantity) return fail(source, commandId, 'INVALID_QUANTITY', 'La quantité à vendre dépasse le lot physique.');
  const available = item.quantity - Object.values(source.reservations ?? {}).filter(reservation => reservation.itemId === item.id)
    .reduce((sum, reservation) => sum + reservation.quantity, 0);
  if (command.quantity > available) return fail(source, commandId, 'ITEM_RESERVED', 'Une partie de ce lot est réservée à une autre tâche.');
  const total = unitPrice * command.quantity;
  const wallet = commerce.walletsMinorUnits[command.actorId] ?? 0;
  if (!Number.isSafeInteger(total) || total < 1) return fail(source, commandId, 'INVALID_COMMAND', 'Montant de vente invalide.');
  if (market.treasuryMinorUnits < total) return fail(source, commandId, 'MARKET_TREASURY_INSUFFICIENT', 'La caisse du comptoir ne peut pas financer ce rachat.');
  if (!Number.isSafeInteger(wallet + total) || wallet + total > PHYSICAL_HEMP_MAX_POCKET_BALANCE_MINOR_UNITS) {
    return fail(source, commandId, 'WALLET_LIMIT_REACHED', 'Ta bourse est pleine ; utilise ou dépose des jetons avant une nouvelle vente.');
  }

  const moved = executeTransferItem(source, {
    type: 'transfer-item', commandId, actorId: actor.id, itemId: item.id, quantity: command.quantity,
    destinationContainerId: market.stockContainerId, expectedWorldVersion: source.worldVersion,
  }, context);
  if (!moved.ok) return moved;
  const movedItemId = moved.receipt.movedItemId ?? item.id;
  const movedItem = moved.state.items[movedItemId];
  if (!movedItem) return fail(source, commandId, 'WORLD_INVARIANT_FAILED', 'Le lot transféré n’existe pas dans le stock du marché.');
  const listingId = `hemp-listing:${stableHash(`${market.id}|${command.transactionId}|${movedItemId}`)}`;
  const baseListingPrice = market.sellPricesMinorUnits[item.definitionId] ?? Math.max(1, unitPrice);
  const listingQuote = market.pricingPolicy === 'quality-seasonal'
    ? quotePhysicalHouseholdGoods(item, source.definitions[item.definitionId], baseListingPrice, dayOfYear) : null;
  const listing: PhysicalHempMarketListing = {
    id: listingId, marketId: market.id, itemId: movedItemId, sellerActorId: market.ownerActorId,
    quantity: command.quantity, unitPriceMinorUnits: listingQuote?.unitPriceMinorUnits ?? baseListingPrice,
    ...(listingQuote ? { category: listingQuote.category, baseUnitPriceMinorUnits: listingQuote.baseUnitPriceMinorUnits,
      qualityPercent: listingQuote.qualityPercent, season: listingQuote.season,
      qualityModifierBasisPoints: listingQuote.qualityModifierBasisPoints, seasonModifierBasisPoints: listingQuote.seasonModifierBasisPoints } : {}),
    createdTick: source.worldTick, version: 0,
  };
  const marketAfter: PhysicalHempMarketEntity = { ...market, treasuryMinorUnits: market.treasuryMinorUnits - total, version: market.version + 1 };
  const next = addEvent(moved, commandId, command.actorId, 'MarketItemListed', movedItemId, marketAfter);
  const finalState = withCommerce({
    ...next,
    items: { ...next.items, [movedItemId]: { ...movedItem, ownerId: market.ownerActorId, provenance: [...new Set([...movedItem.provenance, `market:${market.id}`, `seller:${command.actorId}`])], version: movedItem.version + 1 } },
  }, {
    ...commerce,
    walletsMinorUnits: { ...commerce.walletsMinorUnits, [command.actorId]: wallet + total },
    markets: { ...commerce.markets, [market.id]: marketAfter },
    listings: { ...commerce.listings, [listing.id]: listing },
    transactions: { ...commerce.transactions, [command.transactionId]: {
      transactionId: command.transactionId, kind: 'producer-sale', marketId: market.id, listingId: listing.id, actorId: command.actorId,
      itemId: movedItemId, quantity: command.quantity, totalPriceMinorUnits: total, worldTick: source.worldTick, commandId,
      ...(qualityQuote ? { category: qualityQuote.category, unitPriceMinorUnits: unitPrice, baseUnitPriceMinorUnits: baseBuyPrice,
        qualityPercent: qualityQuote.qualityPercent, qualityModifierBasisPoints: qualityQuote.qualityModifierBasisPoints,
        seasonModifierBasisPoints: qualityQuote.seasonModifierBasisPoints, season: qualityQuote.season } : {}),
      commandFingerprint: JSON.stringify(command),
    } },
  });
  return { ok: true, state: finalState, receipt: { ...finalState.receipts[commandId] } };
}

export interface BuyPhysicalHempListingCommand {
  transactionId: string;
  actorId: string;
  listingId: string;
  quantity: number;
  destinationContainerId: string;
  expectedWorldVersion: number;
  /** Optional shared household wallet debited while actorId remains the physical shopper at the stall. */
  walletAccountId?: string;
  /** Optional legal owner for a shared household purchase; defaults to the shopper. */
  itemOwnerId?: string;
}

/** Customer buys a listed lot. Transfer, purse debit and market credit are one deterministic transaction. */
export function buyPhysicalHempListing(
  source: PhysicalWorldState,
  command: BuyPhysicalHempListingCommand,
  context: TransferValidationContext,
): TransferItemResult {
  if (!validId(command.transactionId) || !validId(command.actorId) || !validId(command.listingId)
      || !validId(command.destinationContainerId) || !Number.isSafeInteger(command.quantity) || command.quantity < 1) {
    return fail(source, `hemp-market:${command.transactionId}:buy`, 'INVALID_COMMAND', 'Commande d’achat physique invalide ou périmée.');
  }
  const commandId = `hemp-market:${command.transactionId}:buy`;
  const replay = replayTransaction(source, command.transactionId, command);
  if (replay) return replay;
  if (command.expectedWorldVersion !== source.worldVersion) return fail(source, commandId, 'STALE_WORLD_VERSION', 'Le monde a changé ; l’achat doit être recalculé.');
  const commerce = source.commerce;
  const listing = commerce?.listings[command.listingId];
  const market = listing ? commerce?.markets[listing.marketId] : undefined;
  const item = listing ? source.items[listing.itemId] : undefined;
  const walletAccountId = command.walletAccountId ?? command.actorId;
  const wallet = commerce?.walletsMinorUnits[walletAccountId] ?? 0;
  if (!commerce || !listing || !market || !item) return fail(source, commandId, 'MARKET_LISTING_NOT_FOUND', 'Cette annonce n’est plus disponible.');
  const householdOwner = command.itemOwnerId ? source.householdFood?.households[command.itemOwnerId] : undefined;
  const shopperResidentId = command.actorId.startsWith('resident:') ? command.actorId.slice('resident:'.length) : undefined;
  const shopperBelongsToOwner = !!householdOwner && !!shopperResidentId && householdOwner.residentIds.includes(shopperResidentId);
  const sharedHouseholdAccountAllowed = shopperBelongsToOwner && walletAccountId === householdOwner?.walletAccountId;
  if (!source.actors[command.actorId] || !source.actors[walletAccountId]
      || (command.itemOwnerId !== undefined && (!validId(command.itemOwnerId) || !shopperBelongsToOwner))
      || (walletAccountId !== command.actorId && !sharedHouseholdAccountAllowed)) {
    return fail(source, commandId, 'NO_ACCESS', 'Acheteur physique, compte partagé ou foyer propriétaire invalide.');
  }
  if (command.quantity > listing.quantity || command.quantity > item.quantity) return fail(source, commandId, 'MARKET_OUT_OF_STOCK', 'Le comptoir ne possède plus cette quantité.');
  if (listing.sellerActorId === command.actorId) return fail(source, commandId, 'NO_ACCESS', 'Tu ne peux pas acheter ta propre annonce.');
  const total = listing.unitPriceMinorUnits * command.quantity;
  if (!Number.isSafeInteger(total) || total < 1) return fail(source, commandId, 'INVALID_COMMAND', 'Prix de vente invalide.');
  if (wallet < total) return fail(source, commandId, 'INSUFFICIENT_FUNDS', 'Tu n’as pas assez de jetons pour cet achat.');
  if (!Number.isSafeInteger(market.treasuryMinorUnits + total)) return fail(source, commandId, 'INVALID_COMMAND', 'La caisse du marché a atteint sa limite comptable.');

  const marketContext: TransferValidationContext = {
    ...context,
    canTransferOwnedItem: (actor, candidate, container) => container?.id === market.stockContainerId
      || context.canTransferOwnedItem?.(actor, candidate, container) === true,
  };
  const moved = executeTransferItem(source, {
    type: 'transfer-item', commandId, actorId: command.actorId, itemId: item.id, quantity: command.quantity,
    destinationContainerId: command.destinationContainerId, expectedWorldVersion: source.worldVersion,
  }, marketContext);
  if (!moved.ok) return moved;
  const movedItemId = moved.receipt.movedItemId ?? item.id;
  const movedItem = moved.state.items[movedItemId];
  if (!movedItem) return fail(source, commandId, 'WORLD_INVARIANT_FAILED', 'Le lot acheté n’existe pas dans le conteneur client.');
  const remaining = listing.quantity - command.quantity;
  const listings = { ...commerce.listings };
  if (remaining === 0) delete listings[listing.id];
  else listings[listing.id] = { ...listing, quantity: remaining, version: listing.version + 1 };
  const marketAfter: PhysicalHempMarketEntity = { ...market, treasuryMinorUnits: market.treasuryMinorUnits + total, version: market.version + 1 };
  const next = addEvent(moved, commandId, command.actorId, 'MarketItemPurchased', movedItemId, marketAfter, total, walletAccountId, command.itemOwnerId);
  const finalState = withCommerce({
    ...next,
    items: { ...next.items, [movedItemId]: { ...movedItem, ownerId: command.itemOwnerId ?? command.actorId, provenance: [...new Set([...movedItem.provenance, `purchased:${market.id}`, ...(command.walletAccountId ? [`wallet:${walletAccountId}`] : [])])], version: movedItem.version + 1 } },
  }, {
    ...commerce,
    walletsMinorUnits: { ...commerce.walletsMinorUnits, [walletAccountId]: wallet - total },
    markets: { ...commerce.markets, [market.id]: marketAfter },
    listings,
    transactions: { ...commerce.transactions, [command.transactionId]: {
      transactionId: command.transactionId, kind: 'market-purchase', marketId: market.id, actorId: command.actorId,
      ...(command.walletAccountId ? { walletAccountId } : {}),
      ...(listing.category ? { listingId: listing.id, category: listing.category, unitPriceMinorUnits: listing.unitPriceMinorUnits,
        baseUnitPriceMinorUnits: listing.baseUnitPriceMinorUnits, qualityPercent: listing.qualityPercent,
        qualityModifierBasisPoints: listing.qualityModifierBasisPoints, seasonModifierBasisPoints: listing.seasonModifierBasisPoints, season: listing.season } : {}),
      itemId: movedItemId, quantity: command.quantity, totalPriceMinorUnits: total, worldTick: source.worldTick, commandId,
      commandFingerprint: JSON.stringify(command),
    } },
  });
  return { ok: true, state: finalState, receipt: { ...finalState.receipts[commandId] } };
}

export function getPhysicalHempMarketListings(state: PhysicalWorldState, marketId = BASSE_RIVE_HEMP_MARKET_ID): PhysicalHempMarketListing[] {
  const market = state.commerce?.markets[marketId];
  if (!market) return [];
  return Object.values(state.commerce?.listings ?? {}).filter(listing => {
    const item = state.items[listing.itemId];
    return listing.marketId === marketId && item?.location.kind === 'container'
      && item.location.containerId === market.stockContainerId;
  }).sort((a, b) => a.createdTick - b.createdTick || a.id.localeCompare(b.id));
}

export function getPhysicalHempMarketBalance(state: PhysicalWorldState, actorId = 'bud'): number {
  return state.commerce?.walletsMinorUnits[actorId] ?? 0;
}
