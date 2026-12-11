import { describe, expect, it } from 'vitest';
import {
  availableMaterial, createMaterialLedger, isMaterialLedgerState,
  releaseMaterialReservation, reserveMaterial, transferMaterial,
} from '../simulation/materialLedger';

const seed = () => createMaterialLedger([
  { id: 'br-warehouse', village: 'basse_rive', kind: 'warehouse', capacity: 20, stock: { fibre: 8, farine: 2 } },
  { id: 'br-weaving', village: 'basse_rive', kind: 'workshop', capacity: 5, stock: {} },
  { id: 'br-market', village: 'basse_rive', kind: 'market', capacity: 1, stock: {} },
]);

describe('physical material ledger', () => {
  it('reserves stock without moving it and makes reservation retries idempotent', () => {
    const first = reserveMaterial(seed(), {
      reservationId: 'task-yuna-001', locationId: 'br-warehouse',
      material: 'fibre', amount: 3, purpose: 'atelier de tissage',
    });
    expect(first.success).toBe(true);
    expect(first.state.locations['br-warehouse'].stock.fibre).toBe(8);
    expect(availableMaterial(first.state, 'br-warehouse', 'fibre')).toBe(5);
    const retry = reserveMaterial(first.state, {
      reservationId: 'task-yuna-001', locationId: 'br-warehouse',
      material: 'fibre', amount: 3, purpose: 'atelier de tissage',
    });
    expect(retry).toMatchObject({ success: true, duplicate: true });
    expect(Object.keys(retry.state.reservations)).toHaveLength(1);
  });

  it('prevents two work orders from reserving the same physical units', () => {
    const first = reserveMaterial(seed(), {
      reservationId: 'task-one-001', locationId: 'br-warehouse', material: 'fibre', amount: 5, purpose: 'tissage',
    });
    const second = reserveMaterial(first.state, {
      reservationId: 'task-two-001', locationId: 'br-warehouse', material: 'fibre', amount: 4, purpose: 'cordage',
    });
    expect(first.success).toBe(true);
    expect(second.success).toBe(false);
    expect(availableMaterial(second.state, 'br-warehouse', 'fibre')).toBe(3);
  });

  it('moves a reserved lot atomically and accepts a replay only once', () => {
    const reserved = reserveMaterial(seed(), {
      reservationId: 'task-yuna-002', locationId: 'br-warehouse',
      material: 'fibre', amount: 3, purpose: 'atelier de tissage',
    });
    const command = {
      transactionId: 'shipment-yuna-0002', fromLocationId: 'br-warehouse',
      toLocationId: 'br-weaving', material: 'fibre' as const, amount: 3,
      reservationId: 'task-yuna-002',
    };
    const moved = transferMaterial(reserved.state, command);
    expect(moved.success).toBe(true);
    expect(moved.state.locations['br-warehouse'].stock.fibre).toBe(5);
    expect(moved.state.locations['br-weaving'].stock.fibre).toBe(3);
    expect(moved.state.reservations['task-yuna-002'].status).toBe('consumed');
    const replay = transferMaterial(moved.state, command);
    expect(replay).toMatchObject({ success: true, duplicate: true });
    expect(replay.state.locations['br-weaving'].stock.fibre).toBe(3);
    const collision = transferMaterial(moved.state, {
      ...command, transactionId: 'shipment-yuna-0002', toLocationId: 'br-market',
    });
    expect(collision).toMatchObject({ success: false, duplicate: false });
  });

  it('rejects a transfer that exceeds destination capacity without debiting the source', () => {
    const reserved = reserveMaterial(seed(), {
      reservationId: 'task-market-01', locationId: 'br-warehouse',
      material: 'farine', amount: 2, purpose: 'approvisionnement du marché',
    });
    const result = transferMaterial(reserved.state, {
      transactionId: 'shipment-market-001', fromLocationId: 'br-warehouse',
      toLocationId: 'br-market', material: 'farine', amount: 2,
      reservationId: 'task-market-01',
    });
    expect(result.success).toBe(false);
    expect(result.state.locations['br-warehouse'].stock.farine).toBe(2);
    expect(result.state.locations['br-market'].stock.farine ?? 0).toBe(0);
    expect(result.state.reservations['task-market-01'].status).toBe('reserved');
  });

  it('releases reserved stock exactly once', () => {
    const reserved = reserveMaterial(seed(), {
      reservationId: 'task-release-1', locationId: 'br-warehouse',
      material: 'fibre', amount: 4, purpose: 'commande annulée',
    });
    const released = releaseMaterialReservation(reserved.state, 'task-release-1');
    expect(released.success).toBe(true);
    expect(availableMaterial(released.state, 'br-warehouse', 'fibre')).toBe(8);
    expect(releaseMaterialReservation(released.state, 'task-release-1')).toMatchObject({
      success: true, duplicate: true,
    });
    const reopen = reserveMaterial(released.state, {
      reservationId: 'task-release-1', locationId: 'br-warehouse',
      material: 'fibre', amount: 4, purpose: 'commande annulée',
    });
    expect(reopen.success).toBe(false);
  });

  it('validates serializable ledger snapshots and rejects impossible capacities', () => {
    expect(isMaterialLedgerState(seed())).toBe(true);
    expect(() => createMaterialLedger([
      { id: 'overflow', village: 'basse_rive', kind: 'warehouse', capacity: 1, stock: { fibre: 2 } },
    ])).toThrow();
    expect(() => createMaterialLedger([
      { id: '__proto__', village: 'basse_rive', kind: 'warehouse', capacity: 10, stock: {} },
    ])).toThrow();
    const invalid = seed();
    invalid.transactionReceipts['duplicate-001'] = '';
    expect(isMaterialLedgerState(invalid)).toBe(false);
  });

  it('rejects snapshots with over-reserved stock, unknown materials or malformed objects', () => {
    const ledger = seed();
    ledger.reservations['task-one-001'] = {
      id: 'task-one-001', locationId: 'br-warehouse', material: 'fibre', amount: 5,
      purpose: 'tissage', status: 'reserved',
    };
    ledger.reservations['task-two-001'] = {
      id: 'task-two-001', locationId: 'br-warehouse', material: 'fibre', amount: 4,
      purpose: 'cordage', status: 'reserved',
    };
    expect(isMaterialLedgerState(ledger)).toBe(false);
    expect(isMaterialLedgerState({ ...seed(), locations: { bad: { id: 'bad', village: 'unknown', kind: 'warehouse', capacity: 10, stock: {} } } })).toBe(false);
    expect(isMaterialLedgerState({ ...seed(), locations: null })).toBe(false);
    expect(isMaterialLedgerState({ ...seed(), locations: { bad: null } })).toBe(false);
  });
});
