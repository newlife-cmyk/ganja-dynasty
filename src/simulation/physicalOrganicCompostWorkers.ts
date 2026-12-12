/**
 * Autonomous resident maintenance for physical compost lots.
 * All movement, item transfers and maintenance commands are advanced on logical
 * world ticks. This module has no renderer dependency and never creates tools,
 * vessels or water stock.
 */
import {
  executeTransferItem,
  type PhysicalCompostWorkerJob,
  type PhysicalCompostWorkerNotice,
  type PhysicalWorldEvent,
  type PhysicalWorldState,
  type WorldVector3,
} from './physicalWorldCore';
import type { PhysicalWorldDomainContext } from './physicalWorldCommands';
import { findPedestrianPath } from './localPedestrianNavigation';
import {
  drawPhysicalCompostWater,
  getRequiredPhysicalCompostWaterMillilitres,
  hydratePhysicalCompostBatch,
  PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID,
  PHYSICAL_COMPOST_EQUIPMENT_INTERACTION_POSITION,
  PHYSICAL_COMPOST_GARDEN_TOOL_ID,
  PHYSICAL_COMPOST_LAYOUT,
  PHYSICAL_COMPOST_OUTPUT_ID,
  PHYSICAL_COMPOST_STATION_ID,
  PHYSICAL_COMPOST_TARGET_MOISTURE_PERCENT,
  PHYSICAL_COMPOST_WATER_ITEM_ID,
  PHYSICAL_COMPOST_WATER_SHARED_RESERVE_ML,
  PHYSICAL_COMPOST_WATER_INTERACTION_POSITION,
  PHYSICAL_COMPOST_WATER_VESSEL_ID,
  turnPhysicalCompostBatch,
} from './physicalOrganicCompost';
import { physicalResidentGoodsBagId } from './physicalHouseholdGoods';

const WORLD_SURFACE_Y = -0.08;
const WORKER_SPEED_METRES_PER_TICK = 80;
const ACTIVE_PHASES = new Set(['to-equipment', 'to-well', 'to-compost', 'return-equipment']);
const COMMUNITY_EQUIPMENT_OWNER = 'community:compost-yard';

function actorIdFor(residentId: string): string { return `resident:${residentId}`; }
function stableHash(value: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return hash.toString(16).padStart(16, '0');
}
function pointDistance(a: WorldVector3, b: WorldVector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
function pathBetween(start: WorldVector3, end: WorldVector3): WorldVector3[] | null {
  const result = findPedestrianPath([start.x, start.z], [end.x, end.z], {
    clearance: 0.34, cellSize: 0.5, maxCells: 24_000, searchMargin: 8,
  });
  return result?.points.map(point => ({ x: point[0], y: WORLD_SURFACE_Y, z: point[1] })) ?? null;
}
function addEvent(
  state: PhysicalWorldState,
  type: PhysicalWorldEvent['type'],
  commandId: string,
  actorId: string,
  itemId: string,
  jobId: string,
  entityIds: readonly string[],
): PhysicalWorldState {
  const eventId = `event:${commandId}`;
  if (state.events.some(event => event.eventId === eventId)) return state;
  const event: PhysicalWorldEvent = {
    schemaVersion: 1, eventId, commandId, sequence: state.events.length + 1,
    worldTick: state.worldTick, type, actorId, itemId, jobId, entityIds: [...entityIds],
  };
  return { ...state, worldVersion: state.worldVersion + 1, events: [...state.events, event] };
}
function setJob(state: PhysicalWorldState, job: PhysicalCompostWorkerJob): PhysicalWorldState {
  return {
    ...state, worldVersion: state.worldVersion + 1,
    organicCompost: {
      ...(state.organicCompost ?? { batches: {} }),
      workerJobs: { ...(state.organicCompost?.workerJobs ?? {}), [job.id]: job },
    },
  };
}
function setNotice(
  state: PhysicalWorldState,
  itemId: string,
  reason: PhysicalCompostWorkerNotice['reason'],
  message: string,
): PhysicalWorldState {
  const prior = state.organicCompost?.workerNotices?.[itemId];
  if (prior?.reason === reason && prior.message === message && prior.updatedTick === state.worldTick) return state;
  const notice: PhysicalCompostWorkerNotice = {
    itemId, reason, message, updatedTick: state.worldTick, version: (prior?.version ?? -1) + 1,
  };
  return {
    ...state, worldVersion: state.worldVersion + 1,
    organicCompost: {
      ...(state.organicCompost ?? { batches: {} }),
      workerNotices: { ...(state.organicCompost?.workerNotices ?? {}), [itemId]: notice },
    },
  };
}
function clearNotice(state: PhysicalWorldState, itemId: string): PhysicalWorldState {
  const notices = state.organicCompost?.workerNotices;
  if (!notices?.[itemId]) return state;
  const next = { ...notices };
  delete next[itemId];
  return { ...state, worldVersion: state.worldVersion + 1,
    organicCompost: { ...(state.organicCompost ?? { batches: {} }), workerNotices: next } };
}
function moveResident(
  source: PhysicalWorldState,
  job: PhysicalCompostWorkerJob,
): { state: PhysicalWorldState; job: PhysicalCompostWorkerJob; arrived: boolean } {
  const actor = source.actors[job.actorId];
  if (!actor || !job.path.length) return { state: source, job, arrived: false };
  let position = { ...actor.position };
  let heading = actor.heading ?? 0;
  let index = Math.max(0, Math.min(job.pathIndex, job.path.length));
  let remaining = job.speedMetresPerTick;
  while (index < job.path.length && remaining > 0.001) {
    const target = job.path[index];
    const dx = target.x - position.x;
    const dz = target.z - position.z;
    const distance = Math.hypot(dx, dz);
    if (distance <= 0.045) { position = { ...target }; index += 1; continue; }
    heading = Math.atan2(dx, dz);
    if (distance <= remaining) { position = { ...target }; remaining -= distance; index += 1; }
    else {
      const ratio = remaining / distance;
      position = { x: position.x + dx * ratio, y: WORLD_SURFACE_Y, z: position.z + dz * ratio };
      remaining = 0;
    }
  }
  const bag = source.containers[job.workerContainerId];
  const next: PhysicalWorldState = {
    ...source, worldVersion: source.worldVersion + 1,
    actors: { ...source.actors, [actor.id]: { ...actor, position, heading } },
    ...(bag ? { containers: { ...source.containers, [bag.id]: {
      ...bag, position: { ...position }, interactionPosition: { ...position }, version: bag.version + 1,
    } } } : {}),
  };
  const nextJob = { ...job, pathIndex: index, updatedTick: source.worldTick, version: job.version + 1 };
  return { state: next, job: nextJob, arrived: index >= job.path.length };
}
function transfer(
  state: PhysicalWorldState,
  actorId: string,
  itemId: string,
  destinationContainerId: string,
  commandId: string,
  context: PhysicalWorldDomainContext,
): PhysicalWorldState | null {
  const item = state.items[itemId];
  if (!item || item.location.kind !== 'container') return null;
  const result = executeTransferItem(state, {
    type: 'transfer-item', commandId, actorId, itemId, quantity: item.quantity,
    destinationContainerId, expectedWorldVersion: state.worldVersion,
  }, context);
  return result.ok ? result.state : null;
}
function updateBatchLock(state: PhysicalWorldState, itemId: string, jobId?: string): PhysicalWorldState {
  const batch = state.organicCompost?.batches[itemId];
  if (!batch) return state;
  const { maintenanceJobId: _old, ...withoutLock } = batch;
  const nextBatch = jobId ? { ...withoutLock, maintenanceJobId: jobId, version: batch.version + 1 }
    : { ...withoutLock, version: batch.version + 1 };
  return { ...state, worldVersion: state.worldVersion + 1,
    organicCompost: { ...(state.organicCompost ?? { batches: {} }), batches: {
      ...state.organicCompost?.batches, [itemId]: nextBatch,
    } } };
}
function terminalJob(
  source: PhysicalWorldState,
  job: PhysicalCompostWorkerJob,
  phase: 'blocked' | 'completed',
  message?: string,
): PhysicalWorldState {
  let state = updateBatchLock(source, job.itemId);
  const nextJob: PhysicalCompostWorkerJob = {
    ...job, phase, path: [], pathIndex: 0, updatedTick: state.worldTick,
    version: job.version + 1, ...(message ? { blockedReason: message } : { blockedReason: undefined }),
  };
  state = setJob(state, nextJob);
  if (phase === 'completed') {
    state = addEvent(state, 'CompostWorkerJobCompleted', `compost-worker-completed:${job.id}`, job.actorId,
      job.itemId, job.id, [job.itemId, job.toolItemId, ...(job.waterVesselItemId ? [job.waterVesselItemId] : []), PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID]);
    state = clearNotice(state, job.itemId);
  } else {
    state = setNotice(state, job.itemId, 'route-blocked', message ?? 'Le travailleur n’a pas pu terminer cette opération.');
    state = addEvent(state, 'CompostWorkerJobBlocked', `compost-worker-blocked:${job.id}`, job.actorId,
      job.itemId, job.id, [job.itemId, PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID]);
  }
  return state;
}
function activeJobForItem(state: PhysicalWorldState, itemId: string): boolean {
  return Object.values(state.organicCompost?.workerJobs ?? {}).some(job => job.itemId === itemId && ACTIVE_PHASES.has(job.phase));
}
function hasBusyResident(state: PhysicalWorldState, residentId: string, unavailable: Set<string>): boolean {
  const actorId = actorIdFor(residentId);
  if (unavailable.has(residentId)) return true;
  if (Object.values(state.haulingJobs ?? {}).some(job => job.workerActorId === actorId && ['to-source', 'to-destination', 'blocked'].includes(job.phase))) return true;
  if (Object.values(state.householdFood?.households ?? {}).some(home => home.shoppingTrip?.residentId === residentId)) return true;
  if (Object.values(state.householdFood?.residents ?? {}).some(need => need.residentId === residentId && !!need.mealJourney)) return true;
  if (Object.values(state.householdGoods?.households ?? {}).some(home => home.shoppingTrip?.residentId === residentId)) return true;
  if (Object.values(state.organicCompost?.workerJobs ?? {}).some(job => job.residentId === residentId && ACTIVE_PHASES.has(job.phase))) return true;
  return false;
}
function routeTo(state: PhysicalWorldState, actorId: string, target: WorldVector3): WorldVector3[] | null {
  const actor = state.actors[actorId];
  return actor ? pathBetween(actor.position, target) : null;
}
function updateRoute(job: PhysicalCompostWorkerJob, phase: PhysicalCompostWorkerJob['phase'], path: readonly WorldVector3[], tick: number): PhysicalCompostWorkerJob {
  return { ...job, phase, path: [...path], pathIndex: path.length > 1 ? 1 : path.length,
    updatedTick: tick, version: job.version + 1 };
}

function advanceJob(
  initial: PhysicalWorldState,
  originalJob: PhysicalCompostWorkerJob,
  context: PhysicalWorldDomainContext,
): PhysicalWorldState {
  let state = initial;
  let job = originalJob;
  if (!ACTIVE_PHASES.has(job.phase)) return state;
  const actor = state.actors[job.actorId];
  const bag = state.containers[job.workerContainerId];
  if (!actor || !bag) return terminalJob(state, job, 'blocked', 'Le résident ou sa sacoche a disparu ; aucun objet n’a été recréé.');

  if (job.phase === 'return-equipment' && !job.path.length) {
    const path = routeTo(state, job.actorId, PHYSICAL_COMPOST_EQUIPMENT_INTERACTION_POSITION);
    if (!path) return state;
    job = updateRoute(job, 'return-equipment', path, state.worldTick);
    state = setJob(state, job);
    if (path.length > 1) return state;
  }
  // If the yard route is temporarily blocked after drawing water, keep the
  // water ItemEntity in the resident's bag and retry the route. Never draw a
  // second load just because navigation could not be solved on this tick.
  if (job.phase === 'to-compost' && !job.path.length) {
    const path = routeTo(state, job.actorId, PHYSICAL_COMPOST_LAYOUT.output.interactionPosition);
    if (!path) return state;
    job = updateRoute(job, 'to-compost', path, state.worldTick);
    state = setJob(state, job);
    if (path.length > 1) return state;
  }
  if (job.path.length) {
    const moved = moveResident(state, job);
    state = moved.state;
    job = moved.job;
    state = setJob(state, job);
    if (!moved.arrived) return state;
  }

  if (job.phase === 'to-equipment') {
    const garden = state.items[job.toolItemId];
    const gardenMove = garden?.location.kind === 'container' && garden.location.containerId === PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID
      ? transfer(state, job.actorId, garden.id, job.workerContainerId, `compost-worker-pick-tool:${job.id}`, context) : null;
    if (!gardenMove) return terminalJob(state, job, 'blocked', 'L’outil de jardinage réservé n’est plus disponible au râtelier.');
    state = gardenMove;
    if (job.waterVesselItemId) {
      const vessel = state.items[job.waterVesselItemId];
      const vesselMove = vessel?.location.kind === 'container' && vessel.location.containerId === PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID
        ? transfer(state, job.actorId, vessel.id, job.workerContainerId, `compost-worker-pick-vessel:${job.id}`, context) : null;
      if (!vesselMove) {
        const rolledBack = transfer(state, job.actorId, garden.id, PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID, `compost-worker-rollback-tool:${job.id}`, context);
        return terminalJob(rolledBack ?? state, job, 'blocked', 'Le récipient d’eau n’est plus disponible ; l’outil a été remis au râtelier.');
      }
      state = vesselMove;
    }
    const target = job.action === 'hydrate' ? PHYSICAL_COMPOST_WATER_INTERACTION_POSITION
      : PHYSICAL_COMPOST_LAYOUT.output.interactionPosition;
    const path = target ? routeTo(state, job.actorId, target) : null;
    if (!path) {
      const next = updateRoute(job, 'return-equipment', [], state.worldTick);
      return setJob(state, { ...next, blockedReason: 'Trajet vers le lieu de travail indisponible.' });
    }
    job = updateRoute(job, job.action === 'hydrate' ? 'to-well' : 'to-compost', path, state.worldTick);
    return setJob(state, job);
  }

  if (job.phase === 'to-well') {
    const required = getRequiredPhysicalCompostWaterMillilitres(state, job.itemId, PHYSICAL_COMPOST_TARGET_MOISTURE_PERCENT);
    const vessel = job.waterVesselItemId ? state.items[job.waterVesselItemId] : undefined;
    const waterSource = state.organicCompost?.waterSource;
    if (!required || required > 1000 || !vessel || !waterSource || waterSource.availableMillilitres < required) {
      const reason = !waterSource || waterSource.availableMillilitres < Math.min(required ?? 1001, 1000) ? 'dry-well' : 'worker-bag-unavailable';
      const path = routeTo(state, job.actorId, PHYSICAL_COMPOST_EQUIPMENT_INTERACTION_POSITION);
      if (!path) return setJob(state, { ...job, blockedReason: 'Réserve d’eau insuffisante et retour au râtelier bloqué.', updatedTick: state.worldTick, version: job.version + 1 });
      return setJob(state, updateRoute({ ...job, blockedReason: reason === 'dry-well' ? 'La réserve du puits est insuffisante.' : 'La quantité à porter dépasse la capacité d’un puisage.', version: job.version }, 'return-equipment', path, state.worldTick));
    }
    const draw = drawPhysicalCompostWater(state, {
      type: 'draw-physical-compost-water', commandId: `compost-worker-draw:${job.id}`,
      actorId: job.actorId, destinationContainerId: job.workerContainerId,
      quantityMillilitres: required, waterVesselItemId: vessel.id, expectedWorldVersion: state.worldVersion,
      minimumRemainingMillilitres: PHYSICAL_COMPOST_WATER_SHARED_RESERVE_ML,
    }, context);
    if (!draw.ok) {
      const path = routeTo(state, job.actorId, PHYSICAL_COMPOST_EQUIPMENT_INTERACTION_POSITION);
      if (!path) return setJob(state, { ...job, blockedReason: draw.error.message, updatedTick: state.worldTick, version: job.version + 1 });
      return setJob(state, updateRoute({ ...job, blockedReason: draw.error.message }, 'return-equipment', path, state.worldTick));
    }
    state = draw.state;
    const waterItemId = draw.receipt.affectedEntityIds?.find(id => state.items[id]?.definitionId === PHYSICAL_COMPOST_WATER_ITEM_ID);
    const station = state.workstations?.[PHYSICAL_COMPOST_STATION_ID];
    if (!waterItemId) {
      const returnPath = routeTo(state, job.actorId, PHYSICAL_COMPOST_EQUIPMENT_INTERACTION_POSITION);
      if (!returnPath) return setJob(state, { ...job, blockedReason: 'L’objet d’eau n’a pas été retrouvé après le puisage.', updatedTick: state.worldTick, version: job.version + 1 });
      return setJob(state, updateRoute({ ...job, blockedReason: 'L’objet d’eau n’a pas été retrouvé après le puisage.' }, 'return-equipment', returnPath, state.worldTick));
    }
    const path = station ? routeTo(state, job.actorId, PHYSICAL_COMPOST_LAYOUT.output.interactionPosition) : null;
    if (!path) {
      return setJob(state, { ...job, phase: 'to-compost', path: [], pathIndex: 0, waterItemId,
        blockedReason: 'Trajet vers le composteur temporairement indisponible ; l’eau reste portée.',
        updatedTick: state.worldTick, version: job.version + 1 });
    }
    job = updateRoute({ ...job, waterItemId, blockedReason: undefined }, 'to-compost', path, state.worldTick);
    return setJob(state, job);
  }

  if (job.phase === 'to-compost') {
    const batch = state.organicCompost?.batches[job.itemId];
    let operationState = state;
    let failedMessage: string | undefined;
    if (job.action === 'hydrate') {
      if (!job.waterItemId || !job.waterVesselItemId) failedMessage = 'L’eau ou le récipient a disparu pendant le trajet.';
      else {
        const result = hydratePhysicalCompostBatch(operationState, {
          type: 'hydrate-physical-compost-batch', commandId: `compost-worker-hydrate:${job.id}`,
          actorId: job.actorId, itemId: job.itemId, waterItemId: job.waterItemId,
          waterContainerId: job.workerContainerId, waterVesselItemId: job.waterVesselItemId,
          workerJobId: job.id, targetMoisturePercent: PHYSICAL_COMPOST_TARGET_MOISTURE_PERCENT,
          expectedWorldVersion: operationState.worldVersion,
        }, context);
        if (!result.ok) failedMessage = result.error.message;
        else operationState = result.state;
      }
    }
    const currentBatch = operationState.organicCompost?.batches[job.itemId] ?? batch;
    if (!failedMessage && job.action === 'turn') {
      if (!currentBatch || currentBatch.stage === 'mature' || currentBatch.stage === 'quarantined'
          || currentBatch.aerationDebt < 5) {
        failedMessage = 'Le lot a changé d’état pendant le trajet ; aucun retournement n’a été comptabilisé.';
      } else {
        const result = turnPhysicalCompostBatch(operationState, {
          type: 'turn-physical-compost', commandId: `compost-worker-turn:${job.id}`,
          actorId: job.actorId, itemId: job.itemId, toolItemId: job.toolItemId,
          toolContainerId: job.workerContainerId, workerJobId: job.id,
          expectedWorldVersion: operationState.worldVersion,
        }, context);
        if (!result.ok) failedMessage = result.error.message;
        else operationState = result.state;
      }
    }
    const returnPath = routeTo(operationState, job.actorId, PHYSICAL_COMPOST_EQUIPMENT_INTERACTION_POSITION);
    if (!returnPath) {
      return setJob(operationState, { ...job, phase: 'return-equipment', path: [], pathIndex: 0,
        blockedReason: failedMessage ?? 'Retour au râtelier inaccessible.', updatedTick: operationState.worldTick, version: job.version + 1 });
    }
    job = updateRoute({ ...job, blockedReason: failedMessage }, 'return-equipment', returnPath, operationState.worldTick);
    return setJob(operationState, job);
  }

  if (job.phase === 'return-equipment') {
    let failureMessage = job.blockedReason;
    const tool = state.items[job.toolItemId];
    if (tool?.location.kind === 'container' && tool.location.containerId === job.workerContainerId) {
      const returned = transfer(state, job.actorId, tool.id, PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID, `compost-worker-return-tool:${job.id}`, context);
      if (!returned) failureMessage = failureMessage ?? 'Impossible de remettre l’outil dans le râtelier.';
      else state = returned;
    }
    if (job.waterVesselItemId) {
      const vessel = state.items[job.waterVesselItemId];
      if (vessel?.location.kind === 'container' && vessel.location.containerId === job.workerContainerId) {
        const returned = transfer(state, job.actorId, vessel.id, PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID, `compost-worker-return-vessel:${job.id}`, context);
        if (!returned) failureMessage = failureMessage ?? 'Impossible de remettre le récipient dans le râtelier.';
        else state = returned;
      }
    }
    const returnedTool = state.items[job.toolItemId];
    const returnedVessel = job.waterVesselItemId ? state.items[job.waterVesselItemId] : undefined;
    const toolReturned = returnedTool?.location.kind === 'container' && returnedTool.location.containerId === PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID;
    const vesselReturned = !job.waterVesselItemId || (returnedVessel?.location.kind === 'container'
      && returnedVessel.location.containerId === PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID);
    if (toolReturned && vesselReturned) {
      return terminalJob(state, job, failureMessage ? 'blocked' : 'completed', failureMessage);
    }
    return setJob(state, { ...job, path: [], pathIndex: 0, blockedReason: failureMessage ?? 'Retour du matériel en attente.', updatedTick: state.worldTick, version: job.version + 1 });
  }
  return state;
}

function assignJob(source: PhysicalWorldState, unavailableResidentIds: readonly string[]): PhysicalWorldState {
  if (!source.organicCompost || Object.values(source.organicCompost.workerJobs ?? {}).some(job => ACTIVE_PHASES.has(job.phase))) return source;
  const output = source.containers[PHYSICAL_COMPOST_OUTPUT_ID];
  const rack = source.containers[PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID];
  if (!output || !rack) return source;
  const unavailable = new Set(unavailableResidentIds);
  const batches = output.itemIds.map(itemId => source.organicCompost?.batches[itemId]).filter((batch): batch is NonNullable<typeof batch> => !!batch)
    .sort((a, b) => a.startedTick - b.startedTick || a.itemId.localeCompare(b.itemId));
  for (const batch of batches) {
    if (batch.maintenanceJobId || activeJobForItem(source, batch.itemId)) continue;
    if (batch.stage === 'quarantined' || batch.contaminationGrade === 'contaminated' || batch.contaminationGrade === 'rejected') {
      source = setNotice(source, batch.itemId, 'quarantined', 'Lot contaminé en quarantaine : aucun villageois ne le manipule avant une procédure de dépollution dédiée.');
      continue;
    }
    if (batch.stage === 'mature') { source = clearNotice(source, batch.itemId); continue; }
    if (batch.moisturePercent > 65) {
      source = setNotice(source, batch.itemId, 'too-wet', `Humidité ${Math.round(batch.moisturePercent)}% : lot trop humide, à isoler ou laisser sécher avant entretien.`);
      continue;
    }
    const action: 'hydrate' | 'turn' | null = batch.moisturePercent < 52 ? 'hydrate'
      : batch.aerationDebt >= 5 ? 'turn' : null;
    if (!action) { source = clearNotice(source, batch.itemId); continue; }
    const tool = rack.itemIds.map(id => source.items[id]).find(item => item?.definitionId === PHYSICAL_COMPOST_GARDEN_TOOL_ID
      && item.quantity === 1 && item.condition >= 1 && getReservedQuantity(source, item.id) === 0);
    if (!tool) {
      const worn = rack.itemIds.some(id => source.items[id]?.definitionId === PHYSICAL_COMPOST_GARDEN_TOOL_ID);
      source = setNotice(source, batch.itemId, worn ? 'worn-tool' : 'missing-tool', worn
        ? 'L’outil de jardinage du râtelier est usé ; remplace-le avant le prochain retournement.'
        : 'Aucune fourche ou outil de jardinage dans le râtelier. Dépose un outil réel avec BUD.');
      continue;
    }
    const vessel = action === 'hydrate' ? rack.itemIds.map(id => source.items[id]).find(item => item?.definitionId === PHYSICAL_COMPOST_WATER_VESSEL_ID
      && item.quantity === 1 && item.condition >= 1 && getReservedQuantity(source, item.id) === 0) : undefined;
    if (action === 'hydrate' && !vessel) {
      source = setNotice(source, batch.itemId, 'missing-water-vessel', 'Un arrosoir ou récipient d’eau physique est nécessaire dans le râtelier.');
      continue;
    }
    if (action === 'hydrate') {
      const required = getRequiredPhysicalCompostWaterMillilitres(source, batch.itemId, PHYSICAL_COMPOST_TARGET_MOISTURE_PERCENT);
      const reserve = source.organicCompost?.waterSource?.availableMillilitres ?? 0;
      if (!required || required > 1000 || reserve < required) {
        source = setNotice(source, batch.itemId, 'dry-well', `Le puisage nécessaire (${required ?? 'inconnu'} ml) dépasse le récipient ou la réserve disponible (${reserve} ml).`);
        continue;
      }
    }
    const residents = Object.keys(source.householdFood?.residents ?? {}).map(residentId => {
      const actorId = actorIdFor(residentId);
      const actor = source.actors[actorId];
      const bagId = physicalResidentGoodsBagId(residentId);
      const bag = source.containers[bagId];
      return { residentId, actorId, actor, bagId, bag };
    }).filter(candidate => candidate.actor && candidate.bag && candidate.bag.itemIds.length === 0
      && !hasBusyResident(source, candidate.residentId, unavailable))
      .sort((a, b) => a.residentId.localeCompare(b.residentId));
    const candidate = residents.map(resident => ({ ...resident, path: pathBetween(resident.actor!.position, rack.interactionPosition ?? rack.position!) }))
      .filter(resident => resident.path)
      .sort((a, b) => {
        const length = (path: WorldVector3[] | null) => path?.reduce((sum, point, index) => index ? sum + pointDistance(path[index - 1], point) : 0, 0) ?? Number.POSITIVE_INFINITY;
        return length(a.path) - length(b.path) || a.residentId.localeCompare(b.residentId);
      });
    const worker = candidate[0];
    if (!worker?.actor || !worker.bag || !worker.path) {
      source = setNotice(source, batch.itemId, 'no-worker', 'Aucun villageois libre avec une sacoche vide et un trajet praticable.');
      continue;
    }
    const id = `compost-worker:${batch.itemId}:${source.worldTick}:${worker.residentId}`;
    const job: PhysicalCompostWorkerJob = {
      id, residentId: worker.residentId, actorId: worker.actorId, workerContainerId: worker.bagId,
      itemId: batch.itemId, toolItemId: tool.id, ...(vessel ? { waterVesselItemId: vessel.id } : {}),
      action, phase: 'to-equipment', path: worker.path, pathIndex: worker.path.length > 1 ? 1 : worker.path.length,
      speedMetresPerTick: WORKER_SPEED_METRES_PER_TICK, createdTick: source.worldTick,
      updatedTick: source.worldTick, version: 0,
    };
    source = updateBatchLock(source, batch.itemId, id);
    source = setJob(source, job);
    source = clearNotice(source, batch.itemId);
    source = addEvent(source, 'CompostWorkerJobAssigned', `compost-worker-assigned:${id}`, worker.actorId,
      batch.itemId, id, [batch.itemId, tool.id, ...(vessel ? [vessel.id] : []), rack.id, worker.bagId]);
    break;
  }
  return source;
}
function getReservedQuantity(state: PhysicalWorldState, itemId: string): number {
  return Object.values(state.reservations ?? {}).filter(reservation => reservation.itemId === itemId)
    .reduce((sum, reservation) => sum + reservation.quantity, 0);
}

/** Advances existing resident jobs, then assigns one new eligible job if all physical prerequisites exist. */
export function advancePhysicalOrganicCompostWorkers(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
  unavailableResidentIds: readonly string[] = [],
): { state: PhysicalWorldState; assignedJobIds: readonly string[]; completedJobIds: readonly string[]; blockedJobIds: readonly string[] } {
  if (!source.organicCompost || !source.householdFood || !source.householdGoods) {
    return { state: source, assignedJobIds: [], completedJobIds: [], blockedJobIds: [] };
  }
  let state = source;
  const priorPhases = new Map(Object.entries(state.organicCompost?.workerJobs ?? {}).map(([id, job]) => [id, job.phase]));
  const jobs = Object.values(state.organicCompost?.workerJobs ?? {}).filter(job => ACTIVE_PHASES.has(job.phase))
    .sort((a, b) => a.createdTick - b.createdTick || a.id.localeCompare(b.id));
  for (const job of jobs) state = advanceJob(state, state.organicCompost?.workerJobs?.[job.id] ?? job, context);
  const completedJobIds = Object.entries(state.organicCompost?.workerJobs ?? {}).filter(([id, job]) =>
    priorPhases.has(id) && job.phase === 'completed' && priorPhases.get(id) !== 'completed').map(([id]) => id);
  const blockedJobIds = Object.entries(state.organicCompost?.workerJobs ?? {}).filter(([id, job]) =>
    priorPhases.has(id) && job.phase === 'blocked' && priorPhases.get(id) !== 'blocked').map(([id]) => id);
  const assignedBefore = new Set(Object.keys(state.organicCompost?.workerJobs ?? {}));
  state = assignJob(state, unavailableResidentIds);
  const assignedJobIds = Object.keys(state.organicCompost?.workerJobs ?? {}).filter(id => !assignedBefore.has(id));
  return { state, assignedJobIds, completedJobIds, blockedJobIds };
}
