import {
  executeTransferItem,
  type PhysicalIndustrialEquipmentIncident,
  type PhysicalIndustrialMaintenanceJob,
  type PhysicalWorldEvent,
  type PhysicalWorldState,
  type WorldVector3,
  advancePhysicalWorldTick,
  getReservedItemQuantity,
} from './physicalWorldCore';
import { executePhysicalWorldDomainCommand, type PhysicalWorldDomainContext } from './physicalWorldCommands';
import { findPedestrianPath } from './localPedestrianNavigation';
import type { PhysicalHaulRequest } from './physicalHaulingScheduler';
import {
  BASSE_RIVE_COURIER_ACTOR_ID,
  BASSE_RIVE_COURIER_BASKET_ID,
  BASSE_RIVE_LOGISTICS_DISPATCHER_ID,
  REPAIR_BENCH_INPUT_ID,
  REPAIR_BENCH_TOOLS_ID,
  REPAIR_WRENCH_ITEM_ID,
  SCRAP_WORLD_ITEM_ID,
} from './physicalWorldFactory';
import {
  PHYSICAL_LIME_CRUSHER_ID,
  PHYSICAL_LIME_GRINDER_ID,
  PHYSICAL_LIME_KILN_ID,
  PHYSICAL_LIME_SLACKER_ID,
} from './physicalLimeIndustry';

const LIME_EQUIPMENT = new Set([
  PHYSICAL_LIME_CRUSHER_ID,
  PHYSICAL_LIME_KILN_ID,
  PHYSICAL_LIME_SLACKER_ID,
  PHYSICAL_LIME_GRINDER_ID,
]);

export const PHYSICAL_INDUSTRIAL_WEAR_PER_RUNNING_TICK: Readonly<Record<string, number>> = {
  [PHYSICAL_LIME_CRUSHER_ID]: 1.05,
  [PHYSICAL_LIME_KILN_ID]: 0.82,
  [PHYSICAL_LIME_SLACKER_ID]: 0.62,
  [PHYSICAL_LIME_GRINDER_ID]: 0.76,
};

const DEGRADED_CONDITION = 55;
const FAILED_CONDITION = 12;
const REPAIR_CONDITION = 85;
const REPAIR_TICKS = 3;
const MAINTENANCE_SPEED = 3.4;
const WORLD_SURFACE_Y = -0.08;

function appendIndustrialEvent(
  source: PhysicalWorldState,
  type: PhysicalWorldEvent['type'],
  commandId: string,
  actorId: string,
  fields: Partial<PhysicalWorldEvent>,
): PhysicalWorldState {
  if (source.receipts[commandId]) return source;
  const eventId = `event:${commandId}:0`;
  const event: PhysicalWorldEvent = {
    schemaVersion: 1,
    eventId,
    commandId,
    sequence: source.events.length + 1,
    worldTick: source.worldTick,
    type,
    actorId,
    ...fields,
  };
  const nextWorldVersion = source.worldVersion + 1;
  return {
    ...source,
    worldVersion: nextWorldVersion,
    events: [...source.events, event],
    receipts: {
      ...source.receipts,
      [commandId]: {
        commandId,
        success: true,
        eventIds: [eventId],
        resultingWorldVersion: nextWorldVersion,
        commandFingerprint: `industrial-maintenance:${type}:${JSON.stringify(fields)}`,
        ...(fields.itemId ? { movedItemId: fields.itemId, movedQuantity: fields.quantity ?? 1 } : {}),
        affectedEntityIds: fields.entityIds ?? [],
      },
    },
  };
}

function worldPath(points: readonly (readonly [number, number])[], y: number): WorldVector3[] {
  return points.map(([x, z]) => ({ x, y, z }));
}

function maintenanceToken(value: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = (hash * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return hash.toString(36);
}

function routeTo(state: PhysicalWorldState, start: WorldVector3, end: WorldVector3): WorldVector3[] | null {
  const path = findPedestrianPath([start.x, start.z], [end.x, end.z], {
    clearance: 0.34, cellSize: 0.5, maxCells: 24_000, searchMargin: 8,
  });
  if (!path?.points.length) return null;
  const points = path.points.map(([x, z]) => ({ x, y: WORLD_SURFACE_Y, z }));
  // A courier may finish a supply haul exactly on the repair-bench access point.
  // Preserve the two-point path contract for the subsequent mechanic assignment.
  if (points.length === 1) points.unshift({ ...start });
  return points;
}

function moveResident(
  source: PhysicalWorldState,
  job: PhysicalIndustrialMaintenanceJob,
): { state: PhysicalWorldState; job: PhysicalIndustrialMaintenanceJob; arrived: boolean } {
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
  const state: PhysicalWorldState = {
    ...source,
    worldVersion: source.worldVersion + 1,
    actors: { ...source.actors, [actor.id]: { ...actor, position, heading } },
    ...(bag ? { containers: { ...source.containers, [bag.id]: {
      ...bag, position: { ...position }, interactionPosition: { ...position }, version: bag.version + 1,
    } } } : {}),
  };
  const nextJob = { ...job, pathIndex: index, updatedTick: source.worldTick, version: job.version + 1 };
  return { state, job: nextJob, arrived: index >= job.path.length };
}

function activeIncidentFor(state: PhysicalWorldState, workstationId: string): PhysicalIndustrialEquipmentIncident | undefined {
  return Object.values(state.limeIndustry?.equipmentIncidents ?? {}).find(incident =>
    incident.workstationId === workstationId && incident.status === 'active');
}

function writeMaintenanceJob(
  source: PhysicalWorldState,
  job: PhysicalIndustrialMaintenanceJob,
): PhysicalWorldState {
  return {
    ...source,
    worldVersion: source.worldVersion + 1,
    limeIndustry: {
      ...source.limeIndustry!,
      maintenanceJobs: { ...(source.limeIndustry?.maintenanceJobs ?? {}), [job.id]: job },
    },
  };
}

function setMaintenanceJob(
  source: PhysicalWorldState,
  job: PhysicalIndustrialMaintenanceJob,
  patch: Partial<PhysicalIndustrialMaintenanceJob>,
): { state: PhysicalWorldState; job: PhysicalIndustrialMaintenanceJob } {
  const next = { ...job, ...patch, updatedTick: source.worldTick, version: job.version + 1 };
  return { state: writeMaintenanceJob(source, next), job: next };
}

function recordPause(
  source: PhysicalWorldState,
  incident: PhysicalIndustrialEquipmentIncident,
  workOrderId: string,
): PhysicalWorldState {
  const order = source.workOrders?.[workOrderId];
  if (!order || order.status !== 'running') return source;
  const paused = {
    ...order,
    status: 'paused' as const,
    pausedAtTick: source.worldTick,
    remainingTicks: Math.max(0, order.dueTick - source.worldTick),
    pauseReason: `industrial-incident:${incident.id}`,
    pausedTicks: order.pausedTicks ?? 0,
    version: order.version + 1,
  };
  let state: PhysicalWorldState = {
    ...source,
    worldVersion: source.worldVersion + 1,
    workOrders: { ...source.workOrders, [order.id]: paused },
  };
  state = appendIndustrialEvent(state, 'IndustrialWorkOrderPaused', `industrial-work-paused:${incident.id}:${order.id}`,
    `automation:${order.workstationId}`, { workstationId: order.workstationId, incidentId: incident.id,
      jobId: order.id, recipeId: order.recipeId, failureReason: incident.reason, entityIds: [order.id, incident.id] });
  return state;
}

/** Equipment wear advances only while a real recipe work order is running. */
export function advancePhysicalIndustrialEquipment(source: PhysicalWorldState): PhysicalWorldState {
  if (!source.limeIndustry || source.limeIndustry.lastEquipmentWearTick === source.worldTick) return source;
  let state = source;
  for (const workstationId of [...LIME_EQUIPMENT].sort()) {
    const workstation = state.workstations?.[workstationId];
    if (!workstation || !workstation.active || workstation.condition <= 0 || activeIncidentFor(state, workstationId)) continue;
    const running = Object.values(state.workOrders ?? {}).filter(order => order.workstationId === workstationId && order.status === 'running');
    if (!running.length) continue;
    const conditionBefore = workstation.condition;
    const conditionAfter = Math.max(0, Number((conditionBefore - (PHYSICAL_INDUSTRIAL_WEAR_PER_RUNNING_TICK[workstationId] ?? 0.7)).toFixed(3)));
    const previousStatus = workstation.operationalStatus ?? (conditionBefore <= FAILED_CONDITION ? 'failed'
      : conditionBefore <= DEGRADED_CONDITION ? 'degraded' : 'ready');
    const nextStatus = conditionAfter <= FAILED_CONDITION ? 'failed'
      : conditionAfter <= DEGRADED_CONDITION ? 'degraded' : 'ready';
    const failedOrder = running[0];
    const incidentId = `industrial-incident:${workstationId}:${failedOrder.id}:${state.worldTick}`;
    if (nextStatus === 'failed') {
      const incident: PhysicalIndustrialEquipmentIncident = {
        id: incidentId, workstationId, reason: 'wear-threshold', occurredTick: state.worldTick,
        status: 'active', workOrderId: failedOrder.id, version: 0,
      };
      state = {
        ...state,
        worldVersion: state.worldVersion + 1,
        workstations: { ...state.workstations, [workstationId]: {
          ...workstation, condition: conditionAfter, operationalStatus: 'failed', lastIncidentId: incidentId,
          version: workstation.version + 1,
        } },
        limeIndustry: { ...state.limeIndustry!, equipmentIncidents: {
          ...(state.limeIndustry?.equipmentIncidents ?? {}), [incidentId]: incident,
        } },
      };
      state = appendIndustrialEvent(state, 'IndustrialEquipmentFailed', `industrial-equipment-failed:${incidentId}`,
        `automation:${workstationId}`, { workstationId, incidentId, failureReason: 'wear-threshold',
          conditionBefore, conditionAfter, jobId: failedOrder.id, entityIds: [workstationId, incidentId, failedOrder.id] });
      for (const order of running) state = recordPause(state, incident, order.id);
    } else {
      if (nextStatus !== previousStatus) {
        const commandId = `industrial-equipment-degraded:${workstationId}:${state.worldTick}`;
        state = appendIndustrialEvent({ ...state, worldVersion: state.worldVersion + 1,
          workstations: { ...state.workstations, [workstationId]: { ...workstation, condition: conditionAfter,
            operationalStatus: nextStatus, version: workstation.version + 1 } } },
        'IndustrialEquipmentDegraded', commandId, `automation:${workstationId}`, {
          workstationId, failureReason: 'wear-threshold', conditionBefore, conditionAfter, entityIds: [workstationId],
        });
      } else {
        state = { ...state, worldVersion: state.worldVersion + 1, workstations: {
          ...state.workstations, [workstationId]: { ...workstation, condition: conditionAfter, operationalStatus: nextStatus,
            version: workstation.version + 1 },
        } };
      }
    }
  }
  if (state.limeIndustry?.lastEquipmentWearTick !== state.worldTick) {
    state = { ...state, worldVersion: state.worldVersion + 1, limeIndustry: { ...state.limeIndustry!, lastEquipmentWearTick: state.worldTick } };
  }
  return state;
}

export function buildIndustrialMaintenanceSupplyPlan(state: PhysicalWorldState): PhysicalHaulRequest[] {
  const activeIncidents = Object.values(state.limeIndustry?.equipmentIncidents ?? {}).filter(incident => incident.status === 'active');
  if (!activeIncidents.length) return [];
  const repairInput = state.containers[REPAIR_BENCH_INPUT_ID];
  const scrap = state.items[SCRAP_WORLD_ITEM_ID];
  if (!repairInput || repairInput.itemIds.some(id => state.items[id]?.definitionId === 'ferraille'
      && state.items[id].quantity - getReservedItemQuantity(state, id) > 0)) return [];
  if (!scrap || scrap.definitionId !== 'ferraille' || scrap.location.kind !== 'world'
      || scrap.quantity - getReservedItemQuantity(state, scrap.id) < 1) return [];
  const activeHaul = Object.values(state.haulingJobs ?? {}).some(job => job.itemId === scrap.id
    && ['to-source', 'to-destination', 'blocked'].includes(job.phase));
  if (activeHaul) return [];
  return [{ id: `industrial-maintenance-supply:${scrap.id}:${scrap.version}:${repairInput.version}`,
    itemId: scrap.id, quantity: 1, destinationContainerId: REPAIR_BENCH_INPUT_ID,
    dispatcherActorId: BASSE_RIVE_LOGISTICS_DISPATCHER_ID, priority: 96, createdTick: state.worldTick,
    sourceApproach: [scrap.interactionPosition?.x ?? scrap.location.position.x, scrap.interactionPosition?.z ?? scrap.location.position.z] }];
}

function beginMaintenanceJob(source: PhysicalWorldState, incident: PhysicalIndustrialEquipmentIncident): PhysicalWorldState {
  const actor = source.actors[BASSE_RIVE_COURIER_ACTOR_ID];
  const bag = source.containers[BASSE_RIVE_COURIER_BASKET_ID];
  const part = source.containers[REPAIR_BENCH_INPUT_ID]?.itemIds.map(id => source.items[id])
    .find(item => item?.definitionId === 'ferraille' && item.quantity - getReservedItemQuantity(source, item.id) >= 1);
  const tool = source.items[REPAIR_WRENCH_ITEM_ID];
  const toolRack = source.containers[REPAIR_BENCH_TOOLS_ID];
  if (!actor || !bag || !part || !tool || tool.location.kind !== 'container' || tool.location.containerId !== REPAIR_BENCH_TOOLS_ID
      || tool.condition < 10 || getReservedItemQuantity(source, tool.id) > 0 || !toolRack?.itemIds.includes(tool.id)) return source;
  const activeCourierJob = Object.values(source.haulingJobs ?? {}).some(job => job.workerActorId === actor.id
    && ['to-source', 'to-destination', 'blocked'].includes(job.phase));
  const activeMaintenance = Object.values(source.limeIndustry?.maintenanceJobs ?? {}).some(job =>
    ['to-supplies', 'acquiring-kit', 'to-machine', 'repairing', 'returning-tools', 'blocked'].includes(job.phase));
  if (activeCourierJob || activeMaintenance) return source;
  const benchAccess = source.containers[REPAIR_BENCH_INPUT_ID]?.interactionPosition;
  if (!benchAccess) return source;
  const path = routeTo(source, actor.position, benchAccess);
  if (!path || path.length < 2) return source;
  const jobId = `industrial-maintenance:${incident.id}`;
  const job: PhysicalIndustrialMaintenanceJob = {
    id: jobId, incidentId: incident.id, workstationId: incident.workstationId,
    residentId: BASSE_RIVE_COURIER_ACTOR_ID.slice('resident:'.length), actorId: actor.id,
    workerContainerId: bag.id, sparePartItemId: part.id, toolItemId: tool.id,
    sparePartReservationId: `industrial-maintenance:${incident.id}:part`,
    toolReservationId: `industrial-maintenance:${incident.id}:tool`,
    phase: 'to-supplies', path, pathIndex: path.length > 1 ? 1 : path.length,
    speedMetresPerTick: MAINTENANCE_SPEED, repairTicksRemaining: REPAIR_TICKS,
    kitAcquired: false, createdTick: source.worldTick, updatedTick: source.worldTick, version: 0,
  };
  const state = writeMaintenanceJob(source, job);
  const incidentNext = { ...incident, maintenanceJobId: jobId, version: incident.version + 1 };
  return { ...state, worldVersion: state.worldVersion + 1, limeIndustry: {
    ...state.limeIndustry!, equipmentIncidents: { ...state.limeIndustry!.equipmentIncidents, [incident.id]: incidentNext },
  } };
}

function moveJob(source: PhysicalWorldState, job: PhysicalIndustrialMaintenanceJob): { state: PhysicalWorldState; job: PhysicalIndustrialMaintenanceJob; arrived: boolean } {
  const moved = moveResident(source, job);
  const nextJob = moved.job;
  return { state: { ...moved.state, limeIndustry: { ...moved.state.limeIndustry!, maintenanceJobs: {
    ...moved.state.limeIndustry!.maintenanceJobs, [job.id]: nextJob,
  } } }, job: nextJob, arrived: moved.arrived };
}

function transferPhysicalItem(source: PhysicalWorldState, actorId: string, itemId: string, destinationContainerId: string,
  commandId: string, context: PhysicalWorldDomainContext, reservationId?: string): { state: PhysicalWorldState; movedItemId: string } | null {
  const item = source.items[itemId];
  if (!item || item.location.kind !== 'container') return null;
  const result = executeTransferItem(source, { type: 'transfer-item', commandId, actorId, itemId,
    quantity: 1, destinationContainerId, expectedWorldVersion: source.worldVersion, ...(reservationId ? { reservationId } : {}) }, context);
  return result.ok ? { state: result.state, movedItemId: result.receipt.movedItemId ?? itemId } : null;
}

function reserveMaintenanceItem(source: PhysicalWorldState, job: PhysicalIndustrialMaintenanceJob, itemId: string,
  reservationId: string, context: PhysicalWorldDomainContext): PhysicalWorldState | null {
  const existing = source.reservations?.[reservationId];
  if (existing) return existing.itemId === itemId && existing.actorId === job.actorId && existing.jobId === job.id
    && existing.quantity === 1 ? source : null;
  const result = executePhysicalWorldDomainCommand(source, { type: 'reserve-item',
    commandId: `industrial-maintenance-reserve:${maintenanceToken(`${job.id}|${reservationId}`)}`,
    actorId: job.actorId, itemId, sourceContainerId: job.workerContainerId,
    reservationId, quantity: 1, purpose: `industrial-maintenance:${job.workstationId}`, jobId: job.id,
    expectedWorldVersion: source.worldVersion,
  }, context);
  return result.ok ? result.state : null;
}

function acquireMaintenanceKit(source: PhysicalWorldState, job: PhysicalIndustrialMaintenanceJob,
  context: PhysicalWorldDomainContext): { state: PhysicalWorldState; sparePartItemId: string; toolItemId: string } | null {
  let state = source;
  const carry = (itemId: string, commandId: string): { itemId: string; state: PhysicalWorldState } | null => {
    const item = state.items[itemId];
    if (!item) return null;
    if (item.location.kind === 'container' && item.location.containerId === job.workerContainerId) return { itemId, state };
    if (item.location.kind !== 'container') return null;
    const transfer = transferPhysicalItem(state, job.actorId, itemId, job.workerContainerId, commandId, context);
    if (!transfer) return null;
    state = transfer.state;
    return { itemId: transfer.movedItemId, state };
  };
  const part = carry(job.sparePartItemId, `industrial-maintenance-pickup-part:${job.id}`);
  if (!part) return null;
  const tool = carry(job.toolItemId, `industrial-maintenance-pickup-tool:${job.id}`);
  if (!tool) return null;
  const partReserved = reserveMaintenanceItem(state, job, part.itemId, job.sparePartReservationId, context);
  if (!partReserved) return null;
  state = partReserved;
  const toolReserved = reserveMaintenanceItem(state, job, tool.itemId, job.toolReservationId, context);
  if (!toolReserved) return null;
  return { state: toolReserved, sparePartItemId: part.itemId, toolItemId: tool.itemId };
}

function stationAccess(source: PhysicalWorldState, workstationId: string): WorldVector3 | undefined {
  const workstation = source.workstations?.[workstationId];
  const input = workstation ? source.containers[workstation.inputContainerId] : undefined;
  return input?.interactionPosition ?? input?.position ?? workstation?.position;
}

function repairPath(source: PhysicalWorldState, job: PhysicalIndustrialMaintenanceJob, start: WorldVector3, end: WorldVector3,
  phase: PhysicalIndustrialMaintenanceJob['phase']): PhysicalIndustrialMaintenanceJob | null {
  const path = routeTo(source, start, end);
  if (!path || path.length < 2) return null;
  return { ...job, phase, path, pathIndex: 1, updatedTick: source.worldTick, version: job.version + 1, blockedReason: undefined };
}

function resumeWorkOrders(source: PhysicalWorldState, incident: PhysicalIndustrialEquipmentIncident): PhysicalWorldState {
  let state = source;
  for (const order of Object.values(state.workOrders ?? {}).filter(job => job.workstationId === incident.workstationId && job.status === 'paused')) {
    const pausedAtTick = order.pausedAtTick ?? state.worldTick;
    const pauseDuration = Math.max(0, state.worldTick - pausedAtTick);
    const resumed = { ...order, status: 'running' as const, dueTick: order.dueTick + pauseDuration,
      pausedTicks: (order.pausedTicks ?? 0) + pauseDuration, version: order.version + 1,
      pausedAtTick: undefined, remainingTicks: undefined, pauseReason: undefined };
    state = { ...state, worldVersion: state.worldVersion + 1, workOrders: { ...state.workOrders, [order.id]: resumed } };
    state = appendIndustrialEvent(state, 'IndustrialWorkOrderResumed', `industrial-work-resumed:${incident.id}:${order.id}`,
      `automation:${order.workstationId}`, { workstationId: order.workstationId, incidentId: incident.id,
        jobId: order.id, recipeId: order.recipeId, entityIds: [order.id, incident.id] });
  }
  return state;
}

function completeRepairWork(source: PhysicalWorldState, job: PhysicalIndustrialMaintenanceJob,
  context: PhysicalWorldDomainContext): PhysicalWorldState {
  let state = source;
  const partReservation = state.reservations?.[job.sparePartReservationId];
  if (!partReservation) return state;
  const consumed = executePhysicalWorldDomainCommand(state, { type: 'consume-item',
    commandId: `industrial-maintenance-consume-part:${job.id}`, actorId: job.actorId,
    itemId: job.sparePartItemId, sourceContainerId: job.workerContainerId, quantity: 1,
    reason: `industrial-maintenance:${job.workstationId}`, reservationId: job.sparePartReservationId,
    expectedWorldVersion: state.worldVersion,
  }, context);
  if (!consumed.ok) return state;
  state = consumed.state;
  const tool = state.items[job.toolItemId];
  if (!tool || tool.location.kind !== 'container' || tool.location.containerId !== job.workerContainerId) return state;
  state = { ...state, worldVersion: state.worldVersion + 1, items: { ...state.items,
    [tool.id]: { ...tool, condition: Math.max(1, tool.condition - 5), version: tool.version + 1 },
  } };
  const access = state.containers[REPAIR_BENCH_INPUT_ID]?.interactionPosition
    ?? state.containers[REPAIR_BENCH_TOOLS_ID]?.interactionPosition ?? state.containers[REPAIR_BENCH_TOOLS_ID]?.position;
  const actor = state.actors[job.actorId];
  const path = actor && access ? repairPath(state, job, actor.position, access, 'returning-tools') : null;
  if (!path) {
    const blocked = { ...job, kitAcquired: true, phase: 'blocked' as const, path: [], pathIndex: 0,
      repairTicksRemaining: 0, blockedReason: 'Aucun chemin sûr pour remettre la clé mécanique au râtelier.',
      updatedTick: state.worldTick, version: job.version + 1 };
    return writeMaintenanceJob(state, blocked);
  }
  return writeMaintenanceJob(state, { ...path, repairTicksRemaining: 0, kitAcquired: true });
}

function returnMaintenanceTool(source: PhysicalWorldState, job: PhysicalIndustrialMaintenanceJob,
  context: PhysicalWorldDomainContext): PhysicalWorldState {
  const transfer = transferPhysicalItem(source, job.actorId, job.toolItemId, REPAIR_BENCH_TOOLS_ID,
    `industrial-maintenance-return-tool:${job.id}`, context, job.toolReservationId);
  if (!transfer) return source;
  let state = transfer.state;
  const station = state.workstations?.[job.workstationId];
  const incident = state.limeIndustry?.equipmentIncidents?.[job.incidentId];
  if (!station || !incident || incident.status !== 'active') return state;
  const improvedCondition = Math.min(100, Math.max(REPAIR_CONDITION, station.condition + 72));
  state = { ...state, worldVersion: state.worldVersion + 1, workstations: { ...state.workstations,
    [station.id]: { ...station, condition: improvedCondition, operationalStatus: 'ready', lastMaintenanceTick: state.worldTick, version: station.version + 1 },
  } };
  state = resumeWorkOrders(state, incident);
  const resolvedIncident = { ...incident, status: 'resolved' as const, resolvedTick: state.worldTick, version: incident.version + 1 };
  state = { ...state, worldVersion: state.worldVersion + 1, limeIndustry: { ...state.limeIndustry!,
    equipmentIncidents: { ...state.limeIndustry!.equipmentIncidents, [incident.id]: resolvedIncident },
  } };
  const completed = { ...job, phase: 'completed' as const, path: [], pathIndex: 0, kitAcquired: false,
    updatedTick: state.worldTick, version: job.version + 1, blockedReason: undefined };
  state = writeMaintenanceJob(state, completed);
  return appendIndustrialEvent(state, 'IndustrialMaintenanceCompleted', `industrial-maintenance-completed:${job.id}`,
    job.actorId, { workstationId: job.workstationId, incidentId: job.incidentId, maintenanceJobId: job.id,
      conditionAfter: state.workstations?.[job.workstationId]?.condition, entityIds: [job.id, job.incidentId, job.toolItemId, job.sparePartItemId] });
}

/** Starts a physical maintenance assignment only when the real spare and reusable wrench are stocked. */
export function startPhysicalIndustrialMaintenance(source: PhysicalWorldState): PhysicalWorldState {
  const incidents = Object.values(source.limeIndustry?.equipmentIncidents ?? {}).filter(incident => incident.status === 'active')
    .sort((a, b) => a.occurredTick - b.occurredTick || a.id.localeCompare(b.id));
  for (const incident of incidents) {
    if (Object.values(source.limeIndustry?.maintenanceJobs ?? {}).some(job => job.incidentId === incident.id
        && ['to-supplies', 'acquiring-kit', 'to-machine', 'repairing', 'returning-tools', 'blocked'].includes(job.phase))) return source;
    const next = beginMaintenanceJob(source, incident);
    if (next !== source) return next;
  }
  return source;
}

export function advancePhysicalIndustrialMaintenance(source: PhysicalWorldState,
  context: PhysicalWorldDomainContext): PhysicalWorldState {
  if (!source.limeIndustry) return source;
  let state = source;
  const jobs = Object.values(state.limeIndustry?.maintenanceJobs ?? {})
    .filter(job => ['to-supplies', 'acquiring-kit', 'to-machine', 'repairing', 'returning-tools', 'blocked'].includes(job.phase))
    .sort((a, b) => a.createdTick - b.createdTick || a.id.localeCompare(b.id));
  for (const initial of jobs) {
    let job = state.limeIndustry?.maintenanceJobs?.[initial.id];
    if (!job || job.updatedTick >= state.worldTick) continue;
    if (job.phase === 'blocked') {
      const returning = job.kitAcquired === true && state.items[job.sparePartItemId]?.location.kind === 'consumed';
      const end = job.kitAcquired
        ? returning ? state.containers[REPAIR_BENCH_INPUT_ID]?.interactionPosition
            ?? state.containers[REPAIR_BENCH_TOOLS_ID].interactionPosition ?? state.containers[REPAIR_BENCH_TOOLS_ID].position!
          : stationAccess(state, job.workstationId)
        : state.containers[REPAIR_BENCH_INPUT_ID]?.interactionPosition ?? state.containers[REPAIR_BENCH_INPUT_ID]?.position;
      const phase: PhysicalIndustrialMaintenanceJob['phase'] = job.kitAcquired ? (returning ? 'returning-tools' : 'to-machine') : 'to-supplies';
      const actor = state.actors[job.actorId];
      const newPath = actor && end ? repairPath(state, job, actor.position, end, phase) : null;
      if (!newPath) continue;
      const written = setMaintenanceJob(state, job, { ...newPath, phase, blockedReason: undefined });
      state = written.state; job = written.job;
    }
    if (job.phase === 'acquiring-kit') {
      const acquired = acquireMaintenanceKit(state, job, context);
      if (!acquired) {
        const blocked = setMaintenanceJob(state, job, { phase: 'blocked', kitAcquired: false,
          path: [], pathIndex: 0, blockedReason: 'Kit de maintenance partiellement acquis ; attente de la pièce ou de la clé manquante.' });
        state = blocked.state;
        state = appendIndustrialEvent(state, 'IndustrialMaintenanceBlocked', `industrial-maintenance-partial-kit:${job.id}:${state.worldTick}`,
          job.actorId, { workstationId: job.workstationId, incidentId: job.incidentId, maintenanceJobId: job.id,
            failureReason: 'partial-maintenance-kit', entityIds: [job.id, job.incidentId] });
        continue;
      }
      const acquiredState = { ...acquired.state, worldVersion: acquired.state.worldVersion + 1, limeIndustry: { ...acquired.state.limeIndustry!,
        maintenanceJobs: { ...acquired.state.limeIndustry!.maintenanceJobs, [job.id]: { ...job,
          sparePartItemId: acquired.sparePartItemId, toolItemId: acquired.toolItemId, kitAcquired: true,
          updatedTick: acquired.state.worldTick, version: job.version + 1 } } } };
      const acquiredJob = acquiredState.limeIndustry!.maintenanceJobs![job.id];
      const actor = acquiredState.actors[job.actorId];
      const access = stationAccess(acquiredState, job.workstationId);
      const toMachine = actor && access ? repairPath(acquiredState, acquiredJob, actor.position, access, 'to-machine') : null;
      state = toMachine ? writeMaintenanceJob(acquiredState, { ...toMachine, kitAcquired: true })
        : writeMaintenanceJob(acquiredState, { ...acquiredJob, phase: 'blocked', path: [], pathIndex: 0,
          blockedReason: 'Aucun chemin sûr entre le banc de réparation et l’atelier en panne.', updatedTick: acquiredState.worldTick, version: acquiredJob.version + 1 });
      continue;
    }
    if (job.phase === 'to-supplies' || job.phase === 'to-machine' || job.phase === 'returning-tools') {
      const moved = moveJob(state, job);
      state = moved.state; job = moved.job;
      if (!moved.arrived) continue;
      if (job.phase === 'to-supplies') {
        const acquiring = { ...job, phase: 'acquiring-kit' as const, updatedTick: state.worldTick, version: job.version + 1 };
        state = writeMaintenanceJob(state, acquiring);
        job = acquiring;
        const acquired = acquireMaintenanceKit(state, job, context);
        if (!acquired) {
          const blocked = setMaintenanceJob(state, job, { phase: 'blocked', kitAcquired: false,
            path: [], pathIndex: 0, blockedReason: 'Pièce de rechange ou clé mécanique indisponible au banc de réparation.' });
          state = blocked.state;
          state = appendIndustrialEvent(state, 'IndustrialMaintenanceBlocked', `industrial-maintenance-blocked:${job.id}:${state.worldTick}`,
            job.actorId, { workstationId: job.workstationId, incidentId: job.incidentId, maintenanceJobId: job.id,
              failureReason: 'missing-maintenance-kit', entityIds: [job.id, job.incidentId] });
          continue;
        }
        const acquiredState = { ...acquired.state, worldVersion: acquired.state.worldVersion + 1, limeIndustry: { ...acquired.state.limeIndustry!,
          maintenanceJobs: { ...acquired.state.limeIndustry!.maintenanceJobs, [job.id]: { ...job, sparePartItemId: acquired.sparePartItemId,
            toolItemId: acquired.toolItemId, kitAcquired: true, updatedTick: acquired.state.worldTick, version: job.version + 1 } } } };
        const acquiredJob = acquiredState.limeIndustry!.maintenanceJobs![job.id];
        const actor = acquiredState.actors[job.actorId];
        const access = stationAccess(acquiredState, job.workstationId);
        const toMachine = actor && access ? repairPath(acquiredState, acquiredJob, actor.position, access, 'to-machine') : null;
        if (!toMachine) {
          const blockedJob = { ...acquiredJob, phase: 'blocked' as const, path: [], pathIndex: 0,
            blockedReason: 'Aucun chemin sûr entre le banc de réparation et l’atelier en panne.', updatedTick: acquiredState.worldTick, version: acquiredJob.version + 1 };
          state = writeMaintenanceJob(acquiredState, blockedJob);
          continue;
        }
        const nextJob = { ...toMachine, kitAcquired: true };
        state = writeMaintenanceJob(acquiredState, nextJob);
        job = state.limeIndustry?.maintenanceJobs?.[job.id] ?? nextJob;
      } else if (job.phase === 'to-machine') {
        state = { ...state, worldVersion: state.worldVersion + 1, workstations: { ...state.workstations,
          [job.workstationId]: { ...state.workstations![job.workstationId], operationalStatus: 'maintenance', version: state.workstations![job.workstationId].version + 1 },
        } };
        const repairing = { ...job, phase: 'repairing' as const, repairTicksRemaining: REPAIR_TICKS,
          updatedTick: state.worldTick, version: job.version + 1 };
        state = writeMaintenanceJob(state, repairing);
        state = appendIndustrialEvent(state, 'IndustrialMaintenanceStarted', `industrial-maintenance-on-site:${job.id}`,
          job.actorId, { workstationId: job.workstationId, incidentId: job.incidentId, maintenanceJobId: job.id,
            entityIds: [job.id, job.incidentId, job.workstationId] });
      } else if (job.phase === 'returning-tools') {
        state = returnMaintenanceTool(state, job, context);
      }
    } else if (job.phase === 'repairing') {
      const remaining = Math.max(0, job.repairTicksRemaining - 1);
      const next = { ...job, repairTicksRemaining: remaining, updatedTick: state.worldTick, version: job.version + 1 };
      state = writeMaintenanceJob(state, next);
      if (remaining === 0) state = completeRepairWork(state, next, context);
    }
  }
  return state;
}
