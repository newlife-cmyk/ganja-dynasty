/**
 * Deterministic, serializable stock ledger for physical village locations.
 *
 * This module is deliberately independent from rendering and NPC movement.
 * It provides atomic reservation and transfer primitives that can be wired
 * into workshop tasks and shipment delivery without making visual objects
 * authoritative.
 */
import { MATERIALS } from './villages';
import type { Material, VillageKey } from './villages';

export type StorageKind = 'warehouse' | 'workshop' | 'market' | 'loading_bay' | 'transit';
export interface StorageLocation {
  id: string;
  village: VillageKey;
  kind: StorageKind;
  capacity: number;
  stock: Partial<Record<Material, number>>;
}
export interface MaterialReservation {
  id: string;
  locationId: string;
  material: Material;
  amount: number;
  purpose: string;
  status: 'reserved' | 'consumed' | 'released';
}
export interface MaterialLedgerState {
  locations: Record<string, StorageLocation>;
  reservations: Record<string, MaterialReservation>;
  /** Durable idempotency receipts. Keep these in save data; do not prune casually. */
  transactionReceipts: Record<string, string>;
}
export interface LedgerResult {
  state: MaterialLedgerState;
  success: boolean;
  duplicate: boolean;
  message: string;
}
export interface ReserveMaterialCommand {
  reservationId: string;
  locationId: string;
  material: Material;
  amount: number;
  purpose: string;
}
export interface TransferMaterialCommand {
  transactionId: string;
  fromLocationId: string;
  toLocationId: string;
  material: Material;
  amount: number;
  reservationId?: string;
}

export interface PhysicalExportAllocation {
  locationId: string;
  amount: number;
}

export interface ExportPhysicalMaterialCommand {
  transactionId: string;
  village: VillageKey;
  material: Material;
  amount: number;
  allocations: readonly PhysicalExportAllocation[];
}

/**
 * Derived active-reservation totals are cached per immutable ledger snapshot.
 * Ledger writes always return a new snapshot; callers must not mutate returned
 * state objects directly. This keeps stock availability O(1) without adding
 * derived/cache fields to persisted save data.
 */
const reservationTotalsCache = new WeakMap<MaterialLedgerState, Map<string, number>>();
const MUTABLE_LEDGER_DRAFT = Symbol('mutable-material-ledger-draft');
type InternalDraft = MaterialLedgerState & { [MUTABLE_LEDGER_DRAFT]?: true };
const isMutableDraft = (state: MaterialLedgerState): state is InternalDraft =>
  (state as InternalDraft)[MUTABLE_LEDGER_DRAFT] === true;
const reservationKey = (locationId: string, material: Material): string => `${locationId}\u0000${material}`;
function reservationTotals(state: MaterialLedgerState): Map<string, number> {
  const cached = reservationTotalsCache.get(state);
  if (cached) return cached;
  const totals = new Map<string, number>();
  for (const reservation of Object.values(state.reservations)) {
    if (reservation.status !== 'reserved') continue;
    const key = reservationKey(reservation.locationId, reservation.material);
    totals.set(key, (totals.get(key) ?? 0) + reservation.amount);
  }
  reservationTotalsCache.set(state, totals);
  return totals;
}
function adjustReservationTotal(state: MaterialLedgerState, locationId: string, material: Material, delta: number): void {
  const totals = reservationTotals(state);
  const key = reservationKey(locationId, material);
  const next = (totals.get(key) ?? 0) + delta;
  if (next <= 0.000001) totals.delete(key);
  else totals.set(key, next);
}
export function getReservedMaterialAmount(state: MaterialLedgerState, locationId: string, material: Material): number {
  return reservationTotals(state).get(reservationKey(locationId, material)) ?? 0;
}
const cloneState = (state: MaterialLedgerState): MaterialLedgerState => {
  // During a bridge batch, the caller owns this private draft and intermediate
  // API results never escape. Reuse its copied indexes rather than copying the
  // growing reservation/receipt dictionaries for every operation in the tick.
  if (isMutableDraft(state)) return state;
  const next: MaterialLedgerState = {
    locations: { ...state.locations },
    reservations: { ...state.reservations },
    transactionReceipts: { ...state.transactionReceipts },
  };
  reservationTotalsCache.set(next, new Map(reservationTotals(state)));
  return next;
};
function cloneLocationForWrite(state: MaterialLedgerState, locationId: string): StorageLocation {
  const location = state.locations[locationId];
  const next = { ...location, stock: { ...location.stock } };
  state.locations[locationId] = next;
  return next;
}
/**
 * Starts a private, tick-scoped mutable ledger draft. Only the workshop bridge
 * uses this API; it commits by sealing the draft after all transitions succeed.
 * Standalone ledger operations keep their immutable return-value semantics.
 */
export function cloneMaterialLedgerState(state: MaterialLedgerState): MaterialLedgerState {
  if (isMutableDraft(state)) return state;
  const draft = cloneState(state) as InternalDraft;
  Object.defineProperty(draft, MUTABLE_LEDGER_DRAFT, { value: true, configurable: true, enumerable: false });
  return draft;
}
export function sealMaterialLedgerState(state: MaterialLedgerState): MaterialLedgerState {
  if (isMutableDraft(state)) delete (state as InternalDraft)[MUTABLE_LEDGER_DRAFT];
  return state;
}
const unchanged = (state: MaterialLedgerState, message: string, success = false, duplicate = false): LedgerResult =>
  ({ state, success, duplicate, message });
const validAmount = (amount: number): boolean => Number.isSafeInteger(amount) && amount > 0;
const MATERIAL_SET = new Set<string>(MATERIALS);
const VILLAGE_SET = new Set<string>(['val_morne', 'basse_rive', 'hautes_tiges']);
const STORAGE_KIND_SET = new Set<string>(['warehouse', 'workshop', 'market', 'loading_bay', 'transit']);
const SAFE_ID = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/;
const validId = (value: unknown): value is string => typeof value === 'string' && SAFE_ID.test(value);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const validStock = (value: unknown): value is Partial<Record<Material, number>> =>
  isRecord(value) && Object.entries(value).every(([material, amount]) =>
    MATERIAL_SET.has(material) && Number.isSafeInteger(amount) && (amount as number) >= 0);
const validLocation = (value: unknown, id: string): value is StorageLocation => {
  if (!isRecord(value)) return false;
  const location = value as unknown as StorageLocation;
  return location.id === id && validId(location.id)
    && VILLAGE_SET.has(location.village) && STORAGE_KIND_SET.has(location.kind)
    && Number.isSafeInteger(location.capacity) && location.capacity > 0
    && validStock(location.stock) && usedCapacity(location) <= location.capacity;
};
const usedCapacity = (location: StorageLocation): number =>
  Object.values(location.stock).reduce((sum, amount) => sum + (amount ?? 0), 0);
const reservedAt = (state: MaterialLedgerState, locationId: string, material: Material, exceptId?: string): number => {
  const total = getReservedMaterialAmount(state, locationId, material);
  const except = exceptId ? state.reservations[exceptId] : undefined;
  return Math.max(0, total - (except?.status === 'reserved' ? except.amount : 0));
};

export function createMaterialLedger(locations: readonly StorageLocation[] = []): MaterialLedgerState {
  const indexed: Record<string, StorageLocation> = {};
  for (const location of locations) {
    if (!validId(location.id) || Object.hasOwn(indexed, location.id)
      || !VILLAGE_SET.has(location.village) || !STORAGE_KIND_SET.has(location.kind)
      || !Number.isSafeInteger(location.capacity) || location.capacity < 1
      || !validStock(location.stock) || usedCapacity(location) > location.capacity) {
      throw new Error(`Invalid storage location: ${location.id || '(empty id)'}`);
    }
    indexed[location.id] = { ...location, stock: { ...location.stock } };
  }
  return { locations: indexed, reservations: {}, transactionReceipts: {} };
}

export function availableMaterial(
  state: MaterialLedgerState,
  locationId: string,
  material: Material,
): number {
  const location = state.locations[locationId];
  if (!location) return 0;
  return Math.max(0, (location.stock[material] ?? 0) - reservedAt(state, locationId, material));
}

/** Reserves stock without moving it. Replaying the same ID and payload is safe. */
export function reserveMaterial(state: MaterialLedgerState, command: ReserveMaterialCommand): LedgerResult {
  const id = command.reservationId?.trim() ?? '';
  if (!validId(id) || id.length < 6 || !MATERIAL_SET.has(command.material)
    || !validId(command.locationId) || !validAmount(command.amount)
    || typeof command.purpose !== 'string' || !command.purpose.trim() || command.purpose.length > 240) {
    return unchanged(state, 'Réservation refusée : identifiant, quantité ou motif invalide.');
  }
  const existing = state.reservations[id];
  if (existing) {
    const same = existing.locationId === command.locationId && existing.material === command.material
      && existing.amount === command.amount && existing.purpose === command.purpose;
    const replayable = same && existing.status === 'reserved';
    return unchanged(state,
      replayable ? 'Réservation déjà enregistrée.' : 'Identifiant de réservation déjà utilisé ou réservation clôturée.',
      replayable, replayable);
  }
  const location = state.locations[command.locationId];
  if (!location) return unchanged(state, 'Réservation refusée : dépôt introuvable.');
  if (availableMaterial(state, command.locationId, command.material) < command.amount) {
    return unchanged(state, 'Réservation refusée : stock disponible insuffisant.');
  }
  const next = cloneState(state);
  next.reservations[id] = {
    id, locationId: command.locationId, material: command.material,
    amount: command.amount, purpose: command.purpose, status: 'reserved',
  };
  adjustReservationTotal(next, command.locationId, command.material, command.amount);
  return { state: next, success: true, duplicate: false, message: 'Stock réservé.' };
}

/** Releases a reservation exactly once; consumed/released reservations cannot be reopened. */
export function releaseMaterialReservation(state: MaterialLedgerState, reservationId: string): LedgerResult {
  const reservation = state.reservations[reservationId];
  if (!reservation) return unchanged(state, 'Libération refusée : réservation introuvable.');
  if (reservation.status === 'released') return unchanged(state, 'Réservation déjà libérée.', true, true);
  if (reservation.status === 'consumed') return unchanged(state, 'Libération refusée : stock déjà consommé.');
  const next = cloneState(state);
  next.reservations[reservationId] = { ...reservation, status: 'released' };
  adjustReservationTotal(next, reservation.locationId, reservation.material, -reservation.amount);
  return { state: next, success: true, duplicate: false, message: 'Réservation libérée.' };
}

/**
 * Atomically moves material between locations. A supplied reservation must
 * match the source, material and exact quantity. Receipts make retries safe.
 */
export function transferMaterial(state: MaterialLedgerState, command: TransferMaterialCommand): LedgerResult {
  const transactionId = command.transactionId?.trim() ?? '';
  if (!validId(transactionId) || transactionId.length < 8 || !validId(command.fromLocationId)
    || !validId(command.toLocationId) || !MATERIAL_SET.has(command.material)
    || (command.reservationId !== undefined && !validId(command.reservationId))
    || !validAmount(command.amount) || command.fromLocationId === command.toLocationId) {
    return unchanged(state, 'Transfert refusé : commande invalide.');
  }
  const signature = JSON.stringify({
    from: command.fromLocationId, to: command.toLocationId,
    material: command.material, amount: command.amount,
    reservationId: command.reservationId ?? null,
  });
  const receipt = state.transactionReceipts[transactionId];
  if (receipt !== undefined) {
    const replayable = receipt === signature;
    return unchanged(state,
      replayable ? 'Transfert déjà enregistré.' : 'Identifiant de transaction déjà utilisé pour un autre transfert.',
      replayable, replayable);
  }
  const source = state.locations[command.fromLocationId];
  const destination = state.locations[command.toLocationId];
  if (!source || !destination) return unchanged(state, 'Transfert refusé : dépôt source ou destination introuvable.');
  let reservation: MaterialReservation | undefined;
  if (command.reservationId) {
    reservation = state.reservations[command.reservationId];
    if (!reservation || reservation.status !== 'reserved'
      || reservation.locationId !== source.id || reservation.material !== command.material
      || reservation.amount !== command.amount) {
      return unchanged(state, 'Transfert refusé : réservation absente ou incompatible.');
    }
  }
  const available = reservation
    ? (source.stock[command.material] ?? 0) - reservedAt(state, source.id, command.material, reservation.id)
    : availableMaterial(state, source.id, command.material);
  if (available < command.amount) return unchanged(state, 'Transfert refusé : stock source insuffisant.');
  if (usedCapacity(destination) + command.amount > destination.capacity) {
    return unchanged(state, 'Transfert refusé : capacité de destination dépassée.');
  }

  const next = cloneState(state);
  const nextSource = cloneLocationForWrite(next, source.id);
  const nextDestination = cloneLocationForWrite(next, destination.id);
  nextSource.stock[command.material] = (nextSource.stock[command.material] ?? 0) - command.amount;
  nextDestination.stock[command.material] = (nextDestination.stock[command.material] ?? 0) + command.amount;
  if (reservation) {
    next.reservations[reservation.id] = { ...reservation, status: 'consumed' };
    adjustReservationTotal(next, reservation.locationId, reservation.material, -reservation.amount);
  }
  next.transactionReceipts[transactionId] = signature;
  return { state: next, success: true, duplicate: false, message: 'Transfert confirmé.' };
}

/**
 * Exports a reserved physical lot to the external regional buyer. The sale is
 * deliberately not modelled as an inter-village shipment: the units leave the
 * village ledger and a durable receipt records the source allocations.
 * Reservations and stock debits are committed in one immutable state change.
 */
export function exportPhysicalMaterial(
  state: MaterialLedgerState,
  command: ExportPhysicalMaterialCommand,
): LedgerResult {
  if (!command || typeof command !== 'object') return unchanged(state, 'Export refusé : commande absente.');
  const rawAllocations = Array.isArray(command.allocations) ? [...command.allocations] : [];
  if (rawAllocations.some(item => !item || typeof item !== 'object'
    || !validId(item.locationId) || !validAmount(item.amount))) {
    return unchanged(state, 'Export refusé : allocation source invalide.');
  }
  const transactionId = command.transactionId?.trim() ?? '';
  const allocations = rawAllocations.sort((a, b) => a.locationId.localeCompare(b.locationId));
  if (!validId(transactionId) || transactionId.length < 8
    || !VILLAGE_SET.has(command.village) || !MATERIAL_SET.has(command.material)
    || !validAmount(command.amount) || allocations.length === 0
    || allocations.length > Object.keys(state.locations).length
    || new Set(allocations.map(item => item.locationId)).size !== allocations.length
    || allocations.reduce((sum, item) => sum + item.amount, 0) !== command.amount) {
    return unchanged(state, 'Export refusé : commande ou allocations invalides.');
  }

  const signature = JSON.stringify({
    operation: 'regional_physical_export', village: command.village,
    material: command.material, amount: command.amount, allocations,
  });
  if (signature.length > 512) return unchanged(state, 'Export refusé : reçu trop volumineux.');
  const receipt = state.transactionReceipts[transactionId];
  if (receipt !== undefined) {
    const replayable = receipt === signature;
    return unchanged(state, replayable
      ? 'Export régional déjà enregistré.'
      : 'Identifiant d’export déjà utilisé pour une autre commande.', replayable, replayable);
  }

  for (const allocation of allocations) {
    const location = state.locations[allocation.locationId];
    if (!location || location.village !== command.village
      || (location.kind !== 'warehouse' && location.kind !== 'loading_bay')) {
      return unchanged(state, `Export refusé : ${allocation.locationId} n’est pas un dépôt exportable du village.`);
    }
    if (availableMaterial(state, location.id, command.material) < allocation.amount) {
      return unchanged(state, `Export refusé : stock libre insuffisant dans ${location.id}.`);
    }
  }

  // Work on a private clone: if any reservation or debit cannot be completed,
  // the caller receives the original ledger and no location is partially changed.
  let next = cloneState(state);
  for (let index = 0; index < allocations.length; index += 1) {
    const allocation = allocations[index];
    const reservationId = `export-reserve-${transactionId.slice(0, 76)}-${index}`;
    if (next.reservations[reservationId]) {
      return unchanged(state, 'Export refusé : identifiant de réservation déjà utilisé.');
    }
    const reserved = reserveMaterial(next, {
      reservationId, locationId: allocation.locationId, material: command.material,
      amount: allocation.amount, purpose: `Export régional ${transactionId}`.slice(0, 240),
    });
    if (!reserved.success) return unchanged(state, reserved.message);
    next = reserved.state;
    const location = cloneLocationForWrite(next, allocation.locationId);
    location.stock[command.material] = (location.stock[command.material] ?? 0) - allocation.amount;
    next.reservations[reservationId] = { ...next.reservations[reservationId], status: 'consumed' };
    adjustReservationTotal(next, allocation.locationId, command.material, -allocation.amount);
  }
  next.transactionReceipts[transactionId] = signature;
  return { state: next, success: true, duplicate: false, message: 'Export physique réglé et reçu enregistré.' };
}

/** Checks save data before it is accepted by a persistence layer. */
export function isMaterialLedgerState(value: unknown): value is MaterialLedgerState {
  try {
    if (!isRecord(value)) return false;
    const state = value as unknown as MaterialLedgerState;
    if (!isRecord(state.locations) || !isRecord(state.reservations)
      || !isRecord(state.transactionReceipts)) return false;

    for (const [id, location] of Object.entries(state.locations)) {
      if (!validLocation(location, id)) return false;
    }

    const reservedTotals = new Map<string, number>();
    for (const [id, reservationValue] of Object.entries(state.reservations)) {
      if (!isRecord(reservationValue)) return false;
      const reservation = reservationValue as unknown as MaterialReservation;
      if (reservation.id !== id || !validId(id) || !state.locations[reservation.locationId]
        || !validId(reservation.locationId) || !MATERIAL_SET.has(reservation.material)
        || !validAmount(reservation.amount)
        || typeof reservation.purpose !== 'string' || reservation.purpose.length > 240
        || !['reserved', 'consumed', 'released'].includes(reservation.status)) return false;
      if (reservation.status === 'reserved') {
        const key = `${reservation.locationId}\u0000${reservation.material}`;
        reservedTotals.set(key, (reservedTotals.get(key) ?? 0) + reservation.amount);
      }
    }
    for (const [key, reserved] of reservedTotals) {
      const [locationId, material] = key.split('\u0000');
      if (reserved > (state.locations[locationId]?.stock[material as Material] ?? 0)) return false;
    }

    return Object.entries(state.transactionReceipts).every(([id, signature]) =>
      validId(id) && id.length >= 8 && typeof signature === 'string' && signature.length > 0
      && signature.length <= 512);
  } catch {
    // Untrusted or malformed save data must be rejected, never crash the loader.
    return false;
  }
}


export interface SettlementStockCommand {
  transactionId: string;
  locationId: string;
  material: Material;
  amount: number;
}

/**
 * Empty, capacity-bounded logistics locations for the persistent village layer.
 * Legacy settlement stocks are deliberately not copied here: they remain the
 * source until the player/workforce explicitly deposits a lot.
 */
export function createDefaultMaterialLedger(): MaterialLedgerState {
  const locations: StorageLocation[] = [];
  for (const village of ['val_morne', 'basse_rive', 'hautes_tiges'] as const) {
    locations.push(
      { id: `${village}-warehouse`, village, kind: 'warehouse', capacity: 500, stock: {} },
      { id: `${village}-loading-bay`, village, kind: 'loading_bay', capacity: 120, stock: {} },
      { id: `${village}-market-store`, village, kind: 'market', capacity: 180, stock: {} },
    );
  }
  for (const id of ['br-weaving', 'br-rope', 'br-bakery', 'br-lime']) {
    locations.push({
      id, village: 'basse_rive', kind: 'workshop', capacity: 100, stock: {},
    });
  }
  return createMaterialLedger(locations);
}

/** Moves a lot from the legacy settlement aggregate into one physical location. */
export function depositSettlementMaterial(
  state: MaterialLedgerState,
  command: SettlementStockCommand,
): LedgerResult {
  const transactionId = command.transactionId?.trim() ?? '';
  if (!validId(transactionId) || transactionId.length < 8 || !validId(command.locationId)
    || !MATERIAL_SET.has(command.material) || !validAmount(command.amount)) {
    return unchanged(state, 'Dépôt refusé : commande invalide.');
  }
  const signature = JSON.stringify({
    operation: 'deposit', location: command.locationId,
    material: command.material, amount: command.amount,
  });
  const receipt = state.transactionReceipts[transactionId];
  if (receipt !== undefined) {
    const replayable = receipt === signature;
    return unchanged(state, replayable ? 'Dépôt déjà enregistré.' : 'Identifiant de transaction déjà utilisé.',
      replayable, replayable);
  }
  const location = state.locations[command.locationId];
  if (!location) return unchanged(state, 'Dépôt refusé : emplacement introuvable.');
  if (usedCapacity(location) + command.amount > location.capacity) {
    return unchanged(state, 'Dépôt refusé : capacité dépassée.');
  }
  const next = cloneState(state);
  const target = cloneLocationForWrite(next, location.id);
  target.stock[command.material] = (target.stock[command.material] ?? 0) + command.amount;
  next.transactionReceipts[transactionId] = signature;
  return { state: next, success: true, duplicate: false, message: 'Dépôt physique enregistré.' };
}

/** Returns a lot from physical storage to the settlement aggregate, respecting reservations. */
export function withdrawSettlementMaterial(
  state: MaterialLedgerState,
  command: SettlementStockCommand,
): LedgerResult {
  const transactionId = command.transactionId?.trim() ?? '';
  if (!validId(transactionId) || transactionId.length < 8 || !validId(command.locationId)
    || !MATERIAL_SET.has(command.material) || !validAmount(command.amount)) {
    return unchanged(state, 'Retrait refusé : commande invalide.');
  }
  const signature = JSON.stringify({
    operation: 'withdraw', location: command.locationId,
    material: command.material, amount: command.amount,
  });
  const receipt = state.transactionReceipts[transactionId];
  if (receipt !== undefined) {
    const replayable = receipt === signature;
    return unchanged(state, replayable ? 'Retrait déjà enregistré.' : 'Identifiant de transaction déjà utilisé.',
      replayable, replayable);
  }
  const location = state.locations[command.locationId];
  if (!location) return unchanged(state, 'Retrait refusé : emplacement introuvable.');
  if (availableMaterial(state, location.id, command.material) < command.amount) {
    return unchanged(state, 'Retrait refusé : stock physique disponible insuffisant.');
  }
  const next = cloneState(state);
  const target = cloneLocationForWrite(next, location.id);
  target.stock[command.material] = (target.stock[command.material] ?? 0) - command.amount;
  next.transactionReceipts[transactionId] = signature;
  return { state: next, success: true, duplicate: false, message: 'Retrait physique enregistré.' };
}


export interface CompleteWorkshopBatchCommand {
  transactionId: string;
  inputLocationId: string;
  outputLocationId: string;
  /** Optional per-product destinations; omitted products use outputLocationId. */
  outputLocations?: Partial<Record<Material, string>>;
  inputs: Partial<Record<Material, number>>;
  outputs: Partial<Record<Material, number>>;
  /** One exact, active reservation per input material. */
  reservationIds: Partial<Record<Material, string>>;
}

const validGoodsAmounts = (value: unknown, allowEmpty: boolean): value is Partial<Record<Material, number>> =>
  isRecord(value) && (allowEmpty || Object.keys(value).length > 0)
    && Object.keys(value).length <= MATERIALS.length
    && Object.entries(value).every(([material, amount]) => MATERIAL_SET.has(material) && Number.isSafeInteger(amount) && (amount as number) > 0);

/**
 * Completes one workshop transformation from reserved physical inputs.
 * Inputs are consumed and outputs deposited as one atomic, replay-safe save-state change.
 * Input-free extraction is permitted only as an explicit empty-input recipe; any declared input
 * still requires an exact active reservation. Outputs are always capacity-checked and replay-safe.
 */
export function completeWorkshopBatch(
  state: MaterialLedgerState,
  command: CompleteWorkshopBatchCommand,
): LedgerResult {
  const transactionId = command.transactionId?.trim() ?? '';
  if (!validId(transactionId) || transactionId.length < 8
    || !validId(command.inputLocationId) || !validId(command.outputLocationId)
    || !validGoodsAmounts(command.inputs, true) || !validGoodsAmounts(command.outputs, false)
    || !isRecord(command.reservationIds)
    || (command.outputLocations !== undefined && !isRecord(command.outputLocations))
    || Object.keys(command.reservationIds).length !== Object.keys(command.inputs).length) {
    return unchanged(state, 'Production refusée : commande ou recette invalide.');
  }
  const inputMaterials = Object.keys(command.inputs).sort();
  const outputMaterials = Object.keys(command.outputs).sort();
  const reservationMaterials = Object.keys(command.reservationIds).sort();
  if (inputMaterials.join('|') !== reservationMaterials.join('|')) {
    return unchanged(state, 'Production refusée : chaque matière première doit posséder sa réservation.');
  }
  const reservationIds: Record<string, string> = {};
  for (const material of inputMaterials) {
    const reservationId = command.reservationIds[material as Material];
    if (!validId(reservationId) || reservationId.length < 6) {
      return unchanged(state, 'Production refusée : identifiant de réservation invalide.');
    }
    reservationIds[material] = reservationId;
  }
  const signature = JSON.stringify({
    operation: 'workshop_batch', input: command.inputLocationId, output: command.outputLocationId,
    outputLocations: Object.fromEntries(Object.entries(command.outputLocations ?? {}).sort(([a], [b]) => a.localeCompare(b))),
    inputs: Object.fromEntries(inputMaterials.map(material => [material, command.inputs[material as Material]])),
    outputs: Object.fromEntries(outputMaterials.map(material => [material, command.outputs[material as Material]])),
    reservations: reservationIds,
  });
  const receipt = state.transactionReceipts[transactionId];
  if (receipt !== undefined) {
    const replayable = receipt === signature;
    return unchanged(state,
      replayable ? 'Lot de production déjà enregistré.' : 'Identifiant de transaction déjà utilisé pour une autre production.',
      replayable, replayable);
  }
  if (signature.length > 512) return unchanged(state, 'Production refusée : recette trop complexe.');

  const inputLocation = state.locations[command.inputLocationId];
  const outputLocationIds = new Set<string>([command.outputLocationId]);
  for (const [material, locationId] of Object.entries(command.outputLocations ?? {})) {
    if (!MATERIAL_SET.has(material) || !Object.hasOwn(command.outputs, material)
      || !validId(locationId)) {
      return unchanged(state, 'Production refusée : destination produit invalide.');
    }
    outputLocationIds.add(locationId);
  }
  const outputLocations = new Map<string, StorageLocation>();
  for (const locationId of outputLocationIds) {
    const location = state.locations[locationId];
    if (!location) return unchanged(state, `Production refusée : destination ${locationId} introuvable.`);
    outputLocations.set(locationId, location);
  }
  if (!inputLocation || inputLocation.kind !== 'workshop'
    || [...outputLocations.values()].some(location => location.village !== inputLocation.village
      || (location.kind !== 'warehouse' && location.kind !== 'loading_bay' && location.kind !== 'market'))) {
    return unchanged(state, 'Production refusée : atelier ou destination incompatible.');
  }

  for (const material of inputMaterials) {
    const good = material as Material;
    const reservation = state.reservations[reservationIds[material]];
    const amount = command.inputs[good] as number;
    if (!reservation || reservation.status !== 'reserved' || reservation.locationId !== inputLocation.id
      || reservation.material !== good || reservation.amount !== amount) {
      return unchanged(state, `Production refusée : réservation incompatible pour ${good}.`);
    }
    if ((inputLocation.stock[good] ?? 0) - reservedAt(state, inputLocation.id, good, reservation.id) < amount) {
      return unchanged(state, `Production refusée : stock réservé insuffisant pour ${good}.`);
    }
  }

  const inputTotal = inputMaterials.reduce((sum, material) => sum + (command.inputs[material as Material] as number), 0);
  const outputTotals = new Map<string, number>();
  for (const material of outputMaterials) {
    const good = material as Material;
    const locationId = command.outputLocations?.[good] ?? command.outputLocationId;
    outputTotals.set(locationId, (outputTotals.get(locationId) ?? 0) + (command.outputs[good] as number));
  }
  for (const [locationId, outputTotal] of outputTotals) {
    const destination = outputLocations.get(locationId)!;
    const releasedInput = destination.id === inputLocation.id ? inputTotal : 0;
    if (usedCapacity(destination) - releasedInput + outputTotal > destination.capacity) {
      return unchanged(state, `Production refusée : capacité de sortie insuffisante dans ${destination.id}.`);
    }
  }

  const next = cloneState(state);
  const writableLocations = new Map<string, StorageLocation>();
  const writableLocation = (locationId: string): StorageLocation => {
    const existing = writableLocations.get(locationId);
    if (existing) return existing;
    const cloned = cloneLocationForWrite(next, locationId);
    writableLocations.set(locationId, cloned);
    return cloned;
  };
  for (const material of inputMaterials) {
    const good = material as Material;
    writableLocation(inputLocation.id).stock[good] = (next.locations[inputLocation.id].stock[good] ?? 0)
      - (command.inputs[good] as number);
    const reservationId = reservationIds[material];
    const reservation = next.reservations[reservationId];
    next.reservations[reservationId] = { ...reservation, status: 'consumed' };
    adjustReservationTotal(next, reservation.locationId, reservation.material, -reservation.amount);
  }
  for (const material of outputMaterials) {
    const good = material as Material;
    const destinationId = command.outputLocations?.[good] ?? command.outputLocationId;
    writableLocation(destinationId).stock[good] = (next.locations[destinationId].stock[good] ?? 0)
      + (command.outputs[good] as number);
  }
  next.transactionReceipts[transactionId] = signature;
  return { state: next, success: true, duplicate: false, message: 'Transformation terminée : matières consommées et produits enregistrés.' };
}
