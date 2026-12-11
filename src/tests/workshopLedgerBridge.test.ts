import { describe, expect, it } from 'vitest';
import { advanceEconomyHour, initialEconomy } from '../simulation/economy';
import { availableMaterial, createDefaultMaterialLedger, depositSettlementMaterial, reserveMaterial } from '../simulation/materialLedger';
import { initialVillageWorld } from '../simulation/villages';
import { syncWorkshopLedgerTransitions } from '../simulation/workshopLedgerBridge';


function isValidTaskAllocation(task: NonNullable<ReturnType<typeof initialEconomy>['community']['residents'][number]['workTask']>): boolean {
  return !task.inputAllocations || Object.entries(task.inputs).every(([material, amount]) => {
    const allocation = task.inputAllocations?.[material as keyof typeof task.inputs];
    return Boolean(allocation && allocation.aggregate >= 0
      && allocation.aggregate + allocation.physical.reduce((sum, source) => sum + source.amount, 0) === amount);
  });
}

describe('raccordement ateliers ↔ registre physique', () => {
  it('transfère et réserve les intrants au démarrage puis valide le lot à la livraison', () => {
    const initial = initialEconomy();
    initial.hour = 5; // La prochaine heure simulée est 06:00, début du poste agricole.
    const startingStock = initial.community.settlements.val_morne.stock.chanvre_graine;
    const started = advanceEconomyHour(initial);
    const mara = started.community.residents.find(resident => resident.id === 'mara');
    expect(mara?.workTask?.recipeId).toBe('hemp_harvest');
    expect(started.community.settlements.val_morne.stock.chanvre_graine).toBeLessThan(startingStock);

    const task = mara!.workTask!;
    const workshopId = 'workshop-val_morne-mara';
    expect(started.logistics.locations[workshopId].stock.chanvre_graine).toBe(task.inputs.chanvre_graine);
    expect(availableMaterial(started.logistics, workshopId, 'chanvre_graine')).toBe(0);
    expect(Object.values(started.logistics.reservations).some(reservation =>
      reservation.purpose.includes(task.id) && reservation.status === 'reserved')).toBe(true);

    let completed = started;
    for (let index = 0; index < 4; index += 1) completed = advanceEconomyHour(completed);
    const finishedMara = completed.community.residents.find(resident => resident.id === 'mara');
    expect(finishedMara?.workTask ?? null).toBeNull();
    expect(completed.logistics.transactionReceipts[`workshop-batch-${task.id}`]).toBeTruthy();
    expect(Object.values(completed.logistics.reservations).some(reservation =>
      reservation.purpose.includes(task.id) && reservation.status === 'consumed')).toBe(true);
    expect(completed.community.totalHarvest).toBeGreaterThan(0);
  });

  it('reprend une tâche sauvegardée avec ses réservations sans les créer deux fois', () => {
    const initial = initialEconomy();
    initial.hour = 5;
    let saved = advanceEconomyHour(initial);
    saved = advanceEconomyHour(saved);
    const maraTask = saved.community.residents.find(resident => resident.id === 'mara')!.workTask!;
    const reservationCount = Object.values(saved.logistics.reservations).filter(reservation =>
      reservation.purpose.includes(maraTask.id)).length;
    saved = JSON.parse(JSON.stringify(saved)) as typeof saved;
    for (let index = 0; index < 3; index += 1) saved = advanceEconomyHour(saved);
    expect(saved.community.residents.find(resident => resident.id === 'mara')?.workTask ?? null).toBeNull();
    expect(Object.values(saved.logistics.reservations).filter(reservation =>
      reservation.purpose.includes(maraTask.id))).toHaveLength(reservationCount);
    expect(Object.values(saved.logistics.reservations).filter(reservation =>
      reservation.purpose.includes(maraTask.id) && reservation.status === 'consumed')).toHaveLength(reservationCount);
  });

  it('gère une extraction sans intrant dans le même cycle de tâches', () => {
    const initial = initialEconomy();
    initial.hour = 7; // 08:00 : Ilyes prépare l'extraction de pierre.
    const started = advanceEconomyHour(initial);
    const ilyes = started.community.residents.find(resident => resident.id === 'ilyes');
    expect(ilyes?.workTask?.recipeId).toBe('quarry_stone');
    expect(ilyes?.workTask?.inputs).toEqual({});
    expect(started.logistics.transactionReceipts[`workshop-stage-${ilyes!.workTask!.id}`]).toBeTruthy();

    let completed = started;
    for (let index = 0; index < 6; index += 1) completed = advanceEconomyHour(completed);
    expect(completed.community.settlements.val_morne.stock.pierre_calcaire).toBeGreaterThanOrEqual(2);
    expect(completed.logistics.transactionReceipts[`workshop-batch-${ilyes!.workTask!.id}`]).toBeTruthy();
  });

  it('sélectionne une recette avec des intrants provenant uniquement du dépôt physique', () => {
    const initial = initialEconomy();
    const deposit = depositSettlementMaterial(initial.logistics, {
      transactionId: 'seed-physical-fibre-001', locationId: 'basse_rive-warehouse', material: 'fibre', amount: 12,
    });
    expect(deposit.success).toBe(true);
    initial.logistics = deposit.state;
    initial.community.settlements.basse_rive.stock.fibre = 0;
    initial.hour = 8; // La prochaine heure est 09:00, début du poste de Yuna.

    const started = advanceEconomyHour(initial);
    const yuna = started.community.residents.find(resident => resident.id === 'yuna')!;
    const task = yuna.workTask!;
    const workshopId = 'workshop-basse_rive-yuna';

    expect(task.recipeId).toBe('spinning');
    expect(task.inputAllocations?.fibre).toEqual({
      aggregate: 0,
      physical: [{ locationId: 'basse_rive-warehouse', amount: 2 }],
    });
    expect(started.community.settlements.basse_rive.stock.fibre).toBe(0);
    expect(started.logistics.locations['basse_rive-warehouse'].stock.fibre).toBe(10);
    expect(started.logistics.locations[workshopId].stock.fibre).toBe(2);
    expect(availableMaterial(started.logistics, workshopId, 'fibre')).toBe(0);
    expect(started.logistics.reservations[`reserve-${task.id}-fibre`]?.status).toBe('reserved');
  });

  it('répartit un intrant entre stock agrégé et dépôt sans le compter deux fois', () => {
    const initial = initialEconomy();
    const settlement = initial.community.settlements.basse_rive;
    settlement.stock.fibre = 2;
    const deposit = depositSettlementMaterial(initial.logistics, {
      transactionId: 'seed-mixed-fibre-001', locationId: 'basse_rive-warehouse', material: 'fibre', amount: 1,
    });
    expect(deposit.success).toBe(true);
    initial.logistics = deposit.state;
    settlement.stock.fibre -= 1; // La même unité quitte l'agrégat pour le dépôt.
    initial.hour = 8;

    const started = advanceEconomyHour(initial);
    const yuna = started.community.residents.find(resident => resident.id === 'yuna')!;
    const task = yuna.workTask!;
    const workshopId = 'workshop-basse_rive-yuna';

    expect(task.recipeId).toBe('spinning');
    expect(task.inputAllocations?.fibre).toEqual({
      aggregate: 1,
      physical: [{ locationId: 'basse_rive-warehouse', amount: 1 }],
    });
    expect(started.community.settlements.basse_rive.stock.fibre).toBe(0);
    expect(started.logistics.locations['basse_rive-warehouse'].stock.fibre).toBe(0);
    expect(started.logistics.locations[workshopId].stock.fibre).toBe(2);
    expect(availableMaterial(started.logistics, workshopId, 'fibre')).toBe(0);
    expect(started.community.residents.every(resident => resident.workTask === null || resident.workTask === undefined || isValidTaskAllocation(resident.workTask))).toBe(true);
  });

  it('combine plusieurs dépôts physiques en conservant une allocation déterministe', () => {
    const initial = initialEconomy();
    const settlement = initial.community.settlements.basse_rive;
    settlement.stock.fibre = 2;
    const warehouseDeposit = depositSettlementMaterial(initial.logistics, {
      transactionId: 'seed-multi-warehouse-fibre-001', locationId: 'basse_rive-warehouse', material: 'fibre', amount: 1,
    });
    expect(warehouseDeposit.success).toBe(true);
    const loadingBayDeposit = depositSettlementMaterial(warehouseDeposit.state, {
      transactionId: 'seed-multi-loading-fibre-001', locationId: 'basse_rive-loading-bay', material: 'fibre', amount: 1,
    });
    expect(loadingBayDeposit.success).toBe(true);
    initial.logistics = loadingBayDeposit.state;
    settlement.stock.fibre = 0;
    initial.hour = 8;

    const started = advanceEconomyHour(initial);
    const yuna = started.community.residents.find(resident => resident.id === 'yuna')!;
    expect(yuna.workTask?.inputAllocations?.fibre).toEqual({
      aggregate: 0,
      physical: [
        { locationId: 'basse_rive-loading-bay', amount: 1 },
        { locationId: 'basse_rive-warehouse', amount: 1 },
      ],
    });
    expect(started.logistics.locations['basse_rive-loading-bay'].stock.fibre).toBe(0);
    expect(started.logistics.locations['basse_rive-warehouse'].stock.fibre).toBe(0);
    expect(started.logistics.locations['workshop-basse_rive-yuna'].stock.fibre).toBe(2);
    expect(Object.keys(started.logistics.transactionReceipts).filter(id => id.startsWith('source-transfer-'))).toHaveLength(2);
  });

  it('exclut les quantités physiques déjà réservées du choix des recettes', () => {
    const initial = initialEconomy();
    const settlement = initial.community.settlements.basse_rive;
    settlement.stock.fibre = 2;
    const deposit = depositSettlementMaterial(initial.logistics, {
      transactionId: 'seed-reserved-fibre-001', locationId: 'basse_rive-warehouse', material: 'fibre', amount: 1,
    });
    expect(deposit.success).toBe(true);
    initial.logistics = deposit.state;
    settlement.stock.fibre -= 1;
    const reserved = reserveMaterial(initial.logistics, {
      reservationId: 'competing-fibre-reservation-001', locationId: 'basse_rive-warehouse',
      material: 'fibre', amount: 1, purpose: 'Réservation concurrente de test',
    });
    expect(reserved.success).toBe(true);
    initial.logistics = reserved.state;
    initial.hour = 8;

    const next = advanceEconomyHour(initial);
    const yuna = next.community.residents.find(resident => resident.id === 'yuna')!;
    expect(yuna.workTask ?? null).toBeNull();
    expect(yuna.activity).toContain('fibre');
    expect(next.community.settlements.basse_rive.stock.fibre).toBe(1);
    expect(next.logistics.locations['basse_rive-warehouse'].stock.fibre).toBe(1);
    expect(next.logistics.reservations['competing-fibre-reservation-001'].status).toBe('reserved');
  });


  it('ne permet pas à deux ateliers de réserver le même lot pendant la même heure', () => {
    const initial = initialEconomy();
    const deposit = depositSettlementMaterial(initial.logistics, {
      transactionId: 'seed-concurrent-fibre-001', locationId: 'basse_rive-warehouse', material: 'fibre', amount: 12,
    });
    expect(deposit.success).toBe(true);
    initial.logistics = deposit.state;
    initial.community.settlements.basse_rive.stock.fibre = 0;
    const competingReservation = reserveMaterial(initial.logistics, {
      reservationId: 'competing-concurrent-fibre-001', locationId: 'basse_rive-warehouse',
      material: 'fibre', amount: 10, purpose: 'Réserve hors lots simultanés',
    });
    initial.logistics = competingReservation.state;
    initial.community.residents.find(resident => resident.id === 'abel')!.profession = 'fileuse';
    initial.hour = 8;

    const started = advanceEconomyHour(initial);
    const candidates = started.community.residents.filter(resident => resident.village === 'basse_rive' && resident.workTask?.recipeId === 'spinning');

    expect(candidates).toHaveLength(1);
    expect(candidates[0].id).toBe('abel');
    expect(started.logistics.locations['basse_rive-warehouse'].stock.fibre).toBe(10);
    expect(started.logistics.locations['workshop-basse_rive-abel'].stock.fibre).toBe(2);
    expect(started.community.residents.find(resident => resident.id === 'yuna')?.workTask ?? null).toBeNull();
  });


  it('conserve une cargaison physique en transit si le dépôt d’arrivée est plein, puis la livre une seule fois après reprise', () => {
    const previousWorld=initialVillageWorld();
    previousWorld.nextShipmentId=9002;
    previousWorld.shipments.push({
      id:9001,from:'val_morne',to:'basse_rive',good:'fibre',amount:2,progress:72,duration:73,returning:false,
      roadEdgeIds:[],roadDirections:[],roadDistance:500,
      physicalAllocations:[{locationId:'val_morne-warehouse',amount:2}],
    });
    const arrivedWorld=JSON.parse(JSON.stringify(previousWorld)) as typeof previousWorld;
    arrivedWorld.shipments[0].returning=true;
    arrivedWorld.shipments[0].progress=0;
    const ledger=createDefaultMaterialLedger();
    ledger.locations['shipment-cargo-9001']={
      id:'shipment-cargo-9001',village:'val_morne',kind:'transit',capacity:2,stock:{fibre:2},
    };
    ledger.locations['basse_rive-warehouse'].capacity=1;

    const blocked=syncWorkshopLedgerTransitions(previousWorld,arrivedWorld,ledger);
    expect(blocked.success).toBe(false);
    expect(blocked.world).toBe(previousWorld);
    expect(blocked.ledger).toBe(ledger);
    expect(ledger.locations['shipment-cargo-9001'].stock.fibre).toBe(2);
    expect(ledger.locations['basse_rive-warehouse'].stock.fibre??0).toBe(0);
    expect(ledger.transactionReceipts['shipment-arrival-9001']).toBeUndefined();

    ledger.locations['basse_rive-warehouse'].capacity=2;
    const retried=syncWorkshopLedgerTransitions(previousWorld,arrivedWorld,ledger);
    expect(retried.success).toBe(true);
    expect(retried.ledger.locations['shipment-cargo-9001'].stock.fibre??0).toBe(0);
    expect(retried.ledger.locations['basse_rive-warehouse'].stock.fibre).toBe(2);
    expect(retried.world.shipments[0].physicalDelivered).toBe(true);
    const replay=syncWorkshopLedgerTransitions(previousWorld,arrivedWorld,retried.ledger);
    expect(replay.success).toBe(true);
    expect(replay.ledger.locations['basse_rive-warehouse'].stock.fibre).toBe(2);
  });

  it('reprend une allocation physique sauvegardée sans rejouer le transfert', () => {
    const initial = initialEconomy();
    const deposit = depositSettlementMaterial(initial.logistics, {
      transactionId: 'seed-resume-fibre-001', locationId: 'basse_rive-warehouse', material: 'fibre', amount: 12,
    });
    initial.logistics = deposit.state;
    initial.community.settlements.basse_rive.stock.fibre = 0;
    initial.hour = 8;
    const started = advanceEconomyHour(initial);
    const task = started.community.residents.find(resident => resident.id === 'yuna')!.workTask!;
    const saved = JSON.parse(JSON.stringify(started)) as typeof started;
    const resumed = advanceEconomyHour(saved);

    expect(resumed.community.residents.find(resident => resident.id === 'yuna')?.workTask?.id).toBe(task.id);
    expect(resumed.logistics.locations['basse_rive-warehouse'].stock.fibre).toBe(10);
    expect(resumed.logistics.locations['workshop-basse_rive-yuna'].stock.fibre).toBe(2);
    expect(Object.values(resumed.logistics.reservations).filter(reservation => reservation.purpose.includes(task.id))).toHaveLength(2);
    expect(Object.keys(resumed.logistics.transactionReceipts).filter(id => id.startsWith('source-transfer-'))).toHaveLength(1);
  });

});
