import type { Material, Profession, VillageKey } from './villages';

export type WorkshopOrderStatus = 'queued' | 'active' | 'paused' | 'blocked' | 'completed' | 'cancelled';
export type WorkshopOrderAction = 'pause' | 'resume' | 'cancel';
export type WorkshopOrderEventKind = 'created' | 'reserved' | 'completed' | 'paused' | 'resumed' | 'cancelled' | 'blocked';

export interface WorkshopOrderEvent {
  kind: WorkshopOrderEventKind;
  day: number;
  hour: number;
  note: string;
}

/** A durable player instruction. One reserved batch always maps to one live WorkshopTask. */
export interface WorkshopOrder {
  id: string;
  village: VillageKey;
  workplace: string;
  profession: Profession;
  recipeId: string;
  output: Material;
  priority: 1 | 2 | 3;
  targetBatches: number;
  completedBatches: number;
  reservedBatches: number;
  /** Exact in-flight task identities; counts alone cannot make replay idempotent. */
  reservedTaskIds: string[];
  completedTaskIds: string[];
  status: WorkshopOrderStatus;
  blockedReason?: string;
  createdDay: number;
  createdHour: number;
  history: WorkshopOrderEvent[];
}

export interface WorkshopOrderRecipe {
  id: string;
  profession: Profession;
  label: string;
  output: Material;
  startHours: readonly number[];
  inputs: Partial<Record<Material, number>>;
  outputs: Partial<Record<Material, number>>;
  minimumRemaining?: Partial<Record<Material, number>>;
  target?: 'warehouse' | 'market';
}

export interface CreateWorkshopOrderCommand {
  village: VillageKey;
  workplace: string;
  profession: Profession;
  recipeId: string;
  targetBatches: number;
  priority: number;
  day: number;
  hour: number;
}

export interface WorkshopOrderMutation {
  orders: WorkshopOrder[];
  nextOrderId: number;
  order?: WorkshopOrder;
  success: boolean;
  message: string;
}

const orderRecipe = (
  id: string,
  profession: Profession,
  label: string,
  output: Material,
  startHours: readonly number[],
  inputs: Partial<Record<Material, number>>,
  outputs: Partial<Record<Material, number>>,
  minimumRemaining?: Partial<Record<Material, number>>,
): WorkshopOrderRecipe => ({ id, profession, label, output, startHours, inputs, outputs, ...(minimumRemaining ? { minimumRemaining } : {}) });

/** Recipes currently exposed to persistent player orders. Dynamic harvest/restock recipes stay autonomous for now. */
export const WORKSHOP_ORDER_RECIPES: readonly WorkshopOrderRecipe[] = [
  orderRecipe('hemp_breaking', 'teilleur', 'Teillage et séparation des fibres', 'fibre', [8, 14], { tige_chanvre: 2 }, { fibre: 2, chenevotte: 2, poussiere_chanvre: 1 }),
  orderRecipe('oil_press', 'pressier', 'Pressage des graines en huile', 'huile_chanvre', [8, 14], { chanvre_graine: 2 }, { huile_chanvre: 2 }),
  orderRecipe('herbal_soap', 'herboriste', 'Fabrication du savon', 'savon', [8, 14], { huile_chanvre: 1, eau: 1 }, { savon: 1 }),
  orderRecipe('herbal_balm', 'herboriste', 'Préparation du baume', 'baume', [10], { huile_chanvre: 1, eau: 1 }, { baume: 1 }),
  orderRecipe('flour_milling', 'meunier', 'Mouture du blé', 'farine', [6, 9, 14, 15], { ble: 2 }, { farine: 1 }, { ble: 2 }),
  orderRecipe('paper_pulp', 'papetier', 'Pressage des feuilles de papier', 'papier', [9], { poussiere_chanvre: 1, chenevotte: 1, eau: 1 }, { papier: 3 }),
  orderRecipe('bakery_bread', 'boulanger', 'Cuisson du pain', 'pain', [9, 15], { farine: 1 }, { pain: 3 }),
  orderRecipe('spinning', 'fileuse', 'Filage des fibres', 'fil', [9, 15], { fibre: 2 }, { fil: 4 }),
  orderRecipe('weaving', 'tisserand', 'Tissage de la toile', 'toile', [9, 15], { fil: 2 }, { toile: 2 }),
  orderRecipe('rope_making', 'cordier', 'Torsion des fibres en corde', 'corde', [8, 14], { fibre: 2 }, { corde: 1 }),
  orderRecipe('tailoring', 'tailleur', 'Confection des vêtements', 'vetement', [8, 14], { toile: 2, fil: 2 }, { vetement: 2 }),
  orderRecipe('hemp_lime_blocks', 'macon', 'Moulage des blocs chanvrelime', 'bloc_chanvre', [9, 15], { chenevotte: 1, chaux: 1, eau: 1 }, { bloc_chanvre: 2 }),
  orderRecipe('hemp_insulation', 'macon', 'Préparation de l’isolant de chanvre', 'isolant_chanvre', [9, 15], { poussiere_chanvre: 1, chenevotte: 1, eau: 1 }, { isolant_chanvre: 2 }),
  orderRecipe('tool_handles', 'artisan', 'Fabrication des manches et éléments de charpente', 'manche_outil', [8, 14], { tige_chanvre: 1, corde: 1 }, { manche_outil: 1, element_charpente: 1 }),
  orderRecipe('hemp_panels', 'artisan', 'Assemblage des panneaux de construction', 'panneau', [8, 14], { bloc_chanvre: 1, corde: 1, fibre: 1 }, { panneau: 1 }),
  orderRecipe('hemp_insulation', 'artisan', 'Préparation de l’isolant de chanvre', 'isolant_chanvre', [8, 14], { poussiere_chanvre: 1, chenevotte: 1, eau: 1 }, { isolant_chanvre: 2 }),
  orderRecipe('tavern_bread', 'tavernier', 'Cuisson du pain pour la taverne', 'pain', [10, 14], { farine: 1 }, { pain: 3 }),
  orderRecipe('quarry_stone', 'carrier', 'Extraction de la pierre calcaire', 'pierre_calcaire', [8], {}, { pierre_calcaire: 2 }),
  orderRecipe('lime_kiln', 'carrier', 'Cuisson de la chaux au combustible de chanvre', 'chaux', [14], { pierre_calcaire: 1, tige_chanvre: 1 }, { chaux: 2 }),
];

const VALID_STATUSES: readonly WorkshopOrderStatus[] = ['queued', 'active', 'paused', 'blocked', 'completed', 'cancelled'];
const VALID_EVENT_KINDS: readonly WorkshopOrderEventKind[] = ['created', 'reserved', 'completed', 'paused', 'resumed', 'cancelled', 'blocked'];
const VILLAGES: readonly VillageKey[] = ['val_morne', 'basse_rive', 'hautes_tiges'];
const VALID_PROFESSIONS: readonly Profession[] = ['cultivateur','teilleur','papetier','meunier','boulanger','fileuse','tisserand','cordier','tailleur','carrier','macon','tavernier','marchand','herboriste','pressier','artisan','habitant','mendiant'];
const safeDay = (value: unknown, fallback = 1) => Number.isSafeInteger(value) && Number(value) >= 1 ? Number(value) : fallback;
const safeHour = (value: unknown, fallback = 0) => Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 23 ? Number(value) : fallback;
const pushHistory = (order: WorkshopOrder, event: WorkshopOrderEvent) => [...order.history, event].slice(-24);

export function getWorkshopOrderRecipe(recipeId: string, profession?: Profession): WorkshopOrderRecipe | undefined {
  return WORKSHOP_ORDER_RECIPES.find(recipe => recipe.id === recipeId && (profession === undefined || recipe.profession === profession));
}

export function getWorkshopOrderRecipesForProfession(profession: Profession): readonly WorkshopOrderRecipe[] {
  return WORKSHOP_ORDER_RECIPES.filter(recipe => recipe.profession === profession);
}

export function normalizeWorkshopOrders(value: unknown): WorkshopOrder[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: WorkshopOrder[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const village = item.village as VillageKey;
    const profession = item.profession as Profession;
    const recipeId = typeof item.recipeId === 'string' ? item.recipeId : '';
    const definition = getWorkshopOrderRecipe(recipeId, profession);
    const workplace = typeof item.workplace === 'string' ? item.workplace.trim() : '';
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,79}$/.test(id) || seen.has(id)
      || !VILLAGES.includes(village) || !VALID_PROFESSIONS.includes(profession) || !definition
      || !workplace || workplace.length > 120) continue;
    const targetBatches = Number.isSafeInteger(item.targetBatches) ? Number(item.targetBatches) : 0;
    if (targetBatches < 1 || targetBatches > 999) continue;
    const completedBatches = Number.isSafeInteger(item.completedBatches) ? Number(item.completedBatches) : 0;
    const reservedTaskIds = Array.isArray(item.reservedTaskIds) ? item.reservedTaskIds.filter((taskId): taskId is string => typeof taskId === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/.test(taskId)).slice(-999) : [];
    const completedTaskIds = Array.isArray(item.completedTaskIds) ? item.completedTaskIds.filter((taskId): taskId is string => typeof taskId === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/.test(taskId)).slice(-999) : [];
    const reservedBatches = reservedTaskIds.length;
    if (completedBatches < 0 || completedBatches > targetBatches || reservedBatches < 0 || completedBatches + reservedBatches > targetBatches
      || new Set(reservedTaskIds).size !== reservedTaskIds.length || new Set(completedTaskIds).size !== completedTaskIds.length
      || reservedTaskIds.some(taskId => completedTaskIds.includes(taskId))) continue;
    let status = item.status as WorkshopOrderStatus;
    if (!VALID_STATUSES.includes(status)) continue;
    if (status === 'completed' && completedBatches < targetBatches) status = 'queued';
    if (status === 'blocked' && !(typeof item.blockedReason === 'string' && item.blockedReason.trim())) status = 'queued';
    const priority = Number.isInteger(item.priority) ? Number(item.priority) : 2;
    const history = Array.isArray(item.history) ? item.history.filter((entry): entry is WorkshopOrderEvent => {
      if (!entry || typeof entry !== 'object') return false;
      const event = entry as Record<string, unknown>;
      return VALID_EVENT_KINDS.includes(event.kind as WorkshopOrderEventKind)
        && Number.isSafeInteger(event.day) && Number(event.day) >= 1
        && Number.isInteger(event.hour) && Number(event.hour) >= 0 && Number(event.hour) <= 23
        && typeof event.note === 'string' && event.note.length <= 240;
    }).slice(-24) : [];
    const order: WorkshopOrder = {
      id, village, workplace, profession, recipeId, output: definition.output,
      priority: Math.max(1, Math.min(3, priority)) as 1 | 2 | 3,
      targetBatches, completedBatches, reservedBatches, reservedTaskIds, completedTaskIds,
      status: completedBatches >= targetBatches ? 'completed' : status,
      createdDay: safeDay(item.createdDay), createdHour: safeHour(item.createdHour), history,
      ...(typeof item.blockedReason === 'string' && item.blockedReason.trim() ? { blockedReason: item.blockedReason.slice(0, 180) } : {}),
    };
    if (order.status !== 'blocked') delete order.blockedReason;
    seen.add(id);
    result.push(order);
  }
  if (result.length <= 300) return result;
  const open = result.filter(order => order.status !== 'completed' && order.status !== 'cancelled');
  const closed = result.filter(order => order.status === 'completed' || order.status === 'cancelled');
  return open.length >= 300 ? open : [...open, ...closed.slice(-(300 - open.length))];
}

export function createWorkshopOrder(
  ordersInput: readonly WorkshopOrder[],
  nextOrderId: number,
  command: CreateWorkshopOrderCommand,
): WorkshopOrderMutation {
  const orders = [...ordersInput];
  const definition = getWorkshopOrderRecipe(command.recipeId, command.profession);
  if (!VILLAGES.includes(command.village) || !definition
    || typeof command.workplace !== 'string' || !command.workplace.trim() || command.workplace.trim().length > 120
    || !Number.isSafeInteger(command.targetBatches) || command.targetBatches < 1 || command.targetBatches > 999
    || !Number.isInteger(command.priority) || command.priority < 1 || command.priority > 3
    || !Number.isSafeInteger(command.day) || command.day < 1 || !Number.isInteger(command.hour) || command.hour < 0 || command.hour > 23
    || !Number.isSafeInteger(nextOrderId) || nextOrderId < 1) {
    return { orders, nextOrderId, success: false, message: 'Ordre refusé : atelier, recette, quantité ou priorité invalide.' };
  }
  if (orders.length >= 300) {
    const removable = orders.findIndex(order => order.status === 'completed' || order.status === 'cancelled');
    if (removable < 0) return { orders, nextOrderId, success: false, message: 'File saturée : termine ou annule un ordre avant d’en ajouter un autre.' };
    orders.splice(removable, 1);
  }
  const id = `work-order-${nextOrderId}`;
  if (orders.some(order => order.id === id)) return { orders, nextOrderId, success: false, message: 'Ordre refusé : identifiant déjà utilisé.' };
  const order: WorkshopOrder = {
    id, village: command.village, workplace: command.workplace.trim(), profession: command.profession,
    recipeId: definition.id, output: definition.output, priority: command.priority as 1 | 2 | 3,
    targetBatches: command.targetBatches, completedBatches: 0, reservedBatches: 0, reservedTaskIds: [], completedTaskIds: [],
    status: 'queued', createdDay: command.day, createdHour: command.hour,
    history: [{ kind: 'created', day: command.day, hour: command.hour, note: `${command.targetBatches} lot(s) demandé(s) · priorité ${command.priority}.` }],
  };
  return { orders: [...orders, order], nextOrderId: nextOrderId + 1, order, success: true, message: `Ordre ${id} ajouté à ${order.workplace}.` };
}

export function changeWorkshopOrderState(
  ordersInput: readonly WorkshopOrder[],
  orderId: string,
  action: WorkshopOrderAction,
  day: number,
  hour: number,
): WorkshopOrderMutation {
  let found = false;
  const orders = ordersInput.map(order => {
    if (order.id !== orderId) return order;
    found = true;
    if (action === 'pause') {
      if (order.status === 'completed' || order.status === 'cancelled') return order;
      const next = { ...order, status: 'paused' as const, blockedReason: undefined };
      next.history = pushHistory(order, { kind: 'paused', day: safeDay(day), hour: safeHour(hour), note: order.reservedBatches ? 'Les lots déjà engagés iront à leur terme.' : 'En attente de reprise manuelle.' });
      return next;
    }
    if (action === 'resume') {
      if (order.status === 'completed' || order.status === 'cancelled') return order;
      const next = { ...order, status: order.reservedBatches ? 'active' as const : 'queued' as const, blockedReason: undefined };
      next.history = pushHistory(order, { kind: 'resumed', day: safeDay(day), hour: safeHour(hour), note: 'Ordre remis dans la file.' });
      return next;
    }
    if (order.status === 'completed' || order.status === 'cancelled') return order;
    const next = { ...order, status: 'cancelled' as const, blockedReason: undefined };
    next.history = pushHistory(order, { kind: 'cancelled', day: safeDay(day), hour: safeHour(hour), note: order.reservedBatches ? 'Arrêt des nouveaux lots ; les lots engagés se terminent.' : 'Aucun lot engagé.' });
    return next;
  });
  return { orders, nextOrderId: nextWorkshopOrderId(undefined, orders), success: found, message: found ? 'État de l’ordre mis à jour.' : 'Ordre introuvable.' };
}

export function selectWorkshopOrder(
  orders: readonly WorkshopOrder[],
  resident: { village: VillageKey; workplace: string; profession: Profession },
  hour: number,
): WorkshopOrder | undefined {
  return orders
    .filter(order => order.village === resident.village && order.workplace === resident.workplace
      && order.profession === resident.profession && (order.status === 'queued' || order.status === 'active' || order.status === 'blocked')
      && order.completedBatches + order.reservedBatches < order.targetBatches
      && Boolean(getWorkshopOrderRecipe(order.recipeId, resident.profession)?.startHours.includes(hour)))
    .sort((a, b) => a.priority - b.priority || a.createdDay - b.createdDay || a.createdHour - b.createdHour || a.id.localeCompare(b.id, 'en'))[0];
}

export function hasManagedWorkshopOrders(
  orders: readonly WorkshopOrder[],
  resident: { village: VillageKey; workplace: string; profession: Profession },
): boolean {
  return orders.some(order => order.village === resident.village && order.workplace === resident.workplace
    && order.profession === resident.profession && order.status !== 'cancelled' && order.status !== 'completed');
}

export function reserveWorkshopOrderBatch(ordersInput: readonly WorkshopOrder[], orderId: string, taskId: string, day: number, hour: number): WorkshopOrder[] {
  return ordersInput.map(order => {
    if (order.id !== orderId || !['queued', 'active', 'blocked'].includes(order.status)
      || !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/.test(taskId)
      || order.reservedTaskIds.includes(taskId) || order.completedTaskIds.includes(taskId)
      || order.completedBatches + order.reservedBatches >= order.targetBatches) return order;
    const reservedTaskIds = [...order.reservedTaskIds, taskId];
    const next = { ...order, reservedTaskIds, reservedBatches: reservedTaskIds.length, status: 'active' as const, blockedReason: undefined };
    next.history = pushHistory(order, { kind: 'reserved', day: safeDay(day), hour: safeHour(hour), note: `Lot engagé (${next.completedBatches + next.reservedBatches}/${order.targetBatches}).` });
    return next;
  });
}

export function completeWorkshopOrderBatch(ordersInput: readonly WorkshopOrder[], orderId: string, taskId: string, day: number, hour: number): WorkshopOrder[] {
  return ordersInput.map(order => {
    if (order.id !== orderId || !order.reservedTaskIds.includes(taskId) || order.completedTaskIds.includes(taskId)) return order;
    const reservedTaskIds = order.reservedTaskIds.filter(id => id !== taskId);
    const completedTaskIds = [...order.completedTaskIds, taskId].slice(-999);
    const completedBatches = order.completedBatches + 1;
    const reservedBatches = reservedTaskIds.length;
    let status = order.status;
    if (completedBatches >= order.targetBatches) status = 'completed';
    else if (status !== 'paused' && status !== 'cancelled') status = reservedBatches > 0 ? 'active' : 'queued';
    const next: WorkshopOrder = { ...order, completedBatches, reservedBatches, reservedTaskIds, completedTaskIds, status };
    next.history = pushHistory(order, { kind: 'completed', day: safeDay(day), hour: safeHour(hour), note: `Lot validé (${completedBatches}/${order.targetBatches}).` });
    return next;
  });
}

export function blockWorkshopOrder(ordersInput: readonly WorkshopOrder[], orderId: string, reason: string, day: number, hour: number): WorkshopOrder[] {
  return ordersInput.map(order => {
    if (order.id !== orderId || order.status === 'paused' || order.status === 'cancelled' || order.status === 'completed') return order;
    const blockedReason = reason.trim().slice(0, 180) || 'Condition de démarrage non satisfaite.';
    if (order.status === 'blocked' && order.blockedReason === blockedReason) return order;
    const next: WorkshopOrder = { ...order, status: 'blocked', blockedReason };
    next.history = pushHistory(order, { kind: 'blocked', day: safeDay(day), hour: safeHour(hour), note: blockedReason });
    return next;
  });
}

export function reconcileWorkshopOrderReservations(
  orders: readonly WorkshopOrder[],
  activeOrderIds: ReadonlyMap<string, readonly string[]>,
): WorkshopOrder[] {
  return orders.map(order => {
    const taskIds = [...new Set(activeOrderIds.get(order.id) ?? [])].filter(id => /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/.test(id));
    const boundedIds = taskIds.slice(0, Math.max(0, order.targetBatches - order.completedBatches));
    const bounded = boundedIds.length;
    let status = order.status;
    if (order.completedBatches >= order.targetBatches) status = 'completed';
    else if (status === 'active' && bounded === 0) status = 'queued';
    else if (status === 'queued' && bounded > 0) status = 'active';
    return { ...order, reservedBatches: bounded, reservedTaskIds: boundedIds, status };
  });
}

export function nextWorkshopOrderId(value: unknown, orders: readonly WorkshopOrder[]): number {
  const stored = Number.isSafeInteger(value) && Number(value) >= 1 ? Number(value) : 1;
  const maxExisting = orders.reduce((max, order) => {
    const match = /^work-order-(\d+)$/.exec(order.id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return Math.max(stored, maxExisting + 1);
}
