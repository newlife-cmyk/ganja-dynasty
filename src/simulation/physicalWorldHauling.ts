import type { PhysicalWorldState, PhysicalHaulingJob, WorldVector3 } from './physicalWorldCore';
import { executeTransferItem, type TransferValidationContext } from './physicalWorldCore';
import { executePhysicalWorldDomainCommand, type PhysicalWorldDomainContext } from './physicalWorldCommands';
import { findPedestrianPath } from './localPedestrianNavigation';
import {
  BASSE_RIVE_COURIER_ACTOR_ID,
  BASSE_RIVE_COURIER_BASKET_ID,
  BASSE_RIVE_LOGISTICS_DISPATCHER_ID,
  BASSE_RIVE_REPAIR_POSITIONS,
  BASSE_RIVE_SCRAP_HAUL_JOB_ID,
  BASSE_RIVE_SCRAP_HAUL_RESERVATION_ID,
  REPAIR_BENCH_INPUT_ID,
  SCRAP_WORLD_ITEM_ID,
} from './physicalWorldFactory';

export interface PhysicalHaulingFailure {
  jobId: string;
  code: string;
  message: string;
}

export interface PhysicalHaulingTickResult {
  state: PhysicalWorldState;
  movedJobIds: readonly string[];
  pickedUpItemIds: readonly string[];
  deliveredJobIds: readonly string[];
  failures: readonly PhysicalHaulingFailure[];
}

export interface PhysicalHaulAssignmentResult {
  ok: boolean;
  state: PhysicalWorldState;
  alreadyAssigned?: boolean;
  error?: string;
  jobId?: string;
}

const SOURCE_APPROACH: readonly [number, number] = [5, 1.85];
const DESTINATION_APPROACH: readonly [number, number] = [3.5, 2];
const COURIER_SPEED_METRES_PER_TICK = 4.2;
const POSITION_EPSILON = 0.035;

function toWorldPath(points: readonly (readonly [number, number])[], y: number): WorldVector3[] {
  return points.map(([x, z]) => ({ x, y, z }));
}

/**
 * Starts the first authored NPC courier job using the same local A* corridor
 * used by resident navigation. No item is spawned or moved by this function.
 */
export function assignBasseRiveScrapCourier(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
): PhysicalHaulAssignmentResult {
  const existing = source.haulingJobs?.[BASSE_RIVE_SCRAP_HAUL_JOB_ID];
  if (existing && existing.phase !== 'cancelled') {
    return { ok: true, state: source, alreadyAssigned: true, jobId: existing.id };
  }
  const worker = source.actors[BASSE_RIVE_COURIER_ACTOR_ID];
  const scrap = source.items[SCRAP_WORLD_ITEM_ID];
  if (!worker || !source.actors[BASSE_RIVE_LOGISTICS_DISPATCHER_ID]
      || !source.containers[BASSE_RIVE_COURIER_BASKET_ID]
      || !source.containers[REPAIR_BENCH_INPUT_ID]) {
    return { ok: false, state: source, error: 'Infrastructure du transporteur de Basse-Rive incomplète.' };
  }
  if (!scrap || scrap.location.kind !== 'world') {
    return { ok: false, state: source, error: 'La palette de ferraille n’est plus disponible au sol ; aucune marchandise ne sera créée pour remplacer la charge.' };
  }
  const sourcePath = findPedestrianPath([worker.position.x, worker.position.z], SOURCE_APPROACH, {
    clearance: 0.34, cellSize: 0.5, maxCells: 24_000, searchMargin: 8,
  });
  const destinationPath = findPedestrianPath(SOURCE_APPROACH, DESTINATION_APPROACH, {
    clearance: 0.34, cellSize: 0.5, maxCells: 24_000, searchMargin: 8,
  });
  if (!sourcePath || !destinationPath || sourcePath.points.length < 2 || destinationPath.points.length < 2) {
    return { ok: false, state: source, error: 'Aucun chemin piéton sûr ne relie le domicile de Mireille, la palette et l’établi.' };
  }
  const y = worker.position.y;
  const commandId = `logistics:assign:${BASSE_RIVE_SCRAP_HAUL_JOB_ID}:${source.worldVersion}`;
  const assigned = executePhysicalWorldDomainCommand(source, {
    type: 'assign-haul-job',
    commandId,
    actorId: BASSE_RIVE_LOGISTICS_DISPATCHER_ID,
    jobId: BASSE_RIVE_SCRAP_HAUL_JOB_ID,
    workerActorId: BASSE_RIVE_COURIER_ACTOR_ID,
    workerContainerId: BASSE_RIVE_COURIER_BASKET_ID,
    itemId: scrap.id,
    quantity: scrap.quantity,
    reservationId: BASSE_RIVE_SCRAP_HAUL_RESERVATION_ID,
    destinationContainerId: REPAIR_BENCH_INPUT_ID,
    sourcePath: toWorldPath(sourcePath.points, y),
    destinationPath: toWorldPath(destinationPath.points, y),
    speedMetresPerTick: COURIER_SPEED_METRES_PER_TICK,
    expectedWorldVersion: source.worldVersion,
  }, context);
  if (!assigned.ok) return { ok: false, state: source, error: assigned.error.message };
  return { ok: true, state: assigned.state, jobId: BASSE_RIVE_SCRAP_HAUL_JOB_ID };
}

function moveWorkerTowardNextPoint(
  state: PhysicalWorldState,
  job: PhysicalHaulingJob,
  path: readonly WorldVector3[],
): { state: PhysicalWorldState; reachedEnd: boolean; moved: boolean } {
  const worker = state.actors[job.workerActorId];
  if (!worker || path.length < 2 || job.pathIndex < 1 || job.pathIndex >= path.length) {
    return { state, reachedEnd: false, moved: false };
  }
  const target = path[job.pathIndex];
  const dx = target.x - worker.position.x;
  const dz = target.z - worker.position.z;
  const distance = Math.hypot(dx, dz);
  if (distance <= POSITION_EPSILON) {
    const isFinal = job.pathIndex === path.length - 1;
    const nextJob = isFinal ? job : { ...job, pathIndex: job.pathIndex + 1, updatedTick: state.worldTick, version: job.version + 1 };
    return {
      state: isFinal ? state : { ...state, haulingJobs: { ...(state.haulingJobs ?? {}), [job.id]: nextJob } },
      reachedEnd: isFinal,
      moved: false,
    };
  }
  const travel = Math.min(job.speedMetresPerTick, distance);
  const ratio = travel / distance;
  const nextPosition = {
    x: worker.position.x + dx * ratio,
    y: worker.position.y,
    z: worker.position.z + dz * ratio,
  };
  const reachedWaypoint = travel >= distance - POSITION_EPSILON;
  const isFinal = reachedWaypoint && job.pathIndex === path.length - 1;
  const nextJob: PhysicalHaulingJob = {
    ...job,
    ...(reachedWaypoint && !isFinal ? { pathIndex: job.pathIndex + 1 } : {}),
    updatedTick: state.worldTick,
    version: job.version + 1,
  };
  return {
    state: {
      ...state,
      actors: { ...state.actors, [worker.id]: { ...worker, position: nextPosition, heading: Math.atan2(dx, dz) } },
      haulingJobs: { ...(state.haulingJobs ?? {}), [job.id]: nextJob },
    },
    reachedEnd: isFinal,
    moved: true,
  };
}

function blockJob(
  state: PhysicalWorldState,
  job: PhysicalHaulingJob,
  resumePhase: 'to-source' | 'to-destination',
  message: string,
): PhysicalWorldState {
  return {
    ...state,
    haulingJobs: {
      ...(state.haulingJobs ?? {}),
      [job.id]: { ...job, phase: 'blocked', resumePhase, blockedReason: message, updatedTick: state.worldTick, version: job.version + 1 },
    },
  };
}

/**
 * Moves NPC cargo only on logical simulation ticks. Transfer commands update the
 * same ItemEntity and job atomically; the renderer only observes the resulting state.
 */
export function advancePhysicalHaulingJobs(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext & TransferValidationContext,
): PhysicalHaulingTickResult {
  let state = source;
  const movedJobIds: string[] = [];
  const pickedUpItemIds: string[] = [];
  const deliveredJobIds: string[] = [];
  const failures: PhysicalHaulingFailure[] = [];
  const activeJobs = Object.values(state.haulingJobs ?? {})
    .filter(job => job.phase === 'to-source' || job.phase === 'to-destination' || job.phase === 'blocked')
    .sort((a, b) => a.createdTick - b.createdTick || a.id.localeCompare(b.id));

  for (const initialJob of activeJobs) {
    let job = state.haulingJobs?.[initialJob.id];
    if (!job || job.phase === 'completed' || job.phase === 'cancelled') continue;
    const activePhase = job.phase === 'blocked' ? job.resumePhase : job.phase;
    if (!activePhase) continue;
    if (job.phase === 'blocked') {
      job = { ...job, phase: activePhase, resumePhase: undefined, blockedReason: undefined, updatedTick: state.worldTick, version: job.version + 1 };
      state = { ...state, haulingJobs: { ...(state.haulingJobs ?? {}), [job.id]: job } };
    }

    const path = activePhase === 'to-source' ? job.sourcePath : job.destinationPath;
    const movement = moveWorkerTowardNextPoint(state, job, path);
    state = movement.state;
    if (movement.moved) movedJobIds.push(job.id);
    job = state.haulingJobs?.[job.id] ?? job;
    const worker = state.actors[job.workerActorId];
    if (!worker) {
      state = blockJob(state, job, activePhase, 'Le travailleur a disparu de la simulation.');
      failures.push({ jobId: job.id, code: 'WORKER_MISSING', message: 'Le travailleur a disparu de la simulation.' });
      continue;
    }
    const lastPoint = path[path.length - 1];
    const reachedEnd = movement.reachedEnd || Math.hypot(worker.position.x - lastPoint.x, worker.position.z - lastPoint.z) <= POSITION_EPSILON;
    if (!reachedEnd) continue;

    const transferCommandId = `haul:${job.id}:${activePhase === 'to-source' ? 'pickup' : 'deliver'}:${state.worldTick}`;
    const transfer = executeTransferItem(state, {
      type: 'transfer-item',
      commandId: transferCommandId,
      actorId: worker.id,
      itemId: job.itemId,
      quantity: job.quantity,
      destinationContainerId: activePhase === 'to-source' ? job.workerContainerId : job.destinationContainerId,
      expectedWorldVersion: state.worldVersion,
      ...(activePhase === 'to-source' ? { reservationId: job.reservationId } : {}),
      haulingJobId: job.id,
    }, context);
    if (!transfer.ok) {
      state = blockJob(state, job, activePhase, transfer.error.message);
      failures.push({ jobId: job.id, code: transfer.error.code, message: transfer.error.message });
      continue;
    }
    state = transfer.state;
    if (activePhase === 'to-source') pickedUpItemIds.push(job.itemId);
    else deliveredJobIds.push(job.id);
  }
  return { state, movedJobIds, pickedUpItemIds, deliveredJobIds, failures };
}
