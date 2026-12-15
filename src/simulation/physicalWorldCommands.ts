import {
  getContainerLoad,
  getReservedItemQuantity,
  getReservedHaulCapacity,
  getReservedOutputCapacity,
  isValidPhysicalHempFiberProfile,
  isValidPhysicalHempYarnProfile,
  isValidPhysicalHempCordageProfile,
  isValidPhysicalHempPulpProfile,
  isValidPhysicalHempPaperProfile,
  isValidPhysicalHempHurdProfile,
  isValidPhysicalHempLimeBinderProfile,
  isValidPhysicalHempLimeProductProfile,
  isValidPhysicalLimeMineralProfile,
  isValidPhysicalBiogenicFuelProfile,
  matchesPhysicalRecipeInput,
  validatePhysicalWorldInvariants,
  type CommandReceipt,
  type ContainerEntity,
  type ItemEntity,
  type ItemReservation,
  type PhysicalActor,
  type PhysicalInstallSocket,
  type PhysicalHaulingJob,
  type PhysicalRecipeDefinition,
  type PhysicalWorldEvent,
  type PhysicalWorldFailure,
  type PhysicalWorldState,
  type PhysicalWorkOrder,
  type PhysicalWorkstation,
  type TransferItemResult,
  type TransferValidationContext,
  type WorldVector3,
} from './physicalWorldCore';
import { recordPhysicalLimeWorkOrderCompletion } from './physicalLimeInstrumentation';
import {
  calculatePhysicalLimeKilnThermalOutcome,
  getPhysicalLimeKilnCoolingBlock,
  recordPhysicalLimeKilnThermalCompletion,
} from './physicalLimeKilnThermalProcess';

export interface DropItemCommand {
  type: 'drop-item';
  commandId: string;
  actorId: string;
  itemId: string;
  sourceContainerId: string;
  quantity: number;
  zoneId: string;
  position: WorldVector3;
  expectedWorldVersion: number;
  reservationId?: string;
}

export interface ConsumeItemCommand {
  type: 'consume-item';
  commandId: string;
  actorId: string;
  itemId: string;
  sourceContainerId: string;
  quantity: number;
  reason: string;
  expectedWorldVersion: number;
  reservationId?: string;
}

export interface InstallItemCommand {
  type: 'install-item';
  commandId: string;
  actorId: string;
  itemId: string;
  sourceContainerId: string;
  socketId: string;
  expectedWorldVersion: number;
}

export interface PlaceConstructionBlockCommand {
  type: 'place-construction-block';
  commandId: string;
  actorId: string;
  itemId: string;
  sourceContainerId: string;
  constructionSiteId: string;
  placementSlotId: string;
  /** Present only when a persisted resident builder carries this reserved block. */
  workerJobId?: string;
  reservationId?: string;
  expectedWorldVersion: number;
}

export interface ReserveItemCommand {
  type: 'reserve-item';
  commandId: string;
  actorId: string;
  itemId: string;
  sourceContainerId: string;
  reservationId: string;
  quantity: number;
  purpose: string;
  jobId?: string;
  expectedWorldVersion: number;
}

export interface ReleaseItemReservationCommand {
  type: 'release-item-reservation';
  commandId: string;
  actorId: string;
  reservationId: string;
  expectedWorldVersion: number;
}

export interface AssignHaulJobCommand {
  type: 'assign-haul-job';
  commandId: string;
  actorId: string;
  jobId: string;
  workerActorId: string;
  workerContainerId: string;
  itemId: string;
  quantity: number;
  reservationId: string;
  destinationContainerId: string;
  sourceContainerId?: string;
  sourcePath: readonly WorldVector3[];
  destinationPath: readonly WorldVector3[];
  speedMetresPerTick: number;
  expectedWorldVersion: number;
}

export interface StartWorkOrderCommand {
  type: 'start-work-order';
  commandId: string; actorId: string; workstationId: string; recipeId: string; jobId: string; batchCount: number; expectedWorldVersion: number;
}

export interface CancelWorkOrderCommand {
  type: 'cancel-work-order';
  commandId: string; actorId: string; jobId: string; expectedWorldVersion: number;
}

export interface CompleteRecipeCommand {
  type: 'complete-recipe';
  commandId: string;
  actorId: string;
  workstationId: string;
  recipeId: string;
  jobId: string;
  batchCount: number;
  expectedWorldVersion: number;
}

export type PhysicalWorldDomainCommand =
  | DropItemCommand
  | ConsumeItemCommand
  | InstallItemCommand
  | PlaceConstructionBlockCommand
  | ReserveItemCommand
  | ReleaseItemReservationCommand
  | AssignHaulJobCommand
  | StartWorkOrderCommand
  | CancelWorkOrderCommand
  | CompleteRecipeCommand;

export interface PhysicalWorldDomainContext extends TransferValidationContext {
  /** Mandatory authoritative world checks; never accept client-supplied booleans. */
  canPlaceItem: (zoneId: string, position: WorldVector3, definitionId: string) => boolean;
  hasLineOfSightToPosition: (actor: PhysicalActor, position: WorldVector3) => boolean;
  hasLineOfSightToSocket: (actor: PhysicalActor, socket: PhysicalInstallSocket) => boolean;
  hasLineOfSightToWorkstation: (actor: PhysicalActor, workstation: PhysicalWorkstation) => boolean;
  canManageReservation?: (actor: PhysicalActor, reservation: ItemReservation) => boolean;
  canManageWorkOrder?: (actor: PhysicalActor, workOrder: PhysicalWorkOrder) => boolean;
  /** Must verify the persisted job is running/ready and its recipe duration has elapsed. */
  canCommitWorkOrder?: (jobId: string, actor: PhysicalActor, workstation: PhysicalWorkstation, recipe: PhysicalRecipeDefinition, worldTick: number) => boolean;
  canTransferOwnedItem?: (actor: PhysicalActor, item: ItemEntity, source?: ContainerEntity, destination?: ContainerEntity) => boolean;
  /** Authorizes authored dispatcher/worker/destination combinations and validates every path segment. */
  canAssignHaulJob?: (dispatcher: PhysicalActor, worker: PhysicalActor, item: ItemEntity, workerContainer: ContainerEntity, destination: ContainerEntity, sourcePath: readonly WorldVector3[], destinationPath: readonly WorldVector3[], sourceContainer?: ContainerEntity) => boolean;
}

export type PhysicalWorldDomainResult = TransferItemResult;

const EPSILON = 1e-8;

function validId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 160;
}

function validPosition(value: WorldVector3): boolean {
  return !!value && Number.isFinite(value.x) && Number.isFinite(value.y) && Number.isFinite(value.z);
}

function distance(a: WorldVector3, b: WorldVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function canAccess(actorId: string, container: ContainerEntity): boolean {
  switch (container.access.policy) {
    case 'open': return true;
    case 'owner': return actorId === container.access.ownerId || !!container.access.actorIds?.includes(actorId);
    case 'allowlist': return container.access.actorIds.includes(actorId);
  }
}

function fail(
  state: PhysicalWorldState,
  commandId: string,
  code: PhysicalWorldFailure['code'],
  message: string,
): PhysicalWorldDomainResult {
  return { ok: false, state, error: { commandId, success: false, code, message } };
}

function fingerprint(command: object): string {
  return JSON.stringify(command);
}

function replayOrReject(state: PhysicalWorldState, command: { commandId: string }): PhysicalWorldDomainResult | null {
  const prior = state.receipts[command.commandId];
  if (!prior) return null;
  if (prior.commandFingerprint !== fingerprint((command as { [key: string]: unknown }))) {
    return fail(state, command.commandId, 'COMMAND_ID_REUSED', 'Cette clé de commande a déjà été utilisée avec un autre contenu.');
  }
  return { ok: true, state, receipt: { ...prior, replayed: true } };
}

function validateBase(
  state: PhysicalWorldState,
  command: { commandId: string; actorId: string; expectedWorldVersion: number },
): PhysicalWorldDomainResult | null {
  if (!validId(command.commandId) || !validId(command.actorId)
      || !Number.isSafeInteger(command.expectedWorldVersion) || command.expectedWorldVersion < 0) {
    return fail(state, command.commandId || 'invalid-command', 'INVALID_COMMAND', 'Commande invalide.');
  }
  const replay = replayOrReject(state, command);
  if (replay) return replay;
  if (command.expectedWorldVersion !== state.worldVersion) {
    return fail(state, command.commandId, 'STALE_WORLD_VERSION', 'La version du monde a changé ; la commande doit être recalculée.');
  }
  if (!state.actors[command.actorId]) {
    return fail(state, command.commandId, 'ACTOR_NOT_FOUND', 'Acteur introuvable.');
  }
  return null;
}

function validateAvailableQuantity(
  state: PhysicalWorldState,
  command: { commandId: string; actorId: string; itemId: string; quantity: number; reservationId?: string },
): PhysicalWorldDomainResult | null {
  const item = state.items[command.itemId];
  if (!item) return fail(state, command.commandId, 'ITEM_NOT_FOUND', 'Objet introuvable.');
  if (!Number.isSafeInteger(command.quantity) || command.quantity < 1 || command.quantity > item.quantity) {
    return fail(state, command.commandId, 'INVALID_QUANTITY', 'Quantité demandée invalide ou indisponible.');
  }
  const reserved = getReservedItemQuantity(state, item.id);
  if (command.reservationId) {
    const reservation = state.reservations?.[command.reservationId];
    if (!reservation) return fail(state, command.commandId, 'RESERVATION_NOT_FOUND', 'Réservation introuvable.');
    if (reservation.itemId !== item.id || reservation.actorId !== command.actorId || command.quantity > reservation.quantity) {
      return fail(state, command.commandId, 'RESERVATION_MISMATCH', 'La réservation ne correspond pas à cet acteur, cet item ou cette quantité.');
    }
    if (reservation.jobId && ['running', 'paused'].includes(state.workOrders?.[reservation.jobId]?.status ?? '')) {
      return fail(state, command.commandId, 'ITEM_RESERVED', 'Cet objet est verrouillé par un ordre de travail actif.');
    }
  } else if (command.quantity > item.quantity - reserved) {
    return fail(state, command.commandId, 'ITEM_RESERVED', 'Cette quantité est réservée à une autre tâche.');
  }
  return null;
}

function validateSourceContainer(
  state: PhysicalWorldState,
  command: { commandId: string; actorId: string; itemId: string; sourceContainerId: string },
  context: PhysicalWorldDomainContext,
): { container: ContainerEntity; item: ItemEntity; actor: PhysicalActor } | PhysicalWorldDomainResult {
  const actor = state.actors[command.actorId];
  const item = state.items[command.itemId];
  const container = state.containers[command.sourceContainerId];
  if (!actor) return fail(state, command.commandId, 'ACTOR_NOT_FOUND', 'Acteur introuvable.');
  if (!item) return fail(state, command.commandId, 'ITEM_NOT_FOUND', 'Objet introuvable.');
  if (!container) return fail(state, command.commandId, 'CONTAINER_NOT_FOUND', 'Conteneur source introuvable.');
  if (item.location.kind !== 'container' || item.location.containerId !== container.id || !container.itemIds.includes(item.id)) {
    return fail(state, command.commandId, 'WORLD_INVARIANT_FAILED', 'L’objet ne se trouve pas dans le conteneur source indiqué.');
  }
  if (!canAccess(actor.id, container)) return fail(state, command.commandId, 'NO_ACCESS', 'Accès refusé au conteneur source.');
  const sourceInteractionPosition = container.interactionPosition ?? container.position;
  if (sourceInteractionPosition) {
    if (distance(actor.position, sourceInteractionPosition) > actor.interactionRangeMetres + EPSILON) {
      return fail(state, command.commandId, 'OUT_OF_RANGE', 'Le conteneur source est hors de portée.');
    }
    if (!context.hasLineOfSightToContainer(actor, { ...container, position: sourceInteractionPosition })) {
      return fail(state, command.commandId, 'NO_LINE_OF_SIGHT', 'La ligne de vue vers le conteneur source est bloquée.');
    }
  }
  if (item.ownerId && item.ownerId !== actor.id && !context.canTransferOwnedItem?.(actor, item, container)) {
    return fail(state, command.commandId, 'NO_ACCESS', 'Le transfert nécessite une délégation ou une autorisation explicite du propriétaire.');
  }
  return { container, item, actor };
}

function decrementReservation(
  state: PhysicalWorldState,
  reservationId: string | undefined,
  quantity: number,
): Record<string, ItemReservation> {
  const reservations: Record<string, ItemReservation> = { ...(state.reservations ?? {}) };
  if (!reservationId) return reservations;
  const reservation = reservations[reservationId];
  if (!reservation) return reservations;
  const remaining = reservation.quantity - quantity;
  if (remaining > 0) reservations[reservationId] = { ...reservation, quantity: remaining };
  else delete reservations[reservationId];
  return reservations;
}

function commit(
  state: PhysicalWorldState,
  command: { commandId: string; actorId: string },
  event: Omit<PhysicalWorldEvent, 'schemaVersion' | 'eventId' | 'commandId' | 'sequence' | 'worldTick' | 'actorId'>,
  patches: Partial<PhysicalWorldState>,
  receiptFields: Partial<Pick<CommandReceipt, 'movedItemId' | 'movedQuantity' | 'affectedEntityIds'>> = {},
  finalize?: (nextState: PhysicalWorldState, event: PhysicalWorldEvent) => PhysicalWorldState,
): PhysicalWorldDomainResult {
  const nextWorldVersion = state.worldVersion + 1;
  const nextEvent: PhysicalWorldEvent = {
    ...event,
    schemaVersion: 1,
    eventId: `event:${command.commandId}:0`,
    commandId: command.commandId,
    sequence: state.events.length + 1,
    worldTick: state.worldTick,
    actorId: command.actorId,
  };
  const receipt: CommandReceipt = {
    commandId: command.commandId,
    success: true,
    eventIds: [nextEvent.eventId],
    resultingWorldVersion: nextWorldVersion,
    commandFingerprint: fingerprint(command),
    ...receiptFields,
  };
  let nextState: PhysicalWorldState = {
    ...state,
    ...patches,
    worldVersion: nextWorldVersion,
    receipts: { ...state.receipts, [command.commandId]: receipt },
    events: [...state.events, nextEvent],
  };
  if (finalize) {
    nextState = finalize(nextState, nextEvent);
    const finalizedReceipt = { ...receipt, resultingWorldVersion: nextState.worldVersion };
    nextState = { ...nextState, receipts: { ...nextState.receipts, [command.commandId]: finalizedReceipt } };
  }
  const errors = validatePhysicalWorldInvariants(nextState);
  if (errors.length) return fail(state, command.commandId, 'WORLD_INVARIANT_FAILED', errors.join('; '));
  return { ok: true, state: nextState, receipt: nextState.receipts[command.commandId] ?? receipt };
}

function stableHash(value: string): string {
  // FNV-1a 64-bit; generated IDs stay stable across reloads and runtimes.
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return hash.toString(16).padStart(16, '0');
}

function derivedEntityId(sourceId: string, commandId: string, operation: string, index = 0): string {
  return `${sourceId.slice(0, 32)}::${operation}::${stableHash(`${sourceId}|${commandId}`)}::${index}`;
}

function movedItemId(source: ItemEntity, commandId: string, operation: string): string {
  return derivedEntityId(source.id, commandId, operation, source.version);
}

export function executeDropItem(
  state: PhysicalWorldState,
  command: DropItemCommand,
  context: PhysicalWorldDomainContext,
): PhysicalWorldDomainResult {
  const baseFailure = validateBase(state, command);
  if (baseFailure) return baseFailure;
  if (!validId(command.itemId) || !validId(command.sourceContainerId) || !validId(command.zoneId) || !validPosition(command.position)) {
    return fail(state, command.commandId, 'INVALID_COMMAND', 'La cible ou la position de dépôt est invalide.');
  }
  const availableFailure = validateAvailableQuantity(state, command);
  if (availableFailure) return availableFailure;
  const sourceResult = validateSourceContainer(state, command, context);
  if ('ok' in sourceResult) return sourceResult;
  const { actor, container, item } = sourceResult;
  const definition = state.definitions[item.definitionId];
  if (!definition) return fail(state, command.commandId, 'DEFINITION_NOT_FOUND', 'Définition de catalogue absente.');
  if (item.location.kind !== 'container') return fail(state, command.commandId, 'ITEM_NOT_TRANSFERABLE', 'Cet objet ne peut pas être déposé.');
  if (distance(actor.position, command.position) > actor.interactionRangeMetres + EPSILON) {
    return fail(state, command.commandId, 'OUT_OF_RANGE', 'La zone de dépôt est hors de portée.');
  }
  if (!context.canPlaceItem(command.zoneId, command.position, item.definitionId)) {
    return fail(state, command.commandId, 'ITEM_NOT_TRANSFERABLE', 'Le sol ne permet pas de déposer cet objet ici.');
  }
  if (!context.hasLineOfSightToPosition(actor, command.position)) {
    return fail(state, command.commandId, 'NO_LINE_OF_SIGHT', 'Le point de dépôt est inaccessible.');
  }
  const partial = command.quantity < item.quantity;
  const targetId = partial ? movedItemId(item, command.commandId, 'drop') : item.id;
  if (partial && state.items[targetId]) return fail(state, command.commandId, 'ITEM_ID_CONFLICT', 'L’identifiant de la pile déposée existe déjà.');
  const items: Record<string, ItemEntity> = { ...state.items };
  const containers = { ...state.containers };
  if (partial) {
    items[item.id] = { ...item, quantity: item.quantity - command.quantity, version: item.version + 1 };
    items[targetId] = {
      ...item,
      id: targetId,
      quantity: command.quantity,
      location: { kind: 'world', zoneId: command.zoneId, position: { ...command.position } },
      parentStackId: item.id,
      version: 0,
    };
  } else {
    items[item.id] = {
      ...item,
      location: { kind: 'world', zoneId: command.zoneId, position: { ...command.position } },
      version: item.version + 1,
    };
    containers[container.id] = { ...container, itemIds: container.itemIds.filter(id => id !== item.id), version: container.version + 1 };
  }
  const reservations = decrementReservation(state, command.reservationId, command.quantity);
  return commit(state, command, {
    type: 'ItemDropped', itemId: targetId, quantity: command.quantity,
    from: { kind: 'container', containerId: container.id },
    to: { kind: 'world', zoneId: command.zoneId, position: { ...command.position } },
  }, { items, containers, reservations }, { movedItemId: targetId, movedQuantity: command.quantity, affectedEntityIds: [item.id, targetId, container.id] });
}

export function executeConsumeItem(
  state: PhysicalWorldState,
  command: ConsumeItemCommand,
  context: PhysicalWorldDomainContext,
): PhysicalWorldDomainResult {
  const baseFailure = validateBase(state, command);
  if (baseFailure) return baseFailure;
  if (!validId(command.itemId) || !validId(command.sourceContainerId) || !validId(command.reason)) {
    return fail(state, command.commandId, 'INVALID_COMMAND', 'La consommation doit préciser un item, un conteneur et un motif.');
  }
  const availableFailure = validateAvailableQuantity(state, command);
  if (availableFailure) return availableFailure;
  const sourceResult = validateSourceContainer(state, command, context);
  if ('ok' in sourceResult) return sourceResult;
  const { container, item } = sourceResult;
  if (!state.definitions[item.definitionId]) return fail(state, command.commandId, 'DEFINITION_NOT_FOUND', 'Définition de catalogue absente.');
  const partial = command.quantity < item.quantity;
  const consumedId = partial ? movedItemId(item, command.commandId, 'consumed') : item.id;
  if (partial && state.items[consumedId]) return fail(state, command.commandId, 'ITEM_ID_CONFLICT', 'L’identifiant de la portion consommée existe déjà.');
  const items: Record<string, ItemEntity> = { ...state.items };
  const containers = { ...state.containers };
  if (partial) {
    items[item.id] = { ...item, quantity: item.quantity - command.quantity, version: item.version + 1 };
    items[consumedId] = {
      ...item,
      id: consumedId,
      quantity: command.quantity,
      location: { kind: 'consumed', reason: command.reason },
      parentStackId: item.id,
      version: 0,
    };
  } else {
    items[item.id] = { ...item, location: { kind: 'consumed', reason: command.reason }, version: item.version + 1 };
    containers[container.id] = { ...container, itemIds: container.itemIds.filter(id => id !== item.id), version: container.version + 1 };
  }
  return commit(state, command, {
    type: 'ItemConsumed', itemId: consumedId, quantity: command.quantity,
    from: { kind: 'container', containerId: container.id },
    to: { kind: 'consumed', reason: command.reason },
  }, { items, containers, reservations: decrementReservation(state, command.reservationId, command.quantity) }, {
    movedItemId: consumedId, movedQuantity: command.quantity, affectedEntityIds: [item.id, consumedId, container.id],
  });
}

export function executeInstallItem(
  state: PhysicalWorldState,
  command: InstallItemCommand,
  context: PhysicalWorldDomainContext,
): PhysicalWorldDomainResult {
  const baseFailure = validateBase(state, command);
  if (baseFailure) return baseFailure;
  if (!validId(command.itemId) || !validId(command.sourceContainerId) || !validId(command.socketId)) {
    return fail(state, command.commandId, 'INVALID_COMMAND', 'Commande d’installation invalide.');
  }
  const socket = state.installSockets?.[command.socketId];
  if (!socket) return fail(state, command.commandId, 'SOCKET_NOT_FOUND', 'Emplacement d’installation introuvable.');
  if (socket.installedItemId) return fail(state, command.commandId, 'SOCKET_OCCUPIED', 'Cet emplacement contient déjà un composant.');
  const sourceResult = validateSourceContainer(state, command, context);
  if ('ok' in sourceResult) return sourceResult;
  const { actor, container, item } = sourceResult;
  const definition = state.definitions[item.definitionId];
  if (!definition) return fail(state, command.commandId, 'DEFINITION_NOT_FOUND', 'Définition de catalogue absente.');
  if (item.quantity !== 1 || definition.maxStack !== 1 || item.condition <= 0) {
    return fail(state, command.commandId, 'INVALID_QUANTITY', 'Seul un composant individuel et en état peut être installé dans ce socket.');
  }
  if (!canAccess(actor.id, { id: socket.targetEntityId, kind: 'generic', itemIds: [], capacityMassKg: 0, capacityVolumeLitres: 0, maxSlots: 0, access: socket.access, version: 0 })) {
    return fail(state, command.commandId, 'NO_ACCESS', 'Tu n’as pas accès à cet équipement.');
  }
  if (distance(actor.position, socket.position) > actor.interactionRangeMetres + EPSILON) {
    return fail(state, command.commandId, 'OUT_OF_RANGE', 'L’emplacement est hors de portée.');
  }
  if (!context.hasLineOfSightToSocket(actor, socket)) {
    return fail(state, command.commandId, 'NO_LINE_OF_SIGHT', 'L’emplacement est masqué ou inaccessible.');
  }
  if (socket.requiredTags.length && !socket.requiredTags.some(tag => definition.tags.includes(tag))) {
    return fail(state, command.commandId, 'TAG_NOT_ACCEPTED', 'Ce composant ne correspond pas à cet emplacement.');
  }
  if (getReservedItemQuantity(state, item.id) > 0) return fail(state, command.commandId, 'ITEM_RESERVED', 'Ce composant est réservé à une autre tâche.');
  const items = { ...state.items, [item.id]: { ...item, location: { kind: 'installed' as const, targetEntityId: socket.targetEntityId, slotId: socket.slotId }, version: item.version + 1 } };
  const containers = { ...state.containers, [container.id]: { ...container, itemIds: container.itemIds.filter(id => id !== item.id), version: container.version + 1 } };
  const installSockets = {
    ...(state.installSockets ?? {}),
    [socket.id]: { ...socket, installedItemId: item.id, version: socket.version + 1 },
  };
  return commit(state, command, {
    type: 'ItemInstalled', itemId: item.id, quantity: 1,
    from: { kind: 'container', containerId: container.id },
    to: { kind: 'installed', targetEntityId: socket.targetEntityId, slotId: socket.slotId },
  }, { items, containers, installSockets }, { movedItemId: item.id, movedQuantity: 1, affectedEntityIds: [item.id, socket.targetEntityId, socket.id] });
}

/**
 * Atomically places one cured physical hemp-lime block into a planned wall slot.
 * The block keeps its ItemEntity ID and becomes an installed entity of the site.
 */
export function executePlaceConstructionBlock(
  state: PhysicalWorldState,
  command: PlaceConstructionBlockCommand,
  context: PhysicalWorldDomainContext,
): PhysicalWorldDomainResult {
  const baseFailure = validateBase(state, command);
  if (baseFailure) return baseFailure;
  if (!validId(command.itemId) || !validId(command.sourceContainerId)
      || !validId(command.constructionSiteId) || !validId(command.placementSlotId)) {
    return fail(state, command.commandId, 'INVALID_COMMAND', 'Commande de pose de bloc invalide.');
  }
  const site = state.constructionSites?.[command.constructionSiteId];
  if (!site) return fail(state, command.commandId, 'CONSTRUCTION_SITE_NOT_FOUND', 'Chantier de construction introuvable.');
  if (site.status === 'complete' || site.installedBlockCount >= site.requiredBlockCount) {
    return fail(state, command.commandId, 'CONSTRUCTION_SITE_COMPLETE', 'Ce module de mur est déjà terminé.');
  }
  const workerJob = command.workerJobId ? state.constructionWorkerJobs?.[command.workerJobId] : undefined;
  const workerReservation = command.reservationId ? state.reservations?.[command.reservationId] : undefined;
  const workerPlacement = !!workerJob && !!workerReservation
    && workerJob.phase === 'to-site'
    && workerJob.siteId === site.id
    && workerJob.actorId === command.actorId
    && workerJob.itemId === command.itemId
    && workerJob.workerContainerId === command.sourceContainerId
    && workerJob.placementSlotId === command.placementSlotId
    && workerJob.reservationId === command.reservationId
    && workerReservation.actorId === command.actorId
    && workerReservation.itemId === command.itemId
    && workerReservation.quantity === 1
    && workerReservation.jobId === workerJob.id;
  if (command.workerJobId && !workerPlacement) {
    return fail(state, command.commandId, 'CONSTRUCTION_WORKER_JOB_INVALID', 'La commande ne correspond pas au travailleur, au bloc ou à l’emplacement réservé.');
  }
  if ((!workerPlacement && command.sourceContainerId !== site.stagingContainerId)
      || (workerPlacement && command.sourceContainerId !== workerJob!.workerContainerId)) {
    return fail(state, command.commandId, 'CONSTRUCTION_STAGING_REQUIRED', 'Le bloc doit être pris dans le dépôt physique affecté à ce chantier.');
  }
  const socket = state.installSockets?.[command.placementSlotId];
  if (!socket || !site.placementSocketIds.includes(socket.id) || socket.targetEntityId !== site.id) {
    return fail(state, command.commandId, 'CONSTRUCTION_SLOT_NOT_FOUND', 'Le logement de pose ne fait pas partie du plan de construction.');
  }
  if (socket.installedItemId) return fail(state, command.commandId, 'SOCKET_OCCUPIED', 'Cet emplacement du mur contient déjà un bloc.');

  const sourceResult = validateSourceContainer(state, command, context);
  if ('ok' in sourceResult) return sourceResult;
  const { actor, container, item } = sourceResult;
  const definition = state.definitions[item.definitionId];
  if (!definition) return fail(state, command.commandId, 'DEFINITION_NOT_FOUND', 'Définition de bloc absente du catalogue.');
  if (item.definitionId !== site.requiredDefinitionId || item.quantity !== 1 || definition.maxStack !== 1
      || item.condition <= 0 || item.hempLimeProductProfile?.stage !== 'cured'
      || !isValidPhysicalHempLimeProductProfile(item.hempLimeProductProfile)
      || !definition.tags.includes('hemp-lime-construction-ready')) {
    return fail(state, command.commandId, 'CONSTRUCTION_ITEM_NOT_ACCEPTED', 'Le chantier accepte uniquement un bloc chanvre-chaux physique, individuel et complètement curé.');
  }
  if (!canAccess(actor.id, { id: site.id, kind: 'generic', itemIds: [], capacityMassKg: 0, capacityVolumeLitres: 0, maxSlots: 0, access: site.access, version: site.version })) {
    return fail(state, command.commandId, 'NO_ACCESS', 'Tu n’as pas les droits pour travailler sur ce chantier.');
  }
  if (distance(actor.position, site.accessPosition) > actor.interactionRangeMetres + EPSILON
      || distance(actor.position, socket.position) > actor.interactionRangeMetres + EPSILON
      || !context.hasLineOfSightToPosition(actor, site.accessPosition)) {
    return fail(state, command.commandId, 'CONSTRUCTION_ACCESS_BLOCKED', 'L’accès au chantier ou au logement de pose est bloqué ou hors de portée.');
  }
  if (!canAccess(actor.id, { id: socket.targetEntityId, kind: 'generic', itemIds: [], capacityMassKg: 0, capacityVolumeLitres: 0, maxSlots: 0, access: socket.access, version: socket.version })) {
    return fail(state, command.commandId, 'NO_ACCESS', 'Tu n’as pas accès à cet emplacement de pose.');
  }
  if (!socket.requiredTags.every(tag => definition.tags.includes(tag))
      || !context.canPlaceItem(site.zoneId, socket.position, item.definitionId)) {
    return fail(state, command.commandId, 'CONSTRUCTION_ITEM_NOT_ACCEPTED', 'Le matériau ou la capacité spatiale ne correspond pas à ce logement du plan.');
  }
  if (!context.hasLineOfSightToSocket(actor, socket)) {
    return fail(state, command.commandId, 'NO_LINE_OF_SIGHT', 'La pose du bloc est masquée ou inaccessible.');
  }
  if (workerPlacement) {
    if (getReservedItemQuantity(state, item.id) !== 1) return fail(state, command.commandId, 'ITEM_RESERVED', 'La réservation du constructeur ne correspond plus à ce bloc.');
  } else if (getReservedItemQuantity(state, item.id) > 0) {
    return fail(state, command.commandId, 'ITEM_RESERVED', 'Ce bloc est réservé à une autre tâche.');
  }

  const items = { ...state.items, [item.id]: {
    ...item, location: { kind: 'installed' as const, targetEntityId: site.id, slotId: socket.slotId }, version: item.version + 1,
  } };
  const containers = { ...state.containers, [container.id]: {
    ...container, itemIds: container.itemIds.filter(id => id !== item.id), version: container.version + 1,
  } };
  const installSockets = { ...(state.installSockets ?? {}), [socket.id]: { ...socket, installedItemId: item.id, version: socket.version + 1 } };
  const installedBlockCount = site.installedBlockCount + 1;
  const constructionSites = { ...(state.constructionSites ?? {}), [site.id]: {
    ...site, installedBlockCount,
    status: installedBlockCount >= site.requiredBlockCount ? 'complete' as const : 'in-progress' as const,
    version: site.version + 1,
  } };
  const reservations = { ...(state.reservations ?? {}) };
  if (workerPlacement && command.reservationId) delete reservations[command.reservationId];
  const constructionWorkerJobs = workerPlacement && workerJob ? {
    ...(state.constructionWorkerJobs ?? {}),
    [workerJob.id]: { ...workerJob, phase: 'completed' as const, path: [], pathIndex: 0,
      updatedTick: state.worldTick, version: workerJob.version + 1, blockedReason: undefined },
  } : state.constructionWorkerJobs;
  return commit(state, command, {
    type: 'ConstructionBlockPlaced', itemId: item.id, quantity: 1,
    from: { kind: 'container', containerId: container.id },
    to: { kind: 'installed', targetEntityId: site.id, slotId: socket.slotId },
    constructionSiteId: site.id, placementSlotId: socket.id,
    ...(workerJob ? { jobId: workerJob.id, reservationId: workerJob.reservationId } : {}),
    entityIds: [item.id, container.id, site.id, socket.id],
  }, { items, containers, installSockets, constructionSites,
    ...(workerPlacement ? { reservations, constructionWorkerJobs } : {}) }, {
    movedItemId: item.id, movedQuantity: 1, affectedEntityIds: [item.id, container.id, site.id, socket.id],
  });
}

export function executeAssignHaulJob(
  state: PhysicalWorldState,
  command: AssignHaulJobCommand,
  context: PhysicalWorldDomainContext,
): PhysicalWorldDomainResult {
  const baseFailure = validateBase(state, command);
  if (baseFailure) return baseFailure;
  if (!validId(command.jobId) || !validId(command.workerActorId) || !validId(command.workerContainerId)
      || !validId(command.itemId) || !validId(command.reservationId) || !validId(command.destinationContainerId)
      || !Number.isSafeInteger(command.quantity) || command.quantity < 1
      || !Number.isFinite(command.speedMetresPerTick) || command.speedMetresPerTick < 0.1 || command.speedMetresPerTick > 12) {
    return fail(state, command.commandId, 'INVALID_COMMAND', 'Affectation de transport invalide.');
  }
  if (state.haulingJobs?.[command.jobId]) return fail(state, command.commandId, 'HAUL_JOB_ID_CONFLICT', 'Cet ordre de transport existe déjà.');
  if (state.reservations?.[command.reservationId]) return fail(state, command.commandId, 'RESERVATION_ID_CONFLICT', 'Cette réservation existe déjà.');
  const dispatcher = state.actors[command.actorId];
  const worker = state.actors[command.workerActorId];
  const item = state.items[command.itemId];
  const workerContainer = state.containers[command.workerContainerId];
  const destination = state.containers[command.destinationContainerId];
  if (!worker || !item || !workerContainer || !destination) return fail(state, command.commandId, 'CONTAINER_NOT_FOUND', 'Le travailleur, l’objet ou un conteneur du transport est introuvable.');
  const sourceContainer = command.sourceContainerId ? state.containers[command.sourceContainerId] : undefined;
  if (command.sourceContainerId && !sourceContainer) return fail(state, command.commandId, 'CONTAINER_NOT_FOUND', 'Le stock de départ du transport est introuvable.');
  const sourceMatches = item.location.kind === 'world'
    ? !command.sourceContainerId
    : item.location.kind === 'container' && !!sourceContainer && item.location.containerId === sourceContainer.id
      && sourceContainer.itemIds.includes(item.id);
  if (!sourceMatches || command.quantity > item.quantity) return fail(state, command.commandId, 'ITEM_NOT_TRANSFERABLE', 'L’objet ne se trouve pas dans la source physique déclarée.');
  const alreadyReservedQuantity = getReservedItemQuantity(state, item.id);
  if (command.quantity > item.quantity - alreadyReservedQuantity) {
    return fail(state, command.commandId, 'ITEM_RESERVED', 'La quantité demandée est déjà réservée ou dépasse le stock disponible.');
  }
  if (sourceContainer && (!sourceContainer.position || !canAccess(worker.id, sourceContainer))) return fail(state, command.commandId, 'NO_ACCESS', 'Le travailleur ne peut pas accéder au stock de départ ou celui-ci ne possède pas de position physique.');
  if (sourceContainer && item.ownerId && item.ownerId !== worker.id && !context.canTransferOwnedItem?.(worker, item, sourceContainer)) return fail(state, command.commandId, 'NO_ACCESS', 'Le transfert du stock exige une délégation au travailleur.');
  if (workerContainer.access.policy !== 'owner' || workerContainer.access.ownerId !== worker.id) return fail(state, command.commandId, 'NO_ACCESS', 'Le sac de transport doit appartenir au travailleur affecté.');
  if (Object.values(state.haulingJobs ?? {}).some(job =>
    (job.phase === 'to-source' || job.phase === 'to-destination' || job.phase === 'blocked')
      && job.workerActorId === worker.id)) {
    return fail(state, command.commandId, 'ITEM_RESERVED', 'Ce travailleur possède déjà un transport actif.');
  }
  const validPath = (path: readonly WorldVector3[]): boolean => Array.isArray(path) && path.length >= 2 && path.length <= 256
    && path.every(validPosition);
  if (!validPath(command.sourcePath) || !validPath(command.destinationPath)) {
    return fail(state, command.commandId, 'INVALID_COMMAND', 'Les chemins du transport doivent être des corridors finis et bornés.');
  }
  const sourcePosition = item.location.kind === 'world'
    ? (item.interactionPosition ?? item.location.position)
    : (sourceContainer?.interactionPosition ?? sourceContainer?.position);
  if (!sourcePosition) return fail(state, command.commandId, 'CONTAINER_NOT_FOUND', 'La source du transport ne possède pas de position dans le monde.');
  const destinationInteractionPosition = destination.interactionPosition ?? destination.position;
  if (distance(worker.position, command.sourcePath[0]) > 0.12
      || distance(command.sourcePath[command.sourcePath.length - 1], sourcePosition) > worker.interactionRangeMetres + EPSILON
      || distance(command.sourcePath[command.sourcePath.length - 1], command.destinationPath[0]) > 0.12
      || !destinationInteractionPosition
      || distance(command.destinationPath[command.destinationPath.length - 1], destinationInteractionPosition) > worker.interactionRangeMetres + EPSILON) {
    return fail(state, command.commandId, 'OUT_OF_RANGE', 'Les extrémités du trajet ne correspondent pas aux points physiques d’interaction.');
  }
  if (!context.canAssignHaulJob?.(dispatcher, worker, item, workerContainer, destination, command.sourcePath, command.destinationPath, sourceContainer)) {
    return fail(state, command.commandId, 'NO_ACCESS', 'Le dispatcher refuse cet ordre ou un segment du trajet n’est pas praticable.');
  }
  const definition = state.definitions[item.definitionId];
  const workerLoad = getContainerLoad(state, workerContainer.id);
  const destinationLoad = getContainerLoad(state, destination.id);
  if (!definition || !workerLoad || !destinationLoad) return fail(state, command.commandId, 'WORLD_INVARIANT_FAILED', 'Charge du transport impossible à calculer.');
  const mass = (item.massKgPerUnit ?? definition.unitMassKg) * command.quantity;
  const volume = definition.unitVolumeLitres * command.quantity;
  if (workerLoad.massKg + mass > workerContainer.capacityMassKg + EPSILON) return fail(state, command.commandId, 'CAPACITY_MASS_EXCEEDED', 'Le sac du transporteur ne peut pas porter cette masse.');
  if (workerLoad.volumeLitres + volume > workerContainer.capacityVolumeLitres + EPSILON) return fail(state, command.commandId, 'CAPACITY_VOLUME_EXCEEDED', 'Le sac du transporteur ne peut pas contenir ce volume.');
  if (workerLoad.slots + 1 > workerContainer.maxSlots) return fail(state, command.commandId, 'CAPACITY_SLOTS_EXCEEDED', 'Le sac du transporteur ne possède plus de place.');
  const reservedDestination = getReservedHaulCapacity(state, destination.id);
  const reservedProduction = getReservedOutputCapacity(state, destination.id);
  if (destinationLoad.massKg + reservedDestination.massKg + reservedProduction.massKg + mass > destination.capacityMassKg + EPSILON
      || destinationLoad.volumeLitres + reservedDestination.volumeLitres + reservedProduction.volumeLitres + volume > destination.capacityVolumeLitres + EPSILON
      || destinationLoad.slots + reservedDestination.slots + reservedProduction.slots + 1 > destination.maxSlots) {
    return fail(state, command.commandId, 'OUTPUT_CAPACITY_EXCEEDED', 'La destination n’a pas la capacité de recevoir cette charge.');
  }
  if (destination.allowedTags?.length && !definition.tags.some(tag => destination.allowedTags?.includes(tag))) {
    return fail(state, command.commandId, 'TAG_NOT_ACCEPTED', 'La destination refuse cette catégorie de marchandise.');
  }

  const reservation = {
    id: command.reservationId, itemId: item.id, quantity: command.quantity, actorId: worker.id,
    purpose: `haul:${command.jobId}`, createdTick: state.worldTick, jobId: command.jobId,
  };
  const job: PhysicalHaulingJob = {
    id: command.jobId, workerActorId: worker.id, workerContainerId: workerContainer.id,
    itemId: item.id, quantity: command.quantity, reservationId: reservation.id,
    destinationContainerId: destination.id,
    ...(sourceContainer ? { sourceContainerId: sourceContainer.id } : {}),
    sourcePath: command.sourcePath.map(point => ({ ...point })),
    destinationPath: command.destinationPath.map(point => ({ ...point })),
    phase: 'to-source', pathIndex: 1, speedMetresPerTick: command.speedMetresPerTick,
    createdTick: state.worldTick, updatedTick: state.worldTick, version: 0,
    reservedDestinationMassKg: mass, reservedDestinationVolumeLitres: volume, reservedDestinationSlots: 1,
  };
  return commit(state, command, {
    type: 'HaulJobAssigned', itemId: item.id, quantity: command.quantity, reservationId: reservation.id,
    jobId: job.id, entityIds: [job.id, worker.id, workerContainer.id, item.id, destination.id],
  }, {
    reservations: { ...(state.reservations ?? {}), [reservation.id]: reservation },
    haulingJobs: { ...(state.haulingJobs ?? {}), [job.id]: job },
  }, { affectedEntityIds: [job.id, reservation.id, item.id, worker.id, workerContainer.id, destination.id] });
}

export function executeReserveItem(
  state: PhysicalWorldState,
  command: ReserveItemCommand,
  context: PhysicalWorldDomainContext,
): PhysicalWorldDomainResult {
  const baseFailure = validateBase(state, command);
  if (baseFailure) return baseFailure;
  if (!validId(command.itemId) || !validId(command.sourceContainerId) || !validId(command.reservationId)
      || !validId(command.purpose) || !Number.isSafeInteger(command.quantity) || command.quantity < 1) {
    return fail(state, command.commandId, 'INVALID_COMMAND', 'Commande de réservation invalide.');
  }
  if (state.reservations?.[command.reservationId]) return fail(state, command.commandId, 'RESERVATION_ID_CONFLICT', 'Cette réservation existe déjà.');
  if (command.jobId && ['running', 'paused'].includes(state.workOrders?.[command.jobId]?.status ?? '')) {
    return fail(state, command.commandId, 'ITEM_RESERVED', 'Les réservations d’un ordre actif sont gérées uniquement par son ordonnanceur.');
  }
  const sourceResult = validateSourceContainer(state, command, context);
  if ('ok' in sourceResult) return sourceResult;
  const { item } = sourceResult;
  const availableFailure = validateAvailableQuantity(state, {
    commandId: command.commandId, actorId: command.actorId, itemId: command.itemId, quantity: command.quantity,
  });
  if (availableFailure) return availableFailure;
  const reservation: ItemReservation = {
    id: command.reservationId,
    itemId: item.id,
    quantity: command.quantity,
    actorId: command.actorId,
    purpose: command.purpose,
    createdTick: state.worldTick,
    ...(command.jobId ? { jobId: command.jobId } : {}),
  };
  return commit(state, command, {
    type: 'ItemReserved', itemId: item.id, quantity: command.quantity, reservationId: reservation.id,
  }, {
    reservations: { ...(state.reservations ?? {}), [reservation.id]: reservation },
  }, { affectedEntityIds: [item.id, reservation.id] });
}

export function executeReleaseItemReservation(
  state: PhysicalWorldState,
  command: ReleaseItemReservationCommand,
  context: PhysicalWorldDomainContext,
): PhysicalWorldDomainResult {
  const baseFailure = validateBase(state, command);
  if (baseFailure) return baseFailure;
  if (!validId(command.reservationId)) return fail(state, command.commandId, 'INVALID_COMMAND', 'Identifiant de réservation invalide.');
  const reservation = state.reservations?.[command.reservationId];
  if (!reservation) return fail(state, command.commandId, 'RESERVATION_NOT_FOUND', 'Réservation introuvable.');
  if (reservation.jobId && ['running', 'paused'].includes(state.workOrders?.[reservation.jobId]?.status ?? '')) {
    return fail(state, command.commandId, 'ITEM_RESERVED', 'Cette réservation est détenue par un ordre de travail actif.');
  }
  const haulingJob = reservation.jobId ? state.haulingJobs?.[reservation.jobId] : undefined;
  if (haulingJob && ['to-source', 'to-destination', 'blocked'].includes(haulingJob.phase)) {
    return fail(state, command.commandId, 'ITEM_RESERVED', 'Cette réservation est détenue par une course physique active.');
  }
  const actor = state.actors[command.actorId];
  if (reservation.actorId !== actor.id && !context.canManageReservation?.(actor, reservation)) {
    return fail(state, command.commandId, 'NO_ACCESS', 'Seul le propriétaire de la réservation ou un responsable autorisé peut la libérer.');
  }
  const reservations = { ...(state.reservations ?? {}) };
  delete reservations[reservation.id];
  return commit(state, command, {
    type: 'ItemReservationReleased', itemId: reservation.itemId, quantity: reservation.quantity, reservationId: reservation.id,
  }, { reservations }, { affectedEntityIds: [reservation.itemId, reservation.id] });
}

interface InputAllocation {
  sourceItemId: string;
  definitionId: string;
  quantity: number;
  /** Reservations belonging to this work order that are consumed by this allocation. */
  reservationConsumption: readonly { reservationId: string; quantity: number }[];
}

function allocateRecipeInputs(
  state: PhysicalWorldState,
  inputContainer: ContainerEntity,
  recipe: PhysicalRecipeDefinition,
  batchCount: number,
  jobId: string,
): { allocations: InputAllocation[]; error?: string } {
  const allocations: InputAllocation[] = [];
  const consumedByItem = new Map<string, number>();
  const remainingReservations = new Map(Object.values(state.reservations ?? {}).map(reservation => [reservation.id, reservation.quantity]));
  for (const requirement of recipe.inputs) {
    const totalNeeded = requirement.quantity * batchCount;
    if (!Number.isSafeInteger(requirement.quantity) || requirement.quantity < 1 || !state.definitions[requirement.definitionId]
        || !Number.isSafeInteger(totalNeeded)) {
      return { allocations: [], error: `Entrée de recette invalide: ${requirement.definitionId}` };
    }
    let remaining = totalNeeded;
    const candidates = [...inputContainer.itemIds]
      .map(id => state.items[id])
      .filter((item): item is ItemEntity => !!item && item.definitionId === requirement.definitionId
        && matchesPhysicalRecipeInput(item, requirement))
      .sort((a, b) => a.id.localeCompare(b.id));
    for (const item of candidates) {
      const alreadyAllocated = consumedByItem.get(item.id) ?? 0;
      const itemReservations = Object.values(state.reservations ?? {}).filter(reservation => reservation.itemId === item.id);
      const ownReservations = itemReservations
        .filter(reservation => reservation.jobId === jobId)
        .sort((a, b) => a.createdTick - b.createdTick || a.id.localeCompare(b.id));
      const ownReservedAvailable = ownReservations.reduce((sum, reservation) => sum + (remainingReservations.get(reservation.id) ?? 0), 0);
      const otherReserved = itemReservations
        .filter(reservation => reservation.jobId !== jobId)
        .reduce((sum, reservation) => sum + reservation.quantity, 0);
      const unreservedAvailable = Math.max(0, item.quantity - alreadyAllocated - ownReservedAvailable - otherReserved);
      const available = ownReservedAvailable + unreservedAvailable;
      if (available <= 0) continue;
      const take = Math.min(remaining, available);
      let reservedToConsume = Math.min(take, ownReservedAvailable);
      const reservationConsumption: { reservationId: string; quantity: number }[] = [];
      for (const reservation of ownReservations) {
        if (reservedToConsume <= 0) break;
        const reservationAvailable = remainingReservations.get(reservation.id) ?? 0;
        const reservationTake = Math.min(reservedToConsume, reservationAvailable);
        if (reservationTake > 0) {
          reservationConsumption.push({ reservationId: reservation.id, quantity: reservationTake });
          remainingReservations.set(reservation.id, reservationAvailable - reservationTake);
          reservedToConsume -= reservationTake;
        }
      }
      allocations.push({ sourceItemId: item.id, definitionId: item.definitionId, quantity: take, reservationConsumption });
      consumedByItem.set(item.id, alreadyAllocated + take);
      remaining -= take;
      if (remaining === 0) break;
    }
    if (remaining > 0) return { allocations: [], error: `Intrants insuffisants: ${requirement.definitionId} (${remaining} manquant).` };
  }
  return { allocations };
}

function calculateOutputReservation(
  state: PhysicalWorldState,
  recipe: PhysicalRecipeDefinition,
  batchCount: number,
  allocations: readonly { sourceItemId: string; quantity: number }[] = [],
): { massKg: number; volumeLitres: number; slots: number } | null {
  let massKg = 0;
  let volumeLitres = 0;
  let slots = 0;
  for (const output of recipe.outputs) {
    const definition = state.definitions[output.definitionId];
    const quantity = output.quantity * batchCount;
    if (!definition || !Number.isSafeInteger(quantity) || quantity < 1) return null;
    const dynamicKilnOutput = recipe.massBalance?.dynamicFromRecipeInputs === 'lime-kiln-thermal'
      && output.limeMineralProfile?.stage === 'quicklime';
    const dynamicSlakedOutput = recipe.massBalance?.dynamicFromRecipeInputs === 'lime-slaking'
      && output.limeMineralProfile?.stage === 'slaked';
    const dynamicGroundOutput = recipe.massBalance?.dynamicFromRecipeInputs === 'lime-grinding';
    if (dynamicSlakedOutput || dynamicGroundOutput) {
      if (dynamicSlakedOutput && (recipe.outputs.length !== 1 || output.quantity * batchCount !== quantity)) return null;
      const actualInputMassKg = allocations.reduce((sum, allocation) => {
        const item = state.items[allocation.sourceItemId];
        const definition = item ? state.definitions[item.definitionId] : undefined;
        return sum + (item && definition ? (item.massKgPerUnit ?? definition.unitMassKg) * allocation.quantity : 0);
      }, 0);
      if (!Number.isFinite(actualInputMassKg) || actualInputMassKg <= 0) return null;
      massKg += actualInputMassKg;
    } else if (dynamicKilnOutput) {
      // Reserve the complete mineral feed mass as a conservative upper bound.
      // Calcination can only release mass; never under-reserve the real output.
      const feedRequirement = recipe.inputs.filter(input => input.limeMineralRequirement?.stage === 'kiln-feed')
        .reduce((sum, input) => sum + input.quantity * (state.definitions[input.definitionId]?.unitMassKg ?? 0), 0);
      if (feedRequirement <= 0) return null;
      massKg += feedRequirement * batchCount;
    } else {
      massKg += definition.unitMassKg * quantity;
    }
    volumeLitres += definition.unitVolumeLitres * quantity;
    slots += Math.ceil(quantity / definition.maxStack);
  }
  return { massKg, volumeLitres, slots };
}


/** Atomically reserves all required inputs, tools and output-buffer capacity before a job starts. */
export function executeStartWorkOrder(
  state: PhysicalWorldState,
  command: StartWorkOrderCommand,
  context: PhysicalWorldDomainContext,
): PhysicalWorldDomainResult {
  const baseFailure = validateBase(state, command);
  if (baseFailure) return baseFailure;
  if (!validId(command.workstationId) || !validId(command.recipeId) || !validId(command.jobId) || command.jobId.length > 128
      || !Number.isSafeInteger(command.batchCount) || command.batchCount < 1 || command.batchCount > 999) {
    return fail(state, command.commandId, 'INVALID_COMMAND', 'Ordre de travail invalide.');
  }
  if (state.workOrders?.[command.jobId]) return fail(state, command.commandId, 'WORK_ORDER_ID_CONFLICT', 'Cet identifiant de travail existe déjà.');
  const actor = state.actors[command.actorId];
  const workstation = state.workstations?.[command.workstationId];
  const recipe = state.recipes?.[command.recipeId];
  if (!workstation) return fail(state, command.commandId, 'WORKSTATION_NOT_FOUND', 'Atelier introuvable.');
  if (!recipe) return fail(state, command.commandId, 'RECIPE_NOT_FOUND', 'Recette introuvable.');
  if (!workstation.active || workstation.condition <= 0 || workstation.operationalStatus === 'failed' || workstation.operationalStatus === 'maintenance') return fail(state, command.commandId, 'WORKSTATION_UNAVAILABLE', 'L’atelier est inactif, en panne ou en maintenance.');
  const activeMaintenanceIncident = Object.values(state.limeIndustry?.equipmentIncidents ?? {})
    .find(incident => incident.workstationId === workstation.id && incident.status === 'active');
  if (activeMaintenanceIncident) return fail(state, command.commandId, 'MAINTENANCE_REQUIRED',
    'Une intervention préventive ou corrective est requise avant le lancement d’un nouvel ordre.');
  if (!canAccess(actor.id, { id: workstation.id, kind: 'generic', itemIds: [], capacityMassKg: 0, capacityVolumeLitres: 0, maxSlots: 0, access: workstation.access, version: workstation.version })) {
    return fail(state, command.commandId, 'NO_ACCESS', 'Accès refusé à cet atelier.');
  }
  if (distance(actor.position, workstation.position) > actor.interactionRangeMetres + EPSILON) return fail(state, command.commandId, 'OUT_OF_RANGE', 'L’atelier est hors de portée.');
  if (!context.hasLineOfSightToWorkstation(actor, workstation)) return fail(state, command.commandId, 'NO_LINE_OF_SIGHT', 'L’accès à l’atelier est bloqué.');
  if (!recipe.stationTags.every(tag => workstation.tags.includes(tag))) return fail(state, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Cet atelier ne possède pas la station requise.');
  if (!Number.isSafeInteger(recipe.durationTicks) || recipe.durationTicks < 1
      || !Number.isSafeInteger(recipe.durationTicks * command.batchCount)
      || !Number.isSafeInteger(state.worldTick + recipe.durationTicks * command.batchCount)) {
    return fail(state, command.commandId, 'INVALID_COMMAND', 'Durée ou échéance de recette invalide.');
  }

  const inputContainer = state.containers[workstation.inputContainerId];
  const outputContainer = state.containers[workstation.outputContainerId];
  if (!inputContainer || !outputContainer) return fail(state, command.commandId, 'CONTAINER_NOT_FOUND', 'Buffer d’atelier manquant.');
  if (!canAccess(actor.id, inputContainer) || !canAccess(actor.id, outputContainer)) return fail(state, command.commandId, 'NO_ACCESS', 'Accès refusé aux buffers de l’atelier.');
  if (inputContainer.position && (distance(actor.position, inputContainer.position) > actor.interactionRangeMetres + EPSILON
      || !context.hasLineOfSightToContainer(actor, inputContainer))) return fail(state, command.commandId, 'OUT_OF_RANGE', 'Le buffer d’entrée est hors de portée ou masqué.');
  if (outputContainer.position && (distance(actor.position, outputContainer.position) > actor.interactionRangeMetres + EPSILON
      || !context.hasLineOfSightToContainer(actor, outputContainer))) return fail(state, command.commandId, 'OUT_OF_RANGE', 'Le buffer de sortie est hors de portée ou masqué.');

  const allocation = allocateRecipeInputs(state, inputContainer, recipe, command.batchCount, command.jobId);
  if (allocation.error) return fail(state, command.commandId, 'MISSING_INPUTS', allocation.error);
  if (recipe.inputs.some(input => input.limeMineralRequirement?.stage === 'quicklime')) {
    const hotItemId = getPhysicalLimeKilnCoolingBlock(state, allocation.allocations.map(planned => planned.sourceItemId));
    if (hotItemId) return fail(state, command.commandId, 'MATERIAL_STILL_HOT',
      `La chaux vive ${hotItemId} doit refroidir sous 80 °C avant son traitement par le slaker.`);
  }
  for (const planned of allocation.allocations) {
    const item = state.items[planned.sourceItemId];
    if (item.ownerId && item.ownerId !== actor.id && !context.canTransferOwnedItem?.(actor, item, inputContainer)) {
      return fail(state, command.commandId, 'NO_ACCESS', `Intrant non autorisé: ${item.id}.`);
    }
  }

  const reservations: Record<string, ItemReservation> = { ...(state.reservations ?? {}) };
  const inputReservationIds: string[] = [];
  if (allocation.allocations.some((_, index) => !!reservations[`${command.jobId}::input::${index}`])) {
    return fail(state, command.commandId, 'RESERVATION_ID_CONFLICT', 'Une réservation d’intrant existe déjà pour cet ordre.');
  }
  allocation.allocations.forEach((planned, index) => {
    const id = `${command.jobId}::input::${index}`;
    reservations[id] = { id, itemId: planned.sourceItemId, quantity: planned.quantity, actorId: actor.id,
      purpose: `work-order:${command.recipeId}:input`, createdTick: state.worldTick, jobId: command.jobId };
    inputReservationIds.push(id);
  });

  const toolReservationIds: string[] = [];
  const selectedTools = new Set<string>();
  if (recipe.requiredToolTags?.length) {
    const toolContainer = workstation.toolContainerId ? state.containers[workstation.toolContainerId] : inputContainer;
    if (!toolContainer) return fail(state, command.commandId, 'CONTAINER_NOT_FOUND', 'Conteneur d’outils introuvable.');
    if (!canAccess(actor.id, toolContainer)) return fail(state, command.commandId, 'NO_ACCESS', 'Accès refusé au coffre à outils.');
    if (toolContainer.position && (distance(actor.position, toolContainer.position) > actor.interactionRangeMetres + EPSILON
        || !context.hasLineOfSightToContainer(actor, toolContainer))) return fail(state, command.commandId, 'OUT_OF_RANGE', 'Le coffre à outils est hors de portée ou masqué.');
    for (const tag of recipe.requiredToolTags) {
      const reservationView: PhysicalWorldState = { ...state, reservations };
      const candidate = toolContainer.itemIds.map(id => state.items[id]).filter((item): item is ItemEntity => !!item && !selectedTools.has(item.id)
        && item.quantity === 1 && item.condition > 0 && getReservedItemQuantity(reservationView, item.id) < item.quantity)
        .map(item => ({ item, definition: state.definitions[item.definitionId] }))
        .find(entry => !!entry.definition && entry.definition.maxStack === 1 && entry.definition.tags.includes(tag));
      if (!candidate) return fail(state, command.commandId, 'MISSING_TOOL', `Outil requis indisponible: ${tag}.`);
      const wear = (recipe.toolWearPerBatch ?? 0) * command.batchCount;
      if (wear > candidate.item.condition + EPSILON) return fail(state, command.commandId, 'MISSING_TOOL', `L’outil ${candidate.item.id} est trop usé.`);
      if (candidate.item.ownerId && candidate.item.ownerId !== actor.id && !context.canTransferOwnedItem?.(actor, candidate.item, toolContainer)) return fail(state, command.commandId, 'NO_ACCESS', `Outil non autorisé: ${candidate.item.id}.`);
      selectedTools.add(candidate.item.id);
      const id = `${command.jobId}::tool::${toolReservationIds.length}`;
      if (reservations[id]) return fail(state, command.commandId, 'RESERVATION_ID_CONFLICT', 'Une réservation d’outil existe déjà pour cet ordre.');
      reservations[id] = { id, itemId: candidate.item.id, quantity: 1, actorId: actor.id,
        purpose: `work-order:${command.recipeId}:tool`, createdTick: state.worldTick, jobId: command.jobId };
      toolReservationIds.push(id);
    }
  }

  const outputReservation = calculateOutputReservation(state, recipe, command.batchCount, allocation.allocations);
  if (!outputReservation) return fail(state, command.commandId, 'INVALID_COMMAND', 'Plan de sortie invalide.');
  if (outputContainer.allowedTags?.length && recipe.outputs.some(output =>
    !state.definitions[output.definitionId]?.tags.some(tag => outputContainer.allowedTags?.includes(tag)))) {
    return fail(state, command.commandId, 'TAG_NOT_ACCEPTED', 'Le buffer de sortie refuse un ou plusieurs produits de cette recette.');
  }
  const outputLoad = getContainerLoad(state, outputContainer.id);
  if (!outputLoad) return fail(state, command.commandId, 'WORLD_INVARIANT_FAILED', 'Buffer de sortie incohérent.');
  const alreadyReserved = getReservedOutputCapacity(state, outputContainer.id);
  if (outputLoad.massKg + alreadyReserved.massKg + outputReservation.massKg > outputContainer.capacityMassKg + EPSILON
      || outputLoad.volumeLitres + alreadyReserved.volumeLitres + outputReservation.volumeLitres > outputContainer.capacityVolumeLitres + EPSILON
      || outputLoad.slots + alreadyReserved.slots + outputReservation.slots > outputContainer.maxSlots) {
    return fail(state, command.commandId, 'OUTPUT_CAPACITY_EXCEEDED', 'La capacité de sortie ne peut pas être réservée.');
  }

  const job: PhysicalWorkOrder = {
    id: command.jobId, status: 'running', actorId: actor.id, workstationId: workstation.id, recipeId: recipe.id,
    batchCount: command.batchCount, startedTick: state.worldTick, dueTick: state.worldTick + recipe.durationTicks * command.batchCount,
    inputReservationIds, toolReservationIds, outputContainerId: outputContainer.id,
    reservedOutputMassKg: outputReservation.massKg, reservedOutputVolumeLitres: outputReservation.volumeLitres,
    reservedOutputSlots: outputReservation.slots, version: 0,
  };
  return commit(state, command, { type: 'WorkOrderStarted', jobId: job.id, entityIds: [job.id, workstation.id, inputContainer.id, outputContainer.id] }, {
    reservations, workOrders: { ...(state.workOrders ?? {}), [job.id]: job },
  }, { affectedEntityIds: [job.id, ...inputReservationIds, ...toolReservationIds] });
}

export function executeCancelWorkOrder(
  state: PhysicalWorldState,
  command: CancelWorkOrderCommand,
  context: PhysicalWorldDomainContext,
): PhysicalWorldDomainResult {
  const baseFailure = validateBase(state, command);
  if (baseFailure) return baseFailure;
  if (!validId(command.jobId)) return fail(state, command.commandId, 'INVALID_COMMAND', 'Identifiant de travail invalide.');
  const job = state.workOrders?.[command.jobId];
  if (!job) return fail(state, command.commandId, 'WORK_ORDER_NOT_FOUND', 'Ordre de travail introuvable.');
  if (!['running', 'paused'].includes(job.status)) return fail(state, command.commandId, 'WORK_ORDER_CLOSED', 'Cet ordre de travail est déjà fermé.');
  const actor = state.actors[command.actorId];
  if (job.actorId !== actor.id && !context.canManageWorkOrder?.(actor, job)) {
    return fail(state, command.commandId, 'NO_ACCESS', 'Seul le propriétaire ou un responsable peut annuler ce travail.');
  }
  const reservations = { ...(state.reservations ?? {}) };
  for (const id of [...job.inputReservationIds, ...job.toolReservationIds]) delete reservations[id];
  const workOrders = { ...(state.workOrders ?? {}), [job.id]: { ...job, status: 'cancelled' as const,
    inputReservationIds: [], toolReservationIds: [], reservedOutputMassKg: 0, reservedOutputVolumeLitres: 0, reservedOutputSlots: 0, version: job.version + 1 } };
  return commit(state, command, { type: 'WorkOrderCancelled', jobId: job.id, entityIds: [job.id, job.workstationId] },
    { reservations, workOrders }, { affectedEntityIds: [job.id] });
}

export function executeCompleteRecipe(
  state: PhysicalWorldState,
  command: CompleteRecipeCommand,
  context: PhysicalWorldDomainContext,
): PhysicalWorldDomainResult {
  const baseFailure = validateBase(state, command);
  if (baseFailure) return baseFailure;
  if (!validId(command.workstationId) || !validId(command.recipeId) || !validId(command.jobId)
      || !Number.isSafeInteger(command.batchCount) || command.batchCount < 1 || command.batchCount > 999) {
    return fail(state, command.commandId, 'INVALID_COMMAND', 'Commande de production invalide.');
  }
  const actor = state.actors[command.actorId];
  const workstation = state.workstations?.[command.workstationId];
  if (!workstation) return fail(state, command.commandId, 'WORKSTATION_NOT_FOUND', 'Atelier introuvable.');
  const recipe = state.recipes?.[command.recipeId];
  if (!recipe) return fail(state, command.commandId, 'RECIPE_NOT_FOUND', 'Recette introuvable.');
  const workOrder = state.workOrders?.[command.jobId];
  if (!workOrder || workOrder.status !== 'running'
      || (workOrder.actorId !== actor.id && !context.canManageWorkOrder?.(actor, workOrder))
      || workOrder.workstationId !== workstation.id || workOrder.recipeId !== recipe.id
      || workOrder.batchCount !== command.batchCount || state.worldTick < workOrder.dueTick) {
    return fail(state, command.commandId, 'WORK_ORDER_NOT_READY', 'Ordre absent, incohérent ou pas encore arrivé à échéance.');
  }
  if (!workstation.active || workstation.condition <= 0 || workstation.operationalStatus === 'failed' || workstation.operationalStatus === 'maintenance') return fail(state, command.commandId, 'WORKSTATION_UNAVAILABLE', 'L’atelier est inactif, en panne ou en maintenance.');
  if (!canAccess(actor.id, { id: workstation.id, kind: 'generic', itemIds: [], capacityMassKg: 0, capacityVolumeLitres: 0, maxSlots: 0, access: workstation.access, version: workstation.version })) {
    return fail(state, command.commandId, 'NO_ACCESS', 'Accès refusé à cet atelier.');
  }
  if (distance(actor.position, workstation.position) > actor.interactionRangeMetres + EPSILON) {
    return fail(state, command.commandId, 'OUT_OF_RANGE', 'L’atelier est hors de portée.');
  }
  if (!context.hasLineOfSightToWorkstation(actor, workstation)) {
    return fail(state, command.commandId, 'NO_LINE_OF_SIGHT', 'L’accès à l’atelier est bloqué.');
  }
  if (!Number.isSafeInteger(recipe.durationTicks) || recipe.durationTicks < 1) {
    return fail(state, command.commandId, 'INVALID_COMMAND', 'La durée de production doit être un nombre entier de ticks positif.');
  }
  if (context.canCommitWorkOrder && !context.canCommitWorkOrder(command.jobId, actor, workstation, recipe, state.worldTick)) {
    return fail(state, command.commandId, 'WORK_ORDER_NOT_READY', 'La tâche de production n’est pas arrivée à son terme ou ne correspond plus à cet atelier.');
  }
  if (!recipe.stationTags.every(tag => workstation.tags.includes(tag))) {
    return fail(state, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Cet atelier ne possède pas la station requise par la recette.');
  }
  const inputContainer = state.containers[workstation.inputContainerId];
  const outputContainer = state.containers[workstation.outputContainerId];
  if (!inputContainer || !outputContainer) return fail(state, command.commandId, 'CONTAINER_NOT_FOUND', 'Buffer d’entrée ou de sortie manquant.');
  if (!canAccess(actor.id, inputContainer) || !canAccess(actor.id, outputContainer)) {
    return fail(state, command.commandId, 'NO_ACCESS', 'Accès refusé aux buffers de l’atelier.');
  }
  if (inputContainer.position) {
    if (distance(actor.position, inputContainer.position) > actor.interactionRangeMetres + EPSILON) {
      return fail(state, command.commandId, 'OUT_OF_RANGE', 'Le buffer d’entrée est hors de portée.');
    }
    if (!context.hasLineOfSightToContainer(actor, inputContainer)) {
      return fail(state, command.commandId, 'NO_LINE_OF_SIGHT', 'Le buffer d’entrée est masqué.');
    }
  }
  if (outputContainer.position) {
    if (distance(actor.position, outputContainer.position) > actor.interactionRangeMetres + EPSILON) {
      return fail(state, command.commandId, 'OUT_OF_RANGE', 'Le buffer de sortie est hors de portée.');
    }
    if (!context.hasLineOfSightToContainer(actor, outputContainer)) {
      return fail(state, command.commandId, 'NO_LINE_OF_SIGHT', 'Le buffer de sortie est masqué.');
    }
  }
  const allocation = allocateRecipeInputs(state, inputContainer, recipe, command.batchCount, command.jobId);
  if (allocation.error) return fail(state, command.commandId, 'MISSING_INPUTS', allocation.error);
  if (recipe.inputs.some(input => input.limeMineralRequirement?.stage === 'quicklime')) {
    const hotItemId = getPhysicalLimeKilnCoolingBlock(state, allocation.allocations.map(planned => planned.sourceItemId));
    if (hotItemId) return fail(state, command.commandId, 'MATERIAL_STILL_HOT',
      `La chaux vive ${hotItemId} doit refroidir sous 80 °C avant son traitement par le slaker.`);
  }
  for (const planned of allocation.allocations) {
    const inputItem = state.items[planned.sourceItemId];
    if (inputItem.ownerId && inputItem.ownerId !== actor.id && !context.canTransferOwnedItem?.(actor, inputItem, inputContainer)) {
      return fail(state, command.commandId, 'NO_ACCESS', `L’acteur n’est pas autorisé à consommer l’intrant ${inputItem.id}.`);
    }
  }
  const toolWearByItem = new Map<string, number>();
  if (recipe.requiredToolTags?.length) {
    const toolContainer = workstation.toolContainerId ? state.containers[workstation.toolContainerId] : inputContainer;
    if (!toolContainer) return fail(state, command.commandId, 'CONTAINER_NOT_FOUND', 'Conteneur d’outils introuvable.');
    if (!canAccess(actor.id, toolContainer)) return fail(state, command.commandId, 'NO_ACCESS', 'Accès refusé au coffre à outils.');
    if (toolContainer.position && distance(actor.position, toolContainer.position) > actor.interactionRangeMetres + EPSILON) {
      return fail(state, command.commandId, 'OUT_OF_RANGE', 'Le coffre à outils est hors de portée.');
    }
    if (toolContainer.position && !context.hasLineOfSightToContainer(actor, toolContainer)) {
      return fail(state, command.commandId, 'NO_LINE_OF_SIGHT', 'Le coffre à outils est masqué.');
    }
    const tools = toolContainer.itemIds
      .map(id => state.items[id])
      .filter((item): item is ItemEntity => !!item && item.condition > 0 && (
        getReservedItemQuantity(state, item.id) < item.quantity
        || Object.values(state.reservations ?? {}).some(reservation => reservation.jobId === command.jobId && reservation.itemId === item.id)
      ))
      .map(item => ({ item, definition: state.definitions[item.definitionId] }))
      .filter((entry): entry is { item: ItemEntity; definition: NonNullable<typeof entry.definition> } => !!entry.definition)
      .sort((a, b) => a.item.id.localeCompare(b.item.id));
    for (const tag of recipe.requiredToolTags) {
      const matching = tools.find(entry => entry.definition.tags.includes(tag));
      if (!matching) return fail(state, command.commandId, 'MISSING_TOOL', `Outil nécessaire manquant ou usé: ${tag}.`);
      const wear = Math.max(0, recipe.toolWearPerBatch ?? 0) * command.batchCount;
      toolWearByItem.set(matching.item.id, Math.max(toolWearByItem.get(matching.item.id) ?? 0, wear));
    }
    for (const [toolId, wear] of toolWearByItem) {
      const tool = state.items[toolId];
      if (wear > tool.condition + EPSILON) return fail(state, command.commandId, 'MISSING_TOOL', `L’outil ${toolId} est trop usé pour cette production.`);
      if (tool.ownerId && tool.ownerId !== actor.id && !context.canTransferOwnedItem?.(actor, tool, toolContainer)) return fail(state, command.commandId, 'NO_ACCESS', `L’acteur n’est pas autorisé à utiliser l’outil ${toolId}.`);
    }
  }
  if (!recipe.outputs.length) return fail(state, command.commandId, 'INVALID_COMMAND', 'Une recette doit produire au moins une sortie.');
  if (inputContainer.id === outputContainer.id) return fail(state, command.commandId, 'INVALID_COMMAND', 'Les buffers d’entrée et de sortie doivent être distincts.');
  if (recipe.toolWearPerBatch !== undefined && (!Number.isFinite(recipe.toolWearPerBatch) || recipe.toolWearPerBatch < 0)) return fail(state, command.commandId, 'INVALID_COMMAND', 'Usure des outils invalide.');

  // Weigh the exact reserved ItemEntity allocations. Some physical goods (for
  // example watered compost) have a per-instance mass that differs from the
  // catalogue's dry/base unit mass; recipe balances must use that real mass.
  let inputMassKg = 0;
  for (const planned of allocation.allocations) {
    const item = state.items[planned.sourceItemId];
    const definition = state.definitions[planned.definitionId];
    if (!item || !definition) {
      return fail(state, command.commandId, 'DEFINITION_NOT_FOUND', `Intrant physique introuvable: ${planned.sourceItemId}`);
    }
    inputMassKg += (item.massKgPerUnit ?? definition.unitMassKg) * planned.quantity;
  }
  const dynamicKilnBalance = recipe.massBalance?.dynamicFromRecipeInputs === 'lime-kiln-thermal';
  const dynamicSlakingBalance = recipe.massBalance?.dynamicFromRecipeInputs === 'lime-slaking';
  const dynamicGrindingBalance = recipe.massBalance?.dynamicFromRecipeInputs === 'lime-grinding';
  const activeKilnCycle = state.limeIndustry?.kilnThermal?.activeCycle;
  const kilnExposure = activeKilnCycle?.workOrderId === command.jobId ? {
    residenceAbove900TicksPerBatch: (activeKilnCycle.totalResidenceAbove900Ticks + activeKilnCycle.residenceAbove900Ticks)
      / Math.max(1, activeKilnCycle.completedBatches || command.batchCount),
    residenceAbove1000TicksPerBatch: (activeKilnCycle.totalResidenceAbove1000Ticks + activeKilnCycle.residenceAbove1000Ticks)
      / Math.max(1, activeKilnCycle.completedBatches || command.batchCount),
    peakTemperatureC: activeKilnCycle.peakTemperatureC,
  } : undefined;
  const kilnThermalOutcome = dynamicKilnBalance
    ? calculatePhysicalLimeKilnThermalOutcome(state,
      allocation.allocations.map(planned => ({ sourceItemId: planned.sourceItemId, quantity: planned.quantity })),
      command.batchCount, kilnExposure)
    : undefined;
  if (dynamicKilnBalance && !kilnThermalOutcome) {
    return fail(state, command.commandId, 'KILN_THERMAL_MODEL_FAILED',
      'Le bilan thermique du four ne peut pas être calculé à partir des intrants physiques réservés.');
  }
  let outputMassKg = 0;
  let outputVolumeLitres = 0;
  let outputSlots = 0;
  const outputPlans: {
    definitionId: string; quantity: number; stackIndex: number; massKgPerUnit?: number;
    hempFiberProfile?: PhysicalRecipeDefinition['outputs'][number]['hempFiberProfile'];
    hempYarnProfile?: PhysicalRecipeDefinition['outputs'][number]['hempYarnProfile'];
    hempCordageProfile?: PhysicalRecipeDefinition['outputs'][number]['hempCordageProfile'];
    hempPulpProfile?: PhysicalRecipeDefinition['outputs'][number]['hempPulpProfile'];
    hempPaperProfile?: PhysicalRecipeDefinition['outputs'][number]['hempPaperProfile'];
    hempHurdProfile?: PhysicalRecipeDefinition['outputs'][number]['hempHurdProfile'];
    hempLimeBinderProfile?: PhysicalRecipeDefinition['outputs'][number]['hempLimeBinderProfile'];
    hempLimeProductProfile?: PhysicalRecipeDefinition['outputs'][number]['hempLimeProductProfile'];
    limeMineralProfile?: PhysicalRecipeDefinition['outputs'][number]['limeMineralProfile'];
    biogenicFuelProfile?: PhysicalRecipeDefinition['outputs'][number]['biogenicFuelProfile'];
  }[] = [];
  let outputIndex = 0;
  for (const requirement of recipe.outputs) {
    const definition = state.definitions[requirement.definitionId];
    if (!definition) return fail(state, command.commandId, 'DEFINITION_NOT_FOUND', `Définition de sortie absente: ${requirement.definitionId}`);
    if (requirement.hempFiberProfile !== undefined && !isValidPhysicalHempFiberProfile(requirement.hempFiberProfile)) {
      return fail(state, command.commandId, 'INVALID_COMMAND', `Profil de fibre chanvre invalide pour ${requirement.definitionId}.`);
    }
    if (requirement.hempYarnProfile !== undefined && !isValidPhysicalHempYarnProfile(requirement.hempYarnProfile)) {
      return fail(state, command.commandId, 'INVALID_COMMAND', `Profil de fil chanvre invalide pour ${requirement.definitionId}.`);
    }
    if (requirement.hempCordageProfile !== undefined && !isValidPhysicalHempCordageProfile(requirement.hempCordageProfile)) {
      return fail(state, command.commandId, 'INVALID_COMMAND', `Profil de cordage chanvre invalide pour ${requirement.definitionId}.`);
    }
    if (requirement.hempPulpProfile !== undefined && !isValidPhysicalHempPulpProfile(requirement.hempPulpProfile)) {
      return fail(state, command.commandId, 'INVALID_COMMAND', `Profil de pâte chanvre invalide pour ${requirement.definitionId}.`);
    }
    if (requirement.hempPaperProfile !== undefined && !isValidPhysicalHempPaperProfile(requirement.hempPaperProfile)) {
      return fail(state, command.commandId, 'INVALID_COMMAND', `Profil de feuille chanvre invalide pour ${requirement.definitionId}.`);
    }
    if (requirement.hempHurdProfile !== undefined && !isValidPhysicalHempHurdProfile(requirement.hempHurdProfile)) {
      return fail(state, command.commandId, 'INVALID_COMMAND', `Profil de chènevotte invalide pour ${requirement.definitionId}.`);
    }
    if (requirement.hempLimeBinderProfile !== undefined && !isValidPhysicalHempLimeBinderProfile(requirement.hempLimeBinderProfile)) {
      return fail(state, command.commandId, 'INVALID_COMMAND', `Profil de liant chanvre-chaux invalide pour ${requirement.definitionId}.`);
    }
    if (requirement.hempLimeProductProfile !== undefined && !isValidPhysicalHempLimeProductProfile(requirement.hempLimeProductProfile)) {
      return fail(state, command.commandId, 'INVALID_COMMAND', `Profil de composite chanvre-chaux invalide pour ${requirement.definitionId}.`);
    }
    if (requirement.limeMineralProfile !== undefined && !isValidPhysicalLimeMineralProfile(requirement.limeMineralProfile)) {
      return fail(state, command.commandId, 'INVALID_COMMAND', `Profil minéral de chaux invalide pour ${requirement.definitionId}.`);
    }
    if (requirement.biogenicFuelProfile !== undefined && !isValidPhysicalBiogenicFuelProfile(requirement.biogenicFuelProfile)) {
      return fail(state, command.commandId, 'INVALID_COMMAND', `Profil de combustible biomasse invalide pour ${requirement.definitionId}.`);
    }
    if (!Number.isSafeInteger(definition.maxStack) || definition.maxStack < 1
        || !Number.isFinite(definition.unitMassKg) || definition.unitMassKg < 0
        || !Number.isFinite(definition.unitVolumeLitres) || definition.unitVolumeLitres < 0) {
      return fail(state, command.commandId, 'INVALID_COMMAND', `Définition de sortie invalide: ${requirement.definitionId}`);
    }
    if (!Number.isSafeInteger(requirement.quantity) || requirement.quantity < 1) return fail(state, command.commandId, 'INVALID_COMMAND', 'Quantité de sortie de recette invalide.');
    const quantity = requirement.quantity * command.batchCount;
    if (!Number.isSafeInteger(quantity)) return fail(state, command.commandId, 'INVALID_COMMAND', 'La quantité produite dépasse les limites numériques sûres.');
    const dynamicQuicklimeOutput = !!kilnThermalOutcome && requirement.limeMineralProfile?.stage === 'quicklime';
    const dynamicSlakedOutput = dynamicSlakingBalance && requirement.limeMineralProfile?.stage === 'slaked';
    const dynamicGroundOutput = dynamicGrindingBalance;
    const baseOutputMassKg = recipe.outputs.reduce((sum, output) =>
      sum + (state.definitions[output.definitionId]?.unitMassKg ?? 0) * output.quantity * command.batchCount, 0);
    const outputMassPerUnitKg = dynamicQuicklimeOutput ? kilnThermalOutcome.outputMassPerUnitKg
      : dynamicSlakedOutput ? inputMassKg / quantity
        : dynamicGroundOutput && baseOutputMassKg > 0 ? inputMassKg * definition.unitMassKg / baseOutputMassKg : definition.unitMassKg;
    outputMassKg += outputMassPerUnitKg * quantity;
    outputVolumeLitres += definition.unitVolumeLitres * quantity;
    let remaining = quantity;
    let stackIndex = 0;
    while (remaining > 0) {
      const stackQuantity = Math.min(remaining, definition.maxStack);
      outputPlans.push({ definitionId: definition.id, quantity: stackQuantity, stackIndex: outputIndex++,
        ...(dynamicQuicklimeOutput || dynamicSlakedOutput || dynamicGroundOutput ? { massKgPerUnit: outputMassPerUnitKg } : {}),
        ...(requirement.hempFiberProfile ? { hempFiberProfile: requirement.hempFiberProfile } : {}),
        ...(requirement.hempYarnProfile ? { hempYarnProfile: requirement.hempYarnProfile } : {}),
        ...(requirement.hempCordageProfile ? { hempCordageProfile: requirement.hempCordageProfile } : {}),
        ...(requirement.hempPulpProfile ? { hempPulpProfile: requirement.hempPulpProfile } : {}),
        ...(requirement.hempPaperProfile ? { hempPaperProfile: requirement.hempPaperProfile } : {}),
        ...(requirement.hempHurdProfile ? { hempHurdProfile: requirement.hempHurdProfile } : {}),
        ...(requirement.hempLimeBinderProfile ? { hempLimeBinderProfile: dynamicGroundOutput
          ? { ...requirement.hempLimeBinderProfile, dryBinderGrams: Math.round(outputMassPerUnitKg * 1000
            * (100 - requirement.hempLimeBinderProfile.moisturePercent) / 100 * 1_000_000) / 1_000_000 }
          : requirement.hempLimeBinderProfile } : {}),
        ...(requirement.hempLimeProductProfile ? { hempLimeProductProfile: requirement.hempLimeProductProfile } : {}),
        ...(dynamicQuicklimeOutput && kilnThermalOutcome ? { limeMineralProfile: kilnThermalOutcome.profile }
          : dynamicSlakedOutput ? { limeMineralProfile: (() => {
            const actualQuicklime = allocation.allocations.map(planned => state.items[planned.sourceItemId])
              .find(item => item?.limeMineralProfile?.stage === 'quicklime')?.limeMineralProfile;
            return actualQuicklime ? { ...actualQuicklime, stage: 'slaked' as const, particleSizeMm: 0.25,
              slakedFractionPercent: 75, freeLimePercent: 10 } : requirement.limeMineralProfile!;
          })() }
          : requirement.limeMineralProfile ? { limeMineralProfile: requirement.limeMineralProfile } : {}),
        ...(requirement.biogenicFuelProfile ? { biogenicFuelProfile: requirement.biogenicFuelProfile } : {}) });
      stackIndex += 1;
      remaining -= stackQuantity;
    }
    if (outputContainer.allowedTags?.length && !definition.tags.some(tag => outputContainer.allowedTags?.includes(tag))) {
      return fail(state, command.commandId, 'TAG_NOT_ACCEPTED', `Le buffer de sortie refuse ${definition.id}.`);
    }
    outputSlots += stackIndex;
  }
  if (recipe.massBalance) {
    if (!['conserved', 'documented-loss', 'documented-gain'].includes(recipe.massBalance.mode)) {
      return fail(state, command.commandId, 'MASS_BALANCE_FAILED', 'Mode de bilan matière invalide.');
    }
    const declared = recipe.massBalance.declaredMassKg;
    if (recipe.massBalance.mode !== 'conserved' && (!Number.isFinite(declared) || (declared ?? -1) < 0 || !(recipe.massBalance.reason ?? '').trim())) {
      return fail(state, command.commandId, 'MASS_BALANCE_FAILED', 'Une perte ou un gain de matière doit déclarer une masse exacte et sa raison.');
    }
    const declaredValue = declared ?? 0;
    const delta = inputMassKg - outputMassKg;
    const expected = dynamicKilnBalance && kilnThermalOutcome
      ? kilnThermalOutcome.expectedMassLossKg
      : dynamicSlakingBalance || dynamicGrindingBalance ? 0
        : recipe.massBalance.mode === 'conserved' ? 0
        : recipe.massBalance.mode === 'documented-loss' ? declaredValue : -declaredValue;
    if (Math.abs(delta - expected) > 0.001) {
      return fail(state, command.commandId, 'MASS_BALANCE_FAILED', `Bilan matière invalide: écart ${delta.toFixed(4)} kg, attendu ${expected.toFixed(4)} kg.`);
    }
  }
  const outputLoad = getContainerLoad(state, outputContainer.id);
  if (!outputLoad) return fail(state, command.commandId, 'WORLD_INVARIANT_FAILED', 'Buffer de sortie incohérent.');
  const otherOutputReservations = getReservedOutputCapacity(state, outputContainer.id, command.jobId);
  if (outputLoad.massKg + otherOutputReservations.massKg + outputMassKg > outputContainer.capacityMassKg + EPSILON
      || outputLoad.volumeLitres + otherOutputReservations.volumeLitres + outputVolumeLitres > outputContainer.capacityVolumeLitres + EPSILON
      || outputLoad.slots + otherOutputReservations.slots + outputSlots > outputContainer.maxSlots) {
    return fail(state, command.commandId, 'OUTPUT_CAPACITY_EXCEEDED', 'Le buffer de sortie n’a pas la capacité nécessaire.');
  }

  const items: Record<string, ItemEntity> = { ...state.items };
  const containers: Record<string, ContainerEntity> = { ...state.containers };
  for (const [toolId, wear] of toolWearByItem) {
    const tool = items[toolId];
    items[toolId] = { ...tool, condition: Math.max(0, tool.condition - wear), version: tool.version + (wear > 0 ? 1 : 0) };
  }
  const inputItemIds = new Set(inputContainer.itemIds);
  const reservations: Record<string, ItemReservation> = { ...(state.reservations ?? {}) };
  const consumedIds: string[] = [];
  let consumeIndex = 0;
  for (const planned of allocation.allocations) {
    for (const reserved of planned.reservationConsumption) {
      const currentReservation = reservations[reserved.reservationId];
      if (!currentReservation || currentReservation.itemId !== planned.sourceItemId || reserved.quantity > currentReservation.quantity) {
        return fail(state, command.commandId, 'RESERVATION_MISMATCH', 'La réservation du job a changé avant le commit de la recette.');
      }
      const remainingReservation = currentReservation.quantity - reserved.quantity;
      if (remainingReservation > 0) reservations[currentReservation.id] = { ...currentReservation, quantity: remainingReservation };
      else delete reservations[currentReservation.id];
    }
    const source = items[planned.sourceItemId];
    const sourceRemaining = source.quantity - planned.quantity;
    const consumedId = sourceRemaining > 0 ? movedItemId(source, command.commandId, `consume-${consumeIndex}`) : source.id;
    if (sourceRemaining > 0 && items[consumedId]) return fail(state, command.commandId, 'ITEM_ID_CONFLICT', 'Collision d’identifiant lors de la consommation de recette.');
    if (sourceRemaining > 0) {
      items[source.id] = { ...source, quantity: sourceRemaining, version: source.version + 1 };
      items[consumedId] = {
        ...source,
        id: consumedId,
        quantity: planned.quantity,
        location: { kind: 'consumed', reason: `recipe:${recipe.id}` },
        parentStackId: source.id,
        version: 0,
      };
    } else {
      items[source.id] = { ...source, location: { kind: 'consumed', reason: `recipe:${recipe.id}` }, version: source.version + 1 };
      inputItemIds.delete(source.id);
    }
    consumedIds.push(consumedId);
    consumeIndex += 1;
  }

  const outputIds: string[] = [];
  const consumedParents = consumedIds.map(id => items[id]).filter((item): item is ItemEntity => !!item);
  const qualityValues = consumedParents.map(item => item.quality).filter((value): value is number => Number.isFinite(value));
  const inheritedQuality = qualityValues.length
    ? recipe.outputQualityMode === 'none' ? undefined
      : recipe.outputQualityMode === 'minimum-input' ? Math.min(...qualityValues)
        : recipe.outputQualityMode === 'maximum-input' ? Math.max(...qualityValues)
          : Math.round(qualityValues.reduce((sum, value) => sum + value, 0) / qualityValues.length)
    : undefined;
  const inheritedProvenance = [...new Set(consumedParents.flatMap(item => item.provenance))];
  if (recipe.outputMoisturePercent !== undefined
      && (!Number.isFinite(recipe.outputMoisturePercent) || recipe.outputMoisturePercent < 0 || recipe.outputMoisturePercent > 100)) {
    return fail(state, command.commandId, 'INVALID_COMMAND', 'Humidité de sortie invalide.');
  }
  for (const plan of outputPlans) {
    const definition = state.definitions[plan.definitionId];
    const id = derivedEntityId('crafted-item', command.commandId, 'output', plan.stackIndex);
    if (items[id]) return fail(state, command.commandId, 'ITEM_ID_CONFLICT', 'L’identifiant déterministe de sortie existe déjà.');
    items[id] = {
      id,
      definitionId: definition.id,
      quantity: plan.quantity,
      ...(plan.massKgPerUnit !== undefined ? { massKgPerUnit: plan.massKgPerUnit } : {}),
      location: { kind: 'container', containerId: outputContainer.id },
      condition: 100,
      ...(inheritedQuality !== undefined ? { quality: inheritedQuality } : {}),
      ...(recipe.outputMoisturePercent !== undefined ? { moisturePercent: recipe.outputMoisturePercent } : {}),
      ...(plan.hempFiberProfile ? { hempFiberProfile: { ...plan.hempFiberProfile } } : {}),
      ...(plan.hempYarnProfile ? { hempYarnProfile: { ...plan.hempYarnProfile } } : {}),
      ...(plan.hempCordageProfile ? { hempCordageProfile: { ...plan.hempCordageProfile } } : {}),
      ...(plan.hempPulpProfile ? { hempPulpProfile: { ...plan.hempPulpProfile } } : {}),
      ...(plan.hempPaperProfile ? { hempPaperProfile: { ...plan.hempPaperProfile } } : {}),
      ...(plan.hempHurdProfile ? { hempHurdProfile: { ...plan.hempHurdProfile } } : {}),
      ...(plan.hempLimeBinderProfile ? { hempLimeBinderProfile: { ...plan.hempLimeBinderProfile } } : {}),
      ...(plan.hempLimeProductProfile ? { hempLimeProductProfile: { ...plan.hempLimeProductProfile } } : {}),
      ...(plan.limeMineralProfile ? { limeMineralProfile: { ...plan.limeMineralProfile } } : {}),
      ...(plan.biogenicFuelProfile ? { biogenicFuelProfile: { ...plan.biogenicFuelProfile } } : {}),
      ...(definition.shelfLifeTicks !== undefined && definition.tags.includes('perishable') ? {
        foodFreshness: { producedTick: state.worldTick, expiresAtTick: state.worldTick + definition.shelfLifeTicks },
      } : {}),
      lotId: derivedEntityId('lot', command.commandId, 'recipe', plan.stackIndex),
      provenance: [...new Set([`recipe:${recipe.id}`, ...consumedIds.map(consumedId => `input:${consumedId}`), ...inheritedProvenance])],
      version: 0,
    };
    outputIds.push(id);
  }
  containers[inputContainer.id] = {
    ...inputContainer,
    itemIds: [...inputItemIds],
    version: inputContainer.version + 1,
  };
  containers[outputContainer.id] = {
    ...outputContainer,
    itemIds: [...outputContainer.itemIds, ...outputIds],
    version: outputContainer.version + 1,
  };
  const workstations = {
    ...(state.workstations ?? {}),
    [workstation.id]: { ...workstation, version: workstation.version + 1 },
  };
  for (const reservationId of workOrder.toolReservationIds) delete reservations[reservationId];
  for (const reservationId of workOrder.inputReservationIds) delete reservations[reservationId];
  const completedJob: PhysicalWorkOrder = { ...workOrder, status: 'completed', inputReservationIds: [], toolReservationIds: [],
    reservedOutputMassKg: 0, reservedOutputVolumeLitres: 0, reservedOutputSlots: 0, version: workOrder.version + 1 };
  const workOrders = { ...(state.workOrders ?? {}), [workOrder.id]: completedJob };
  const committed = commit(state, command, {
    type: 'RecipeCompleted', recipeId: recipe.id, jobId: command.jobId, batchCount: command.batchCount,
    entityIds: [...consumedIds, ...outputIds, ...toolWearByItem.keys(), workstation.id, inputContainer.id, outputContainer.id, workOrder.id],
    ...(recipe.massBalance ? { massBalance: { mode: recipe.massBalance.mode, inputMassKg, outputMassKg, deltaKg: inputMassKg - outputMassKg,
      ...(recipe.massBalance.reason ? { reason: recipe.massBalance.reason } : {}),
      ...(dynamicKilnBalance && kilnThermalOutcome ? { processEmissions: {
        calcinationCo2Grams: kilnThermalOutcome.totalCo2ReleasedGrams,
        fuelDerivedLossGrams: kilnThermalOutcome.fuelWetMassGrams,
        note: 'Bilan calculé au commit depuis les masses réelles, profils minéraux, humidité et énergie du combustible réservés.',
      } } : recipe.massBalance.processEmissions ? { processEmissions: { ...recipe.massBalance.processEmissions } } : {}) } } : {}),
  }, { items, containers, workstations, reservations, workOrders }, { affectedEntityIds: [...consumedIds, ...outputIds, ...toolWearByItem.keys(), workOrder.id] },
  (nextState, event) => recordPhysicalLimeWorkOrderCompletion(nextState, completedJob, event));
  if (!committed.ok || !dynamicKilnBalance) return committed;

  // Completion bookkeeping is part of the authoritative transaction for every
  // caller (manual, resident, or automation), not only the automation loop.
  const completionEvent = committed.state.events[committed.state.events.length - 1];
  const thermalState = recordPhysicalLimeKilnThermalCompletion(committed.state, completedJob, completionEvent);
  const receipt = { ...committed.receipt, resultingWorldVersion: thermalState.worldVersion };
  const finalState = { ...thermalState, receipts: { ...thermalState.receipts, [command.commandId]: receipt } };
  const invariantErrors = validatePhysicalWorldInvariants(finalState);
  if (invariantErrors.length) return fail(state, command.commandId, 'WORLD_INVARIANT_FAILED', invariantErrors.join('; '));
  return { ok: true, state: finalState, receipt };
}

export function executePhysicalWorldDomainCommand(
  state: PhysicalWorldState,
  command: PhysicalWorldDomainCommand,
  context: PhysicalWorldDomainContext,
): PhysicalWorldDomainResult {
  if (!command || !['drop-item', 'consume-item', 'install-item', 'place-construction-block', 'reserve-item', 'release-item-reservation', 'assign-haul-job', 'start-work-order', 'cancel-work-order', 'complete-recipe'].includes((command as { type?: string }).type ?? '')) {
    const candidate = command as { commandId?: string } | undefined;
    return fail(state, candidate?.commandId ?? 'invalid-command', 'INVALID_COMMAND', 'Type de commande de monde inconnu.');
  }
  switch (command.type) {
    case 'drop-item': return executeDropItem(state, command, context);
    case 'consume-item': return executeConsumeItem(state, command, context);
    case 'install-item': return executeInstallItem(state, command, context);
    case 'place-construction-block': return executePlaceConstructionBlock(state, command, context);
    case 'reserve-item': return executeReserveItem(state, command, context);
    case 'release-item-reservation': return executeReleaseItemReservation(state, command, context);
    case 'assign-haul-job': return executeAssignHaulJob(state, command, context);
    case 'start-work-order': return executeStartWorkOrder(state, command, context);
    case 'cancel-work-order': return executeCancelWorkOrder(state, command, context);
    case 'complete-recipe': return executeCompleteRecipe(state, command, context);
  }
}
