/** Read-only industrial diagnostics derived from the authoritative physical world. */
import {
  getContainerLoad,
  getReservedHaulCapacity,
  getReservedItemQuantity,
  getReservedOutputCapacity,
  type ContainerLoad,
  type PhysicalWorldEvent,
  type PhysicalWorldState,
  type PhysicalLimeMachineInstrumentation,
  type PhysicalWorkstation,
} from './physicalWorldCore';
import {
  PHYSICAL_COMPOST_WATER_ITEM_ID,
} from './physicalOrganicCompost';
import {
  HEMP_LIME_WATER_RESERVOIR_ID,
} from './physicalHempConstruction';
import {
  getPhysicalIndustrialMaintenanceReadiness,
  type PhysicalIndustrialMaintenanceReadiness,
} from './physicalIndustrialMaintenance';
import {
  PHYSICAL_LIME_CRUSHER_ID,
  PHYSICAL_LIME_CRUSHER_INPUT_ID,
  PHYSICAL_LIME_CRUSHER_OUTPUT_ID,
  PHYSICAL_LIME_GRINDER_ID,
  PHYSICAL_LIME_GRINDER_INPUT_ID,
  PHYSICAL_LIME_GRINDER_OUTPUT_ID,
  PHYSICAL_LIME_KILN_ID,
  PHYSICAL_LIME_KILN_INPUT_ID,
  PHYSICAL_LIME_KILN_OUTPUT_ID,
  PHYSICAL_LIME_KILN_RECIPE_ID,
  PHYSICAL_LIME_SLACKER_ID,
  PHYSICAL_LIME_SLACKER_INPUT_ID,
  PHYSICAL_LIME_SLACKER_OUTPUT_ID,
  PHYSICAL_LIME_SLAKING_RECIPE_ID,
} from './physicalLimeIndustry';
import { getPhysicalLimeKilnCoolingStatus } from './physicalLimeKilnThermalProcess';

export type PhysicalLimeDiagnosticSeverity = 'critical' | 'warning' | 'info';
export type PhysicalLimeDiagnosticCode =
  | 'machine-failed'
  | 'machine-degraded'
  | 'machine-maintenance'
  | 'active-incident'
  | 'preventive-maintenance-due'
  | 'preventive-maintenance-blocked'
  | 'maintenance-blocked'
  | 'work-order-paused'
  | 'buffer-at-capacity'
  | 'buffer-near-capacity'
  | 'buffer-measurement-invalid'
  | 'slaker-water-shortage'
  | 'kiln-thermal-out-of-range'
  | 'kiln-thermal-history-unavailable'
  | 'kiln-thermal-cycle-active'
  | 'kiln-product-cooling'
  | 'grinder-bearing-degraded'
  | 'grinder-belt-slack';

export interface PhysicalLimeDiagnosticFinding {
  code: PhysicalLimeDiagnosticCode;
  severity: PhysicalLimeDiagnosticSeverity;
  message: string;
  sourceIds: readonly string[];
}

export interface PhysicalLimeBufferMeasurement {
  containerId: string;
  load: ContainerLoad;
  reservedProduction: ContainerLoad;
  reservedHauling: ContainerLoad;
  capacity: ContainerLoad;
  usedIncludingReservations: ContainerLoad;
  fillPercent: number;
  status: 'normal' | 'near-capacity' | 'at-capacity';
}

export interface PhysicalLimeThermalSample {
  itemId: string;
  tick: number;
  temperatureC: number;
  residenceTicks: number;
  conversionPercent: number;
  activeCycleDurationTicks?: number;
  withinRecipeRange: boolean;
}

export interface PhysicalLimeWaterSupplyMeasurement {
  reservoirContainerId: string;
  reservoirTotalMl: number;
  reservoirReservedMl: number;
  protectedForOtherProcessesMl: number;
  slakerInputMl: number;
  slakerInputReservedMl: number;
  availableForNextBatchMl: number;
  requiredPerBatchMl: number;
  shortageMl: number;
}

export interface PhysicalLimeMachineDiagnostic {
  workstationId: string;
  name: string;
  condition: number;
  operationalStatus: NonNullable<PhysicalWorkstation['operationalStatus']>;
  input: PhysicalLimeBufferMeasurement | null;
  output: PhysicalLimeBufferMeasurement | null;
  activeWorkOrderCount: number;
  pausedWorkOrderCount: number;
  activeIncidentId?: string;
  activeMaintenanceJobId?: string;
  maintenanceReadiness?: PhysicalIndustrialMaintenanceReadiness;
  thermalSample?: PhysicalLimeThermalSample;
  kilnThermal?: ReturnType<typeof getPhysicalLimeKilnCoolingStatus>;
  waterSupply?: PhysicalLimeWaterSupplyMeasurement;
  instrumentation?: PhysicalLimeMachineInstrumentation;
  /** Known subsystem readings that the current simulation does not yet persist. */
  uninstrumentedSubsystems: readonly string[];
  findings: readonly PhysicalLimeDiagnosticFinding[];
}

const NEAR_CAPACITY_PERCENT = 85;
const FULL_CAPACITY_PERCENT = 99.99;
const EMPTY_LOAD: ContainerLoad = { massKg: 0, volumeLitres: 0, slots: 0 };

const MACHINE_SPECS = [
  { id: PHYSICAL_LIME_CRUSHER_ID, name: 'Concasseur', inputId: PHYSICAL_LIME_CRUSHER_INPUT_ID,
    outputId: PHYSICAL_LIME_CRUSHER_OUTPUT_ID, uninstrumented: ['intensité moteur', 'température des paliers'] },
  { id: PHYSICAL_LIME_KILN_ID, name: 'Four à chaux', inputId: PHYSICAL_LIME_KILN_INPUT_ID,
    outputId: PHYSICAL_LIME_KILN_OUTPUT_ID, uninstrumented: ['tirage du foyer (aucun capteur de pression/dépression)'] },
  { id: PHYSICAL_LIME_SLACKER_ID, name: 'Extincteur', inputId: PHYSICAL_LIME_SLACKER_INPUT_ID,
    outputId: PHYSICAL_LIME_SLACKER_OUTPUT_ID, uninstrumented: ['débit de fuite hydraulique', 'pression de circuit'] },
  { id: PHYSICAL_LIME_GRINDER_ID, name: 'Broyeur', inputId: PHYSICAL_LIME_GRINDER_INPUT_ID,
    outputId: PHYSICAL_LIME_GRINDER_OUTPUT_ID, uninstrumented: ['capteur vibratoire direct', 'capteur direct de tension/alignement'] },
] as const;

function maximumFillPercent(used: ContainerLoad, capacity: ContainerLoad): number {
  const ratios = [
    capacity.massKg > 0 ? used.massKg / capacity.massKg : (used.massKg > 0 ? 1 : 0),
    capacity.volumeLitres > 0 ? used.volumeLitres / capacity.volumeLitres : (used.volumeLitres > 0 ? 1 : 0),
    capacity.slots > 0 ? used.slots / capacity.slots : (used.slots > 0 ? 1 : 0),
  ];
  return Math.max(0, ...ratios) * 100;
}

function measureBuffer(state: PhysicalWorldState, containerId: string, includeProductionReservations: boolean): PhysicalLimeBufferMeasurement | null {
  const container = state.containers[containerId];
  const load = getContainerLoad(state, containerId);
  if (!container || !load) return null;
  const reservedProduction = includeProductionReservations ? getReservedOutputCapacity(state, containerId) : EMPTY_LOAD;
  const reservedHauling = getReservedHaulCapacity(state, containerId);
  const usedIncludingReservations = {
    massKg: load.massKg + reservedProduction.massKg + reservedHauling.massKg,
    volumeLitres: load.volumeLitres + reservedProduction.volumeLitres + reservedHauling.volumeLitres,
    slots: load.slots + reservedProduction.slots + reservedHauling.slots,
  };
  const capacity = { massKg: container.capacityMassKg, volumeLitres: container.capacityVolumeLitres, slots: container.maxSlots };
  const fillPercent = maximumFillPercent(usedIncludingReservations, capacity);
  return {
    containerId, load, reservedProduction, reservedHauling, capacity, usedIncludingReservations, fillPercent,
    status: fillPercent >= FULL_CAPACITY_PERCENT ? 'at-capacity'
      : fillPercent >= NEAR_CAPACITY_PERCENT ? 'near-capacity' : 'normal',
  };
}

function findLatestKilnThermalSample(state: PhysicalWorldState, instrumentation?: PhysicalLimeMachineInstrumentation): PhysicalLimeThermalSample | undefined {
  const slakingRecipe = state.recipes?.[PHYSICAL_LIME_SLAKING_RECIPE_ID];
  const quicklimeInput = slakingRecipe?.inputs.find(input => input.limeMineralRequirement?.stage === 'quicklime');
  const requirement = quicklimeInput?.limeMineralRequirement;
  const events = state.events
    .filter((event): event is PhysicalWorldEvent => event.type === 'RecipeCompleted'
      && event.recipeId === PHYSICAL_LIME_KILN_RECIPE_ID && !!event.entityIds?.includes(PHYSICAL_LIME_KILN_ID))
    .sort((a, b) => b.worldTick - a.worldTick || b.sequence - a.sequence || b.eventId.localeCompare(a.eventId));
  for (const event of events) {
    for (const itemId of event.entityIds ?? []) {
      const profile = state.items[itemId]?.limeMineralProfile;
      if (!profile || profile.stage !== 'quicklime') continue;
      const withinRecipeRange = (requirement?.minimumKilnTemperatureC === undefined
        || profile.kilnTemperatureC >= requirement.minimumKilnTemperatureC)
        && (requirement?.maximumKilnTemperatureC === undefined
          || profile.kilnTemperatureC <= requirement.maximumKilnTemperatureC)
        && (requirement?.minimumCalcinationConversionPercent === undefined
          || profile.calcinationConversionPercent >= requirement.minimumCalcinationConversionPercent);
      return {
        itemId, tick: event.worldTick, temperatureC: profile.kilnTemperatureC,
        residenceTicks: profile.kilnResidenceTicks, conversionPercent: profile.calcinationConversionPercent,
        ...(instrumentation?.kiln?.lastQuicklimeItemId === itemId ? { activeCycleDurationTicks: instrumentation.kiln.activeCycleDurationTicks } : {}),
        withinRecipeRange,
      };
    }
  }
  return undefined;
}

function measureSlakerWater(state: PhysicalWorldState): PhysicalLimeWaterSupplyMeasurement {
  const workstation = state.workstations?.[PHYSICAL_LIME_SLACKER_ID];
  const recipe = state.recipes?.[PHYSICAL_LIME_SLAKING_RECIPE_ID];
  const requiredPerBatchMl = recipe?.inputs.find(input => input.definitionId === PHYSICAL_COMPOST_WATER_ITEM_ID)?.quantity ?? 0;
  const reservoir = state.containers[HEMP_LIME_WATER_RESERVOIR_ID];
  const input = state.containers[PHYSICAL_LIME_SLACKER_INPUT_ID];
  let reservoirTotalMl = 0;
  let reservoirReservedMl = 0;
  let slakerInputMl = 0;
  let slakerInputReservedMl = 0;
  for (const itemId of reservoir?.itemIds ?? []) {
    const item = state.items[itemId];
    if (item?.definitionId !== PHYSICAL_COMPOST_WATER_ITEM_ID) continue;
    reservoirTotalMl += item.quantity;
    reservoirReservedMl += Math.min(item.quantity, getReservedItemQuantity(state, itemId));
  }
  for (const itemId of input?.itemIds ?? []) {
    const item = state.items[itemId];
    if (item?.definitionId !== PHYSICAL_COMPOST_WATER_ITEM_ID) continue;
    const reservedMl = Math.min(item.quantity, getReservedItemQuantity(state, itemId));
    slakerInputReservedMl += reservedMl;
    slakerInputMl += Math.max(0, item.quantity - reservedMl);
  }
  const protectedForOtherProcessesMl = workstation?.autoSupply?.sourceReserveByDefinitionId?.[PHYSICAL_COMPOST_WATER_ITEM_ID] ?? 0;
  const freeReservoirMl = Math.max(0, reservoirTotalMl - reservoirReservedMl - protectedForOtherProcessesMl);
  const availableForNextBatchMl = slakerInputMl + freeReservoirMl;
  return {
    reservoirContainerId: HEMP_LIME_WATER_RESERVOIR_ID,
    reservoirTotalMl, reservoirReservedMl, protectedForOtherProcessesMl, slakerInputMl, slakerInputReservedMl,
    availableForNextBatchMl, requiredPerBatchMl,
    shortageMl: Math.max(0, requiredPerBatchMl - availableForNextBatchMl),
  };
}

function addBufferFindings(
  findings: PhysicalLimeDiagnosticFinding[],
  measurement: PhysicalLimeBufferMeasurement | null,
  label: 'entrée' | 'sortie',
): void {
  if (!measurement) {
    findings.push({ code: 'buffer-measurement-invalid', severity: 'critical',
      message: `Mesure du buffer ${label} impossible : conteneur absent ou inventaire incohérent.`, sourceIds: [] });
    return;
  }
  if (measurement.status === 'at-capacity') {
    findings.push({ code: 'buffer-at-capacity', severity: 'warning',
      message: `Buffer ${label} saturé (${measurement.fillPercent.toFixed(0)} %), réservations de production et de transport incluses.`,
      sourceIds: [measurement.containerId] });
  } else if (measurement.status === 'near-capacity') {
    findings.push({ code: 'buffer-near-capacity', severity: 'info',
      message: `Buffer ${label} proche de sa capacité (${measurement.fillPercent.toFixed(0)} %), réservations incluses.`,
      sourceIds: [measurement.containerId] });
  }
}

/** Pure projection; does not reserve, transfer, consume, mutate or persist gameplay state. */
export function getPhysicalLimeMachineDiagnostics(state: PhysicalWorldState): readonly PhysicalLimeMachineDiagnostic[] {
  return MACHINE_SPECS.flatMap(spec => {
    const workstation = state.workstations?.[spec.id];
    if (!workstation) return [];
    const findings: PhysicalLimeDiagnosticFinding[] = [];
    const input = measureBuffer(state, spec.inputId, false);
    const output = measureBuffer(state, spec.outputId, true);
    const condition = Math.max(0, Math.min(100, workstation.condition));
    const operationalStatus = workstation.operationalStatus ?? (condition <= 12 ? 'failed' : condition <= 55 ? 'degraded' : 'ready');
    if (condition <= 12 || operationalStatus === 'failed') {
      findings.push({ code: 'machine-failed', severity: 'critical', message: `Machine en panne (${condition.toFixed(1)} % de condition).`, sourceIds: [workstation.id] });
    } else if (condition <= 55 || operationalStatus === 'degraded') {
      findings.push({ code: 'machine-degraded', severity: 'warning', message: `Usure avancée : ${condition.toFixed(1)} % de condition.`, sourceIds: [workstation.id] });
    }
    if (operationalStatus === 'maintenance') {
      findings.push({ code: 'machine-maintenance', severity: 'info', message: 'Machine actuellement consignée pour maintenance.', sourceIds: [workstation.id] });
    }
    const activeIncident = Object.values(state.limeIndustry?.equipmentIncidents ?? {})
      .find(incident => incident.workstationId === spec.id && incident.status === 'active');
    if (activeIncident) findings.push({ code: 'active-incident', severity: 'warning',
      message: `Incident ${activeIncident.reason} ouvert au tick ${activeIncident.occurredTick}.`, sourceIds: [activeIncident.id, workstation.id] });
    const maintenanceReadiness = getPhysicalIndustrialMaintenanceReadiness(state, spec.id);
    if (maintenanceReadiness?.due) {
      findings.push({ code: 'preventive-maintenance-due', severity: activeIncident?.reason === 'preventive-maintenance' ? 'warning' : 'critical',
        message: `Maintenance requise (${maintenanceReadiness.conditionPercent.toFixed(1)} %). Déclencheurs : ${(maintenanceReadiness.maintenanceTriggers.length ? maintenanceReadiness.maintenanceTriggers.join(', ') : 'incident actif')}. Priorité ${maintenanceReadiness.policy.priority}, criticité ${maintenanceReadiness.policy.criticality}/5.`,
        sourceIds: [workstation.id, ...(activeIncident ? [activeIncident.id] : [])] });
      if (maintenanceReadiness.status !== 'ready') findings.push({ code: 'preventive-maintenance-blocked', severity: 'warning',
        message: `Préparation de l’intervention : ${maintenanceReadiness.blockers.join(' ') || maintenanceReadiness.status}.`,
        sourceIds: [workstation.id, ...(activeIncident ? [activeIncident.id] : [])] });
    }
    const maintenance = Object.values(state.limeIndustry?.maintenanceJobs ?? {})
      .find(job => job.workstationId === spec.id && job.phase !== 'completed');
    if (maintenance?.phase === 'blocked') findings.push({ code: 'maintenance-blocked', severity: 'warning',
      message: `Intervention bloquée : ${maintenance.blockedReason ?? 'cause non renseignée'}.`, sourceIds: [maintenance.id] });
    const orders = Object.values(state.workOrders ?? {}).filter(order => order.workstationId === spec.id
      && (order.status === 'running' || order.status === 'paused'));
    const pausedOrders = orders.filter(order => order.status === 'paused');
    for (const order of pausedOrders) findings.push({ code: 'work-order-paused', severity: 'warning',
      message: `Ordre ${order.id} en pause${order.pauseReason ? ` : ${order.pauseReason}` : '.'}`, sourceIds: [order.id] });
    addBufferFindings(findings, input, 'entrée');
    addBufferFindings(findings, output, 'sortie');

    const instrumentation = state.limeIndustry?.instrumentation?.machines[spec.id];
    let thermalSample: PhysicalLimeThermalSample | undefined;
    let kilnThermal: ReturnType<typeof getPhysicalLimeKilnCoolingStatus> | undefined;
    let waterSupply: PhysicalLimeWaterSupplyMeasurement | undefined;
    if (spec.id === PHYSICAL_LIME_KILN_ID) {
      kilnThermal = getPhysicalLimeKilnCoolingStatus(state);
      thermalSample = findLatestKilnThermalSample(state, instrumentation);
      if (kilnThermal.activeCycle) findings.push({ code: 'kiln-thermal-cycle-active', severity: 'info',
        message: `Cycle ${kilnThermal.activeCycle.phase} : ${kilnThermal.activeCycle.currentTemperatureC.toFixed(0)} °C / cible ${kilnThermal.activeCycle.targetTemperatureC.toFixed(0)} °C, pic ${kilnThermal.activeCycle.peakTemperatureC.toFixed(0)} °C ; énergie utile ${kilnThermal.activeCycle.usefulFuelEnergyMj.toFixed(3)} / ${kilnThermal.activeCycle.requiredProcessEnergyMj.toFixed(3)} MJ.`,
        sourceIds: [PHYSICAL_LIME_KILN_ID, kilnThermal.activeCycle.workOrderId] });
      if (kilnThermal.coolingLots.length) findings.push({ code: 'kiln-product-cooling', severity: 'warning',
        message: `${kilnThermal.coolingLots.length} lot(s) refroidissent ; température maximale ${Math.max(...kilnThermal.coolingLots.map(lot => lot.currentTemperatureC)).toFixed(0)} °C, transfert autorisé sous ${kilnThermal.coolingLots[0].safeTransferTemperatureC} °C.`,
        sourceIds: [PHYSICAL_LIME_KILN_ID, ...kilnThermal.coolingLots.map(lot => lot.itemId)] });
      if (!thermalSample) findings.push({ code: 'kiln-thermal-history-unavailable', severity: 'info',
        message: 'Aucun lot calciné achevé dans l’historique disponible ; la température instantanée et le tirage du foyer ne sont pas instrumentés.',
        sourceIds: [PHYSICAL_LIME_KILN_ID] });
      else if (!thermalSample.withinRecipeRange) findings.push({ code: 'kiln-thermal-out-of-range', severity: 'warning',
        message: `Dernier lot hors plage recette : ${thermalSample.temperatureC.toFixed(0)} °C, conversion ${thermalSample.conversionPercent.toFixed(0)} %.`,
        sourceIds: [thermalSample.itemId, PHYSICAL_LIME_KILN_ID] });
    }
    if (spec.id === PHYSICAL_LIME_GRINDER_ID && instrumentation?.grinder) {
      if (instrumentation.grinder.bearingConditionPercent < 65) findings.push({
        code: 'grinder-bearing-degraded', severity: 'warning',
        message: `Usure estimée du roulement : ${instrumentation.grinder.bearingConditionPercent.toFixed(1)} % de condition (modèle de jeu, pas une mesure vibratoire directe).`,
        sourceIds: [PHYSICAL_LIME_GRINDER_ID],
      });
      if (instrumentation.grinder.beltTensionPercent < 80) findings.push({
        code: 'grinder-belt-slack', severity: 'warning',
        message: `Tension estimée de courroie : ${instrumentation.grinder.beltTensionPercent.toFixed(1)} % (modèle de jeu, pas un capteur direct).`,
        sourceIds: [PHYSICAL_LIME_GRINDER_ID],
      });
    }
    if (spec.id === PHYSICAL_LIME_SLACKER_ID) {
      waterSupply = measureSlakerWater(state);
      if (waterSupply.shortageMl > 0) findings.push({ code: 'slaker-water-shortage', severity: waterSupply.availableForNextBatchMl <= 0 ? 'critical' : 'warning',
        message: `Eau insuffisante pour un cycle : ${waterSupply.availableForNextBatchMl} / ${waterSupply.requiredPerBatchMl} ml disponibles ; ${waterSupply.shortageMl} ml manquants (réserve partagée protégée).`,
        sourceIds: [waterSupply.reservoirContainerId, PHYSICAL_LIME_SLACKER_INPUT_ID] });
    }

    return [{
      workstationId: spec.id, name: spec.name, condition, operationalStatus,
      input, output, activeWorkOrderCount: orders.length, pausedWorkOrderCount: pausedOrders.length,
      ...(activeIncident ? { activeIncidentId: activeIncident.id } : {}),
      ...(maintenance ? { activeMaintenanceJobId: maintenance.id } : {}),
      ...(maintenanceReadiness ? { maintenanceReadiness } : {}),
      ...(thermalSample ? { thermalSample } : {}), ...(kilnThermal ? { kilnThermal } : {}), ...(waterSupply ? { waterSupply } : {}),
      ...(instrumentation ? { instrumentation } : {}),
      uninstrumentedSubsystems: spec.uninstrumented, findings,
    } satisfies PhysicalLimeMachineDiagnostic];
  });
}
