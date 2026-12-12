/**
 * Turns workstation recipe deficits into requests for real, physically located items.
 * This module plans demand only; it never moves stock or creates inventory.
 */
import { getReservedItemQuantity, matchesPhysicalRecipeInput, type PhysicalWorldState } from './physicalWorldCore';
import type { PhysicalHaulRequest } from './physicalHaulingScheduler';

const DEFAULT_SOURCE_KINDS = new Set(['chest', 'shelf', 'generic', 'cargo']);
const ACTIVE_HAUL_PHASES = new Set(['to-source', 'to-destination', 'blocked']);

export interface PhysicalSupplyPlan {
  requests: readonly PhysicalHaulRequest[];
  shortages: readonly {
    workstationId: string;
    recipeId: string;
    definitionId: string;
    missingQuantity: number;
    availablePhysicalQuantity: number;
  }[];
}

/**
 * Produces deterministic source-specific requests for configured workstations.
 * Buffer stock and in-flight cargo count toward the target, preventing duplicate
 * deliveries while a worker is still walking to a storage chest.
 */
export function buildPhysicalWorkstationSupplyPlan(
  state: PhysicalWorldState,
  activeQuestIds?: ReadonlySet<string>,
): PhysicalSupplyPlan {
  const requests: PhysicalHaulRequest[] = [];
  const shortages: PhysicalSupplyPlan['shortages'][number][] = [];
  const workstations = Object.values(state.workstations ?? {}).sort((a, b) =>
    (b.autoSupply?.priority ?? 0) - (a.autoSupply?.priority ?? 0)
      || (a.lastSupplyRequestedTick ?? -1) - (b.lastSupplyRequestedTick ?? -1)
      || a.id.localeCompare(b.id));
  // One ItemEntity can own only one active source reservation at a time.
  // Avoid producing competing requests for the same stack during one planning pass.
  const plannedSourceItemIds = new Set<string>();
  const activeHaulItemIds = new Set(Object.values(state.haulingJobs ?? {})
    .filter(job => ACTIVE_HAUL_PHASES.has(job.phase)).map(job => job.itemId));

  for (const workstation of workstations) {
    const policy = workstation.autoSupply;
    if (!policy?.enabled || (policy.activationQuestId && activeQuestIds && !activeQuestIds.has(policy.activationQuestId))
        || !workstation.active || workstation.condition <= 0 || workstation.operationalStatus === 'failed' || workstation.operationalStatus === 'maintenance') continue;
    const recipeIds = policy.recipeIds?.length ? policy.recipeIds : [policy.recipeId];
    const recipes = recipeIds.map(recipeId => state.recipes?.[recipeId]).filter((recipe): recipe is NonNullable<typeof recipe> => !!recipe);
    const input = state.containers[workstation.inputContainerId];
    if (recipes.length === 0 || !input?.position || !workstation.position) continue;
    const sourceKinds = new Set(policy.sourceContainerKinds ?? [...DEFAULT_SOURCE_KINDS]);
    const allowedDefinitions = policy.inputDefinitionIds ? new Set(policy.inputDefinitionIds) : null;

    for (const recipe of recipes) for (const requirement of [...recipe.inputs].sort((a, b) => a.definitionId.localeCompare(b.definitionId))) {
      const sourceContainerIds = policy.sourceContainerIdsByDefinitionId?.[requirement.definitionId]
        ? new Set(policy.sourceContainerIdsByDefinitionId[requirement.definitionId]) : null;
      if (allowedDefinitions && !allowedDefinitions.has(requirement.definitionId)) continue;
      const definition = state.definitions[requirement.definitionId];
      if (!definition) continue;
      const targetQuantity = requirement.quantity * policy.targetBatches;
      if (!Number.isSafeInteger(targetQuantity) || targetQuantity < 1) continue;

      const buffered = input.itemIds.reduce((sum, itemId) => {
        const item = state.items[itemId];
        return item?.definitionId === requirement.definitionId && matchesPhysicalRecipeInput(item, requirement)
          && item.location.kind === 'container' && item.location.containerId === input.id ? sum + item.quantity : sum;
      }, 0);
      const inbound = Object.values(state.haulingJobs ?? {}).reduce((sum, job) => {
        if (job.destinationContainerId !== input.id || !ACTIVE_HAUL_PHASES.has(job.phase)) return sum;
        const item = state.items[job.itemId];
        return item?.definitionId === requirement.definitionId && matchesPhysicalRecipeInput(item, requirement) ? sum + job.quantity : sum;
      }, 0);
      let missing = Math.max(0, targetQuantity - buffered - inbound);
      if (missing <= 0) continue;

      const candidates = Object.values(state.items).flatMap(item => {
        if (item.definitionId !== requirement.definitionId || !matchesPhysicalRecipeInput(item, requirement)
            || getReservedItemQuantity(state, item.id) > 0 || activeHaulItemIds.has(item.id) || plannedSourceItemIds.has(item.id)) return [];
        if (item.location.kind === 'world') {
          if (sourceContainerIds) return [];
          return [{ item, sourceContainerId: undefined as string | undefined, position: item.interactionPosition ?? item.location.position }];
        }
        if (item.location.kind !== 'container') return [];
        const source = state.containers[item.location.containerId];
        if (!source || source.id === input.id || !source.position || !sourceKinds.has(source.kind)
            || (sourceContainerIds !== null && !sourceContainerIds.has(source.id))
            || !source.itemIds.includes(item.id)) return [];
        return [{ item, sourceContainerId: source.id, position: source.interactionPosition ?? source.position }];
      }).sort((a, b) => {
        const distanceA = Math.hypot(a.position.x - input.position!.x, a.position.z - input.position!.z);
        const distanceB = Math.hypot(b.position.x - input.position!.x, b.position.z - input.position!.z);
        return distanceA - distanceB || a.item.id.localeCompare(b.item.id);
      });

      const reserveFloor = Math.max(0, Math.floor(policy.sourceReserveByDefinitionId?.[requirement.definitionId] ?? 0));
      let totalSourceQuantity = candidates.reduce((sum, candidate) => sum + candidate.item.quantity, 0);
      let consumableSourceQuantity = Math.max(0, totalSourceQuantity - reserveFloor);
      let availablePhysicalQuantity = totalSourceQuantity;
      for (const candidate of candidates) {
        if (missing <= 0 || consumableSourceQuantity <= 0) break;
        const quantity = Math.min(missing, candidate.item.quantity, definition.maxStack, consumableSourceQuantity);
        if (quantity < 1) continue;
        const requestId = `supply:${workstation.id}:${requirement.definitionId}:${candidate.item.id}:${state.worldTick}`;
        plannedSourceItemIds.add(candidate.item.id);
        requests.push({
          id: requestId,
          jobId: `haul:${requestId}`,
          reservationId: `reservation:${requestId}`,
          itemId: candidate.item.id,
          quantity,
          ...(candidate.sourceContainerId ? { sourceContainerId: candidate.sourceContainerId } : {}),
          destinationContainerId: input.id,
          sourceApproach: [candidate.position.x, candidate.position.z],
          destinationApproach: [(input.interactionPosition ?? input.position).x, (input.interactionPosition ?? input.position).z],
          priority: policy.priority,
          createdTick: state.worldTick,
          speedMetresPerTick: 3.4,
          dispatcherActorId: policy.dispatcherActorId,
        });
        missing -= quantity;
        consumableSourceQuantity -= quantity;
      }
      if (missing > 0) shortages.push({
        workstationId: workstation.id,
        recipeId: recipe.id,
        definitionId: requirement.definitionId,
        missingQuantity: missing,
        availablePhysicalQuantity,
      });
    }
  }

  return { requests, shortages };
}
