import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../core/store';
import { initialEconomy } from '../simulation/economy';

describe('registre logistique intégré à l’économie sauvegardable', () => {
  beforeEach(() => {
    const economy = initialEconomy();
    economy.community.settlements.basse_rive.stock.fibre = 10;
    useGameStore.setState({ economy });
  });

  it('déplace un lot du stock communal vers le dépôt sans créer de matière', () => {
    const store = useGameStore.getState();
    expect(store.depositVillageStock('deposit-fibre-001', 'basse_rive', 'basse_rive-warehouse', 'fibre', 3)).toBe(true);
    const economy = useGameStore.getState().economy;
    expect(economy.community.settlements.basse_rive.stock.fibre).toBe(7);
    expect(economy.logistics.locations['basse_rive-warehouse'].stock.fibre).toBe(3);
  });

  it('rejoue un dépôt sans débiter une seconde fois le stock communal', () => {
    const store = useGameStore.getState();
    expect(store.depositVillageStock('deposit-fibre-002', 'basse_rive', 'basse_rive-warehouse', 'fibre', 3)).toBe(true);
    expect(useGameStore.getState().depositVillageStock(
      'deposit-fibre-002', 'basse_rive', 'basse_rive-warehouse', 'fibre', 3,
    )).toBe(true);
    const economy = useGameStore.getState().economy;
    expect(economy.community.settlements.basse_rive.stock.fibre).toBe(7);
    expect(economy.logistics.locations['basse_rive-warehouse'].stock.fibre).toBe(3);
  });

  it('retire un lot réservé du dépôt vers le stock communal sans perte', () => {
    const store = useGameStore.getState();
    store.depositVillageStock('deposit-fibre-003', 'basse_rive', 'basse_rive-warehouse', 'fibre', 4);
    expect(useGameStore.getState().withdrawVillageStock(
      'withdraw-fibre-003', 'basse_rive', 'basse_rive-warehouse', 'fibre', 2,
    )).toBe(true);
    const economy = useGameStore.getState().economy;
    expect(economy.community.settlements.basse_rive.stock.fibre).toBe(8);
    expect(economy.logistics.locations['basse_rive-warehouse'].stock.fibre).toBe(2);
  });

  it('réserve les matières d’un atelier et valide une transformation persistante', () => {
    const store = useGameStore.getState();
    expect(store.depositVillageStock('deposit-fibre-006', 'basse_rive', 'br-weaving', 'fibre', 4)).toBe(true);
    expect(useGameStore.getState().reservePhysicalMaterial(
      'reserve-fibre-006', 'br-weaving', 'fibre', 2, 'filage du lot 006',
    )).toBe(true);
    expect(useGameStore.getState().completeWorkshopBatch({
      transactionId: 'batch-spinning-006', inputLocationId: 'br-weaving',
      outputLocationId: 'basse_rive-warehouse', inputs: { fibre: 2 }, outputs: { fil: 4 },
      reservationIds: { fibre: 'reserve-fibre-006' },
    })).toBe(true);
    const logistics = useGameStore.getState().economy.logistics;
    expect(logistics.locations['br-weaving'].stock.fibre).toBe(2);
    expect(logistics.locations['basse_rive-warehouse'].stock.fil).toBe(4);
    expect(logistics.reservations['reserve-fibre-006'].status).toBe('consumed');
  });

  it('refuse un dépôt inter-village ou supérieur au stock sans modifier les quantités', () => {
    const store = useGameStore.getState();
    expect(store.depositVillageStock('deposit-fibre-004', 'val_morne', 'basse_rive-warehouse', 'fibre', 1)).toBe(false);
    expect(useGameStore.getState().economy.community.settlements.basse_rive.stock.fibre).toBe(10);
    expect(store.depositVillageStock('deposit-fibre-005', 'basse_rive', 'basse_rive-warehouse', 'fibre', 11)).toBe(false);
    expect(useGameStore.getState().economy.logistics.locations['basse_rive-warehouse'].stock.fibre ?? 0).toBe(0);
  });
});
