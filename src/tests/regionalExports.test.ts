import { describe, expect, it } from 'vitest';
import { advanceEconomyHour, initialEconomy, isEconomyState } from '../simulation/economy';
import {
  availableMaterial,
  depositSettlementMaterial,
  exportPhysicalMaterial,
  reserveMaterial,
} from '../simulation/materialLedger';
import { exportRegionalPhysicalSurplus } from '../simulation/regionalExports';
import { advanceVillageWorld, initialVillageWorld } from '../simulation/villages';

function deposit(economy: ReturnType<typeof initialEconomy>, locationId: string, amount: number, transactionId: string) {
  const moved = depositSettlementMaterial(economy.logistics, {
    transactionId, locationId, material: 'toile', amount,
  });
  expect(moved.success).toBe(true);
  economy.logistics = moved.state;
}

function disableWorkforce(economy: ReturnType<typeof initialEconomy>) {
  for (const resident of economy.community.residents) resident.profession = 'habitant';
}

describe('export régional physique de toile', () => {
  it('ne vend rien lorsque le stock libre ne dépasse pas le tampon', () => {
    const economy = initialEconomy();
    deposit(economy, 'basse_rive-warehouse', 4, 'seed-export-reserve-001');
    const beforeLedger = JSON.stringify(economy.logistics);
    const beforeWorld = JSON.stringify(economy.community);
    const result = exportRegionalPhysicalSurplus(economy.community, economy.logistics, [], 1, 18);
    expect(result.success).toBe(true);
    expect(result.sold).toBe(false);
    expect(JSON.stringify(result.ledger)).toBe(beforeLedger);
    expect(JSON.stringify(result.world)).toBe(beforeWorld);
  });

  it('n’exporte aucune unité déjà réservée à un atelier', () => {
    const economy = initialEconomy();
    deposit(economy, 'basse_rive-warehouse', 8, 'seed-export-reserved-001');
    const reserved = reserveMaterial(economy.logistics, {
      reservationId: 'workshop-toile-reserve-01', locationId: 'basse_rive-warehouse',
      material: 'toile', amount: 8, purpose: 'ordre atelier aval',
    });
    expect(reserved.success).toBe(true);
    economy.logistics = reserved.state;
    const result = exportRegionalPhysicalSurplus(economy.community, economy.logistics, [], 1, 18);
    expect(result.sold).toBe(false);
    expect(availableMaterial(result.ledger, 'basse_rive-warehouse', 'toile')).toBe(0);
    expect(result.ledger.reservations['workshop-toile-reserve-01'].status).toBe('reserved');
  });

  it('exporte partiellement depuis plusieurs dépôts sans toucher aux réservations', () => {
    const economy = initialEconomy();
    deposit(economy, 'basse_rive-loading-bay', 1, 'seed-export-loading-001');
    deposit(economy, 'basse_rive-warehouse', 7, 'seed-export-warehouse-001');
    const held = reserveMaterial(economy.logistics, {
      reservationId: 'workshop-toile-reserve-02', locationId: 'basse_rive-warehouse',
      material: 'toile', amount: 1, purpose: 'toile retenue pour commande atelier',
    });
    expect(held.success).toBe(true);
    economy.logistics = held.state;
    const moneyBefore = economy.community.regionalTreasury + Object.values(economy.community.settlements).reduce((sum, item) => sum + item.treasury, 0) + economy.community.residents.reduce((sum, item) => sum + item.wallet, 0);
    const cashBefore = economy.community.regionalTreasury;
    const sellerBefore = economy.community.settlements.basse_rive.treasury;
    const result = exportRegionalPhysicalSurplus(economy.community, economy.logistics, [], 1, 18);

    expect(result.success).toBe(true);
    expect(result.sold).toBe(true);
    expect(result.exports).toHaveLength(1);
    expect(result.exports[0]).toMatchObject({
      day: 1, hour: 18, village: 'basse_rive', material: 'toile',
      amount: 3, unitPrice: 11, revenue: 33, status: 'settled',
    });
    expect(result.exports[0].allocations).toEqual([
      { locationId: 'basse_rive-loading-bay', amount: 1 },
      { locationId: 'basse_rive-warehouse', amount: 2 },
    ]);
    expect(result.ledger.locations['basse_rive-loading-bay'].stock.toile).toBe(0);
    expect(result.ledger.locations['basse_rive-warehouse'].stock.toile).toBe(5);
    expect(result.ledger.reservations['workshop-toile-reserve-02'].status).toBe('reserved');
    expect(result.world.settlements.basse_rive.stock.toile).toBe(0);
    expect(result.world.regionalTreasury).toBe(cashBefore - 33);
    expect(result.world.settlements.basse_rive.treasury).toBe(sellerBefore + 33);
    expect(result.world.totalExports).toBe(3);
    expect(result.world.totalExportRevenue).toBe(33);
    const moneyAfter = result.world.regionalTreasury + Object.values(result.world.settlements).reduce((sum, item) => sum + item.treasury, 0) + result.world.residents.reduce((sum, item) => sum + item.wallet, 0);
    expect(moneyAfter).toBe(moneyBefore);
    expect(result.ledger.transactionReceipts[result.exports[0].id]).toBeTruthy();
    expect(isEconomyState({ ...economy, community: result.world, logistics: result.ledger, physicalExports: result.exports })).toBe(true);
  });

  it('refuse la vente si la caisse régionale ne peut payer une seule unité', () => {
    const economy = initialEconomy();
    deposit(economy, 'basse_rive-warehouse', 7, 'seed-export-poor-buyer-001');
    economy.community.regionalTreasury = 10;
    const beforeLedger = JSON.stringify(economy.logistics);
    const beforeWorld = JSON.stringify(economy.community);
    const result = exportRegionalPhysicalSurplus(economy.community, economy.logistics, [], 1, 18);
    expect(result.success).toBe(true);
    expect(result.sold).toBe(false);
    expect(JSON.stringify(result.ledger)).toBe(beforeLedger);
    expect(JSON.stringify(result.world)).toBe(beforeWorld);
  });

  it('refuse des allocations invalides sans mutation partielle', () => {
    const economy = initialEconomy();
    deposit(economy, 'basse_rive-warehouse', 8, 'seed-export-reject-001');
    const before = JSON.stringify(economy.logistics);
    const rejected = exportPhysicalMaterial(economy.logistics, {
      transactionId: 'regional-export-reject-001', village: 'basse_rive', material: 'toile', amount: 3,
      allocations: [{ locationId: 'br-weaving', amount: 3 }],
    });
    expect(rejected.success).toBe(false);
    expect(JSON.stringify(rejected.state)).toBe(before);
  });

  it('rend le reçu idempotent et refuse la réutilisation de son identifiant avec une autre commande', () => {
    const economy = initialEconomy();
    deposit(economy, 'basse_rive-warehouse', 8, 'seed-export-replay-001');
    const command = {
      transactionId: 'regional-export-replay-001', village: 'basse_rive' as const,
      material: 'toile' as const, amount: 2,
      allocations: [{ locationId: 'basse_rive-warehouse', amount: 2 }],
    };
    const first = exportPhysicalMaterial(economy.logistics, command);
    expect(first.success).toBe(true);
    const afterFirst = JSON.stringify(first.state);
    const replay = exportPhysicalMaterial(first.state, command);
    expect(replay).toMatchObject({ success: true, duplicate: true });
    expect(JSON.stringify(replay.state)).toBe(afterFirst);
    const collision = exportPhysicalMaterial(first.state, { ...command, amount: 1, allocations: [{ locationId: 'basse_rive-warehouse', amount: 1 }] });
    expect(collision.success).toBe(false);
    expect(JSON.stringify(collision.state)).toBe(afterFirst);
  });

  it('persiste l’export dans le snapshot et ne le règle pas une seconde fois après reprise', () => {
    const economy = initialEconomy();
    disableWorkforce(economy);
    economy.hour = 17;
    deposit(economy, 'basse_rive-loading-bay', 1, 'seed-export-save-loading-001');
    deposit(economy, 'basse_rive-warehouse', 6, 'seed-export-save-warehouse-001');
    const exported = advanceEconomyHour(economy);
    expect(exported.hour).toBe(18);
    expect(exported.physicalExports).toHaveLength(1);
    expect(exported.physicalExports?.[0].amount).toBe(3);
    expect(isEconomyState(exported)).toBe(true);

    const restored = JSON.parse(JSON.stringify(exported)) as typeof exported;
    expect(isEconomyState(restored)).toBe(true);
    const record = restored.physicalExports![0];
    const cashAfter = restored.community.settlements.basse_rive.treasury;
    const stockAfter = restored.logistics.locations['basse_rive-warehouse'].stock.toile;
    const replay = exportRegionalPhysicalSurplus(restored.community, restored.logistics, restored.physicalExports, 1, 18);
    expect(replay.sold).toBe(false);
    expect(replay.world.settlements.basse_rive.treasury).toBe(cashAfter);
    expect(replay.ledger.locations['basse_rive-warehouse'].stock.toile).toBe(stockAfter);
    expect(replay.exports).toEqual([record]);

    const nextHour = advanceEconomyHour(restored);
    expect(nextHour.hour).toBe(19);
    expect(nextHour.physicalExports).toHaveLength(1);
    expect(nextHour.community.settlements.basse_rive.treasury).toBe(cashAfter);
  });

  it('tolère un ancien état v12 sans historique physique puis initialise ce champ au prochain tick', () => {
    const legacy = initialEconomy();
    delete legacy.physicalExports;
    expect(isEconomyState(legacy)).toBe(true);
    const resumed = advanceEconomyHour(legacy);
    expect(resumed.physicalExports).toEqual([]);
    expect(isEconomyState(resumed)).toBe(true);
  });

  it('ne vend plus une copie agrégée de toile par le chemin historique', () => {
    const world = initialVillageWorld();
    world.settlements.basse_rive.stock.toile = 12;
    for (const resident of world.residents) resident.profession = 'habitant';
    const after = advanceVillageWorld(world, 2, 18);
    expect(after.settlements.basse_rive.stock.toile).toBe(12);
    expect(after.events.some(event => event.text.includes('exporte') && event.text.includes('toile'))).toBe(false);
  });
});
