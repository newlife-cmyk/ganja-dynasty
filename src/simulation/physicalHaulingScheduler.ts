/**
 * Deterministic multi-worker dispatcher for physical hauling requests.
 * Requests are intentions only: assignment commits through the authoritative
 * domain command, which reserves the source item and destination capacity.
 */
import { getContainerLoad, getReservedItemQuantity, type PhysicalWorldState, type WorldVector3 } from './physicalWorldCore';
import { executePhysicalWorldDomainCommand, type PhysicalWorldDomainContext } from './physicalWorldCommands';
import { findPedestrianPath } from './localPedestrianNavigation';

export interface PhysicalHaulRequest {
  id: string;
  itemId: string;
  quantity: number;
  destinationContainerId: string;
  /** Explicit source container for stockpile pickup; omitted for a world item. */
  sourceContainerId?: string;
  dispatcherActorId?: string;
  priority: number;
  createdTick: number;
  speedMetresPerTick?: number;
  /** Stable domain IDs may be supplied by quest/work-order owners. */
  jobId?: string;
  reservationId?: string;
  /** Authored safe interaction point near the world item, when its mesh blocks A*. */
  sourceApproach?: readonly [number, number];
  /** Authored safe interaction point near the destination container. */
  destinationApproach?: readonly [number, number];
}

export interface PhysicalHaulDispatchFailure {
  requestId: string;
  code: 'INVALID_REQUEST' | 'ITEM_UNAVAILABLE' | 'DESTINATION_UNAVAILABLE' | 'NO_WORKER' | 'NO_ROUTE' | 'ASSIGNMENT_REJECTED';
  message: string;
}

export interface PhysicalHaulDispatchResult {
  state: PhysicalWorldState;
  assigned: readonly { requestId: string; jobId: string; workerActorId: string; quantity: number }[];
  failures: readonly PhysicalHaulDispatchFailure[];
}

const ACTIVE_PHASES = new Set(['to-source', 'to-destination', 'blocked']);
const WORKER_CONTAINER_KINDS = new Set(['basket', 'backpack', 'cart']);
const DEFAULT_SPEED = 3.4;

/** Short deterministic token prevents event/command IDs from inheriting unbounded request labels. */
function haulRequestToken(value: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = (hash * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return hash.toString(36);
}

function activeWorkers(state: PhysicalWorldState, unavailableResidentIds: readonly string[] = []): Set<string> {
  const haulingWorkers = Object.values(state.haulingJobs ?? {})
    .filter(job => ACTIVE_PHASES.has(job.phase))
    .map(job => job.workerActorId);
  const mealResidents = Object.values(state.householdFood?.residents ?? {})
    .filter(need => !!need.mealJourney)
    .map(need => `resident:${need.residentId}`);
  const shoppingResidents = Object.values(state.householdFood?.households ?? {})
    .filter(household => !!household.shoppingTrip)
    .map(household => `resident:${household.shoppingTrip!.residentId}`);
  const goodsShoppingResidents = Object.values(state.householdGoods?.households ?? {})
    .filter(home => !!home.shoppingTrip)
    .map(home => `resident:${home.shoppingTrip!.residentId}`);
  const unavailableWorkers = unavailableResidentIds.map(id => id.startsWith('resident:') ? id : `resident:${id}`);
  return new Set([...haulingWorkers, ...mealResidents, ...shoppingResidents, ...goodsShoppingResidents, ...unavailableWorkers]);
}

function worldPath(points: readonly (readonly [number, number])[], y: number): WorldVector3[] {
  return points.map(([x, z]) => ({ x, y, z }));
}

/**
 * Dispatches as many requests as possible, highest priority first. A worker can
 * own one active haul; source items and destination capacity are reserved by
 * executeAssignHaulJob, not by this planner. Stable tie-breaks make replay safe.
 */
export function dispatchPhysicalHaulingRequests(
  source: PhysicalWorldState,
  dispatcherActorId: string,
  requests: readonly PhysicalHaulRequest[],
  context: PhysicalWorldDomainContext,
  maxAssignments = Number.MAX_SAFE_INTEGER,
  unavailableResidentIds: readonly string[] = [],
): PhysicalHaulDispatchResult {
  let state = source;
  const assigned: { requestId: string; jobId: string; workerActorId: string; quantity: number }[] = [];
  const failures: PhysicalHaulDispatchFailure[] = [];
  if (!state.actors[dispatcherActorId] || !Number.isSafeInteger(maxAssignments) || maxAssignments < 0) {
    return { state, assigned, failures: requests.map(request => ({ requestId: request.id, code: 'INVALID_REQUEST', message: 'Dispatcher ou limite d’affectation invalide.' })) };
  }

  const ordered = [...requests].sort((a, b) => b.priority - a.priority || a.createdTick - b.createdTick || a.id.localeCompare(b.id));
  for (const request of ordered) {
    if (assigned.length >= maxAssignments) break;
    if (!request || !request.id || !request.itemId || !request.destinationContainerId
        || !Number.isSafeInteger(request.quantity) || request.quantity < 1
        || !Number.isFinite(request.priority) || !Number.isSafeInteger(request.createdTick) || request.createdTick < 0) {
      failures.push({ requestId: request?.id ?? 'unknown', code: 'INVALID_REQUEST', message: 'La demande de transport est invalide.' });
      continue;
    }
    const item = state.items[request.itemId];
    const destination = state.containers[request.destinationContainerId];
    const sourceContainer = item?.location.kind === 'container' ? state.containers[item.location.containerId] : undefined;
    const sourcePosition = item?.location.kind === 'world'
      ? (item.interactionPosition ?? item.location.position)
      : (sourceContainer?.interactionPosition ?? sourceContainer?.position);
    const sourceMatches = !!item && (item.location.kind === 'world'
      ? !request.sourceContainerId
      : item.location.kind === 'container' && !!sourceContainer
        && (!request.sourceContainerId || request.sourceContainerId === sourceContainer.id));
    const availableQuantity = item ? Math.max(0, item.quantity - getReservedItemQuantity(state, item.id)) : 0;
    if (!item || !sourceMatches || !sourcePosition || request.quantity > availableQuantity) {
      failures.push({ requestId: request.id, code: 'ITEM_UNAVAILABLE', message: 'La marchandise physique est absente, réservée ou sa source n’est pas accessible dans le monde.' });
      continue;
    }
    if (!destination?.position) {
      failures.push({ requestId: request.id, code: 'DESTINATION_UNAVAILABLE', message: 'Le conteneur de destination ou sa position physique est absent.' });
      continue;
    }

    const busy = activeWorkers(state, unavailableResidentIds);
    const candidates = Object.values(state.actors)
      // The Basse-Rive dispatcher assigns autonomous residents, never the player avatar.
      // Player backpacks satisfy the generic capacity contract but are not workforce units.
      .filter(actor => actor.id.startsWith('resident:') && actor.id !== dispatcherActorId && !busy.has(actor.id))
      .map(actor => {
        const ownedContainers = Object.values(state.containers)
          .filter(candidate => WORKER_CONTAINER_KINDS.has(candidate.kind)
            && candidate.access.policy === 'owner' && candidate.access.ownerId === actor.id)
          .sort((a, b) => {
            const priority = (kind: string) => kind === 'cart' ? 0 : kind === 'basket' ? 1 : 2;
            return priority(a.kind) - priority(b.kind) || a.id.localeCompare(b.id);
          });
        const definition = state.definitions[item.definitionId];
        if (!definition) return null;
        for (const container of ownedContainers) {
          const load = getContainerLoad(state, container.id);
          if (!load || load.slots >= container.maxSlots) continue;
          const unitMassKg = item.massKgPerUnit ?? definition.unitMassKg;
          const massUnits = unitMassKg > 0 ? Math.floor((container.capacityMassKg - load.massKg) / unitMassKg) : request.quantity;
          const volumeUnits = definition.unitVolumeLitres > 0 ? Math.floor((container.capacityVolumeLitres - load.volumeLitres) / definition.unitVolumeLitres) : request.quantity;
          const carryQuantity = Math.min(request.quantity, availableQuantity, definition.maxStack, massUnits, volumeUnits);
          if (carryQuantity > 0) {
            return { actor, container, carryQuantity, distance: Math.hypot(actor.position.x - sourcePosition.x, actor.position.z - sourcePosition.z) };
          }
        }
        return null;
      })
      .filter((candidate): candidate is NonNullable<typeof candidate> => !!candidate)
      .sort((a, b) => a.distance - b.distance || a.actor.id.localeCompare(b.actor.id));

    if (!candidates.length) {
      failures.push({ requestId: request.id, code: 'NO_WORKER', message: 'Aucun travailleur libre avec un panier, sac ou chariot possédé.' });
      continue;
    }

    let committed = false;
    let lastRouteFailure = false;
    let lastAssignmentError = '';
    for (const candidate of candidates) {
      const start: [number, number] = [candidate.actor.position.x, candidate.actor.position.z];
      const sourcePoint: [number, number] = request.sourceApproach
        ? [request.sourceApproach[0], request.sourceApproach[1]] : [sourcePosition.x, sourcePosition.z];
      const destinationAccess = destination.interactionPosition ?? destination.position;
      if (!destinationAccess) {
        failures.push({ requestId: request.id, code: 'DESTINATION_UNAVAILABLE', message: 'Le point d’accès physique à la destination est absent.' });
        continue;
      }
      const destinationPoint: [number, number] = request.destinationApproach
        ? [request.destinationApproach[0], request.destinationApproach[1]] : [destinationAccess.x, destinationAccess.z];
      const options = { clearance: 0.34, cellSize: 0.5, maxCells: 24_000, searchMargin: 8 };
      const sourcePath = findPedestrianPath(start, sourcePoint, options);
      const destinationPath = findPedestrianPath(sourcePoint, destinationPoint, options);
      const alreadyAtSource = Math.hypot(start[0] - sourcePoint[0], start[1] - sourcePoint[1]) <= 0.30;
      if (!sourcePath || !destinationPath || (!alreadyAtSource && sourcePath.points.length < 2) || destinationPath.points.length < 2) {
        lastRouteFailure = true;
        continue;
      }
      // Workers can finish a previous haul exactly at a shared loading pad. An
      // already-satisfied source leg is represented by a zero-distance segment
      // so the normal pickup command/path persistence remains authoritative.
      const persistedSourcePath = sourcePath.points.length >= 2 ? sourcePath.points : [start, sourcePoint];
      const jobId = request.jobId ?? `haul:${request.id}`;
      const result = executePhysicalWorldDomainCommand(state, {
        type: 'assign-haul-job',
        commandId: `haul-dispatch:${haulRequestToken(request.id)}:${state.worldVersion}`,
        actorId: dispatcherActorId,
        jobId,
        workerActorId: candidate.actor.id,
        workerContainerId: candidate.container.id,
        itemId: item.id,
        quantity: candidate.carryQuantity,
        ...(sourceContainer ? { sourceContainerId: sourceContainer.id } : {}),
        reservationId: request.reservationId ?? `haul-reservation:${request.id}`,
        destinationContainerId: destination.id,
        sourcePath: worldPath(persistedSourcePath, candidate.actor.position.y),
        destinationPath: worldPath(destinationPath.points, candidate.actor.position.y),
        speedMetresPerTick: request.speedMetresPerTick ?? DEFAULT_SPEED,
        expectedWorldVersion: state.worldVersion,
      }, context);
      if (!result.ok) {
        lastAssignmentError = result.error.message;
        continue;
      }
      state = result.state;
      assigned.push({ requestId: request.id, jobId, workerActorId: candidate.actor.id, quantity: candidate.carryQuantity });
      committed = true;
      break;
    }
    if (!committed) failures.push({
      requestId: request.id,
      code: lastRouteFailure && !lastAssignmentError ? 'NO_ROUTE' : 'ASSIGNMENT_REJECTED',
      message: lastAssignmentError || (lastRouteFailure ? 'Aucun chemin piéton sûr ne relie le travailleur, la marchandise et la destination.' : 'Aucun travailleur ne peut accepter cette course.'),
    });
  }
  return { state, assigned, failures };
}
