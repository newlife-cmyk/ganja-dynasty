import type { PhysicalWorldState, PhysicalHaulingJob, WorldVector3 } from './physicalWorldCore';
import { executeTransferItem, type TransferValidationContext } from './physicalWorldCore';
import type { PhysicalWorldDomainContext } from './physicalWorldCommands';
import { dispatchPhysicalHaulingRequests } from './physicalHaulingScheduler';
import {
  BASSE_RIVE_COURIER_CART_TRAILING_METRES,
  BASSE_RIVE_LOGISTICS_DISPATCHER_ID,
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

const COURIER_SPEED_METRES_PER_TICK = 4.2;
const POSITION_EPSILON = 0.035;

/** Compact deterministic token for command IDs derived from potentially long persisted haul IDs. */
function haulCommandToken(value: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = (hash * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return hash.toString(36);
}

/** Starts the authored Basse-Rive quest delivery through the generic dispatcher. */
export function assignBasseRiveScrapCourier(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
): PhysicalHaulAssignmentResult {
  const existing = source.haulingJobs?.[BASSE_RIVE_SCRAP_HAUL_JOB_ID];
  if (existing && existing.phase !== 'cancelled') {
    return { ok: true, state: source, alreadyAssigned: true, jobId: existing.id };
  }
  const result = dispatchPhysicalHaulingRequests(source, BASSE_RIVE_LOGISTICS_DISPATCHER_ID, [{
    id: BASSE_RIVE_SCRAP_HAUL_JOB_ID,
    jobId: BASSE_RIVE_SCRAP_HAUL_JOB_ID,
    reservationId: BASSE_RIVE_SCRAP_HAUL_RESERVATION_ID,
    itemId: SCRAP_WORLD_ITEM_ID,
    quantity: source.items[SCRAP_WORLD_ITEM_ID]?.quantity ?? 0,
    destinationContainerId: REPAIR_BENCH_INPUT_ID,
    priority: 100,
    createdTick: source.worldTick,
    speedMetresPerTick: COURIER_SPEED_METRES_PER_TICK,
    sourceApproach: [5, 1.85],
    destinationApproach: [3.5, 2],
  }], context);
  const assigned = result.assigned[0];
  if (assigned) return { ok: true, state: result.state, jobId: assigned.jobId };
  return { ok: false, state: source, error: result.failures[0]?.message ?? 'Aucun transporteur disponible pour cette course.' };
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
  const heading = Math.atan2(dx, dz);
  const workerContainer = state.containers[job.workerContainerId];
  const containerPosition = workerContainer?.kind === 'cart'
    ? {
      x: nextPosition.x - Math.sin(heading) * BASSE_RIVE_COURIER_CART_TRAILING_METRES,
      y: nextPosition.y,
      z: nextPosition.z - Math.cos(heading) * BASSE_RIVE_COURIER_CART_TRAILING_METRES,
    }
    : nextPosition;
  const nextJob: PhysicalHaulingJob = {
    ...job,
    ...(reachedWaypoint && !isFinal ? { pathIndex: job.pathIndex + 1 } : {}),
    updatedTick: state.worldTick,
    version: job.version + 1,
  };
  return {
    state: {
      ...state,
      actors: { ...state.actors, [worker.id]: { ...worker, position: nextPosition, heading } },
      containers: {
        ...state.containers,
        ...(workerContainer ? {
          [job.workerContainerId]: {
            ...workerContainer,
            position: { ...containerPosition },
            interactionPosition: { ...nextPosition },
            version: workerContainer.version + 1,
          },
        } : {}),
      },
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
      [job.id]: { ...job, phase: 'blocked', resumePhase, blockedReason: message.trim().slice(0, 512) || 'Transport bloqué.', updatedTick: state.worldTick, version: job.version + 1 },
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

    const transferCommandId = `haul:${haulCommandToken(job.id)}:${activePhase === 'to-source' ? 'pickup' : 'deliver'}:${state.worldTick}`;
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
