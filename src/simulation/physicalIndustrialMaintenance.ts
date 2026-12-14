import {
  executeTransferItem,
  type PhysicalIndustrialEquipmentIncident,
  type PhysicalIndustrialMaintenanceJob,
  type PhysicalWorldEvent,
  type PhysicalWorldState,
  type WorldVector3,
  getReservedItemQuantity,
} from './physicalWorldCore';
import { executePhysicalWorldDomainCommand, type PhysicalWorldDomainContext } from './physicalWorldCommands';
import { findPedestrianPath } from './localPedestrianNavigation';
import { resetPhysicalLimeMachineInstrumentationAfterMaintenance } from './physicalLimeInstrumentation';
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
  PHYSICAL_LIME_MAINTENANCE_PARTS,
  PHYSICAL_LIME_MAINTENANCE_STORES_ID,
  PHYSICAL_LIME_MAINTENANCE_TOOLS,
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

export interface IndustrialMaintenanceProcedure {
  id: string;
  workstationId: string;
  partDefinitionIds: readonly string[];
  toolItemId: string;
  requiredSkill: string;
  requiredSkillLevel: number;
  safetyDelayTicks: number;
  repairDurationTicks: number;
  toolWear: number;
}

/** Distinct lockout, repair and quality-control procedures for each lime machine. */
export const PHYSICAL_INDUSTRIAL_MAINTENANCE_PROCEDURES: Readonly<Record<string, IndustrialMaintenanceProcedure>> = {
  [PHYSICAL_LIME_CRUSHER_ID]: {
    id: 'crusher-bearing-and-frame-patch', workstationId: PHYSICAL_LIME_CRUSHER_ID,
    partDefinitionIds: ['ferraille'], toolItemId: REPAIR_WRENCH_ITEM_ID,
    requiredSkill: 'mechanical', requiredSkillLevel: 1, safetyDelayTicks: 1, repairDurationTicks: 3, toolWear: 5,
  },
  [PHYSICAL_LIME_KILN_ID]: {
    id: 'kiln-refractory-and-door-seal', workstationId: PHYSICAL_LIME_KILN_ID,
    partDefinitionIds: ['brique_refractaire_four', 'joint_porte_four_chaux'],
    toolItemId: PHYSICAL_LIME_MAINTENANCE_TOOLS.kiln.itemId,
    requiredSkill: 'refractory', requiredSkillLevel: 2, safetyDelayTicks: 3, repairDurationTicks: 5, toolWear: 4,
  },
  [PHYSICAL_LIME_SLACKER_ID]: {
    id: 'slaker-seal-and-agitator', workstationId: PHYSICAL_LIME_SLACKER_ID,
    partDefinitionIds: ['joint_etancheite_slaker', 'pale_agitateur_slaker'],
    toolItemId: PHYSICAL_LIME_MAINTENANCE_TOOLS.slaker.itemId,
    requiredSkill: 'hydraulic', requiredSkillLevel: 2, safetyDelayTicks: 2, repairDurationTicks: 4, toolWear: 4,
  },
  [PHYSICAL_LIME_GRINDER_ID]: {
    id: 'grinder-spindle-and-drive-belt', workstationId: PHYSICAL_LIME_GRINDER_ID,
    partDefinitionIds: ['axe_broyeur_chaux', 'courroie_broyeur_chaux'],
    toolItemId: PHYSICAL_LIME_MAINTENANCE_TOOLS.grinder.itemId,
    requiredSkill: 'precision', requiredSkillLevel: 2, safetyDelayTicks: 1, repairDurationTicks: 4, toolWear: 4,
  },
};

export interface PhysicalIndustrialPreventiveMaintenancePolicy {
  /** Open a preventive recommendation before the machine reaches the degraded band. */
  conditionThresholdPercent: number;
  /** Component-specific model thresholds; these are condition estimates, not sensor readings. */
  componentThresholds?: Readonly<{ bearingConditionPercent?: number; beltTensionPercent?: number }>;
  /** 1 (low) to 5 (safety/production critical). */
  criticality: number;
  /** Stable scheduler priority; higher values are serviced first. */
  priority: number;
}

/** Per-machine service windows account for process criticality and repair lead time. */
export const PHYSICAL_INDUSTRIAL_PREVENTIVE_MAINTENANCE_POLICIES: Readonly<Record<string, PhysicalIndustrialPreventiveMaintenancePolicy>> = {
  [PHYSICAL_LIME_KILN_ID]: { conditionThresholdPercent: 76, criticality: 5, priority: 95 },
  [PHYSICAL_LIME_SLACKER_ID]: { conditionThresholdPercent: 72, criticality: 4, priority: 85 },
  [PHYSICAL_LIME_CRUSHER_ID]: { conditionThresholdPercent: 68, criticality: 3, priority: 75 },
  [PHYSICAL_LIME_GRINDER_ID]: {
    conditionThresholdPercent: 66, criticality: 2, priority: 65,
    componentThresholds: { bearingConditionPercent: 78, beltTensionPercent: 88 },
  },
};

const MAINTENANCE_SAFETY_ITEM_ID = PHYSICAL_LIME_MAINTENANCE_TOOLS.safety.itemId;
const MAINTENANCE_TOOLS_RACK_ID = REPAIR_BENCH_TOOLS_ID;

export type PhysicalIndustrialMaintenanceReadinessStatus =
  | 'not-due' | 'ready' | 'awaiting-delivery' | 'missing-parts' | 'missing-tool'
  | 'missing-safety-kit' | 'worker-unqualified' | 'waiting-current-order' | 'waiting-courier' | 'waiting-mechanic' | 'in-progress';

export interface PhysicalIndustrialMaintenancePartReadiness {
  definitionId: string;
  requiredQuantity: number;
  availableAtBench: number;
  availableInStore: number;
  quantityInTransit: number;
}

export interface PhysicalIndustrialMaintenanceReadiness {
  workstationId: string;
  due: boolean;
  conditionPercent: number;
  policy: PhysicalIndustrialPreventiveMaintenancePolicy;
  maintenanceTriggers: readonly string[];
  activeIncidentId?: string;
  maintenanceJobId?: string;
  requiredSkill: string;
  requiredSkillLevel: number;
  mechanicSkillLevel: number;
  parts: readonly PhysicalIndustrialMaintenancePartReadiness[];
  toolStatus: 'ready' | 'missing' | 'not-at-rack' | 'reserved' | 'worn';
  safetyKitStatus: 'ready' | 'missing' | 'not-at-rack' | 'reserved' | 'worn';
  machineHasRunningOrder: boolean;
  courierBusy: boolean;
  mechanicBusy: boolean;
  status: PhysicalIndustrialMaintenanceReadinessStatus;
  blockers: readonly string[];
}

function procedureFor(workstationId: string): IndustrialMaintenanceProcedure | undefined {
  return PHYSICAL_INDUSTRIAL_MAINTENANCE_PROCEDURES[workstationId];
}

/** Returns the physical wear thresholds currently requesting service. */
export function getPhysicalIndustrialPreventiveMaintenanceTriggers(
  source: PhysicalWorldState,
  workstationId: string,
  condition = source.workstations?.[workstationId]?.condition ?? 100,
): readonly string[] {
  const policy = PHYSICAL_INDUSTRIAL_PREVENTIVE_MAINTENANCE_POLICIES[workstationId];
  if (!policy) return [];
  const triggers: string[] = [];
  if (condition <= policy.conditionThresholdPercent) triggers.push('overall-condition');
  const grinder = source.limeIndustry?.instrumentation?.machines?.[workstationId]?.grinder;
  const componentThresholds = policy.componentThresholds;
  if (grinder && componentThresholds?.bearingConditionPercent !== undefined
      && grinder.bearingConditionPercent <= componentThresholds.bearingConditionPercent) triggers.push('bearing-condition');
  if (grinder && componentThresholds?.beltTensionPercent !== undefined
      && grinder.beltTensionPercent <= componentThresholds.beltTensionPercent) triggers.push('belt-tension');
  return triggers;
}

function maintenanceToolStatus(source: PhysicalWorldState, itemId: string | undefined): 'ready' | 'missing' | 'not-at-rack' | 'reserved' | 'worn' {
  if (!itemId || !source.items[itemId]) return 'missing';
  const item = source.items[itemId];
  if (item.location.kind !== 'container' || item.location.containerId !== MAINTENANCE_TOOLS_RACK_ID
      || !source.containers[MAINTENANCE_TOOLS_RACK_ID]?.itemIds.includes(itemId)) return 'not-at-rack';
  if (item.condition < 10) return 'worn';
  if (getReservedItemQuantity(source, itemId) > 0) return 'reserved';
  return 'ready';
}

/** Read-only readiness projection based only on real stock, reservations and live jobs. */
export function getPhysicalIndustrialMaintenanceReadiness(
  source: PhysicalWorldState,
  workstationId: string,
): PhysicalIndustrialMaintenanceReadiness | null {
  const procedure = procedureFor(workstationId);
  const policy = PHYSICAL_INDUSTRIAL_PREVENTIVE_MAINTENANCE_POLICIES[workstationId];
  const workstation = source.workstations?.[workstationId];
  if (!procedure || !policy || !workstation) return null;

  const repairInput = source.containers[REPAIR_BENCH_INPUT_ID];
  const activeIncident = activeIncidentFor(source, workstationId);
  const maintenanceTriggers = getPhysicalIndustrialPreventiveMaintenanceTriggers(source, workstationId, workstation.condition);
  const due = !!activeIncident || maintenanceTriggers.length > 0;
  const parts = procedure.partDefinitionIds.map(definitionId => {
    const availableAtBench = (repairInput?.itemIds ?? []).reduce((total, itemId) => {
      const item = source.items[itemId];
      return item?.definitionId === definitionId
        ? total + Math.max(0, item.quantity - getReservedItemQuantity(source, itemId)) : total;
    }, 0);
    const inboundJobs = Object.values(source.haulingJobs ?? {}).filter(job => job.destinationContainerId === REPAIR_BENCH_INPUT_ID
      && ['to-source', 'to-destination', 'blocked'].includes(job.phase)
      && source.items[job.itemId]?.definitionId === definitionId);
    const inboundIds = new Set(inboundJobs.map(job => job.itemId));
    const quantityInTransit = inboundJobs.reduce((total, job) => total + Math.max(0, job.quantity), 0);
    const candidateItems = definitionId === 'ferraille'
      ? [source.items[SCRAP_WORLD_ITEM_ID]]
      : Object.values(PHYSICAL_LIME_MAINTENANCE_PARTS).map(entry => source.items[entry.itemId]);
    const availableInStore = candidateItems.reduce((total, item) => {
      if (!item || item.definitionId !== definitionId || inboundIds.has(item.id)
          || (item.location.kind === 'container' && item.location.containerId === REPAIR_BENCH_INPUT_ID)) return total;
      const validSource = definitionId === 'ferraille'
        ? item.id === SCRAP_WORLD_ITEM_ID && item.location.kind === 'world'
        : item.location.kind === 'container' && item.location.containerId === PHYSICAL_LIME_MAINTENANCE_STORES_ID;
      return validSource ? total + Math.max(0, item.quantity - getReservedItemQuantity(source, item.id)) : total;
    }, 0);
    return { definitionId, requiredQuantity: 1, availableAtBench, availableInStore, quantityInTransit };
  });

  const mechanic = source.actors[BASSE_RIVE_COURIER_ACTOR_ID];
  const mechanicSkillLevel = mechanic?.skills?.[procedure.requiredSkill] ?? 0;
  const mechanicQualified = mechanicSkillLevel >= procedure.requiredSkillLevel;
  const toolStatus = maintenanceToolStatus(source, procedure.toolItemId);
  const safetyKitStatus = maintenanceToolStatus(source, MAINTENANCE_SAFETY_ITEM_ID);
  const machineHasRunningOrder = Object.values(source.workOrders ?? {}).some(order => order.workstationId === workstationId && order.status === 'running');
  const courierBusy = Object.values(source.haulingJobs ?? {}).some(job => job.workerActorId === BASSE_RIVE_COURIER_ACTOR_ID
    && ['to-source', 'to-destination', 'blocked'].includes(job.phase));
  const activeMaintenanceJobs = Object.values(source.limeIndustry?.maintenanceJobs ?? {}).filter(job =>
    ['to-supplies', 'acquiring-kit', 'to-machine', 'repairing', 'returning-tools', 'blocked'].includes(job.phase));
  const currentMaintenanceJob = activeMaintenanceJobs.find(job => job.workstationId === workstationId);
  const mechanicBusy = activeMaintenanceJobs.some(job => job.actorId === BASSE_RIVE_COURIER_ACTOR_ID && job.workstationId !== workstationId);
  const partsMissing = parts.some(part => part.availableAtBench + part.availableInStore + part.quantityInTransit < part.requiredQuantity);
  const partsAwaitingDelivery = parts.some(part => part.availableAtBench < part.requiredQuantity
    && part.availableAtBench + part.availableInStore + part.quantityInTransit >= part.requiredQuantity);
  const blockers: string[] = [];
  let status: PhysicalIndustrialMaintenanceReadinessStatus = 'not-due';
  if (due) {
    if (currentMaintenanceJob) status = 'in-progress';
    else if (partsMissing) { status = 'missing-parts'; blockers.push('Pièces absentes du stock physique et des livraisons en cours.'); }
    else if (partsAwaitingDelivery) { status = 'awaiting-delivery'; blockers.push('Pièces disponibles mais pas encore toutes livrées au banc.'); }
    else if (!mechanicQualified) { status = 'worker-unqualified'; blockers.push(`Compétence ${procedure.requiredSkill} niveau ${procedure.requiredSkillLevel} requise.`); }
    else if (toolStatus !== 'ready') { status = 'missing-tool'; blockers.push(`Outil spécialisé indisponible (${toolStatus}).`); }
    else if (safetyKitStatus !== 'ready') { status = 'missing-safety-kit'; blockers.push(`Kit de consignation/EPI indisponible (${safetyKitStatus}).`); }
    else if (machineHasRunningOrder) { status = 'waiting-current-order'; blockers.push('Le work order en cours doit finir avant la consignation.'); }
    else if (mechanicBusy) { status = 'waiting-mechanic'; blockers.push('Le mécanicien qualifié est déjà affecté à une autre machine.'); }
    else if (courierBusy) { status = 'waiting-courier'; blockers.push('Le mécanicien/coursier termine un transport réservé.'); }
    else status = 'ready';
  }
  return {
    workstationId, due, conditionPercent: workstation.condition, policy, maintenanceTriggers,
    ...(activeIncident ? { activeIncidentId: activeIncident.id } : {}),
    ...(currentMaintenanceJob ? { maintenanceJobId: currentMaintenanceJob.id } : {}),
    requiredSkill: procedure.requiredSkill, requiredSkillLevel: procedure.requiredSkillLevel, mechanicSkillLevel,
    parts, toolStatus, safetyKitStatus, machineHasRunningOrder, courierBusy, mechanicBusy, status, blockers,
  };
}

function maintenanceIncidentPriority(incident: PhysicalIndustrialEquipmentIncident): number {
  const policy = PHYSICAL_INDUSTRIAL_PREVENTIVE_MAINTENANCE_POLICIES[incident.workstationId];
  if (incident.reason === 'preventive-maintenance') return policy?.priority ?? 0;
  if (incident.reason === 'manual-diagnostic') return 800;
  if (incident.reason === 'overload') return 1_000;
  return 1_100;
}

function sortMaintenanceIncidents(a: PhysicalIndustrialEquipmentIncident, b: PhysicalIndustrialEquipmentIncident): number {
  return maintenanceIncidentPriority(b) - maintenanceIncidentPriority(a)
    || a.occurredTick - b.occurredTick || a.id.localeCompare(b.id);
}

function maintenancePartIds(job: PhysicalIndustrialMaintenanceJob): readonly string[] {
  return job.sparePartItemIds ?? [job.sparePartItemId];
}

function maintenancePartReservationIds(job: PhysicalIndustrialMaintenanceJob): readonly string[] {
  return job.sparePartReservationIds ?? [job.sparePartReservationId];
}

function areMaintenancePartsConsumed(state: PhysicalWorldState, job: PhysicalIndustrialMaintenanceJob): boolean {
  return maintenancePartIds(job).every(id => state.items[id]?.location.kind === 'consumed'
    && state.items[id].location.reason === `industrial-maintenance:${job.workstationId}`);
}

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

function maintenanceToken(value: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = (hash * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return hash.toString(36);
}

function routeTo(start: WorldVector3, end: WorldVector3): WorldVector3[] | null {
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

/** Opens a one-shot, prioritized maintenance recommendation from real condition data. */
function recommendPreventiveMaintenance(
  source: PhysicalWorldState,
  workstationId: string,
  condition: number,
  workOrderId?: string,
  conditionBefore = condition,
): PhysicalWorldState {
  const policy = PHYSICAL_INDUSTRIAL_PREVENTIVE_MAINTENANCE_POLICIES[workstationId];
  const workstation = source.workstations?.[workstationId];
  if (!policy || !workstation || getPhysicalIndustrialPreventiveMaintenanceTriggers(source, workstationId, condition).length === 0
      || condition <= FAILED_CONDITION || activeIncidentFor(source, workstationId)) return source;
  const incidentId = `industrial-preventive:${workstationId}:${source.worldTick}`;
  const incident: PhysicalIndustrialEquipmentIncident = {
    id: incidentId, workstationId, reason: 'preventive-maintenance', occurredTick: source.worldTick,
    status: 'active', ...(workOrderId ? { workOrderId } : {}), version: 0,
  };
  const next = {
    ...source,
    worldVersion: source.worldVersion + 1,
    workstations: { ...source.workstations, [workstationId]: {
      ...workstation, condition, lastIncidentId: incidentId, version: workstation.version + 1,
    } },
    limeIndustry: { ...source.limeIndustry!, equipmentIncidents: {
      ...(source.limeIndustry?.equipmentIncidents ?? {}), [incidentId]: incident,
    } },
  };
  return appendIndustrialEvent(next, 'IndustrialMaintenanceRecommended', `industrial-maintenance-recommended:${incidentId}`,
    `automation:${workstationId}`, { workstationId, incidentId, failureReason: 'preventive-maintenance',
      conditionBefore, conditionAfter: condition, ...(workOrderId ? { jobId: workOrderId } : {}),
      entityIds: [workstationId, incidentId, ...(workOrderId ? [workOrderId] : [])] });
}

/** Equipment wear and preventive inspection advance once per logical tick. */
export function advancePhysicalIndustrialEquipment(source: PhysicalWorldState): PhysicalWorldState {
  if (!source.limeIndustry || source.limeIndustry.lastEquipmentWearTick === source.worldTick) return source;
  let state = source;
  for (const workstationId of [...LIME_EQUIPMENT].sort()) {
    let workstation = state.workstations?.[workstationId];
    if (!workstation || !workstation.active) continue;
    const running = Object.values(state.workOrders ?? {}).filter(order => order.workstationId === workstationId && order.status === 'running')
      .sort((a, b) => a.id.localeCompare(b.id));
    // Older saves may already be inside a service window while idle. Inspect before
    // applying wear so a reload cannot silently pass the preventive threshold. Link
    // an already-running work order so the maintenance window can wait for it to finish.
    state = recommendPreventiveMaintenance(state, workstationId, workstation.condition, running[0]?.id);
    workstation = state.workstations?.[workstationId];
    if (!workstation || workstation.condition <= 0 || activeIncidentFor(state, workstationId)) continue;
    if (!running.length) continue;
    const conditionBefore = workstation.condition;
    const conditionAfter = Math.max(0, Number((conditionBefore - (PHYSICAL_INDUSTRIAL_WEAR_PER_RUNNING_TICK[workstationId] ?? 0.7)).toFixed(3)));
    const previousStatus = workstation.operationalStatus ?? (conditionBefore <= FAILED_CONDITION
      ? 'failed' : conditionBefore <= DEGRADED_CONDITION ? 'degraded' : 'ready');
    const nextStatus: NonNullable<typeof workstation.operationalStatus> = conditionAfter <= FAILED_CONDITION ? 'failed'
      : conditionAfter <= DEGRADED_CONDITION ? 'degraded' : 'ready';
    const activeOrder = running[0];
    if (nextStatus === 'failed') {
      const incidentId = `industrial-incident:${workstationId}:${activeOrder.id}:${state.worldTick}`;
      const incident: PhysicalIndustrialEquipmentIncident = {
        id: incidentId, workstationId, reason: 'wear-threshold', occurredTick: state.worldTick,
        status: 'active', workOrderId: activeOrder.id, version: 0,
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
          conditionBefore, conditionAfter, jobId: activeOrder.id, entityIds: [workstationId, incidentId, activeOrder.id] });
      for (const order of running) state = recordPause(state, incident, order.id);
      continue;
    }

    const updated = {
      ...state,
      worldVersion: state.worldVersion + 1,
      workstations: { ...state.workstations, [workstationId]: {
        ...workstation, condition: conditionAfter, operationalStatus: nextStatus, version: workstation.version + 1,
      } },
    };
    state = recommendPreventiveMaintenance(updated, workstationId, conditionAfter, activeOrder.id, conditionBefore);
    if (state !== updated) continue;
    if (nextStatus !== previousStatus) {
      state = appendIndustrialEvent(state, 'IndustrialEquipmentDegraded', `industrial-equipment-degraded:${workstationId}:${state.worldTick}`,
        `automation:${workstationId}`, { workstationId, failureReason: 'wear-threshold',
          conditionBefore, conditionAfter, entityIds: [workstationId] });
    }
  }
  if (state.limeIndustry?.lastEquipmentWearTick !== state.worldTick) {
    state = { ...state, worldVersion: state.worldVersion + 1, limeIndustry: { ...state.limeIndustry!, lastEquipmentWearTick: state.worldTick } };
  }
  return state;
}

/**
 * Builds a deterministic supply queue for every active maintenance incident.
 * Real ItemEntities already at the bench or reserved on an inbound maintenance
 * haul are allocated to the highest-priority incident first. Remaining requests
 * can be dispatched to different residents in the same logistics tick.
 */
export function buildIndustrialMaintenanceSupplyPlan(state: PhysicalWorldState): PhysicalHaulRequest[] {
  const incidents = Object.values(state.limeIndustry?.equipmentIncidents ?? {})
    .filter(incident => incident.status === 'active')
    .sort(sortMaintenanceIncidents);
  const repairInput = state.containers[REPAIR_BENCH_INPUT_ID];
  if (!incidents.length || !repairInput) return [];

  const activeHaulPhases = new Set(['to-source', 'to-destination', 'blocked']);
  const inboundMaintenanceQuantity = new Map<string, number>();
  for (const job of Object.values(state.haulingJobs ?? {})) {
    const maintenanceSupplyJob = job.id.startsWith('industrial-maintenance-supply-haul:')
      || job.id.startsWith('haul:industrial-maintenance-supply:');
    if (!maintenanceSupplyJob || job.destinationContainerId !== REPAIR_BENCH_INPUT_ID || !activeHaulPhases.has(job.phase)) continue;
    const item = state.items[job.itemId];
    if (!item) continue;
    inboundMaintenanceQuantity.set(item.definitionId,
      (inboundMaintenanceQuantity.get(item.definitionId) ?? 0) + Math.max(0, job.quantity));
  }

  const allocatedBenchQuantity = new Map<string, number>();
  const requestedSourceQuantity = new Map<string, number>();
  const requests: PhysicalHaulRequest[] = [];
  for (const incident of incidents) {
    const procedure = procedureFor(incident.workstationId);
    if (!procedure) continue;
    for (const definitionId of procedure.partDefinitionIds) {
      const atBench = repairInput.itemIds.map(id => state.items[id]).find(item => {
        if (!item || item.definitionId !== definitionId) return false;
        const allocated = allocatedBenchQuantity.get(item.id) ?? 0;
        return item.quantity - getReservedItemQuantity(state, item.id) - allocated >= 1;
      });
      if (atBench) {
        allocatedBenchQuantity.set(atBench.id, (allocatedBenchQuantity.get(atBench.id) ?? 0) + 1);
        continue;
      }

      const inbound = inboundMaintenanceQuantity.get(definitionId) ?? 0;
      if (inbound > 0) {
        inboundMaintenanceQuantity.set(definitionId, inbound - 1);
        continue;
      }

      const candidates = definitionId === 'ferraille'
        ? [state.items[SCRAP_WORLD_ITEM_ID]]
        : Object.values(PHYSICAL_LIME_MAINTENANCE_PARTS)
          .filter(entry => entry.definitionId === definitionId)
          .map(entry => state.items[entry.itemId]);
      const item = candidates.find(candidate => {
        if (!candidate || candidate.definitionId !== definitionId) return false;
        const alreadyRequested = requestedSourceQuantity.get(candidate.id) ?? 0;
        if (candidate.quantity - getReservedItemQuantity(state, candidate.id) - alreadyRequested < 1) return false;
        const sourceContainerId = candidate.location.kind === 'container' ? candidate.location.containerId : undefined;
        const sourceAvailable = candidate.location.kind === 'world'
          ? definitionId === 'ferraille'
          : candidate.location.kind === 'container' && sourceContainerId === PHYSICAL_LIME_MAINTENANCE_STORES_ID;
        if (!sourceAvailable) return false;
        return !Object.values(state.haulingJobs ?? {}).some(job => job.itemId === candidate.id
          && activeHaulPhases.has(job.phase));
      });
      if (!item) continue;

      const sourceContainerId = item.location.kind === 'container' ? item.location.containerId : undefined;
      const source = sourceContainerId ? state.containers[sourceContainerId] : undefined;
      const approach = item.location.kind === 'world'
        ? item.interactionPosition ?? item.location.position
        : source?.interactionPosition ?? source?.position;
      if (!approach) continue;

      requestedSourceQuantity.set(item.id, (requestedSourceQuantity.get(item.id) ?? 0) + 1);
      requests.push({
        id: `industrial-maintenance-supply:${incident.id}:${item.id}:${item.version}:${repairInput.version}`,
        jobId: `industrial-maintenance-supply-haul:${incident.id}:${item.id}`,
        itemId: item.id,
        quantity: 1,
        ...(sourceContainerId ? { sourceContainerId } : {}),
        destinationContainerId: REPAIR_BENCH_INPUT_ID,
        dispatcherActorId: BASSE_RIVE_LOGISTICS_DISPATCHER_ID,
        priority: 98 + maintenanceIncidentPriority(incident) / 10_000,
        createdTick: state.worldTick,
        sourceApproach: [approach.x, approach.z] as const,
      });
    }
  }
  return requests;
}

function beginMaintenanceJob(source: PhysicalWorldState, incident: PhysicalIndustrialEquipmentIncident): PhysicalWorldState {
  const procedure = procedureFor(incident.workstationId);
  const actor = source.actors[BASSE_RIVE_COURIER_ACTOR_ID];
  const bag = source.containers[BASSE_RIVE_COURIER_BASKET_ID];
  const repairInput = source.containers[REPAIR_BENCH_INPUT_ID];
  const toolRack = source.containers[MAINTENANCE_TOOLS_RACK_ID];
  if (!procedure || !actor || !bag || !repairInput || !toolRack
      || (actor.skills?.[procedure.requiredSkill] ?? 0) < procedure.requiredSkillLevel) return source;
  const partIds: string[] = [];
  for (const definitionId of procedure.partDefinitionIds) {
    const part = repairInput.itemIds.map(id => source.items[id]).find(item => item?.definitionId === definitionId
      && item.quantity - getReservedItemQuantity(source, item.id) >= 1 && !partIds.includes(item.id));
    if (!part) return source;
    partIds.push(part.id);
  }
  const tool = source.items[procedure.toolItemId];
  const safety = source.items[MAINTENANCE_SAFETY_ITEM_ID];
  if (!tool || tool.location.kind !== 'container' || tool.location.containerId !== MAINTENANCE_TOOLS_RACK_ID
      || tool.condition < 10 || getReservedItemQuantity(source, tool.id) > 0 || !toolRack.itemIds.includes(tool.id)
      || !safety || safety.location.kind !== 'container' || safety.location.containerId !== MAINTENANCE_TOOLS_RACK_ID
      || safety.condition < 10 || getReservedItemQuantity(source, safety.id) > 0 || !toolRack.itemIds.includes(safety.id)) return source;
  const activeCourierJob = Object.values(source.haulingJobs ?? {}).some(job => job.workerActorId === actor.id
    && ['to-source', 'to-destination', 'blocked'].includes(job.phase));
  const activeMaintenance = Object.values(source.limeIndustry?.maintenanceJobs ?? {}).some(job =>
    ['to-supplies', 'acquiring-kit', 'to-machine', 'repairing', 'returning-tools', 'blocked'].includes(job.phase));
  const machineHasRunningOrder = Object.values(source.workOrders ?? {}).some(order => order.workstationId === incident.workstationId && order.status === 'running');
  if (activeCourierJob || activeMaintenance || machineHasRunningOrder) return source;
  const benchAccess = repairInput.interactionPosition ?? repairInput.position;
  if (!benchAccess) return source;
  const path = routeTo(actor.position, benchAccess);
  if (!path || path.length < 2) return source;
  const jobId = `industrial-maintenance:${incident.id}`;
  const partReservationIds = partIds.map((_id, index) => `industrial-maintenance:${incident.id}:part:${index}`);
  const job: PhysicalIndustrialMaintenanceJob = {
    id: jobId, incidentId: incident.id, workstationId: incident.workstationId,
    residentId: BASSE_RIVE_COURIER_ACTOR_ID.slice('resident:'.length), actorId: actor.id,
    workerContainerId: bag.id, sparePartItemId: partIds[0], sparePartItemIds: partIds,
    toolItemId: tool.id, sparePartReservationId: partReservationIds[0], sparePartReservationIds: partReservationIds,
    toolReservationId: `industrial-maintenance:${incident.id}:tool`,
    safetyEquipmentItemId: safety.id, safetyReservationId: `industrial-maintenance:${incident.id}:safety`,
    procedureId: procedure.id, requiredSkill: procedure.requiredSkill, requiredSkillLevel: procedure.requiredSkillLevel,
    safetyTicksRemaining: procedure.safetyDelayTicks, safetyDelayTicks: procedure.safetyDelayTicks,
    repairDurationTicks: procedure.repairDurationTicks, toolWear: procedure.toolWear,
    phase: 'to-supplies', path, pathIndex: path.length > 1 ? 1 : path.length,
    speedMetresPerTick: MAINTENANCE_SPEED, repairTicksRemaining: procedure.repairDurationTicks,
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
  context: PhysicalWorldDomainContext): { state: PhysicalWorldState; sparePartItemIds: string[]; toolItemId: string; safetyEquipmentItemId?: string } | null {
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
  const partIds = maintenancePartIds(job);
  const reservationIds = maintenancePartReservationIds(job);
  const carriedParts: string[] = [];
  for (let index = 0; index < partIds.length; index += 1) {
    const part = carry(partIds[index], `industrial-maintenance-pickup-part:${job.id}:${index}`);
    if (!part) return null;
    const reserved = reserveMaintenanceItem(state, job, part.itemId, reservationIds[index], context);
    if (!reserved) return null;
    state = reserved;
    carriedParts.push(part.itemId);
  }
  const tool = carry(job.toolItemId, `industrial-maintenance-pickup-tool:${job.id}`);
  if (!tool) return null;
  const toolReserved = reserveMaintenanceItem(state, job, tool.itemId, job.toolReservationId, context);
  if (!toolReserved) return null;
  state = toolReserved;
  let safetyEquipmentItemId: string | undefined;
  if (job.safetyEquipmentItemId && job.safetyReservationId) {
    const safety = carry(job.safetyEquipmentItemId, `industrial-maintenance-pickup-safety:${job.id}`);
    if (!safety) return null;
    const safetyReserved = reserveMaintenanceItem(state, job, safety.itemId, job.safetyReservationId, context);
    if (!safetyReserved) return null;
    state = safetyReserved;
    safetyEquipmentItemId = safety.itemId;
  }
  return { state, sparePartItemIds: carriedParts, toolItemId: tool.itemId, ...(safetyEquipmentItemId ? { safetyEquipmentItemId } : {}) };
}

function stationAccess(source: PhysicalWorldState, workstationId: string): WorldVector3 | undefined {
  const workstation = source.workstations?.[workstationId];
  const input = workstation ? source.containers[workstation.inputContainerId] : undefined;
  return input?.interactionPosition ?? input?.position ?? workstation?.position;
}

function repairPath(source: PhysicalWorldState, job: PhysicalIndustrialMaintenanceJob, start: WorldVector3, end: WorldVector3,
  phase: PhysicalIndustrialMaintenanceJob['phase']): PhysicalIndustrialMaintenanceJob | null {
  const path = routeTo(start, end);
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
  let candidate = source;
  const partIds = maintenancePartIds(job);
  const reservationIds = maintenancePartReservationIds(job);
  if (partIds.length !== reservationIds.length) return source;
  for (let index = 0; index < partIds.length; index += 1) {
    const partReservation = candidate.reservations?.[reservationIds[index]];
    if (!partReservation) return source;
    const consumed = executePhysicalWorldDomainCommand(candidate, { type: 'consume-item',
      commandId: `industrial-maintenance-consume-part:${job.id}:${index}`, actorId: job.actorId,
      itemId: partIds[index], sourceContainerId: job.workerContainerId, quantity: 1,
      reason: `industrial-maintenance:${job.workstationId}`, reservationId: reservationIds[index],
      expectedWorldVersion: candidate.worldVersion,
    }, context);
    if (!consumed.ok) return source;
    candidate = consumed.state;
  }
  const tool = candidate.items[job.toolItemId];
  const safety = job.safetyEquipmentItemId ? candidate.items[job.safetyEquipmentItemId] : undefined;
  if (!tool || tool.location.kind !== 'container' || tool.location.containerId !== job.workerContainerId
      || (job.safetyEquipmentItemId && (!safety || safety.location.kind !== 'container' || safety.location.containerId !== job.workerContainerId))) return source;
  candidate = { ...candidate, worldVersion: candidate.worldVersion + 1, items: { ...candidate.items,
    [tool.id]: { ...tool, condition: Math.max(1, tool.condition - (job.toolWear ?? 5)), version: tool.version + 1 },
  } };
  // The rack sits behind the repair bench; return to its clear front access point,
  // which is close enough for the authoritative transfer command.
  const access = candidate.containers[REPAIR_BENCH_INPUT_ID]?.interactionPosition
    ?? candidate.containers[REPAIR_BENCH_INPUT_ID]?.position;
  const actor = candidate.actors[job.actorId];
  const path = actor && access ? repairPath(candidate, job, actor.position, access, 'returning-tools') : null;
  if (!path) {
    const blocked = { ...job, kitAcquired: true, phase: 'blocked' as const, path: [], pathIndex: 0,
      repairTicksRemaining: 0, safetyTicksRemaining: 0,
      blockedReason: 'Aucun chemin sûr pour rapporter les outils et le kit de consignation au râtelier.',
      updatedTick: candidate.worldTick, version: job.version + 1 };
    return writeMaintenanceJob(candidate, blocked);
  }
  return writeMaintenanceJob(candidate, { ...path, repairTicksRemaining: 0, safetyTicksRemaining: 0, kitAcquired: true });
}

function returnMaintenanceTool(source: PhysicalWorldState, job: PhysicalIndustrialMaintenanceJob,
  context: PhysicalWorldDomainContext): PhysicalWorldState {
  let candidate = source;
  const returnItem = (itemId: string, reservationId: string, commandId: string): boolean => {
    const item = candidate.items[itemId];
    if (!item) return false;
    if (item.location.kind === 'container' && item.location.containerId === MAINTENANCE_TOOLS_RACK_ID
        && !candidate.reservations?.[reservationId]) return true;
    const transfer = transferPhysicalItem(candidate, job.actorId, itemId, MAINTENANCE_TOOLS_RACK_ID, commandId, context, reservationId);
    if (!transfer) return false;
    candidate = transfer.state;
    return true;
  };
  if (!returnItem(job.toolItemId, job.toolReservationId, `industrial-maintenance-return-tool:${job.id}`)) return source;
  if (job.safetyEquipmentItemId && job.safetyReservationId
      && !returnItem(job.safetyEquipmentItemId, job.safetyReservationId, `industrial-maintenance-return-safety:${job.id}`)) return source;
  if (!areMaintenancePartsConsumed(candidate, job)) return source;
  const station = candidate.workstations?.[job.workstationId];
  const incident = candidate.limeIndustry?.equipmentIncidents?.[job.incidentId];
  if (!station || !incident || incident.status !== 'active') return source;
  const improvedCondition = Math.min(100, Math.max(REPAIR_CONDITION, station.condition + 72));
  candidate = { ...candidate, worldVersion: candidate.worldVersion + 1, workstations: { ...candidate.workstations,
    [station.id]: { ...station, condition: improvedCondition, operationalStatus: 'ready', lastMaintenanceTick: candidate.worldTick, version: station.version + 1 },
  } };
  candidate = resetPhysicalLimeMachineInstrumentationAfterMaintenance(candidate, station.id, improvedCondition);
  candidate = resumeWorkOrders(candidate, incident);
  const resolvedIncident = { ...incident, status: 'resolved' as const, resolvedTick: candidate.worldTick, version: incident.version + 1 };
  candidate = { ...candidate, worldVersion: candidate.worldVersion + 1, limeIndustry: { ...candidate.limeIndustry!,
    equipmentIncidents: { ...candidate.limeIndustry!.equipmentIncidents, [incident.id]: resolvedIncident },
  } };
  const completed = { ...job, phase: 'completed' as const, path: [], pathIndex: 0, kitAcquired: false,
    updatedTick: candidate.worldTick, version: job.version + 1, blockedReason: undefined };
  candidate = writeMaintenanceJob(candidate, completed);
  return appendIndustrialEvent(candidate, 'IndustrialMaintenanceCompleted', `industrial-maintenance-completed:${job.id}`,
    job.actorId, { workstationId: job.workstationId, incidentId: job.incidentId, maintenanceJobId: job.id,
      conditionAfter: candidate.workstations?.[job.workstationId]?.condition,
      entityIds: [job.id, job.incidentId, ...maintenancePartIds(job), job.toolItemId, ...(job.safetyEquipmentItemId ? [job.safetyEquipmentItemId] : [])] });
}

/** Starts a physical maintenance assignment only when procedure-specific spares, tool, safety kit and proficiency are available. */
export function startPhysicalIndustrialMaintenance(source: PhysicalWorldState): PhysicalWorldState {
  const incidents = Object.values(source.limeIndustry?.equipmentIncidents ?? {}).filter(incident => incident.status === 'active')
    .sort(sortMaintenanceIncidents);
  for (const incident of incidents) {
    const alreadyAssigned = Object.values(source.limeIndustry?.maintenanceJobs ?? {}).some(job =>
      job.incidentId === incident.id
      && ['to-supplies', 'acquiring-kit', 'to-machine', 'repairing', 'returning-tools', 'blocked'].includes(job.phase));
    if (alreadyAssigned) continue;
    // beginMaintenanceJob retains the global single-mechanic/one-lockout-kit guard.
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
      const returning = job.kitAcquired === true && areMaintenancePartsConsumed(state, job);
      const end = job.kitAcquired
        ? returning ? state.containers[REPAIR_BENCH_INPUT_ID]?.interactionPosition
            ?? state.containers[MAINTENANCE_TOOLS_RACK_ID]?.position!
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
          sparePartItemId: acquired.sparePartItemIds[0], sparePartItemIds: acquired.sparePartItemIds,
          toolItemId: acquired.toolItemId, safetyEquipmentItemId: acquired.safetyEquipmentItemId,
          kitAcquired: true, updatedTick: acquired.state.worldTick, version: job.version + 1 } } } };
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
          maintenanceJobs: { ...acquired.state.limeIndustry!.maintenanceJobs, [job.id]: { ...job,
            sparePartItemId: acquired.sparePartItemIds[0], sparePartItemIds: acquired.sparePartItemIds,
            toolItemId: acquired.toolItemId, safetyEquipmentItemId: acquired.safetyEquipmentItemId,
            kitAcquired: true, updatedTick: acquired.state.worldTick, version: job.version + 1 } } } };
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
        const repairing = { ...job, phase: 'repairing' as const,
          repairTicksRemaining: job.repairDurationTicks ?? REPAIR_TICKS, safetyTicksRemaining: job.safetyDelayTicks ?? 0,
          updatedTick: state.worldTick, version: job.version + 1 };
        state = writeMaintenanceJob(state, repairing);
        state = appendIndustrialEvent(state, 'IndustrialMaintenanceStarted', `industrial-maintenance-on-site:${job.id}`,
          job.actorId, { workstationId: job.workstationId, incidentId: job.incidentId, maintenanceJobId: job.id,
            entityIds: [job.id, job.incidentId, job.workstationId] });
      } else if (job.phase === 'returning-tools') {
        state = returnMaintenanceTool(state, job, context);
      }
    } else if (job.phase === 'repairing') {
      if ((job.safetyTicksRemaining ?? 0) > 0) {
        const next = { ...job, safetyTicksRemaining: Math.max(0, (job.safetyTicksRemaining ?? 0) - 1),
          updatedTick: state.worldTick, version: job.version + 1 };
        state = writeMaintenanceJob(state, next);
        continue;
      }
      const remaining = Math.max(0, job.repairTicksRemaining - 1);
      const next = { ...job, repairTicksRemaining: remaining, updatedTick: state.worldTick, version: job.version + 1 };
      state = writeMaintenanceJob(state, next);
      if (remaining === 0) state = completeRepairWork(state, next, context);
    }
  }
  return state;
}
