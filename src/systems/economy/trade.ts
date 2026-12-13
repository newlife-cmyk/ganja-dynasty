import type { EconomyState } from '../../simulation/economy';
import { BASE_MATERIAL_PRICES, type Material, type VillageKey } from '../../simulation/villages';
import { addInventoryItem, inventoryCount, removeInventoryItem, type InventoryStack } from '../inventory/inventory';

export type TradeSide = 'buy' | 'sell';
export const MAX_TRANSACTION_RECEIPTS = 256;
export const MAX_CURRENCY = 999_999;

const BASE_PRICES: Record<Material, number> = BASE_MATERIAL_PRICES;

export interface TradeCommand {
  transactionId: string;
  village: VillageKey;
  good: Material;
  side: TradeSide;
}

export interface TradeState {
  economy: EconomyState;
  inventory: InventoryStack[];
  currency: number;
  transactionReceipts: string[];
}

export interface TradeResult extends TradeState {
  success: boolean;
  duplicate: boolean;
  message: string;
}

function unchanged(state: TradeState, message: string, success = false, duplicate = false): TradeResult {
  return { ...state, success, duplicate, message };
}

/**
 * Pure, all-or-nothing market transaction. The caller supplies an idempotency
 * key and persists the receipt list with the save. Replaying a receipt is a no-op.
 */
export function executeVillageTrade(state: TradeState, command: TradeCommand): TradeResult {
  const { village, good, side } = command;
  const transactionId = typeof command.transactionId === 'string' ? command.transactionId.trim() : '';
  if (transactionId.length < 8 || transactionId.length > 96) {
    return unchanged(state, 'Transaction refusée : identifiant de transaction invalide.');
  }
  if (!Object.hasOwn(BASE_PRICES, good) || (side !== 'buy' && side !== 'sell')) {
    return unchanged(state, 'Transaction refusée : marchandise ou opération inconnue.');
  }
  if (!Number.isSafeInteger(state.currency) || state.currency < 0 || state.currency > MAX_CURRENCY) {
    return unchanged(state, 'Transaction refusée : solde invalide.');
  }
  if (state.transactionReceipts.includes(transactionId)) {
    return unchanged(state, 'Cette transaction a déjà été enregistrée.', true, true);
  }

  const settlement = state.economy.community.settlements[village];
  if (!settlement) return unchanged(state, 'Transaction refusée : village inconnu.');
  if (!Number.isFinite(settlement.treasury) || settlement.treasury < 0) return unchanged(state, 'Transaction refusée : caisse du village invalide.');
  const warehouseStock = settlement.stock[good] ?? 0;
  const shelfStock = settlement.marketStock?.[good] ?? 0;
  if (!Number.isSafeInteger(warehouseStock) || warehouseStock < 0 || !Number.isSafeInteger(shelfStock) || shelfStock < 0) {
    return unchanged(state, 'Transaction refusée : stock du village ou de l’étal incohérent.');
  }
  const listedPrice = settlement.prices[good] ?? BASE_PRICES[good];
  if (!Number.isFinite(listedPrice) || listedPrice < 0) {
    return unchanged(state, 'Transaction refusée : prix local invalide.');
  }
  const price = Math.max(1, Math.floor(listedPrice));
  const label = good.replaceAll('_', ' ');

  let nextInventory: InventoryStack[];
  let nextCurrency = state.currency;
  let nextWarehouseStock = warehouseStock;
  let nextShelfStock = shelfStock;
  let nextTreasury = settlement.treasury;
  let message: string;

  if (side === 'buy') {
    if (shelfStock < 1) return unchanged(state, `L'étal de ${settlement.name} n'a plus de ${label} : le marchand doit réapprovisionner le comptoir.`);
    if (state.currency < price) return unchanged(state, `Il te manque ${price - state.currency} jeton(s) pour cet achat.`);
    nextInventory = addInventoryItem(state.inventory, good, 1);
    if (inventoryCount(nextInventory, good) !== inventoryCount(state.inventory, good) + 1) {
      return unchanged(state, 'Achat refusé : inventaire saturé ou objet invalide.');
    }
    nextCurrency -= price;
    nextShelfStock = shelfStock - 1;
    nextTreasury = Math.min(1_000_000_000, nextTreasury + price);
    message = `Achat : 1 ${label} à ${settlement.name} · -${price} jetons.`;
  } else {
    if (warehouseStock >= Number.MAX_SAFE_INTEGER) {
      return unchanged(state, 'Vente refusée : le stock local a atteint sa limite.');
    }
    if (inventoryCount(state.inventory, good) < 1) {
      return unchanged(state, `Tu ne possèdes pas de ${label} à vendre.`);
    }
    nextInventory = removeInventoryItem(state.inventory, good, 1);
    if (inventoryCount(nextInventory, good) !== inventoryCount(state.inventory, good) - 1) {
      return unchanged(state, 'Vente refusée : inventaire incohérent.');
    }
    const payout = Math.max(1, Math.floor(price * 0.7));
    if (nextTreasury < payout) return unchanged(state, `${settlement.name} ne dispose pas d'assez de liquidités pour racheter ce produit.`);
    if (state.currency + payout > MAX_CURRENCY) {
      return unchanged(state, 'Vente refusée : le portefeuille a atteint sa limite.');
    }
    nextCurrency += payout;
    nextWarehouseStock = warehouseStock + 1;
    nextTreasury -= payout;
    message = `Vente : 1 ${label} à ${settlement.name} · +${payout} jetons.`;
  }

  const nextSettlement = {
    ...settlement,
    treasury: nextTreasury,
    stock: { ...settlement.stock, [good]: nextWarehouseStock },
    marketStock: { ...(settlement.marketStock ?? {}), [good]: nextShelfStock },
  };
  const nextCommunity = {
    ...state.economy.community,
    settlements: { ...state.economy.community.settlements, [village]: nextSettlement },
  };
  const receipts = [...state.transactionReceipts, transactionId].slice(-MAX_TRANSACTION_RECEIPTS);
  return {
    success: true,
    duplicate: false,
    economy: { ...state.economy, community: nextCommunity },
    inventory: nextInventory,
    currency: nextCurrency,
    transactionReceipts: receipts,
    message,
  };
}

export function normalizeTransactionReceipts(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const unique = new Set<string>();
  for (const id of value) {
    if (typeof id === 'string') {
      const normalized = id.trim();
      if (normalized.length >= 8 && normalized.length <= 96) unique.add(normalized);
    }
  }
  return [...unique].slice(-MAX_TRANSACTION_RECEIPTS);
}
