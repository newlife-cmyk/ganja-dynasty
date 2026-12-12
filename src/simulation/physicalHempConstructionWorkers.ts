/**
 * Authoritative autonomous resident construction work.
 * Builders reserve one cured ItemEntity and one wall socket, carry that same
 * item in their real resident basket, then commit the existing placement
 * transaction. All movement is advanced on logical world ticks.
 */
import {
  executeTransferItem,
  getReservedItemQuantity,
  type PhysicalConstructionWorkerJob,
  type PhysicalWorldEvent,
  type PhysicalWorldState,
  type WorldVector3,
} from './physicalWorldCore';
import { executePlaceConstructionBlock, type PhysicalWorldDomainContext } from './physicalWorldCommands';
import { findPedestrianPath, isPedestrianSegmentClear } from './localPedestrianNavigation';
import { physicalResidentGoodsBagId } from './physicalHouseholdGoods';
import { HEMP_LIME_SITE_STAGING_ID, HEMP_LIME_WALL_SITE_ID } from './physicalHempConstruction';

const WORLD_SURFACE_Y = -0.08;
const BUILDER_SPEED_METRES_PER_TICK = 8;
const MAX_NEW_BUILDER_JOBS_PER_TICK = 2;
const PATH_CLEARANCE = 0.34;
const PATH_STEP = 0.12;
const ACTIVE_PHASES = new Set<PhysicalConstructionWorkerJob['phase']>(['to-staging', 'to-site']);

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
    clearance: PATH_CLEARANCE, cellSize: 0.5, maxCells: 24_000, searchMargin: 8,
  });
  if (!result?.points.length) return null;
  const path = result.points.map(point => ({ x: point[0], y: WORLD_SURFACE_Y, z: point[1] }));
  for (let index = 1; index < path.length; index += 1) {
    if (!isPedestrianSegmentClear([path[index - 1].x, path[index - 1].z], [path[index].x, path[index].z], PATH_CLEARANCE, PATH_STEP)) return null;
  }
  return path;
}

function saveJob(state: PhysicalWorldState, job: PhysicalConstructionWorkerJob): PhysicalWorldState {
  return {
    ...state,
    worldVersion: state.worldVersion + 1,
    constructionWorkerJobs: { ...(state.constructionWorkerJobs ?? {}), [job.id]: job },
  };
}

function setBlocked(state: PhysicalWorldState, job: PhysicalConstructionWorkerJob, reason: string): PhysicalWorldState {
  if (job.blockedReason === reason && job.path.length === 0) return state;
  return saveJob(state, {
    ...job, path: [], pathIndex: 0, blockedReason: reason,
    updatedTick: state.worldTick, version: job.version + 1,
  });
}

function hasBusyResident(state: PhysicalWorldState, residentId: string, unavailable: ReadonlySet<string>): boolean {
  const actorId = `resident:${residentId}`;
  if (unavailable.has(residentId)) return true;
  if (Object.values(state.haulingJobs ?? {}).some(job => job.workerActorId === actorId
      && ['to-source', 'to-destination', 'blocked'].includes(job.phase))) return true;
  if (Object.values(state.householdFood?.households ?? {}).some(home => home.shoppingTrip?.residentId === residentId)) return true;
  if (Object.values(state.householdFood?.residents ?? {}).some(need => need.residentId === residentId && !!need.mealJourney)) return true;
  if (Object.values(state.householdGoods?.households ?? {}).some(home => home.shoppingTrip?.residentId === residentId)) return true;
  if (Object.values(state.organicCompost?.workerJobs ?? {}).some(job => job.residentId === residentId
      && ['to-equipment', 'to-well', 'to-compost', 'return-equipment'].includes(job.phase))) return true;
  if (Object.values(state.constructionWorkerJobs ?? {}).some(job => job.residentId === residentId && ACTIVE_PHASES.has(job.phase))) return true;
  return false;
}

function addAssignedEvent(state: PhysicalWorldState, job: PhysicalConstructionWorkerJob): PhysicalWorldState {
  const commandId = `construction-builder:assign:${job.id}`;
  const eventId = `event:${commandId}`;
  const event: PhysicalWorldEvent = {
    schemaVersion: 1, eventId, commandId, sequence: state.events.length + 1, worldTick: state.worldTick,
    type: 'ConstructionWorkerJobAssigned', actorId: job.actorId, itemId: job.itemId, jobId: job.id,
    entityIds: [job.actorId, job.itemId, job.workerContainerId, job.siteId, job.placementSlotId, job.id],
  };
  return { ...state, worldVersion: state.worldVersion + 1, events: [...state.events, event] };
}

function moveAlongPath(
  source: PhysicalWorldState,
  job: PhysicalConstructionWorkerJob,
): { state: PhysicalWorldState; job: PhysicalConstructionWorkerJob; arrived: boolean; blocked: boolean } {
  const actor = source.actors[job.actorId];
  const bag = source.containers[job.workerContainerId];
  if (!actor || !bag) return { state: source, job, arrived: false, blocked: true };
  let position = { ...actor.position };
  let heading = actor.heading ?? 0;
  let index = Math.max(0, Math.min(job.pathIndex, job.path.length));
  let remaining = job.speedMetresPerTick;
  while (index < job.path.length && remaining > 0.001) {
    const target = job.path[index];
    if (!isPedestrianSegmentClear([position.x, position.z], [target.x, target.z], PATH_CLEARANCE, PATH_STEP)) {
      return { state: source, job, arrived: false, blocked: true };
    }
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
  const nextBag = { ...bag, position: { ...position }, interactionPosition: { ...position }, version: bag.version + 1 };
  const state: PhysicalWorldState = {
    ...source, worldVersion: source.worldVersion + 1,
    actors: { ...source.actors, [actor.id]: { ...actor, position, heading } },
    containers: { ...source.containers, [bag.id]: nextBag },
  };
  const nextJob: PhysicalConstructionWorkerJob = {
    ...job, pathIndex: index, updatedTick: source.worldTick, version: job.version + 1, blockedReason: undefined,
  };
  return { state, job: nextJob, arrived: index >= job.path.length, blocked: false };
}

function replan(state: PhysicalWorldState, job: PhysicalConstructionWorkerJob): PhysicalWorldState {
  const actor = state.actors[job.actorId];
  const site = state.constructionSites?.[job.siteId];
  const target = job.phase === 'to-staging'
    ? state.containers[site?.stagingContainerId ?? HEMP_LIME_SITE_STAGING_ID]?.interactionPosition
    : site?.accessPosition;
  if (!actor || !target) return setBlocked(state, job, 'Le résident, le dépôt ou le point d’accès du chantier est indisponible.');
  const path = pathBetween(actor.position, target);
  if (!path) return setBlocked(state, job, 'Aucun chemin piéton A* libre vers le prochain point de travail. Le bloc reste réservé.');
  return saveJob(state, {
    ...job, path, pathIndex: path.length > 1 ? 1 : path.length,
    updatedTick: state.worldTick, version: job.version + 1, blockedReason: undefined,
  });
}

function pickUpAtStaging(
  source: PhysicalWorldState,
  job: PhysicalConstructionWorkerJob,
  context: PhysicalWorldDomainContext,
): PhysicalWorldState {
  const actor = source.actors[job.actorId];
  const site = source.constructionSites?.[job.siteId];
  const item = source.items[job.itemId];
  if (!actor || !site || !item) return setBlocked(source, job, 'Le bloc ou le point d’accès du chantier a disparu.');
  const pathToSite = pathBetween(actor.position, site.accessPosition);
  if (!pathToSite) return setBlocked(source, job, 'Le trajet du dépôt vers le chantier est bloqué ; le bloc reste dans le dépôt.');
  const result = executeTransferItem(source, {
    type: 'transfer-item', commandId: `construction-builder:pickup:${job.id}`,
    actorId: job.actorId, itemId: job.itemId, quantity: 1,
    destinationContainerId: job.workerContainerId, reservationId: job.reservationId,
    constructionWorkerJobId: job.id, constructionPathToSite: pathToSite,
    expectedWorldVersion: source.worldVersion,
  }, context);
  return result.ok ? result.state : setBlocked(source, job, result.error.message);
}

function placeAtSite(
  source: PhysicalWorldState,
  job: PhysicalConstructionWorkerJob,
  context: PhysicalWorldDomainContext,
): PhysicalWorldState {
  const result = executePlaceConstructionBlock(source, {
    type: 'place-construction-block', commandId: `construction-builder:place:${job.id}`,
    actorId: job.actorId, itemId: job.itemId, sourceContainerId: job.workerContainerId,
    constructionSiteId: job.siteId, placementSlotId: job.placementSlotId,
    workerJobId: job.id, reservationId: job.reservationId,
    expectedWorldVersion: source.worldVersion,
  }, context);
  if (result.ok) {
    const commandId = `construction-builder:complete:${job.id}`;
    const eventId = `event:${commandId}`;
    const event: PhysicalWorldEvent = {
      schemaVersion: 1, eventId, commandId, sequence: result.state.events.length + 1,
      worldTick: result.state.worldTick, type: 'ConstructionWorkerJobCompleted', actorId: job.actorId,
      itemId: job.itemId, jobId: job.id,
      entityIds: [job.actorId, job.itemId, job.siteId, job.placementSlotId, job.id],
    };
    return { ...result.state, worldVersion: result.state.worldVersion + 1, events: [...result.state.events, event] };
  }
  return setBlocked(source, job, result.error.message);
}

function advanceJob(
  source: PhysicalWorldState,
  initialJob: PhysicalConstructionWorkerJob,
  context: PhysicalWorldDomainContext,
): PhysicalWorldState {
  let state = source;
  let job = state.constructionWorkerJobs?.[initialJob.id] ?? initialJob;
  if (!ACTIVE_PHASES.has(job.phase)) return state;
  if (!state.actors[job.actorId] || !state.containers[job.workerContainerId]) {
    return setBlocked(state, job, 'Le résident ou sa sacoche est indisponible ; aucun bloc n’est recréé.');
  }
  if (!job.path.length) return replan(state, job);

  const moved = moveAlongPath(state, job);
  if (moved.blocked) return replan(state, job);
  state = moved.state;
  job = moved.job;
  state = saveJob(state, job);
  if (!moved.arrived) return state;

  if (job.phase === 'to-staging') return pickUpAtStaging(state, job, context);
  if (job.phase === 'to-site') return placeAtSite(state, job, context);
  return state;
}

function assignJobs(
  source: PhysicalWorldState,
  unavailableResidentIds: readonly string[],
): { state: PhysicalWorldState; assignedJobIds: string[] } {
  if (!source.householdFood || !source.householdGoods) return { state: source, assignedJobIds: [] };
  const site = source.constructionSites?.[HEMP_LIME_WALL_SITE_ID];
  const staging = site ? source.containers[site.stagingContainerId] : undefined;
  const stagingTarget = staging?.interactionPosition ?? staging?.position;
  if (!site || !staging || !stagingTarget || site.status === 'complete') return { state: source, assignedJobIds: [] };
  let state = source;
  const assignedJobIds: string[] = [];
  const unavailable = new Set(unavailableResidentIds);
  const activeJobs = Object.values(state.constructionWorkerJobs ?? {}).filter(job => ACTIVE_PHASES.has(job.phase));
  const reservedSockets = new Set(activeJobs.map(job => job.placementSlotId));
  const availableItems = () => staging.itemIds.map(id => state.items[id]).filter((item): item is NonNullable<typeof item> => !!item
    && item.location.kind === 'container' && item.location.containerId === staging.id
    && item.definitionId === site.requiredDefinitionId && item.quantity === 1
    && item.hempLimeProductProfile?.stage === 'cured' && getReservedItemQuantity(state, item.id) === 0)
    .sort((a, b) => a.id.localeCompare(b.id));
  const availableSockets = () => site.placementSocketIds.map(id => state.installSockets?.[id]).filter((socket): socket is NonNullable<typeof socket> => !!socket
    && !socket.installedItemId && !reservedSockets.has(socket.id)).sort((a, b) => a.id.localeCompare(b.id));
  const residents = Object.keys(state.actors).filter(id => id.startsWith('resident:'))
    .map(id => id.slice('resident:'.length)).sort((a, b) => a.localeCompare(b));

  for (const residentId of residents) {
    if (assignedJobIds.length >= MAX_NEW_BUILDER_JOBS_PER_TICK) break;
    if (hasBusyResident(state, residentId, unavailable)) continue;
    const actorId = `resident:${residentId}`;
    const actor = state.actors[actorId];
    const workerContainerId = physicalResidentGoodsBagId(residentId);
    const bag = state.containers[workerContainerId];
    if (!actor || !bag || bag.access.policy !== 'owner' || bag.access.ownerId !== actorId || bag.itemIds.length > 0) continue;
    const item = availableItems()[0];
    const socket = availableSockets()[0];
    if (!item || !socket) break;
    const initialPath = pathBetween(actor.position, stagingTarget);
    if (!initialPath) continue;
    const jobId = `construction-builder:${stableHash(`${site.id}|${socket.id}|${item.id}`)}`;
    const reservationId = `${jobId}:reservation`;
    if (state.constructionWorkerJobs?.[jobId] || state.reservations?.[reservationId]) continue;
    const job: PhysicalConstructionWorkerJob = {
      id: jobId, siteId: site.id, residentId, actorId, workerContainerId,
      itemId: item.id, reservationId, placementSlotId: socket.id,
      phase: 'to-staging', path: initialPath,
      pathIndex: initialPath.length > 1 ? 1 : initialPath.length,
      speedMetresPerTick: BUILDER_SPEED_METRES_PER_TICK,
      createdTick: state.worldTick, updatedTick: state.worldTick, version: 0,
    };
    const reservation = {
      id: reservationId, itemId: item.id, quantity: 1, actorId,
      purpose: `construction-block:${site.id}:${socket.id}`,
      createdTick: state.worldTick, jobId,
    };
    state = {
      ...state, worldVersion: state.worldVersion + 1,
      reservations: { ...(state.reservations ?? {}), [reservationId]: reservation },
      constructionWorkerJobs: { ...(state.constructionWorkerJobs ?? {}), [jobId]: job },
    };
    state = addAssignedEvent(state, job);
    unavailable.add(residentId);
    reservedSockets.add(socket.id);
    assignedJobIds.push(jobId);
  }
  return { state, assignedJobIds };
}

export interface PhysicalHempConstructionWorkersTickResult {
  state: PhysicalWorldState;
  assignedJobIds: readonly string[];
  completedJobIds: readonly string[];
  blockedJobIds: readonly string[];
  activeResidentIds: readonly string[];
}

/** Advance existing builder trips, then reserve a block/socket for newly available residents. */
export function advancePhysicalHempConstructionWorkers(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
  unavailableResidentIds: readonly string[] = [],
): PhysicalHempConstructionWorkersTickResult {
  if (!source.householdFood || !source.householdGoods || !source.constructionSites?.[HEMP_LIME_WALL_SITE_ID]) {
    return { state: source, assignedJobIds: [], completedJobIds: [], blockedJobIds: [], activeResidentIds: [] };
  }
  let state = source;
  const before = new Map(Object.entries(state.constructionWorkerJobs ?? {}).map(([id, job]) => [id, job.phase]));
  const activeResidentsAtTickStart = Object.values(state.constructionWorkerJobs ?? {})
    .filter(job => ACTIVE_PHASES.has(job.phase)).map(job => job.residentId);
  const jobs = Object.values(state.constructionWorkerJobs ?? {}).filter(job => ACTIVE_PHASES.has(job.phase))
    .sort((a, b) => a.createdTick - b.createdTick || a.id.localeCompare(b.id));
  for (const job of jobs) state = advanceJob(state, job, context);
  const completedJobIds = Object.entries(state.constructionWorkerJobs ?? {}).filter(([id, job]) =>
    before.has(id) && job.phase === 'completed' && before.get(id) !== 'completed').map(([id]) => id);
  const blockedJobIds = Object.entries(state.constructionWorkerJobs ?? {}).filter(([id, job]) =>
    before.has(id) && !!job.blockedReason).map(([id]) => id);
  const unavailableForThisTick = [...new Set([...unavailableResidentIds, ...activeResidentsAtTickStart])];
  const assigned = assignJobs(state, unavailableForThisTick);
  state = assigned.state;
  const activeResidentIds = [...new Set([...activeResidentsAtTickStart, ...Object.values(state.constructionWorkerJobs ?? {})
    .filter(job => ACTIVE_PHASES.has(job.phase)).map(job => job.residentId)])].sort();
  return { state, assignedJobIds: assigned.assignedJobIds, completedJobIds, blockedJobIds, activeResidentIds };
}
