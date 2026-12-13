import { describe, expect, it } from 'vitest';
import { initialEconomy } from '../simulation/economy';
import { executeVillageTrade, type TradeState } from '../systems/economy/trade';

const initial = (): TradeState => {
  const economy = initialEconomy();
  economy.community.settlements.basse_rive.marketStock!.pain = 2;
  return {
  economy,
  inventory: [],
  currency: 8,
  transactionReceipts: [],
  };
};

describe('transactions du comptoir villageois', () => {
  it('achète une unité sur l’étal sans débiter la réserve centrale', () => {
    const state = initial();
    const beforeStock = state.economy.community.settlements.basse_rive.stock.pain;
    const beforeTreasury = state.economy.community.settlements.basse_rive.treasury;
    const totalBefore = state.currency + beforeTreasury;
    const result = executeVillageTrade(state, {
      transactionId: 'purchase-bread-0001', village: 'basse_rive', good: 'pain', side: 'buy',
    });
    expect(result.success).toBe(true);
    expect(result.currency).toBe(4);
    expect(result.inventory).toEqual([{ id: 'pain', count: 1 }]);
    expect(result.economy.community.settlements.basse_rive.stock.pain).toBe(beforeStock);
    expect(result.economy.community.settlements.basse_rive.marketStock?.pain).toBe(1);
    expect(result.economy.community.settlements.basse_rive.treasury).toBe(beforeTreasury + 4);
    expect(result.currency + result.economy.community.settlements.basse_rive.treasury).toBe(totalBefore);
    expect(result.transactionReceipts).toContain('purchase-bread-0001');
    expect(state.currency).toBe(8);
    expect(state.inventory).toEqual([]);
  });

  it('rejouer le même identifiant ne duplique pas un achat', () => {
    const state = initial();
    const command = { transactionId: 'purchase-bread-0002', village: 'basse_rive' as const, good: 'pain' as const, side: 'buy' as const };
    const first = executeVillageTrade(state, command);
    const replay = executeVillageTrade({
      economy: first.economy,
      inventory: first.inventory,
      currency: first.currency,
      transactionReceipts: first.transactionReceipts,
    }, command);
    expect(replay.success).toBe(true);
    expect(replay.duplicate).toBe(true);
    expect(replay.currency).toBe(first.currency);
    expect(replay.inventory).toEqual(first.inventory);
    expect(replay.economy.community.settlements.basse_rive.stock.pain)
      .toBe(first.economy.community.settlements.basse_rive.stock.pain);
    expect(replay.economy.community.settlements.basse_rive.marketStock?.pain)
      .toBe(first.economy.community.settlements.basse_rive.marketStock?.pain);
  });

  it('refuse un achat impossible sans modifier aucun flux', () => {
    const state = initial();
    const result = executeVillageTrade({ ...state, currency: 0 }, {
      transactionId: 'purchase-bread-0003', village: 'basse_rive', good: 'pain', side: 'buy',
    });
    expect(result.success).toBe(false);
    expect(result.currency).toBe(0);
    expect(result.inventory).toEqual([]);
    expect(result.economy.community.settlements.basse_rive.stock.pain)
      .toBe(state.economy.community.settlements.basse_rive.stock.pain);
    expect(result.economy.community.settlements.basse_rive.marketStock?.pain)
      .toBe(state.economy.community.settlements.basse_rive.marketStock?.pain);
    expect(result.transactionReceipts).toEqual([]);
  });

  it('refuse un achat si la réserve contient la marchandise mais que le marchand ne l’a pas mise en rayon', () => {
    const state = initial();
    state.economy.community.settlements.basse_rive.marketStock!.pain = 0;
    const result = executeVillageTrade(state, {
      transactionId: 'purchase-bread-off-shelf-01', village: 'basse_rive', good: 'pain', side: 'buy',
    });
    expect(result.success).toBe(false);
    expect(result.economy.community.settlements.basse_rive.stock.pain).toBe(state.economy.community.settlements.basse_rive.stock.pain);
    expect(result.transactionReceipts).toEqual([]);
  });

  it('vend une unité et crédite le prix de revente prévu', () => {
    const state = { ...initial(), inventory: [{ id: 'pain', count: 1 }] };
    const beforeTreasury = state.economy.community.settlements.basse_rive.treasury;
    const totalBefore = state.currency + beforeTreasury;
    const result = executeVillageTrade(state, {
      transactionId: 'sell-bread-0001', village: 'basse_rive', good: 'pain', side: 'sell',
    });
    expect(result.success).toBe(true);
    expect(result.currency).toBe(10);
    expect(result.inventory).toEqual([]);
    expect(result.economy.community.settlements.basse_rive.stock.pain)
      .toBe(state.economy.community.settlements.basse_rive.stock.pain + 1);
    expect(result.economy.community.settlements.basse_rive.marketStock?.pain)
      .toBe(state.economy.community.settlements.basse_rive.marketStock?.pain);
    expect(result.economy.community.settlements.basse_rive.treasury).toBe(beforeTreasury - 2);
    expect(result.currency + result.economy.community.settlements.basse_rive.treasury).toBe(totalBefore);
  });


  it('refuse une revente si la caisse du village ne peut pas payer', () => {
    const state = { ...initial(), inventory: [{ id: 'pain', count: 1 }] };
    state.economy.community.settlements.basse_rive.treasury = 0;
    const result = executeVillageTrade(state, {
      transactionId: 'sell-bread-no-cash-01', village: 'basse_rive', good: 'pain', side: 'sell',
    });
    expect(result.success).toBe(false);
    expect(result.currency).toBe(state.currency);
    expect(result.inventory).toEqual(state.inventory);
    expect(result.economy.community.settlements.basse_rive.treasury).toBe(0);
  });

  it('normalise les identifiants avant la déduplication', () => {
    const state = initial();
    const first = executeVillageTrade(state, {
      transactionId: '  purchase-bread-0004  ', village: 'basse_rive', good: 'pain', side: 'buy',
    });
    const replay = executeVillageTrade(first, {
      transactionId: 'purchase-bread-0004', village: 'basse_rive', good: 'pain', side: 'buy',
    });
    expect(first.transactionReceipts).toContain('purchase-bread-0004');
    expect(replay.duplicate).toBe(true);
    expect(replay.currency).toBe(first.currency);
  });

  it('refuse un prix incohérent sans créer de transaction', () => {
    const state = initial();
    state.economy.community.settlements.basse_rive.prices.pain = Number.NaN;
    const result = executeVillageTrade(state, {
      transactionId: 'purchase-bread-0005', village: 'basse_rive', good: 'pain', side: 'buy',
    });
    expect(result.success).toBe(false);
    expect(result.transactionReceipts).toEqual([]);
    expect(result.currency).toBe(8);
  });

  it('refuse une vente qui ferait dépasser le plafond de monnaie sauvegardable', () => {
    const state = { ...initial(), currency: 999_999, inventory: [{ id: 'pain', count: 1 }] };
    const result = executeVillageTrade(state, {
      transactionId: 'sell-bread-0002', village: 'basse_rive', good: 'pain', side: 'sell',
    });
    expect(result.success).toBe(false);
    expect(result.currency).toBe(999_999);
    expect(result.inventory).toEqual([{ id: 'pain', count: 1 }]);
  });
});
