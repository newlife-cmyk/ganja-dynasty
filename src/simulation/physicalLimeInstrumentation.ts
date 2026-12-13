/** Deterministic industrial process telemetry persisted with the authoritative physical world. */
import type {
  PhysicalLimeMachineInstrumentation,
  PhysicalWorldEvent,
  PhysicalWorldState,
  PhysicalWorkOrder,
} from './physicalWorldCore';
import { PHYSICAL_COMPOST_WATER_ITEM_ID } from './physicalOrganicCompost';
import {
  PHYSICAL_LIME_GRINDER_ID,
  PHYSICAL_LIME_KILN_ID,
  PHYSICAL_LIME_SLACKER_ID,
  PHYSICAL_QUICKLIME_ID,
} from './physicalLimeIndustry';

const GRINDER_BEARING_WEAR_PER_OPERATING_TICK = 0.7;
const GRINDER_BELT_TENSION_LOSS_PER_OPERATING_TICK = 0.35;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round(value: number, digits = 3): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function estimateGrinderMechanics(bearingConditionPercent: number, beltTensionPercent: number) {
  const bearingWear = 100 - bearingConditionPercent;
  const beltSlack = 100 - beltTensionPercent;
  return {
    bearingConditionPercent: round(bearingConditionPercent),
    beltTensionPercent: round(beltTensionPercent),
    // A transparent gameplay wear model, not a physical accelerometer measurement.
    vibrationRmsMmPerSecond: round(1.2 + bearingWear * 0.045),
    // A transparent gameplay wear model, not a direct laser-alignment measurement.
    alignmentOffsetMm: round(0.15 + beltSlack * 0.01),
  };
}

function activeElapsedTicks(state: PhysicalWorldState, order: PhysicalWorkOrder): number {
  const recipeDuration = (state.recipes?.[order.recipeId]?.durationTicks ?? 0) * order.batchCount;
  if (order.status === 'running') {
    return clamp(state.worldTick - order.startedTick - (order.pausedTicks ?? 0), 0, recipeDuration);
  }
  const remaining = order.remainingTicks ?? Math.max(0, order.dueTick - (order.pausedAtTick ?? state.worldTick));
  return clamp(recipeDuration - remaining, 0, recipeDuration);
}

/**
 * Advances process telemetry exactly once per logical tick. It observes running
 * work orders only; it never reserves, moves, consumes or produces an ItemEntity.
 */
export function advancePhysicalLimeInstrumentation(source: PhysicalWorldState): PhysicalWorldState {
  const industry = source.limeIndustry;
  if (!industry || industry.instrumentation?.lastProcessedTick === source.worldTick) return source;

  const previous = industry.instrumentation;
  const machines: Record<string, PhysicalLimeMachineInstrumentation> = { ...(previous?.machines ?? {}) };
  const workstationIds = [PHYSICAL_LIME_KILN_ID, PHYSICAL_LIME_SLACKER_ID, PHYSICAL_LIME_GRINDER_ID];

  for (const workstationId of workstationIds) {
    const workstation = source.workstations?.[workstationId];
    if (!workstation) continue;
    const orders = Object.values(source.workOrders ?? {})
      .filter(order => order.workstationId === workstationId && (order.status === 'running' || order.status === 'paused'))
      .sort((a, b) => a.startedTick - b.startedTick || a.id.localeCompare(b.id));
    const order = orders[0];
    const prior = machines[workstationId];
    const running = order?.status === 'running';
    const record: PhysicalLimeMachineInstrumentation = {
      totalOperatingTicks: (prior?.totalOperatingTicks ?? 0) + (running ? 1 : 0),
      currentCycleElapsedTicks: order ? activeElapsedTicks(source, order) : 0,
      ...(order ? { currentWorkOrderId: order.id } : {}),
      ...(prior?.lastCompletedCycle ? { lastCompletedCycle: prior.lastCompletedCycle } : {}),
      ...(prior?.kiln ? { kiln: prior.kiln } : {}),
      ...(prior?.slaker ? { slaker: prior.slaker } : {}),
      ...(prior?.grinder ? { grinder: prior.grinder } : {}),
    };

    if (workstationId === PHYSICAL_LIME_GRINDER_ID) {
      const initialBearing = prior?.grinder?.bearingConditionPercent ?? clamp(workstation.condition, 0, 100);
      const initialBelt = prior?.grinder?.beltTensionPercent ?? clamp(workstation.condition, 0, 100);
      const bearing = running ? Math.max(0, initialBearing - GRINDER_BEARING_WEAR_PER_OPERATING_TICK) : initialBearing;
      const belt = running ? Math.max(0, initialBelt - GRINDER_BELT_TENSION_LOSS_PER_OPERATING_TICK) : initialBelt;
      record.grinder = estimateGrinderMechanics(bearing, belt);
    }

    machines[workstationId] = record;
  }

  return {
    ...source,
    worldVersion: source.worldVersion + 1,
    limeIndustry: {
      ...industry,
      instrumentation: {
        trackingStartedTick: previous?.trackingStartedTick ?? source.worldTick,
        lastProcessedTick: source.worldTick,
        machines,
      },
    },
  };
}

/** Records data from the same successful RecipeCompleted transaction and its real consumed/output ItemEntities. */
export function recordPhysicalLimeWorkOrderCompletion(
  source: PhysicalWorldState,
  order: PhysicalWorkOrder,
  event: PhysicalWorldEvent | undefined,
): PhysicalWorldState {
  if (!source.limeIndustry || !event || event.type !== 'RecipeCompleted' || event.jobId !== order.id
      || event.recipeId !== order.recipeId || event.worldTick !== source.worldTick) return source;
  const workstationId = order.workstationId;
  if (![PHYSICAL_LIME_KILN_ID, PHYSICAL_LIME_SLACKER_ID, PHYSICAL_LIME_GRINDER_ID].includes(workstationId)) return source;

  const industry = source.limeIndustry;
  const currentInstrumentation = industry.instrumentation ?? {
    trackingStartedTick: source.worldTick,
    lastProcessedTick: source.worldTick,
    machines: {},
  };
  const prior = currentInstrumentation.machines[workstationId] ?? {
    totalOperatingTicks: 0,
    currentCycleElapsedTicks: 0,
  };
  if (prior.lastCompletedCycle?.workOrderId === order.id) return source;

  const durationTicks = Math.max(0, source.worldTick - order.startedTick - (order.pausedTicks ?? 0));
  const lastCompletedCycle = {
    workOrderId: order.id,
    recipeId: order.recipeId,
    startedTick: order.startedTick,
    completedTick: source.worldTick,
    activeDurationTicks: durationTicks,
  };
  const nextRecord: PhysicalLimeMachineInstrumentation = {
    ...prior,
    currentWorkOrderId: undefined,
    currentCycleElapsedTicks: 0,
    lastCompletedCycle,
  };

  if (workstationId === PHYSICAL_LIME_KILN_ID) {
    const output = (event.entityIds ?? []).map(id => source.items[id])
      .find(item => item?.definitionId === PHYSICAL_QUICKLIME_ID && item.limeMineralProfile?.stage === 'quicklime');
    const profile = output?.limeMineralProfile;
    if (output && profile) {
      nextRecord.kiln = {
        lastQuicklimeItemId: output.id,
        profileTemperatureC: profile.kilnTemperatureC,
        residenceTicks: profile.kilnResidenceTicks,
        activeCycleDurationTicks: durationTicks,
        conversionPercent: profile.calcinationConversionPercent,
      };
    }
  } else if (workstationId === PHYSICAL_LIME_SLACKER_ID) {
    const waterMl = (event.entityIds ?? []).reduce((total, id) => {
      const item = source.items[id];
      return item?.definitionId === PHYSICAL_COMPOST_WATER_ITEM_ID && item.location.kind === 'consumed'
        ? total + item.quantity : total;
    }, 0);
    if (waterMl > 0 && durationTicks > 0) {
      const previousSlaker = prior.slaker;
      const cumulativeWaterMl = (previousSlaker?.cumulativeWaterMl ?? 0) + waterMl;
      const cumulativeActiveDurationTicks = (previousSlaker?.cumulativeActiveDurationTicks ?? 0) + durationTicks;
      const completedBatches = (previousSlaker?.completedBatches ?? 0) + order.batchCount;
      nextRecord.slaker = {
        completedBatches,
        cumulativeWaterMl,
        cumulativeActiveDurationTicks,
        lastBatchWaterMl: waterMl,
        lastBatchDurationTicks: durationTicks,
        lastBatchFlowMlPerTick: round(waterMl / durationTicks),
        averageFlowMlPerTick: round(cumulativeWaterMl / cumulativeActiveDurationTicks),
      };
    }
  }

  return {
    ...source,
    worldVersion: source.worldVersion + 1,
    limeIndustry: {
      ...industry,
      instrumentation: {
        ...currentInstrumentation,
        lastProcessedTick: Math.max(currentInstrumentation.lastProcessedTick, source.worldTick),
        machines: { ...currentInstrumentation.machines, [workstationId]: nextRecord },
      },
    },
  };
}

/** Restores the grinder's modelled component condition when its physical repair transaction completes. */
export function resetPhysicalLimeMachineInstrumentationAfterMaintenance(
  source: PhysicalWorldState,
  workstationId: string,
  repairedCondition: number,
): PhysicalWorldState {
  const industry = source.limeIndustry;
  if (!industry || workstationId !== PHYSICAL_LIME_GRINDER_ID) return source;
  const instrumentation = industry.instrumentation ?? {
    trackingStartedTick: source.worldTick, lastProcessedTick: source.worldTick, machines: {},
  };
  const prior = instrumentation.machines[workstationId] ?? { totalOperatingTicks: 0, currentCycleElapsedTicks: 0 };
  const next: PhysicalLimeMachineInstrumentation = {
    ...prior,
    // The repair procedure replaces/re-tensions the belt and services the bearing.
    grinder: estimateGrinderMechanics(clamp(repairedCondition, 0, 100), 100),
  };
  return {
    ...source,
    worldVersion: source.worldVersion + 1,
    limeIndustry: {
      ...industry,
      instrumentation: {
        ...instrumentation,
        machines: { ...instrumentation.machines, [workstationId]: next },
      },
    },
  };
}
