/**
 * Deterministic, save-safe kiln thermal model for the Basse-Rive lime line.
 * This is a recipe-calibrated gameplay model, not engineering process-control software.
 * Fuel remains a real reserved ItemEntity during the work order and is consumed only
 * by the atomic RecipeCompleted transaction; cancelling an order does not burn fuel.
 */
import {
  isValidPhysicalBiogenicFuelProfile,
  isValidPhysicalLimeMineralProfile,
  type PhysicalLimeKilnThermalCycle,
  type PhysicalLimeKilnThermalCompletedCycle,
  type PhysicalLimeKilnThermalSample,
  type PhysicalLimeMineralProfile,
  type PhysicalWorldState,
  type PhysicalWorkOrder,
} from './physicalWorldCore';
import {
  HEMP_DECORTICATION_DUST_ID,
  PHYSICAL_LIME_KILN_ID,
  PHYSICAL_LIME_KILN_RECIPE_ID,
  PHYSICAL_LIMESTONE_KILN_FEED_ID,
  PHYSICAL_QUICKLIME_ID,
} from './physicalLimeKilnIds';

export const PHYSICAL_LIME_KILN_SAFE_TRANSFER_TEMPERATURE_C = 80;
const AMBIENT_TEMPERATURE_C = 20;
const HEAT_TRANSFER_EFFICIENCY = 0.82;
const WATER_EVAPORATION_ENERGY_MJ_PER_GRAM = 0.0026;
const MAX_HEATING_RATE_C_PER_TICK = 220;
const PAUSED_COOLING_RATE_C_PER_TICK = 90;
const COOLING_RATE_C_PER_TICK = 110;
const SAMPLE_LIMIT = 64;

export interface PhysicalLimeKilnThermalAllocation {
  sourceItemId: string;
  quantity: number;
}

export interface PhysicalLimeKilnEnergyModel {
  feedItemIds: readonly string[];
  fuelItemIds: readonly string[];
  feedMassGrams: number;
  fuelWetMassGrams: number;
  fuelDryMatterGrams: number;
  feedWaterGrams: number;
  fuelWaterGrams: number;
  grossFuelEnergyMj: number;
  usefulFuelEnergyMj: number;
  requiredProcessEnergyMj: number;
  energyRatio: number;
  targetTemperatureC: number;
  carbonateMassGrams: number;
  carbonatePercent: number;
  silicaAluminaPercent: number;
  magnesiumPercent: number;
  contaminationPpm: number;
  weightedFuelHeatingValueMjPerKg: number;
}

export interface PhysicalLimeKilnThermalOutcome {
  profile: PhysicalLimeMineralProfile;
  feedItemIds: readonly string[];
  fuelItemIds: readonly string[];
  feedMassGrams: number;
  fuelWetMassGrams: number;
  fuelDryMatterGrams: number;
  grossFuelEnergyMj: number;
  usefulFuelEnergyMj: number;
  requiredProcessEnergyMj: number;
  energyRatio: number;
  outputQuantity: number;
  outputMassKg: number;
  outputMassPerUnitKg: number;
  totalCo2ReleasedGrams: number;
  expectedMassLossKg: number;
  residenceAbove900TicksPerBatch: number;
  residenceAbove1000TicksPerBatch: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round(value: number, digits = 3): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function smoothstep(value: number): number {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function targetTemperatureForBatch(peakTemperatureC: number, elapsedBatchTicks: number, durationTicks: number): number {
  const rampTicks = Math.min(Math.max(3, Math.round(durationTicks * 0.34)), 10);
  if (elapsedBatchTicks <= rampTicks) {
    const ramp = smoothstep(elapsedBatchTicks / rampTicks);
    return AMBIENT_TEMPERATURE_C + (peakTemperatureC - AMBIENT_TEMPERATURE_C) * ramp;
  }
  const soakTicks = Math.max(0, elapsedBatchTicks - rampTicks - Math.ceil(durationTicks * 0.66));
  return Math.max(AMBIENT_TEMPERATURE_C, peakTemperatureC - soakTicks * 1.5);
}

function phaseForBatch(elapsedBatchTicks: number, durationTicks: number): PhysicalLimeKilnThermalSample['phase'] {
  const rampTicks = Math.min(Math.max(3, Math.round(durationTicks * 0.34)), 10);
  const calcinationEnd = Math.min(durationTicks, rampTicks + Math.max(2, Math.round(durationTicks * 0.38)));
  if (elapsedBatchTicks <= rampTicks) return 'heating';
  if (elapsedBatchTicks <= calcinationEnd) return 'calcining';
  return 'soaking';
}

export function calculatePhysicalLimeKilnEnergyModel(
  source: PhysicalWorldState,
  allocations: readonly PhysicalLimeKilnThermalAllocation[],
): PhysicalLimeKilnEnergyModel | null {
  let feedMassGrams = 0;
  let fuelWetMassGrams = 0;
  let fuelDryMatterGrams = 0;
  let feedWaterGrams = 0;
  let fuelWaterGrams = 0;
  let grossFuelEnergyMj = 0;
  let carbonateMassGrams = 0;
  let silicaMassGrams = 0;
  let magnesiumMassGrams = 0;
  let contaminationMassPpm = 0;
  let heatingValueEnergy = 0;
  const feedItemIds: string[] = [];
  const fuelItemIds: string[] = [];
  let allocatedMassGrams = 0;

  for (const allocation of allocations) {
    if (!Number.isSafeInteger(allocation.quantity) || allocation.quantity < 1) return null;
    const item = source.items[allocation.sourceItemId];
    const definition = item ? source.definitions[item.definitionId] : undefined;
    if (!item || !definition || allocation.quantity > item.quantity) return null;
    const portion = allocation.quantity / item.quantity;
    const wetMassGrams = (item.massKgPerUnit ?? definition.unitMassKg) * allocation.quantity * 1000;
    allocatedMassGrams += wetMassGrams;

    if (item.definitionId === PHYSICAL_LIMESTONE_KILN_FEED_ID) {
      const profile = item.limeMineralProfile;
      if (!profile || !isValidPhysicalLimeMineralProfile(profile) || profile.stage !== 'kiln-feed') return null;
      feedMassGrams += wetMassGrams;
      feedWaterGrams += wetMassGrams * profile.moisturePercent / 100;
      carbonateMassGrams += wetMassGrams * profile.carbonatePercent / 100;
      silicaMassGrams += wetMassGrams * profile.silicaAluminaPercent / 100;
      magnesiumMassGrams += wetMassGrams * profile.magnesiumPercent / 100;
      contaminationMassPpm += wetMassGrams * profile.contaminationPpm;
      feedItemIds.push(item.id);
      continue;
    }

    if (item.definitionId === HEMP_DECORTICATION_DUST_ID) {
      const profile = item.biogenicFuelProfile;
      if (!profile || !isValidPhysicalBiogenicFuelProfile(profile)) return null;
      const dryMatter = profile.dryMatterGrams * portion;
      const wetProfileMass = dryMatter / (1 - profile.moisturePercent / 100);
      // The material's physical mass must agree with its moisture/dry-matter profile.
      // Otherwise the thermal model would burn an amount of fuel different from the ItemEntity consumed.
      if (Math.abs(wetMassGrams - wetProfileMass) > Math.max(0.1, wetMassGrams * 0.002)) return null;
      const waterMass = Math.max(0, wetProfileMass - dryMatter);
      fuelWetMassGrams += wetMassGrams;
      fuelDryMatterGrams += dryMatter;
      fuelWaterGrams += waterMass;
      grossFuelEnergyMj += dryMatter / 1000 * profile.lowerHeatingValueMjPerKg;
      heatingValueEnergy += dryMatter * profile.lowerHeatingValueMjPerKg;
      fuelItemIds.push(item.id);
      continue;
    }
    return null;
  }

  if (feedMassGrams <= 0 || fuelWetMassGrams <= 0 || fuelDryMatterGrams <= 0
      || Math.abs(allocatedMassGrams - feedMassGrams - fuelWetMassGrams) > 0.001) return null;

  const usefulFuelEnergyMj = Math.max(0,
    grossFuelEnergyMj * HEAT_TRANSFER_EFFICIENCY
      - fuelWaterGrams * WATER_EVAPORATION_ENERGY_MJ_PER_GRAM,
  );
  // These calibrated energy coefficients keep the starter recipe balanced while
  // allowing low-LHV/wet lots to produce under-fired, lower-grade quicklime.
  const requiredProcessEnergyMj = carbonateMassGrams / 1000 * 1.2
    + feedMassGrams / 1000 * 0.5
    + feedWaterGrams * WATER_EVAPORATION_ENERGY_MJ_PER_GRAM;
  if (requiredProcessEnergyMj <= 0) return null;
  const energyRatio = usefulFuelEnergyMj / requiredProcessEnergyMj;
  const targetTemperatureC = clamp(800 + energyRatio * 248, 800, 1_200);
  const carbonatePercent = feedMassGrams > 0 ? carbonateMassGrams / feedMassGrams * 100 : 0;
  const silicaAluminaPercent = feedMassGrams > 0 ? silicaMassGrams / feedMassGrams * 100 : 0;
  const magnesiumPercent = feedMassGrams > 0 ? magnesiumMassGrams / feedMassGrams * 100 : 0;
  const contaminationPpm = feedMassGrams > 0 ? contaminationMassPpm / feedMassGrams : 0;

  return {
    feedItemIds: [...new Set(feedItemIds)].sort(),
    fuelItemIds: [...new Set(fuelItemIds)].sort(),
    feedMassGrams,
    fuelWetMassGrams,
    fuelDryMatterGrams,
    feedWaterGrams,
    fuelWaterGrams,
    grossFuelEnergyMj,
    usefulFuelEnergyMj,
    requiredProcessEnergyMj,
    energyRatio,
    targetTemperatureC,
    carbonateMassGrams,
    carbonatePercent,
    silicaAluminaPercent,
    magnesiumPercent,
    contaminationPpm,
    weightedFuelHeatingValueMjPerKg: fuelDryMatterGrams > 0 ? heatingValueEnergy / fuelDryMatterGrams : 0,
  };
}

function workOrderAllocations(source: PhysicalWorldState, order: PhysicalWorkOrder): PhysicalLimeKilnThermalAllocation[] | null {
  const allocations: PhysicalLimeKilnThermalAllocation[] = [];
  for (const reservationId of order.inputReservationIds) {
    const reservation = source.reservations?.[reservationId];
    if (!reservation || reservation.jobId !== order.id) return null;
    allocations.push({ sourceItemId: reservation.itemId, quantity: reservation.quantity });
  }
  return allocations;
}

function activeElapsedTicks(source: PhysicalWorldState, order: PhysicalWorkOrder, durationTicks: number): number {
  if (order.status === 'running') {
    return clamp(source.worldTick - order.startedTick - (order.pausedTicks ?? 0), 0, durationTicks);
  }
  const remaining = order.remainingTicks ?? Math.max(0, order.dueTick - (order.pausedAtTick ?? source.worldTick));
  return clamp(durationTicks - remaining, 0, durationTicks);
}

function sampleThermalExposure(peakTemperatureC: number, durationTicks: number): { above900: number; above1000: number } {
  let above900 = 0;
  let above1000 = 0;
  for (let tick = 1; tick <= durationTicks; tick += 1) {
    const temperature = targetTemperatureForBatch(peakTemperatureC, tick, durationTicks);
    if (temperature >= 900) above900 += 1;
    if (temperature >= 1_000) above1000 += 1;
  }
  return { above900, above1000 };
}

export function calculatePhysicalLimeKilnThermalOutcome(
  source: PhysicalWorldState,
  allocations: readonly PhysicalLimeKilnThermalAllocation[],
  batchCount: number,
  exposure?: { residenceAbove900TicksPerBatch: number; residenceAbove1000TicksPerBatch: number; peakTemperatureC?: number },
): PhysicalLimeKilnThermalOutcome | null {
  if (!Number.isSafeInteger(batchCount) || batchCount < 1) return null;
  const model = calculatePhysicalLimeKilnEnergyModel(source, allocations);
  if (!model) return null;
  const durationTicks = source.recipes?.[PHYSICAL_LIME_KILN_RECIPE_ID]?.durationTicks ?? 18;
  const fallbackExposure = sampleThermalExposure(model.targetTemperatureC, durationTicks);
  const above900 = exposure?.residenceAbove900TicksPerBatch ?? fallbackExposure.above900;
  const above1000 = exposure?.residenceAbove1000TicksPerBatch ?? fallbackExposure.above1000;
  const measuredPeakTemperatureC = clamp(exposure?.peakTemperatureC ?? model.targetTemperatureC, AMBIENT_TEMPERATURE_C, model.targetTemperatureC);
  const conversion = clamp(35 + above900 * 1.6 + above1000 * 2.2 + model.energyRatio * 3, 0, 99);
  const grade: PhysicalLimeMineralProfile['grade'] = measuredPeakTemperatureC >= 1_000 && conversion >= 80
    ? 'A' : measuredPeakTemperatureC >= 900 && conversion >= 65 ? 'B' : 'reject';
  const totalCo2ReleasedGrams = model.carbonateMassGrams * 0.44 * conversion / 100;
  const outputQuantity = (source.recipes?.[PHYSICAL_LIME_KILN_RECIPE_ID]?.outputs
    .find(output => output.definitionId === PHYSICAL_QUICKLIME_ID)?.quantity ?? 1) * batchCount;
  if (!Number.isSafeInteger(outputQuantity) || outputQuantity < 1 || totalCo2ReleasedGrams >= model.feedMassGrams) return null;
  const outputMassKg = (model.feedMassGrams - totalCo2ReleasedGrams) / 1000;
  const hydraulicPhaseIndex = clamp(0.38 + conversion * 0.003
    + Math.max(0, model.targetTemperatureC - 900) * 0.0002
    + model.silicaAluminaPercent * 0.001, 0.3, 0.95);
  const profile: PhysicalLimeMineralProfile = {
    stage: 'quicklime',
    grade,
    carbonatePercent: round(model.carbonatePercent, 3),
    silicaAluminaPercent: round(model.silicaAluminaPercent, 3),
    magnesiumPercent: round(model.magnesiumPercent, 3),
    contaminationPpm: round(model.contaminationPpm, 2),
    moisturePercent: 0,
    particleSizeMm: 1.4,
    kilnTemperatureC: round(measuredPeakTemperatureC, 1),
    kilnResidenceTicks: durationTicks,
    calcinationConversionPercent: round(conversion, 2),
    co2ReleasedGrams: round(totalCo2ReleasedGrams / outputQuantity, 3),
    hydraulicPhaseIndex: round(hydraulicPhaseIndex, 3),
    freeLimePercent: round(model.carbonatePercent * conversion * 0.0056, 2),
    slakedFractionPercent: 0,
  };
  return {
    profile,
    feedItemIds: model.feedItemIds,
    fuelItemIds: model.fuelItemIds,
    feedMassGrams: model.feedMassGrams,
    fuelWetMassGrams: model.fuelWetMassGrams,
    fuelDryMatterGrams: model.fuelDryMatterGrams,
    grossFuelEnergyMj: model.grossFuelEnergyMj,
    usefulFuelEnergyMj: model.usefulFuelEnergyMj,
    requiredProcessEnergyMj: model.requiredProcessEnergyMj,
    energyRatio: model.energyRatio,
    outputQuantity,
    outputMassKg,
    outputMassPerUnitKg: outputMassKg / outputQuantity,
    totalCo2ReleasedGrams,
    expectedMassLossKg: (model.fuelWetMassGrams + totalCo2ReleasedGrams) / 1000,
    residenceAbove900TicksPerBatch: above900,
    residenceAbove1000TicksPerBatch: above1000,
  };
}

function cycleExposure(cycle: PhysicalLimeKilnThermalCycle, batchCount: number): {
  residenceAbove900TicksPerBatch: number;
  residenceAbove1000TicksPerBatch: number;
} {
  const above900 = cycle.totalResidenceAbove900Ticks + cycle.residenceAbove900Ticks;
  const above1000 = cycle.totalResidenceAbove1000Ticks + cycle.residenceAbove1000Ticks;
  const completed = Math.max(1, cycle.completedBatches || batchCount);
  return {
    residenceAbove900TicksPerBatch: round(above900 / completed, 2),
    residenceAbove1000TicksPerBatch: round(above1000 / completed, 2),
  };
}

function pushSample(samples: readonly PhysicalLimeKilnThermalSample[], sample: PhysicalLimeKilnThermalSample): PhysicalLimeKilnThermalSample[] {
  const next = [...samples, sample];
  return next.length > SAMPLE_LIMIT ? next.slice(next.length - SAMPLE_LIMIT) : next;
}

function coolLots(
  source: PhysicalWorldState,
  existing: NonNullable<PhysicalWorldState['limeIndustry']>['kilnThermal'],
): NonNullable<PhysicalWorldState['limeIndustry']>['kilnThermal'] {
  if (!existing) return existing;
  const coolingLots = (existing.coolingLots ?? []).flatMap(lot => {
    const elapsedTicks = Math.max(1, source.worldTick - lot.lastProcessedTick);
    const currentTemperatureC = Math.max(AMBIENT_TEMPERATURE_C,
      lot.currentTemperatureC - COOLING_RATE_C_PER_TICK * elapsedTicks);
    return currentTemperatureC <= lot.safeTransferTemperatureC ? [] : [{
      ...lot,
      currentTemperatureC: round(currentTemperatureC, 1),
      lastProcessedTick: source.worldTick,
    }];
  });
  const lastCompletedCycle = existing.lastCompletedCycle
    ? coolingLots.length
      ? { ...existing.lastCompletedCycle, phase: 'cooling' as const, readyTick: undefined }
      : { ...existing.lastCompletedCycle, phase: 'ready' as const,
          readyTick: existing.lastCompletedCycle.readyTick ?? source.worldTick }
    : undefined;
  return { ...existing, coolingLots, ...(lastCompletedCycle ? { lastCompletedCycle } : {}) };
}

export function advancePhysicalLimeKilnThermalProcess(source: PhysicalWorldState): PhysicalWorldState {
  const industry = source.limeIndustry;
  if (!industry) return source;
  const currentThermal = industry.kilnThermal;
  if (currentThermal?.lastProcessedTick === source.worldTick) return source;
  let thermal = coolLots(source, currentThermal);
  const orders = Object.values(source.workOrders ?? {})
    .filter(order => order.workstationId === PHYSICAL_LIME_KILN_ID
      && order.recipeId === PHYSICAL_LIME_KILN_RECIPE_ID && ['running', 'paused'].includes(order.status))
    .sort((a, b) => a.startedTick - b.startedTick || a.id.localeCompare(b.id));
  const order = orders[0];
  if (!order) {
    if (thermal?.activeCycle) thermal = { ...thermal, activeCycle: undefined };
    if (!thermal || (thermal === currentThermal && !(currentThermal?.coolingLots?.length))) return source;
    return { ...source, worldVersion: source.worldVersion + 1,
      limeIndustry: { ...industry, kilnThermal: { ...thermal, lastProcessedTick: source.worldTick } } };
  }
  const allocations = workOrderAllocations(source, order);
  const model = allocations ? calculatePhysicalLimeKilnEnergyModel(source, allocations) : null;
  if (!model) return source;
  const durationTicks = (source.recipes?.[order.recipeId]?.durationTicks ?? 18) * order.batchCount;
  const activeTicks = activeElapsedTicks(source, order, durationTicks);
  const perBatchDuration = source.recipes?.[order.recipeId]?.durationTicks ?? 18;
  const batchIndex = activeTicks > 0 ? Math.min(order.batchCount - 1, Math.floor((activeTicks - 1) / perBatchDuration)) : 0;
  const elapsedBatchTicks = activeTicks > 0 ? ((activeTicks - 1) % perBatchDuration) + 1 : 0;
  const previous = thermal?.activeCycle?.workOrderId === order.id ? thermal.activeCycle : undefined;
  let currentTemperatureC = previous?.currentTemperatureC ?? AMBIENT_TEMPERATURE_C;
  let currentResidenceAbove900 = previous?.currentBatchIndex === batchIndex ? previous.residenceAbove900Ticks : 0;
  let currentResidenceAbove1000 = previous?.currentBatchIndex === batchIndex ? previous.residenceAbove1000Ticks : 0;
  let totalResidenceAbove900 = previous?.totalResidenceAbove900Ticks ?? 0;
  let totalResidenceAbove1000 = previous?.totalResidenceAbove1000Ticks ?? 0;
  let completedBatches = previous?.completedBatches ?? 0;
  let samples = previous?.samples ?? [];
  let phase: PhysicalLimeKilnThermalCycle['phase'] = 'heating';
  let targetTemperatureC = previous?.targetTemperatureC ?? model.targetTemperatureC;
  if (order.status === 'paused') {
    currentTemperatureC = Math.max(AMBIENT_TEMPERATURE_C, currentTemperatureC - PAUSED_COOLING_RATE_C_PER_TICK);
    phase = 'paused';
    samples = pushSample(samples, { worldTick: source.worldTick, elapsedBatchTicks, temperatureC: round(currentTemperatureC, 1), phase });
  } else if (activeTicks > 0) {
    targetTemperatureC = targetTemperatureForBatch(model.targetTemperatureC, elapsedBatchTicks, perBatchDuration);
    currentTemperatureC = Math.min(targetTemperatureC, currentTemperatureC + MAX_HEATING_RATE_C_PER_TICK);
    phase = phaseForBatch(elapsedBatchTicks, perBatchDuration);
    if (currentTemperatureC >= 900) currentResidenceAbove900 += 1;
    if (currentTemperatureC >= 1_000) currentResidenceAbove1000 += 1;
    const sampleInterval = Math.max(1, Math.ceil(perBatchDuration / SAMPLE_LIMIT));
    if (elapsedBatchTicks === 1 || elapsedBatchTicks % sampleInterval === 0 || elapsedBatchTicks === perBatchDuration) {
      samples = pushSample(samples, { worldTick: source.worldTick, elapsedBatchTicks,
        temperatureC: round(currentTemperatureC, 1), phase });
    }
    if (elapsedBatchTicks === perBatchDuration) {
      totalResidenceAbove900 += currentResidenceAbove900;
      totalResidenceAbove1000 += currentResidenceAbove1000;
      completedBatches = Math.min(order.batchCount, completedBatches + 1);
      currentResidenceAbove900 = 0;
      currentResidenceAbove1000 = 0;
    }
  }
  const peakTemperatureC = Math.max(previous?.peakTemperatureC ?? AMBIENT_TEMPERATURE_C, currentTemperatureC);
  const activeCycle: PhysicalLimeKilnThermalCycle = {
    workOrderId: order.id,
    recipeId: order.recipeId,
    workstationId: order.workstationId,
    startedTick: order.startedTick,
    lastProcessedTick: source.worldTick,
    batchCount: order.batchCount,
    activeElapsedTicks: activeTicks,
    currentBatchIndex: batchIndex,
    currentBatchElapsedTicks: elapsedBatchTicks,
    currentTemperatureC: round(currentTemperatureC, 1),
    targetTemperatureC: round(targetTemperatureC, 1),
    peakTemperatureC: round(peakTemperatureC, 1),
    grossFuelEnergyMj: round(model.grossFuelEnergyMj, 4),
    usefulFuelEnergyMj: round(model.usefulFuelEnergyMj, 4),
    requiredProcessEnergyMj: round(model.requiredProcessEnergyMj, 4),
    energyRatio: round(model.energyRatio, 4),
    feedMassGrams: round(model.feedMassGrams, 2),
    fuelWetMassGrams: round(model.fuelWetMassGrams, 2),
    fuelDryMatterGrams: round(model.fuelDryMatterGrams, 2),
    fuelItemIds: model.fuelItemIds,
    feedItemIds: model.feedItemIds,
    residenceAbove900Ticks: currentResidenceAbove900,
    residenceAbove1000Ticks: currentResidenceAbove1000,
    totalResidenceAbove900Ticks: totalResidenceAbove900,
    totalResidenceAbove1000Ticks: totalResidenceAbove1000,
    completedBatches,
    samples,
    phase,
  };
  thermal = {
    ...(thermal ?? {}),
    activeCycle,
    lastProcessedTick: source.worldTick,
  };
  return { ...source, worldVersion: source.worldVersion + 1,
    limeIndustry: { ...industry, kilnThermal: thermal } };
}

export function recordPhysicalLimeKilnThermalCompletion(
  source: PhysicalWorldState,
  order: PhysicalWorkOrder,
  event: { type: string; jobId?: string; recipeId?: string; worldTick?: number; entityIds?: readonly string[] } | undefined,
): PhysicalWorldState {
  const industry = source.limeIndustry;
  if (!industry || !event || event.type !== 'RecipeCompleted' || event.jobId !== order.id
      || event.recipeId !== PHYSICAL_LIME_KILN_RECIPE_ID || event.worldTick !== source.worldTick
      || order.workstationId !== PHYSICAL_LIME_KILN_ID) return source;
  if (industry.kilnThermal?.lastCompletedCycle?.workOrderId === order.id) return source;

  const entities = (event.entityIds ?? []).map(id => source.items[id]).filter(Boolean);
  const consumed = entities.filter(item => item.location.kind === 'consumed'
    && item.location.reason === `recipe:${PHYSICAL_LIME_KILN_RECIPE_ID}`);
  const outputItems = entities.filter(item => item.definitionId === PHYSICAL_QUICKLIME_ID
    && item.location.kind === 'container' && item.limeMineralProfile?.stage === 'quicklime');
  if (!outputItems.length) return source;
  const feedItems = consumed.filter(item => item.definitionId === PHYSICAL_LIMESTONE_KILN_FEED_ID);
  const fuelItems = consumed.filter(item => item.definitionId === HEMP_DECORTICATION_DUST_ID);
  const cycle = industry.kilnThermal?.activeCycle?.workOrderId === order.id
    ? industry.kilnThermal.activeCycle : undefined;
  const profile = outputItems[0].limeMineralProfile;
  if (!profile || !isValidPhysicalLimeMineralProfile(profile)) return source;
  const outcome = calculatePhysicalLimeKilnThermalOutcome(source,
    [...feedItems.map(item => ({ sourceItemId: item.id, quantity: item.quantity })),
      ...fuelItems.map(item => ({ sourceItemId: item.id, quantity: item.quantity }))], order.batchCount,
    cycle ? { ...cycleExposure(cycle, order.batchCount), peakTemperatureC: cycle.peakTemperatureC } : undefined);
  if (!outcome) return source;
  const outputItemIds = outputItems.map(item => item.id).sort();
  const coolingLots = [ ...(industry.kilnThermal?.coolingLots ?? []), ...outputItems.map(item => ({
    itemId: item.id,
    startedTick: source.worldTick,
    lastProcessedTick: source.worldTick,
    currentTemperatureC: profile.kilnTemperatureC,
    peakTemperatureC: profile.kilnTemperatureC,
    safeTransferTemperatureC: PHYSICAL_LIME_KILN_SAFE_TRANSFER_TEMPERATURE_C,
  })) ];
  const completedCycle: PhysicalLimeKilnThermalCompletedCycle = {
    workOrderId: order.id,
    recipeId: order.recipeId,
    startedTick: order.startedTick,
    completedTick: source.worldTick,
    batchCount: order.batchCount,
    peakTemperatureC: cycle?.peakTemperatureC ?? profile.kilnTemperatureC,
    residenceAbove900TicksPerBatch: outcome.residenceAbove900TicksPerBatch,
    residenceAbove1000TicksPerBatch: outcome.residenceAbove1000TicksPerBatch,
    grossFuelEnergyMj: round(outcome.grossFuelEnergyMj, 4),
    usefulFuelEnergyMj: round(outcome.usefulFuelEnergyMj, 4),
    requiredProcessEnergyMj: round(outcome.requiredProcessEnergyMj, 4),
    fuelWetMassGrams: round(outcome.fuelWetMassGrams, 2),
    fuelDryMatterGrams: round(outcome.fuelDryMatterGrams, 2),
    co2ReleasedGrams: round(outcome.totalCo2ReleasedGrams, 2),
    productMassGrams: round(outputItems.reduce((sum, item) => sum
      + (item.massKgPerUnit ?? source.definitions[item.definitionId].unitMassKg) * item.quantity * 1000, 0), 2),
    fuelItemIds: fuelItems.map(item => item.id).sort(),
    feedItemIds: feedItems.map(item => item.id).sort(),
    outputItemIds,
    profile,
    samples: cycle?.samples ?? [],
    phase: 'cooling',
  };
  const nextThermal = {
    ...(industry.kilnThermal ?? {}),
    activeCycle: undefined,
    lastCompletedCycle: completedCycle,
    coolingLots,
    lastProcessedTick: source.worldTick,
  };
  return { ...source, worldVersion: source.worldVersion + 1,
    limeIndustry: { ...industry, kilnThermal: nextThermal } };
}

export function getPhysicalLimeKilnCoolingBlock(
  source: PhysicalWorldState,
  selectedInputItemIds: readonly string[],
): string | undefined {
  const selected = new Set(selectedInputItemIds);
  return (source.limeIndustry?.kilnThermal?.coolingLots ?? [])
    .filter(lot => lot.currentTemperatureC > lot.safeTransferTemperatureC)
    .map(lot => lot.itemId)
    .filter(itemId => selected.has(itemId))
    .sort()[0];
}

export function getPhysicalLimeKilnCoolingStatus(source: PhysicalWorldState): {
  activeCycle?: PhysicalLimeKilnThermalCycle;
  coolingLots: readonly { itemId: string; currentTemperatureC: number; safeTransferTemperatureC: number }[];
  lastCompletedCycle?: PhysicalLimeKilnThermalCompletedCycle;
} {
  const thermal = source.limeIndustry?.kilnThermal;
  return {
    ...(thermal?.activeCycle ? { activeCycle: thermal.activeCycle } : {}),
    coolingLots: (thermal?.coolingLots ?? []).map(lot => ({
      itemId: lot.itemId, currentTemperatureC: lot.currentTemperatureC,
      safeTransferTemperatureC: lot.safeTransferTemperatureC,
    })),
    ...(thermal?.lastCompletedCycle ? { lastCompletedCycle: thermal.lastCompletedCycle } : {}),
  };
}
