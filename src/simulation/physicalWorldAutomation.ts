import { advancePhysicalWorldTick, getReservedItemQuantity, matchesPhysicalRecipeInput, type PhysicalWorldState } from './physicalWorldCore';
import { executePhysicalWorldDomainCommand, type PhysicalWorldDomainContext } from './physicalWorldCommands';
import { advancePhysicalHaulingJobs } from './physicalWorldHauling';
import { dispatchPhysicalHaulingRequests } from './physicalHaulingScheduler';
import { buildPhysicalWorkstationSupplyPlan } from './physicalWorkstationSupply';
import { buildPhysicalHempConstructionDeliveryPlan } from './physicalHempConstruction';
import { advancePhysicalHempConstructionWorkers } from './physicalHempConstructionWorkers';
import { advancePhysicalAgriculture } from './physicalAgriculture';
import { advancePhysicalOrganicCompostBatches, registerPhysicalCompostBatchesFromEvents } from './physicalOrganicCompost';
import { advancePhysicalOrganicCompostWorkers } from './physicalOrganicCompostWorkers';
import { advancePhysicalLimeFuelTreatments, advancePhysicalLimeWaterWorkers, advancePhysicalLimestoneQuarryWorkers, buildPhysicalLimeBinderDeliveryPlan, buildPhysicalLimeFuelQuarantinePlan, buildPhysicalLimeFuelTreatmentPlan, registerPhysicalLimeFuelTreatmentAssignments, syncPhysicalLimeFuelQuarantineRecords } from './physicalLimeIndustry';
import { advancePhysicalIndustrialEquipment, advancePhysicalIndustrialMaintenance, buildIndustrialMaintenanceSupplyPlan, startPhysicalIndustrialMaintenance } from './physicalIndustrialMaintenance';
import { advancePhysicalLimeInstrumentation, recordPhysicalLimeWorkOrderCompletion } from './physicalLimeInstrumentation';
import { advancePhysicalLimeKilnThermalProcess } from './physicalLimeKilnThermalProcess';
import { advancePhysicalHouseholdFood, buildPhysicalHouseholdFoodPlan } from './physicalHouseholdFood';
import { advancePhysicalHouseholdGoods, buildPhysicalHouseholdGoodsPlan } from './physicalHouseholdGoods';

export interface PhysicalAutomationFailure {
  jobId: string;
  code: string;
  message: string;
}

export interface PhysicalAutomationTickResult {
  state: PhysicalWorldState;
  advanced: boolean;
  completedJobIds: readonly string[];
  completedHaulJobIds: readonly string[];
  movedHaulJobIds: readonly string[];
  pickedUpItemIds: readonly string[];
  failures: readonly PhysicalAutomationFailure[];
  assignedHaulJobIds: readonly string[];
  /** Supply requests waiting for a free resident courier; recalculated on the next tick. */
  deferredHaulRequestIds: readonly string[];
  startedWorkOrderIds: readonly string[];
  supplyShortages: readonly { workstationId: string; recipeId: string; definitionId: string; missingQuantity: number; availablePhysicalQuantity: number }[];
  householdFoodShortages: readonly { householdId: string; missingMeals: number; availableMeals: number }[];
  householdGoodsShortages: ReturnType<typeof buildPhysicalHouseholdGoodsPlan>['shortages'];
  deliveredHouseholdGoodsItemIds: readonly string[];
  consumedFoodItemIds: readonly string[];
  spoiledFoodItemIds: readonly string[];
  missedMealResidentIds: readonly string[];
  assignedCompostWorkerJobIds: readonly string[];
  completedCompostWorkerJobIds: readonly string[];
  blockedCompostWorkerJobIds: readonly string[];
  assignedConstructionWorkerJobIds: readonly string[];
  completedConstructionWorkerJobIds: readonly string[];
  blockedConstructionWorkerJobIds: readonly string[];
  assignedLimeQuarryWorkerJobIds: readonly string[];
  completedLimeQuarryWorkerJobIds: readonly string[];
  blockedLimeQuarryWorkerJobIds: readonly string[];
  assignedLimeWaterWorkerJobIds: readonly string[];
  completedLimeWaterWorkerJobIds: readonly string[];
  blockedLimeWaterWorkerJobIds: readonly string[];
}

export interface PhysicalAutomationOptions {
  /** Used for policies gated by quest progression. Policies without a quest gate remain eligible. */
  activeQuestIds?: readonly string[];
  /** Current in-game hour, used by the resident meal schedule; render frames never drive it. */
  worldHourOfDay?: number;
  /** Residents already on shift, commuting, assigned to work or children who cannot be assigned household shopping trips. */
  unavailableResidentIds?: readonly string[];
}

function hasAvailableRecipeInputs(state: PhysicalWorldState, workstationId: string, recipeId: string): boolean {
  const workstation = state.workstations?.[workstationId];
  const recipe = state.recipes?.[recipeId];
  const input = workstation ? state.containers[workstation.inputContainerId] : undefined;
  if (!workstation || !recipe || !input) return false;
  for (const requirement of recipe.inputs) {
    const available = input.itemIds.reduce((sum, itemId) => {
      const item = state.items[itemId];
      if (item?.definitionId !== requirement.definitionId || !matchesPhysicalRecipeInput(item, requirement)) return sum;
      return sum + Math.max(0, item.quantity - getReservedItemQuantity(state, item.id));
    }, 0);
    if (available < requirement.quantity) return false;
  }
  if (recipe.requiredToolTags?.length) {
    const toolContainer = state.containers[workstation.toolContainerId ?? workstation.inputContainerId];
    if (!toolContainer) return false;
    for (const tag of recipe.requiredToolTags) {
      const found = toolContainer.itemIds.some(itemId => {
        const item = state.items[itemId];
        const definition = item ? state.definitions[item.definitionId] : undefined;
        return !!item && !!definition && item.quantity === 1 && item.condition > (recipe.toolWearPerBatch ?? 0)
          && getReservedItemQuantity(state, item.id) === 0 && definition.tags.includes(tag);
      });
      if (!found) return false;
    }
  }
  return true;
}

function startAutomaticWorkOrders(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
  activeQuestIds?: readonly string[],
): { state: PhysicalWorldState; startedJobIds: string[]; failures: PhysicalAutomationFailure[] } {
  let state = source;
  const startedJobIds: string[] = [];
  const failures: PhysicalAutomationFailure[] = [];
  const activeQuests = activeQuestIds ? new Set(activeQuestIds) : undefined;
  const workstations = Object.values(state.workstations ?? {}).sort((a, b) => a.id.localeCompare(b.id));
  for (const workstation of workstations) {
    const policy = workstation.autoSupply;
    if (!policy?.enabled || !policy.autoStart || (policy.activationQuestId && activeQuests && !activeQuests.has(policy.activationQuestId))) continue;
    const maintenanceDue = Object.values(state.limeIndustry?.equipmentIncidents ?? {})
      .some(incident => incident.workstationId === workstation.id && incident.status === 'active');
    if (!workstation.active || workstation.condition <= 0 || workstation.operationalStatus === 'failed' || workstation.operationalStatus === 'maintenance'
        || maintenanceDue
        || Object.values(state.workOrders ?? {}).some(job => job.workstationId === workstation.id && ['running', 'paused'].includes(job.status))) continue;
    const actorId = `automation:${workstation.id}`;
    if (!state.actors[actorId]) continue;
    const recipeIds = policy.recipeIds?.length ? policy.recipeIds : [policy.recipeId];
    const recipe = recipeIds.map(recipeId => state.recipes?.[recipeId])
      .find(candidate => !!candidate && hasAvailableRecipeInputs(state, workstation.id, candidate.id));
    if (!recipe) continue;
    const jobId = `auto-work-order:${workstation.id}:${recipe.id}:${state.worldTick}`;
    const result = executePhysicalWorldDomainCommand(state, {
      type: 'start-work-order',
      commandId: `auto-start:${jobId}`,
      actorId,
      workstationId: workstation.id,
      recipeId: recipe.id,
      jobId,
      batchCount: 1,
      expectedWorldVersion: state.worldVersion,
    }, context);
    if (!result.ok) {
      failures.push({ jobId, code: result.error.code, message: result.error.message });
      continue;
    }
    state = result.state;
    startedJobIds.push(jobId);
  }
  return { state, startedJobIds, failures };
}

/**
 * Advances one logical world tick and lets registered workstation automation
 * commit every due work order. Job ordering is stable so replays produce the
 * same command sequence and item IDs. A failed commit remains reserved/running
 * and is retried on the next tick; it is never silently converted into output.
 */
export function advancePhysicalWorldWithAutomation(
  source: PhysicalWorldState,
  context: PhysicalWorldDomainContext,
  options: PhysicalAutomationOptions = {},
): PhysicalAutomationTickResult {
  let state = advancePhysicalWorldTick(source, 1);
  state = advancePhysicalLimeInstrumentation(state);
  state = advancePhysicalLimeKilnThermalProcess(state);
  state = advancePhysicalIndustrialEquipment(state);
  if (state === source) {
    return { state: source, advanced: false, completedJobIds: [], completedHaulJobIds: [], movedHaulJobIds: [], pickedUpItemIds: [], failures: [], assignedHaulJobIds: [], deferredHaulRequestIds: [], startedWorkOrderIds: [], supplyShortages: [], householdFoodShortages: [], householdGoodsShortages: [], deliveredHouseholdGoodsItemIds: [], consumedFoodItemIds: [], spoiledFoodItemIds: [], missedMealResidentIds: [], assignedCompostWorkerJobIds: [], completedCompostWorkerJobIds: [], blockedCompostWorkerJobIds: [], assignedConstructionWorkerJobIds: [], completedConstructionWorkerJobIds: [], blockedConstructionWorkerJobIds: [], assignedLimeQuarryWorkerJobIds: [], completedLimeQuarryWorkerJobIds: [], blockedLimeQuarryWorkerJobIds: [], assignedLimeWaterWorkerJobIds: [], completedLimeWaterWorkerJobIds: [], blockedLimeWaterWorkerJobIds: [] };
  }

  state = advancePhysicalAgriculture(state);
  state = advancePhysicalOrganicCompostBatches(state);

  const activeCompostWorkers = Object.values(state.organicCompost?.workerJobs ?? {})
    .filter(job => ['to-equipment', 'to-well', 'to-compost', 'return-equipment'].includes(job.phase))
    .map(job => job.residentId);
  const activeLimeWaterWorkers = Object.values(state.limeIndustry?.waterWorkerJobs ?? {})
    .filter(job => ['to-tools', 'to-well', 'to-reservoir', 'return-tools', 'blocked'].includes(job.phase))
    .map(job => job.residentId);
  const activeIndustrialMaintenanceWorkers = Object.values(state.limeIndustry?.maintenanceJobs ?? {})
    .filter(job => ['to-supplies', 'acquiring-kit', 'to-machine', 'repairing', 'returning-tools', 'blocked'].includes(job.phase))
    .map(job => job.residentId);
  const initiallyUnavailableResidentIds = [...new Set([...(options.unavailableResidentIds ?? []), ...activeCompostWorkers, ...activeLimeWaterWorkers, ...activeIndustrialMaintenanceWorkers])];
  const limeWorkers = advancePhysicalLimestoneQuarryWorkers(state, context, initiallyUnavailableResidentIds);
  state = limeWorkers.state;
  const limeUnavailableResidentIds = [...new Set([...initiallyUnavailableResidentIds, ...limeWorkers.activeResidentIds])];
  const constructionWorkers = advancePhysicalHempConstructionWorkers(state, context, limeUnavailableResidentIds);
  state = constructionWorkers.state;
  // Keep a resident reserved for this whole logical tick even if their placement
  // completed during the tick; other schedulers may use them on the next tick.
  let unavailableResidentIds = [...new Set([...limeUnavailableResidentIds, ...constructionWorkers.activeResidentIds, ...activeIndustrialMaintenanceWorkers])];
  const completedJobIds: string[] = [];
  const failures: PhysicalAutomationFailure[] = [];
  const hauling = advancePhysicalHaulingJobs(state, context);
  state = syncPhysicalLimeFuelQuarantineRecords(hauling.state);
  state = advancePhysicalLimeFuelTreatments(state);
  state = advancePhysicalIndustrialMaintenance(state, context);
  for (const failure of hauling.failures) failures.push({ jobId: failure.jobId, code: failure.code, message: failure.message });

  const supplyPlan = buildPhysicalWorkstationSupplyPlan(state, options.activeQuestIds ? new Set(options.activeQuestIds) : undefined);
  const householdFoodPlan = buildPhysicalHouseholdFoodPlan(state);
  const assignedHaulJobIds: string[] = [];
  const deferredHaulRequestIds: string[] = [];
  const byDispatcher = new Map<string, typeof supplyPlan.requests[number][]>();
  const allHaulRequests = [...supplyPlan.requests, ...householdFoodPlan.requests, ...buildPhysicalHempConstructionDeliveryPlan(state),
    ...buildPhysicalLimeBinderDeliveryPlan(state), ...buildPhysicalLimeFuelQuarantinePlan(state), ...buildPhysicalLimeFuelTreatmentPlan(state),
    ...buildIndustrialMaintenanceSupplyPlan(state)];
  for (const request of allHaulRequests) {
    const dispatcherId = request.dispatcherActorId;
    if (!dispatcherId) continue;
    const group = byDispatcher.get(dispatcherId) ?? [];
    group.push(request);
    byDispatcher.set(dispatcherId, group);
  }
  for (const [dispatcherId, requests] of [...byDispatcher.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const dispatched = dispatchPhysicalHaulingRequests(state, dispatcherId, requests, context, Number.MAX_SAFE_INTEGER, unavailableResidentIds);
    state = dispatched.state;
    state = registerPhysicalLimeFuelTreatmentAssignments(state, requests, dispatched.assigned);
    if (dispatched.assigned.length > 0) {
      const destinationByRequestId = new Map(requests.map(request => [request.id, request.destinationContainerId]));
      const assignedDestinationIds = new Set(dispatched.assigned
        .map(assignment => destinationByRequestId.get(assignment.requestId)).filter((id): id is string => !!id));
      const nextWorkstations = { ...(state.workstations ?? {}) };
      let rotated = false;
      for (const [workstationId, workstation] of Object.entries(nextWorkstations)) {
        if (!assignedDestinationIds.has(workstation.inputContainerId)) continue;
        nextWorkstations[workstationId] = { ...workstation, lastSupplyRequestedTick: state.worldTick, version: workstation.version + 1 };
        rotated = true;
      }
      if (rotated) state = { ...state, worldVersion: state.worldVersion + 1, workstations: nextWorkstations };
    }
    for (const assignment of dispatched.assigned) assignedHaulJobIds.push(assignment.jobId);
    for (const failure of dispatched.failures) {
      if (failure.code === 'NO_WORKER') deferredHaulRequestIds.push(failure.requestId);
      else failures.push({ jobId: failure.requestId, code: failure.code, message: failure.message });
    }
  }

  state = syncPhysicalLimeFuelQuarantineRecords(state);
  state = advancePhysicalLimeFuelTreatments(state);
  state = startPhysicalIndustrialMaintenance(state);
  state = advancePhysicalIndustrialMaintenance(state, context);
  unavailableResidentIds = [...new Set([...unavailableResidentIds, ...Object.values(state.limeIndustry?.maintenanceJobs ?? {})
    .filter(job => ['to-supplies', 'acquiring-kit', 'to-machine', 'repairing', 'returning-tools', 'blocked'].includes(job.phase))
    .map(job => job.residentId)])];

  const autoStarted = startAutomaticWorkOrders(state, context, options.activeQuestIds);
  state = autoStarted.state;
  failures.push(...autoStarted.failures);

  const dueJobs = Object.values(state.workOrders ?? {})
    .filter(job => job.status === 'running' && job.dueTick <= state.worldTick)
    .sort((a, b) => a.dueTick - b.dueTick || a.id.localeCompare(b.id));

  for (const job of dueJobs) {
    const machineActorId = `automation:${job.workstationId}`;
    if (!state.actors[machineActorId]) {
      failures.push({ jobId: job.id, code: 'AUTOMATION_ACTOR_MISSING', message: `Aucun acteur d’automatisation enregistré pour ${job.workstationId}.` });
      continue;
    }
    const commandId = `automation:complete:${job.id}:${state.worldTick}:${state.worldVersion}`;
    const result = executePhysicalWorldDomainCommand(state, {
      type: 'complete-recipe',
      commandId,
      actorId: machineActorId,
      workstationId: job.workstationId,
      recipeId: job.recipeId,
      jobId: job.id,
      batchCount: job.batchCount,
      expectedWorldVersion: state.worldVersion,
    }, context);
    if (!result.ok) {
      failures.push({ jobId: job.id, code: result.error.code, message: result.error.message });
      continue;
    }
    const eventStart = state.events.length;
    state = result.state;
    const completionEvents = state.events.slice(eventStart);
    const recipeCompletedEvent = completionEvents.find(event => event.type === 'RecipeCompleted' && event.jobId === job.id);
    state = recordPhysicalLimeWorkOrderCompletion(state, job, recipeCompletedEvent);
    state = registerPhysicalCompostBatchesFromEvents(state, completionEvents);
    completedJobIds.push(job.id);
  }
  state = advancePhysicalLimeFuelTreatments(state);

  const foodTick = advancePhysicalHouseholdFood(state, context, options.worldHourOfDay, unavailableResidentIds);
  state = foodTick.state;
  const goodsTick = advancePhysicalHouseholdGoods(state, context, unavailableResidentIds);
  state = goodsTick.state;
  const compostWorkers = advancePhysicalOrganicCompostWorkers(state, context, unavailableResidentIds);
  state = compostWorkers.state;
  const limeWaterUnavailable = [...new Set([...unavailableResidentIds, ...Object.values(state.organicCompost?.workerJobs ?? {})
    .filter(job => ['to-equipment', 'to-well', 'to-compost', 'return-equipment', 'blocked'].includes(job.phase))
    .map(job => job.residentId)])];
  const limeWaterWorkers = advancePhysicalLimeWaterWorkers(state, context, limeWaterUnavailable);
  state = limeWaterWorkers.state;

  return {
    state, advanced: true, completedJobIds, completedHaulJobIds: hauling.deliveredJobIds,
    movedHaulJobIds: hauling.movedJobIds, pickedUpItemIds: hauling.pickedUpItemIds, failures,
    assignedHaulJobIds, deferredHaulRequestIds, startedWorkOrderIds: autoStarted.startedJobIds,
    supplyShortages: supplyPlan.shortages, householdFoodShortages: householdFoodPlan.shortages,
    householdGoodsShortages: goodsTick.shortages, deliveredHouseholdGoodsItemIds: goodsTick.deliveredItemIds,
    consumedFoodItemIds: foodTick.consumedItemIds, spoiledFoodItemIds: foodTick.spoiledItemIds,
    missedMealResidentIds: foodTick.missedMealResidentIds,
    assignedCompostWorkerJobIds: compostWorkers.assignedJobIds,
    completedCompostWorkerJobIds: compostWorkers.completedJobIds,
    blockedCompostWorkerJobIds: compostWorkers.blockedJobIds,
    assignedConstructionWorkerJobIds: constructionWorkers.assignedJobIds,
    completedConstructionWorkerJobIds: constructionWorkers.completedJobIds,
    blockedConstructionWorkerJobIds: constructionWorkers.blockedJobIds,
    assignedLimeQuarryWorkerJobIds: limeWorkers.assignedJobIds,
    completedLimeQuarryWorkerJobIds: limeWorkers.completedJobIds,
    blockedLimeQuarryWorkerJobIds: limeWorkers.blockedJobIds,
    assignedLimeWaterWorkerJobIds: limeWaterWorkers.assignedJobIds,
    completedLimeWaterWorkerJobIds: limeWaterWorkers.completedJobIds,
    blockedLimeWaterWorkerJobIds: limeWaterWorkers.blockedJobIds,
  };
}
