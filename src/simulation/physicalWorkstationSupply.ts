/**
 * Turns workstation recipe deficits into requests for real, physically located items.
 * This module plans demand only; it never moves stock or creates inventory.
 */
import { getReservedItemQuantity, type PhysicalWorldState } from './physicalWorldCore';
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
  const workstations = Object.values(state.workstations ?? {}).sort((a, b) => a.id.localeCompare(b.id));

  for (const workstation of workstations) {
    const policy = workstation.autoSupply;
    if (!policy?.enabled || (policy.activationQuestId && activeQuestIds && !activeQuestIds.has(policy.activationQuestId))
        || !workstation.active || workstation.condition <= 0) continue;
    const recipe = state.recipes?.[policy.recipeId];
    const input = state.containers[workstation.inputContainerId];
    if (!recipe || !input?.position || !workstation.position) continue;
    const sourceKinds = new Set(policy.sourceContainerKinds ?? [...DEFAULT_SOURCE_KINDS]);
    const allowedDefinitions = policy.inputDefinitionIds ? new Set(policy.inputDefinitionIds) : null;

    for (const requirement of [...recipe.inputs].sort((a, b) => a.definitionId.localeCompare(b.definitionId))) {
      if (allowedDefinitions && !allowedDefinitions.has(requirement.definitionId)) continue;
      const definition = state.definitions[requirement.definitionId];
      if (!definition) continue;
      const targetQuantity = requirement.quantity * policy.targetBatches;
      if (!Number.isSafeInteger(targetQuantity) || targetQuantity < 1) continue;

      const buffered = input.itemIds.reduce((sum, itemId) => {
        const item = state.items[itemId];
        return item?.definitionId === requirement.definitionId && item.location.kind === 'container'
          && item.location.containerId === input.id ? sum + item.quantity : sum;
      }, 0);
      const inbound = Object.values(state.haulingJobs ?? {}).reduce((sum, job) => {
        if (job.destinationContainerId !== input.id || !ACTIVE_HAUL_PHASES.has(job.phase)) return sum;
        return state.items[job.itemId]?.definitionId === requirement.definitionId ? sum + job.quantity : sum;
      }, 0);
      let missing = Math.max(0, targetQuantity - buffered - inbound);
      if (missing <= 0) continue;

      const candidates = Object.values(state.items).flatMap(item => {
        if (item.definitionId !== requirement.definitionId || getReservedItemQuantity(state, item.id) > 0) return [];
        if (item.location.kind === 'world') {
          return [{ item, sourceContainerId: undefined as string | undefined, position: item.interactionPosition ?? item.location.position }];
        }
        if (item.location.kind !== 'container') return [];
        const source = state.containers[item.location.containerId];
        if (!source || source.id === input.id || !source.position || !sourceKinds.has(source.kind)
            || !source.itemIds.includes(item.id)) return [];
        return [{ item, sourceContainerId: source.id, position: source.interactionPosition ?? source.position }];
      }).sort((a, b) => {
        const distanceA = Math.hypot(a.position.x - input.position!.x, a.position.z - input.position!.z);
        const distanceB = Math.hypot(b.position.x - input.position!.x, b.position.z - input.position!.z);
        return distanceA - distanceB || a.item.id.localeCompare(b.item.id);
      });

      let availablePhysicalQuantity = 0;
      for (const candidate of candidates) {
        if (missing <= 0) break;
        const quantity = Math.min(missing, candidate.item.quantity, definition.maxStack);
        if (quantity < 1) continue;
        availablePhysicalQuantity += candidate.item.quantity;
        const requestId = `supply:${workstation.id}:${requirement.definitionId}:${candidate.item.id}:${state.worldTick}`;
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
