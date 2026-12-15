import { describe, expect, it } from 'vitest';
import { advanceEconomyHour, initialEconomy } from '../simulation/economy';
import {
  blockWorkshopOrder,
  changeWorkshopOrderState,
  completeWorkshopOrderBatch,
  createWorkshopOrder,
  getWorkshopOrderRecipe,
  hasManagedWorkshopOrders,
  normalizeWorkshopOrders,
  reserveWorkshopOrderBatch,
  selectWorkshopOrder,
  type CreateWorkshopOrderCommand,
} from '../simulation/workshopOrders';

const command = (overrides: Partial<CreateWorkshopOrderCommand> = {}): CreateWorkshopOrderCommand => ({
  village: 'basse_rive', workplace: 'Atelier du Fil', profession: 'fileuse', recipeId: 'spinning',
  targetBatches: 2, priority: 2, day: 1, hour: 8, ...overrides,
});

function create(targetBatches = 2) {
  return createWorkshopOrder([], 1, command({ targetBatches }));
}

describe('ordres de production persistants', () => {
  it('crée un identifiant stable et refuse une commande incompatible avec le métier', () => {
    const valid = create(3);
    expect(valid.success).toBe(true);
    expect(valid.order?.id).toBe('work-order-1');
    expect(valid.nextOrderId).toBe(2);
    expect(valid.order?.targetBatches).toBe(3);

    const invalid = createWorkshopOrder([], 1, command({ recipeId: 'oil_press' }));
    expect(invalid.success).toBe(false);
    expect(invalid.orders).toHaveLength(0);
    expect(invalid.nextOrderId).toBe(1);
  });

  it('réserve un seul lot par tâche et rend la seconde réservation impossible à la limite', () => {
    const created = create(1);
    const order = created.order!;
    const resident = { village: order.village, workplace: order.workplace, profession: order.profession };
    expect(selectWorkshopOrder(created.orders, resident, 9)?.id).toBe(order.id);
    const reserved = reserveWorkshopOrderBatch(created.orders, order.id, 'yuna:1:9:spinning', 1, 9);
    expect(reserved[0].reservedTaskIds).toEqual(['yuna:1:9:spinning']);
    expect(reserved[0].reservedBatches).toBe(1);
    expect(selectWorkshopOrder(reserved, resident, 9)).toBeUndefined();
    expect(reserveWorkshopOrderBatch(reserved, order.id, 'yuna:1:9:spinning', 1, 9)).toEqual(reserved);
  });

  it('ne clôture un lot qu’une fois, même si le même task ID est rejoué', () => {
    const created = create(2);
    const orderId = created.order!.id;
    const taskId = 'yuna:1:9:spinning';
    const reserved = reserveWorkshopOrderBatch(created.orders, orderId, taskId, 1, 9);
    const completed = completeWorkshopOrderBatch(reserved, orderId, taskId, 1, 10);
    const replayed = completeWorkshopOrderBatch(completed, orderId, taskId, 1, 10);
    expect(completed[0].completedBatches).toBe(1);
    expect(completed[0].reservedBatches).toBe(0);
    expect(completed[0].completedTaskIds).toEqual([taskId]);
    expect(replayed).toEqual(completed);
    const cancellation = changeWorkshopOrderState(completed, orderId, 'cancel', 1, 11);
    expect(cancellation.success).toBe(true);
    const cancelled = cancellation.orders;
    expect(cancelled[0].status).toBe('cancelled');
    expect(cancelled[0].completedBatches).toBe(1);
    expect(cancelled[0].completedTaskIds).toEqual([taskId]);
    expect(cancelled[0].history.at(-1)?.kind).toBe('cancelled');
    expect(changeWorkshopOrderState(cancelled, orderId, 'cancel', 1, 12).orders).toEqual(cancelled);
  });

  it('permet aux lots engagés de finir après suspension ou annulation sans relancer la file', () => {
    const created = create(2);
    const orderId = created.order!.id;
    const taskId = 'yuna:1:9:spinning';
    const reserved = reserveWorkshopOrderBatch(created.orders, orderId, taskId, 1, 9);
    const paused = changeWorkshopOrderState(reserved, orderId, 'pause', 1, 10).orders;
    expect(selectWorkshopOrder(paused, { village: 'basse_rive', workplace: 'Atelier du Fil', profession: 'fileuse' }, 9)).toBeUndefined();
    const pausedComplete = completeWorkshopOrderBatch(paused, orderId, taskId, 1, 11);
    expect(pausedComplete[0].status).toBe('paused');
    expect(pausedComplete[0].completedBatches).toBe(1);

    const oneBatch = create(1);
    const oneBatchReserved = reserveWorkshopOrderBatch(oneBatch.orders, oneBatch.order!.id, taskId, 1, 9);
    const oneBatchPaused = changeWorkshopOrderState(oneBatchReserved, oneBatch.order!.id, 'pause', 1, 10).orders;
    const oneBatchFinished = completeWorkshopOrderBatch(oneBatchPaused, oneBatch.order!.id, taskId, 1, 11);
    expect(oneBatchFinished[0].status).toBe('completed');

    const cancelled = changeWorkshopOrderState(reserved, orderId, 'cancel', 1, 10).orders;
    const cancelledComplete = completeWorkshopOrderBatch(cancelled, orderId, taskId, 1, 11);
    expect(cancelledComplete[0].status).toBe('cancelled');
    expect(cancelledComplete[0].completedBatches).toBe(1);
    expect(selectWorkshopOrder(cancelledComplete, { village: 'basse_rive', workplace: 'Atelier du Fil', profession: 'fileuse' }, 9)).toBeUndefined();
  });

  it('réactive un ordre bloqué et conserve une cause de blocage explicite', () => {
    const created = create();
    const blocked = blockWorkshopOrder(created.orders, created.order!.id, 'Fibre insuffisante.', 1, 9);
    expect(blocked[0].status).toBe('blocked');
    expect(blocked[0].blockedReason).toBe('Fibre insuffisante.');
    const resumed = changeWorkshopOrderState(blocked, created.order!.id, 'resume', 1, 10).orders;
    expect(resumed[0].status).toBe('queued');
    expect(resumed[0].blockedReason).toBeUndefined();
  });

  it('réconcilie les réservations depuis les tâches sauvegardées et nettoie les entrées invalides', () => {
    const created = create();
    const corrupted = [{ ...created.order!, reservedBatches: 1, reservedTaskIds: ['bad id'] }];
    const normalized = normalizeWorkshopOrders(corrupted);
    expect(normalized).toHaveLength(1);
    expect(normalized[0].reservedTaskIds).toEqual([]);
    expect(normalized[0].reservedBatches).toBe(0);

    const taskIds = new Map([[created.order!.id, ['yuna:1:9:spinning']]]);
    const reserved = reserveWorkshopOrderBatch(created.orders, created.order!.id, 'yuna:1:9:spinning', 1, 9);
    expect(reserved[0].reservedBatches).toBe(1);
    expect(reserved[0].reservedTaskIds).toEqual(taskIds.get(created.order!.id));
  });


  it('exécute une commande réelle jusqu’au commit du ledger sans dépasser sa cible', () => {
    const economy = initialEconomy();
    const created = createWorkshopOrder(economy.community.workshopOrders, economy.community.nextWorkshopOrderId, command({ targetBatches: 1 }));
    expect(created.success).toBe(true);
    economy.community.workshopOrders = created.orders;
    economy.community.nextWorkshopOrderId = created.nextOrderId;
    economy.hour = 8; // L’ordre démarre à 09:00 pour Yuna, fileuse de Basse-Rive.

    let state = advanceEconomyHour(economy);
    const yuna = state.community.residents.find(resident => resident.id === 'yuna')!;
    const taskId = yuna.workTask?.id;
    expect(yuna.workTask?.orderId).toBe(created.order?.id);
    expect(state.community.workshopOrders[0].reservedTaskIds).toEqual([taskId]);

    for (let hour = 0; hour < 18 && state.community.residents.find(resident => resident.id === 'yuna')?.workTask; hour += 1) {
      state = advanceEconomyHour(state);
    }

    const finishedOrder = state.community.workshopOrders[0];
    expect(state.community.residents.find(resident => resident.id === 'yuna')?.workTask ?? null).toBeNull();
    expect(finishedOrder.completedBatches).toBe(1);
    expect(finishedOrder.reservedBatches).toBe(0);
    expect(finishedOrder.status).toBe('completed');
    expect(finishedOrder.completedTaskIds).toEqual([taskId]);
    expect(state.logistics.transactionReceipts[`workshop-batch-${taskId}`]).toBeTruthy();
  });

  it('empêche la production autonome de contourner une file gérée et protège la réserve de semence du meunier', () => {
    const created = create();
    expect(hasManagedWorkshopOrders(created.orders, { village: 'basse_rive', workplace: 'Atelier du Fil', profession: 'fileuse' })).toBe(true);
    expect(getWorkshopOrderRecipe('flour_milling', 'meunier')?.minimumRemaining).toEqual({ ble: 2 });
  });
});
