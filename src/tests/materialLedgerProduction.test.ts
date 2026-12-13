import { describe, expect, it } from 'vitest';
import {
  completeWorkshopBatch,
  createMaterialLedger,
  reserveMaterial,
  type StorageLocation,
} from '../simulation/materialLedger';

const locations: StorageLocation[] = [
  { id: 'br-weaving', village: 'basse_rive', kind: 'workshop', capacity: 20, stock: { fibre: 4, fil: 0 } },
  { id: 'basse_rive-warehouse', village: 'basse_rive', kind: 'warehouse', capacity: 30, stock: {} },
];

function preparedLedger() {
  const ledger = createMaterialLedger(locations);
  const reservation = reserveMaterial(ledger, {
    reservationId: 'reserve-fibre-01', locationId: 'br-weaving', material: 'fibre', amount: 2,
    purpose: 'lot de filage test',
  });
  expect(reservation.success).toBe(true);
  return reservation.state;
}

describe('transformation atomique des ateliers', () => {
  it('consomme les intrants réservés et dépose les produits finis', () => {
    const result = completeWorkshopBatch(preparedLedger(), {
      transactionId: 'batch-spinning-01', inputLocationId: 'br-weaving',
      outputLocationId: 'basse_rive-warehouse', inputs: { fibre: 2 }, outputs: { fil: 4 },
      reservationIds: { fibre: 'reserve-fibre-01' },
    });
    expect(result.success).toBe(true);
    expect(result.state.locations['br-weaving'].stock.fibre).toBe(2);
    expect(result.state.locations['basse_rive-warehouse'].stock.fil).toBe(4);
    expect(result.state.reservations['reserve-fibre-01'].status).toBe('consumed');
  });

  it('rejoue le même lot sans consommer ni produire une seconde fois', () => {
    const initial = preparedLedger();
    const command = {
      transactionId: 'batch-spinning-02', inputLocationId: 'br-weaving',
      outputLocationId: 'basse_rive-warehouse', inputs: { fibre: 2 }, outputs: { fil: 4 },
      reservationIds: { fibre: 'reserve-fibre-01' },
    } as const;
    const first = completeWorkshopBatch(initial, command);
    const replay = completeWorkshopBatch(first.state, command);
    expect(first.success).toBe(true);
    expect(replay.success).toBe(true);
    expect(replay.duplicate).toBe(true);
    expect(replay.state.locations['br-weaving'].stock.fibre).toBe(2);
    expect(replay.state.locations['basse_rive-warehouse'].stock.fil).toBe(4);
  });

  it('refuse une réservation absente ou incompatible sans modifier les stocks', () => {
    const initial = createMaterialLedger(locations);
    const result = completeWorkshopBatch(initial, {
      transactionId: 'batch-spinning-03', inputLocationId: 'br-weaving',
      outputLocationId: 'basse_rive-warehouse', inputs: { fibre: 2 }, outputs: { fil: 4 },
      reservationIds: { fibre: 'reserve-missing-01' },
    });
    expect(result.success).toBe(false);
    expect(result.state).toBe(initial);
    expect(result.state.locations['br-weaving'].stock.fibre).toBe(4);
  });

  it('autorise une extraction sans intrant avec reçus idempotents et capacité contrôlée', () => {
    const initial = createMaterialLedger([
      { id: 'br-quarry', village: 'basse_rive', kind: 'workshop', capacity: 20, stock: {} },
      { id: 'basse_rive-warehouse', village: 'basse_rive', kind: 'warehouse', capacity: 30, stock: {} },
    ]);
    const command = {
      transactionId: 'batch-quarry-01', inputLocationId: 'br-quarry',
      outputLocationId: 'basse_rive-warehouse', inputs: {}, outputs: { pierre_calcaire: 2 },
      reservationIds: {},
    } as const;
    const first = completeWorkshopBatch(initial, command);
    const replay = completeWorkshopBatch(first.state, command);
    expect(first.success).toBe(true);
    expect(first.state.locations['basse_rive-warehouse'].stock.pierre_calcaire).toBe(2);
    expect(replay.success).toBe(true);
    expect(replay.duplicate).toBe(true);
    expect(replay.state.locations['basse_rive-warehouse'].stock.pierre_calcaire).toBe(2);
  });

  it('refuse une extraction sans intrant si la capacité de sortie est pleine', () => {
    const initial = createMaterialLedger([
      { id: 'br-quarry', village: 'basse_rive', kind: 'workshop', capacity: 20, stock: {} },
      { id: 'basse_rive-warehouse', village: 'basse_rive', kind: 'warehouse', capacity: 1, stock: {} },
    ]);
    const result = completeWorkshopBatch(initial, {
      transactionId: 'batch-quarry-02', inputLocationId: 'br-quarry',
      outputLocationId: 'basse_rive-warehouse', inputs: {}, outputs: { pierre_calcaire: 2 },
      reservationIds: {},
    });
    expect(result.success).toBe(false);
    expect(result.state.locations['basse_rive-warehouse'].stock.pierre_calcaire ?? 0).toBe(0);
  });


  it('répartit plusieurs produits finis entre des dépôts physiques en une seule transaction atomique', () => {
    const initial=createMaterialLedger([
      {id:'br-weaving',village:'basse_rive',kind:'workshop',capacity:20,stock:{fibre:4}},
      {id:'basse_rive-warehouse',village:'basse_rive',kind:'warehouse',capacity:20,stock:{}},
      {id:'basse_rive-loading-bay',village:'basse_rive',kind:'loading_bay',capacity:20,stock:{}},
    ]);
    const reserved=reserveMaterial(initial,{
      reservationId:'reserve-fibre-split-01',locationId:'br-weaving',material:'fibre',amount:2,purpose:'lot textile multi-sorties',
    });
    const result=completeWorkshopBatch(reserved.state,{
      transactionId:'batch-textile-split-01',inputLocationId:'br-weaving',outputLocationId:'basse_rive-warehouse',
      outputLocations:{toile:'basse_rive-loading-bay'},inputs:{fibre:2},outputs:{fil:4,toile:2},
      reservationIds:{fibre:'reserve-fibre-split-01'},
    });
    expect(result.success).toBe(true);
    expect(result.state.locations['basse_rive-warehouse'].stock.fil).toBe(4);
    expect(result.state.locations['basse_rive-loading-bay'].stock.toile).toBe(2);
    expect(result.state.reservations['reserve-fibre-split-01'].status).toBe('consumed');
  });

  it('refuse atomiquement une répartition si un des dépôts de sortie manque de capacité', () => {
    const initial=createMaterialLedger([
      {id:'br-weaving',village:'basse_rive',kind:'workshop',capacity:20,stock:{fibre:4}},
      {id:'basse_rive-warehouse',village:'basse_rive',kind:'warehouse',capacity:20,stock:{}},
      {id:'basse_rive-loading-bay',village:'basse_rive',kind:'loading_bay',capacity:1,stock:{}},
    ]);
    const reserved=reserveMaterial(initial,{
      reservationId:'reserve-fibre-split-02',locationId:'br-weaving',material:'fibre',amount:2,purpose:'lot textile multi-sorties',
    });
    const result=completeWorkshopBatch(reserved.state,{
      transactionId:'batch-textile-split-02',inputLocationId:'br-weaving',outputLocationId:'basse_rive-warehouse',
      outputLocations:{toile:'basse_rive-loading-bay'},inputs:{fibre:2},outputs:{fil:4,toile:2},
      reservationIds:{fibre:'reserve-fibre-split-02'},
    });
    expect(result.success).toBe(false);
    expect(result.state.locations['br-weaving'].stock.fibre).toBe(4);
    expect(result.state.locations['basse_rive-warehouse'].stock.fil??0).toBe(0);
    expect(result.state.locations['basse_rive-loading-bay'].stock.toile??0).toBe(0);
    expect(result.state.reservations['reserve-fibre-split-02'].status).toBe('reserved');
  });

  it('refuse une sortie qui dépasse la capacité sans consommer les intrants', () => {
    const full = createMaterialLedger([
      { id: 'br-weaving', village: 'basse_rive', kind: 'workshop', capacity: 20, stock: { fibre: 4 } },
      { id: 'basse_rive-warehouse', village: 'basse_rive', kind: 'warehouse', capacity: 3, stock: {} },
    ]);
    const reservation = reserveMaterial(full, {
      reservationId: 'reserve-fibre-04', locationId: 'br-weaving', material: 'fibre', amount: 2,
      purpose: 'lot de filage test',
    });
    const result = completeWorkshopBatch(reservation.state, {
      transactionId: 'batch-spinning-04', inputLocationId: 'br-weaving',
      outputLocationId: 'basse_rive-warehouse', inputs: { fibre: 2 }, outputs: { fil: 4 },
      reservationIds: { fibre: 'reserve-fibre-04' },
    });
    expect(result.success).toBe(false);
    expect(result.state.locations['br-weaving'].stock.fibre).toBe(4);
    expect(result.state.reservations['reserve-fibre-04'].status).toBe('reserved');
  });
});
