/**
 * Physical organic-waste recovery and compost maturation for Basse-Rive.
 * Feedstock, compost bags and turning tools remain real ItemEntities. This
 * module stores only process state keyed by the exact compost ItemEntity ID.
 */
import {
  getContainerLoad,
  getReservedHaulCapacity,
  getReservedItemQuantity,
  getReservedOutputCapacity,
  validatePhysicalWorldInvariants,
  type CommandReceipt,
  type ContainerEntity,
  type ItemDefinition,
  type PhysicalOrganicCompostBatch,
  type PhysicalRecipeDefinition,
  type PhysicalWorldErrorCode,
  type PhysicalWorldEvent,
  type PhysicalWorldState,
  type TransferItemResult,
  type WorldVector3,
} from './physicalWorldCore';
import type { PhysicalWorldDomainContext } from './physicalWorldCommands';
import { HEMP_SEED_PROCESSING_POSITIONS } from './physicalHempIndustry';
import { HEMP_SEED_CHAFF_DEFINITION_ID } from './physicalAgriculture';
import { HEMP_DECORTICATION_DUST_ID, HEMP_SEED_HULLS_ID, HEMP_SEED_PROCESSING_FINES_ID, HEMP_SEED_KITCHEN_SCRAPS_ID } from './physicalHempIndustry';
import { HEMP_LOGISTICS_DISPATCHER_ID } from './physicalHempIndustry';
import { PHYSICAL_COMPOST_WATER_ITEM_ID } from './physicalWorldItemIds';
import { PHYSICAL_COMPOST_ITEM_ID } from './physicalCompostTypes';
export { PHYSICAL_COMPOST_ITEM_ID } from './physicalCompostTypes';

export const PHYSICAL_COMPOST_STATION_ID = 'basse-rive-organic-composter';
export const PHYSICAL_COMPOST_INPUT_ID = `${PHYSICAL_COMPOST_STATION_ID}-input`;
export const PHYSICAL_COMPOST_OUTPUT_ID = `${PHYSICAL_COMPOST_STATION_ID}-output`;
export const PHYSICAL_COMPOST_ACTOR_ID = `automation:${PHYSICAL_COMPOST_STATION_ID}`;
export const PHYSICAL_COMPOST_GARDEN_TOOL_ID = 'outil_jardin';
export const PHYSICAL_COMPOST_WATER_SOURCE_ID = 'basse-rive-compost-well';
export { PHYSICAL_COMPOST_WATER_ITEM_ID } from './physicalWorldItemIds';
export const PHYSICAL_COMPOST_WATER_VESSEL_ID = 'seau_arrosage_compost';
export const PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID = 'basse-rive-compost-equipment';
export const PHYSICAL_COMPOST_EQUIPMENT_POSITION: WorldVector3 = { x: 7.0, y: -0.08, z: -29.1 };
export const PHYSICAL_COMPOST_EQUIPMENT_INTERACTION_POSITION: WorldVector3 = { x: 7.0, y: -0.08, z: -28.35 };
export const PHYSICAL_COMPOST_WATER_DRAW_MILLILITRES = 1000;
/** Base process reserve retained for the compost/paper water route. */
export const PHYSICAL_COMPOST_WATER_SHARED_RESERVE_ML = 500;
/** Non-negotiable source-wide floor: the automated lime-yard worker must retain 1.5 L in the natural spring. */
export const PHYSICAL_COMPOST_WATER_SOURCE_RESERVE_ML = 1_500;
export const PHYSICAL_COMPOST_TARGET_MOISTURE_PERCENT = 58;
export const PHYSICAL_COMPOST_WATER_SOURCE_POSITION: WorldVector3 = { x: 5.7, y: -0.08, z: -27.45 };
export const PHYSICAL_COMPOST_WATER_INTERACTION_POSITION: WorldVector3 = { x: 5.7, y: -0.08, z: -26.48 };
export const PHYSICAL_COMPOST_SPOILED_GALETTE_ID = 'galette_chanvre_perimee_compost';
export const PHYSICAL_COMPOST_RECIPE_SPOILED_FOOD = 'organic-composting-spoiled-hemp-food';
export const PHYSICAL_COMPOST_RECIPE_KITCHEN_SCRAPS = 'organic-composting-kitchen-scraps';
export const PHYSICAL_COMPOST_RECIPE_SEED_CHAFF = 'organic-composting-hemp-seed-chaff';
export const PHYSICAL_COMPOST_RECIPE_PROCESSING_FINES = 'organic-composting-hemp-fines';
export const PHYSICAL_COMPOST_RECIPE_HULLS = 'organic-composting-hemp-hulls';
export const PHYSICAL_COMPOST_RECIPE_DECORTICATION_DUST = 'organic-composting-hemp-decortication-dust';
export const PHYSICAL_COMPOST_RECIPE_IDS = [
  PHYSICAL_COMPOST_RECIPE_SPOILED_FOOD,
  PHYSICAL_COMPOST_RECIPE_KITCHEN_SCRAPS,
  PHYSICAL_COMPOST_RECIPE_SEED_CHAFF,
  PHYSICAL_COMPOST_RECIPE_PROCESSING_FINES,
  PHYSICAL_COMPOST_RECIPE_HULLS,
  PHYSICAL_COMPOST_RECIPE_DECORTICATION_DUST,
] as const;

const COMPOST_DURATION_TICKS = 24;
const COMPOST_ACTIVE_MOISTURE_MIN = 45;
const COMPOST_ACTIVE_MOISTURE_MAX = 65;
const COMPOST_AERATION_DEBT_LIMIT = 8;
const COMPOST_TURN_READY_DEBT = 5;
const COMPOST_MATURITY_STEP = 4;
const COMPOST_TOOL_WEAR_PER_TURN = 1;
const COMPOST_WATER_SOURCE_CAPACITY_ML = 12_000;
const COMPOST_WATER_SOURCE_RECHARGE_ML_PER_TICK = 125;
const COMPOST_WATER_FRESH_STARTER_RESERVE_ML = 4_000;
const COMPOST_POSITION = HEMP_SEED_PROCESSING_POSITIONS[PHYSICAL_COMPOST_STATION_ID]
  ?? { x: 8.6, y: -0.08, z: -26.4 };

const compostDefinition: ItemDefinition = {
  id: PHYSICAL_COMPOST_ITEM_ID,
  maxStack: 20,
  unitMassKg: 0.045,
  unitVolumeLitres: 0.04,
  tags: ['material', 'bio', 'soil-amendment', 'agriculture-input', 'compost'],
};

const staleFoodDefinition: ItemDefinition = {
  id: PHYSICAL_COMPOST_SPOILED_GALETTE_ID,
  maxStack: 12,
  unitMassKg: 0.115,
  unitVolumeLitres: 0.15,
  tags: ['material', 'organic-waste', 'food-waste', 'compost-input', 'hemp'],
};

const compostWaterDefinition: ItemDefinition = {
  id: PHYSICAL_COMPOST_WATER_ITEM_ID,
  maxStack: 1000,
  unitMassKg: 0.001,
  unitVolumeLitres: 0.001,
  tags: ['material', 'liquid', 'water', 'compost-water', 'agriculture-input', 'industrial-process-water', 'paper-pulp-water'],
};

const gardenToolDefinition: ItemDefinition = {
  id: PHYSICAL_COMPOST_GARDEN_TOOL_ID,
  maxStack: 1,
  unitMassKg: 1.1,
  unitVolumeLitres: 1.5,
  tags: ['tool', 'tool:garden', 'household-good'],
};

const compostWaterVesselDefinition: ItemDefinition = {
  id: PHYSICAL_COMPOST_WATER_VESSEL_ID, maxStack: 1, unitMassKg: 0.45, unitVolumeLitres: 1.2,
  tags: ['tool', 'tool:water-container', 'water-container', 'household-good'],
};

const recipes: readonly PhysicalRecipeDefinition[] = [
  {
    id: PHYSICAL_COMPOST_RECIPE_SPOILED_FOOD,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: PHYSICAL_COMPOST_SPOILED_GALETTE_ID, quantity: 1 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 2 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'documented-loss', declaredMassKg: 0.025, reason: 'composting-moisture-and-volatile-loss' },
    outputQualityMode: 'weighted-average', outputMoisturePercent: 58,
  },
  {
    id: PHYSICAL_COMPOST_RECIPE_KITCHEN_SCRAPS,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: HEMP_SEED_KITCHEN_SCRAPS_ID, quantity: 5 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 1 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'documented-loss', declaredMassKg: 0.005, reason: 'composting-moisture-and-volatile-loss' },
    outputQualityMode: 'weighted-average', outputMoisturePercent: 58,
  },
  {
    id: PHYSICAL_COMPOST_RECIPE_SEED_CHAFF,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: HEMP_SEED_CHAFF_DEFINITION_ID, quantity: 3 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 1 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 52,
  },
  {
    id: PHYSICAL_COMPOST_RECIPE_PROCESSING_FINES,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: HEMP_SEED_PROCESSING_FINES_ID, quantity: 9 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 1 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 50,
  },
  {
    id: PHYSICAL_COMPOST_RECIPE_HULLS,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: HEMP_SEED_HULLS_ID, quantity: 1 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 1 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 55,
  },
  {
    id: PHYSICAL_COMPOST_RECIPE_DECORTICATION_DUST,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: HEMP_DECORTICATION_DUST_ID, quantity: 3 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 2 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 54,
  },
];

function buffer(
  id: string,
  kind: ContainerEntity['kind'],
  position: WorldVector3,
  interactionPosition: WorldVector3,
  allowedTags: readonly string[],
): ContainerEntity {
  return {
    id, kind, itemIds: [], capacityMassKg: 36, capacityVolumeLitres: 48, maxSlots: 32,
    access: { policy: 'open' }, allowedTags, position: { ...position }, interactionPosition: { ...interactionPosition }, version: 0,
  };
}

function isCompostItem(item: PhysicalWorldState['items'][string] | undefined): boolean {
  return item?.definitionId === PHYSICAL_COMPOST_ITEM_ID;
}

function legacyBatch(itemId: string, item: NonNullable<PhysicalWorldState['items'][string]>, worldTick: number): PhysicalOrganicCompostBatch {
  return {
    itemId, stationId: PHYSICAL_COMPOST_STATION_ID, recipeId: 'legacy-compost-lot', stage: 'mature',
    moisturePercent: item.moisturePercent ?? 35, temperatureC: 25, maturityPercent: 100,
    contaminationGrade: 'clean', contaminationReasons: [], turnCount: 0, aerationDebt: 0,
    startedTick: worldTick, lastUpdatedTick: worldTick, legacy: true, version: 0,
  };
}

/** Additive/idempotent. Adds definitions and empty buffers; never creates waste, tools or compost stock. */
export function ensurePhysicalOrganicCompostInfrastructure(source: PhysicalWorldState): PhysicalWorldState {
  const position = COMPOST_POSITION;
  const layout = {
    inputPosition: { x: position.x - 0.9, y: position.y, z: position.z + 0.2 },
    inputAccess: { x: position.x - 0.9, y: position.y, z: position.z + 0.85 },
    outputPosition: { x: position.x + 0.9, y: position.y, z: position.z + 0.2 },
    outputAccess: { x: position.x + 0.9, y: position.y, z: position.z + 0.85 },
  };
  const definitions = { ...source.definitions };
  definitions[PHYSICAL_COMPOST_ITEM_ID] ??= compostDefinition;
  definitions[PHYSICAL_COMPOST_SPOILED_GALETTE_ID] ??= staleFoodDefinition;
  definitions[PHYSICAL_COMPOST_GARDEN_TOOL_ID] ??= gardenToolDefinition;
  const existingWaterDefinition = definitions[PHYSICAL_COMPOST_WATER_ITEM_ID];
  definitions[PHYSICAL_COMPOST_WATER_ITEM_ID] = existingWaterDefinition
    ? { ...existingWaterDefinition, tags: [...new Set([...existingWaterDefinition.tags, 'industrial-process-water', 'paper-pulp-water'])] }
    : compostWaterDefinition;
  definitions[PHYSICAL_COMPOST_WATER_VESSEL_ID] ??= compostWaterVesselDefinition;
  const containers = { ...source.containers };
  containers[PHYSICAL_COMPOST_INPUT_ID] ??= buffer(PHYSICAL_COMPOST_INPUT_ID, 'workbench-input', layout.inputPosition, layout.inputAccess, ['compost-input', 'organic-waste']);
  containers[PHYSICAL_COMPOST_OUTPUT_ID] ??= buffer(PHYSICAL_COMPOST_OUTPUT_ID, 'workbench-output', layout.outputPosition, layout.outputAccess, ['soil-amendment', 'compost']);
  containers[PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID] ??= {
    id: PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID, kind: 'chest', itemIds: [], capacityMassKg: 35, capacityVolumeLitres: 50, maxSlots: 16,
    access: { policy: 'open' }, allowedTags: ['tool:garden', 'tool:water-container'],
    position: { ...PHYSICAL_COMPOST_EQUIPMENT_POSITION }, interactionPosition: { ...PHYSICAL_COMPOST_EQUIPMENT_INTERACTION_POSITION }, version: 0,
  };
  const workstations = { ...(source.workstations ?? {}) };
  const existing = workstations[PHYSICAL_COMPOST_STATION_ID];
  const recipesMap = { ...(source.recipes ?? {}) };
  for (const recipe of recipes) {
    const oldRecipe = recipesMap[recipe.id];
    recipesMap[recipe.id] = oldRecipe ? { ...oldRecipe, outputMoisturePercent: recipe.outputMoisturePercent } : recipe;
  }
  const actor = source.actors[PHYSICAL_COMPOST_ACTOR_ID]
    ?? { id: PHYSICAL_COMPOST_ACTOR_ID, position: { ...position }, interactionRangeMetres: 3.5 };
  workstations[PHYSICAL_COMPOST_STATION_ID] = {
    id: PHYSICAL_COMPOST_STATION_ID,
    tags: ['organic-composting'],
    position: { ...position },
    inputContainerId: PHYSICAL_COMPOST_INPUT_ID,
    outputContainerId: PHYSICAL_COMPOST_OUTPUT_ID,
    access: { policy: 'open' },
    active: existing?.active ?? true,
    condition: existing?.condition ?? 100,
    version: existing?.version ?? 0,
    ...(existing?.lastSupplyRequestedTick !== undefined ? { lastSupplyRequestedTick: existing.lastSupplyRequestedTick } : {}),
    autoSupply: existing?.autoSupply ?? {
      enabled: true,
      recipeId: PHYSICAL_COMPOST_RECIPE_SPOILED_FOOD,
      recipeIds: [...PHYSICAL_COMPOST_RECIPE_IDS],
      targetBatches: 1,
      priority: 58,
      dispatcherActorId: HEMP_LOGISTICS_DISPATCHER_ID,
      sourceContainerKinds: ['shelf', 'chest', 'generic', 'cargo', 'workbench-output', 'market'],
      autoStart: true,
    },
  };

  const batches: Record<string, PhysicalOrganicCompostBatch> = { ...(source.organicCompost?.batches ?? {}) };
  for (const item of Object.values(source.items)) {
    if (isCompostItem(item) && !batches[item.id]) batches[item.id] = legacyBatch(item.id, item, source.worldTick);
  }
  const existingCompost = source.organicCompost;
  const waterSource = existingCompost?.waterSource ?? {
    id: PHYSICAL_COMPOST_WATER_SOURCE_ID,
    position: { ...PHYSICAL_COMPOST_WATER_SOURCE_POSITION },
    interactionPosition: { ...PHYSICAL_COMPOST_WATER_INTERACTION_POSITION },
    // A brand-new world starts beside a finite natural spring. Existing v14 saves
    // receive an empty source node; they must wait for real seep recharge.
    availableMillilitres: !existingCompost && source.worldTick === 0 ? COMPOST_WATER_FRESH_STARTER_RESERVE_ML : 0,
    capacityMillilitres: COMPOST_WATER_SOURCE_CAPACITY_ML,
    rechargeMillilitresPerTick: COMPOST_WATER_SOURCE_RECHARGE_ML_PER_TICK,
    lastRechargeTick: source.worldTick, version: 0,
  };
  const organicCompostNext = { ...(existingCompost ?? {}), batches, waterSource, workerJobs: existingCompost?.workerJobs ?? {}, workerNotices: existingCompost?.workerNotices ?? {} };

  const unchanged = source.definitions[PHYSICAL_COMPOST_ITEM_ID]
    && source.definitions[PHYSICAL_COMPOST_SPOILED_GALETTE_ID]
    && source.definitions[PHYSICAL_COMPOST_GARDEN_TOOL_ID]
    && source.definitions[PHYSICAL_COMPOST_WATER_ITEM_ID]?.tags.includes('industrial-process-water')
    && source.definitions[PHYSICAL_COMPOST_WATER_ITEM_ID]?.tags.includes('paper-pulp-water')
    && source.definitions[PHYSICAL_COMPOST_WATER_VESSEL_ID]
    && source.containers[PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID]
    && source.containers[PHYSICAL_COMPOST_INPUT_ID]
    && source.containers[PHYSICAL_COMPOST_OUTPUT_ID]
    && source.workstations?.[PHYSICAL_COMPOST_STATION_ID]
    && source.actors[PHYSICAL_COMPOST_ACTOR_ID]
    && source.organicCompost
    && source.organicCompost.waterSource
    && source.organicCompost.workerJobs && source.organicCompost.workerNotices
    && Object.keys(batches).length === Object.keys(source.organicCompost.batches).length
    && PHYSICAL_COMPOST_RECIPE_IDS.every(id => source.recipes?.[id]?.outputMoisturePercent === recipesMap[id]?.outputMoisturePercent);
  if (unchanged) return source;
  return {
    ...source,
    worldVersion: source.worldVersion + 1,
    definitions,
    containers,
    workstations,
    recipes: recipesMap,
    actors: { ...source.actors, [actor.id]: actor },
    organicCompost: organicCompostNext,
  };
}

function distance(a: WorldVector3, b: WorldVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function stableHash(value: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return hash.toString(16).padStart(16, '0');
}

function contaminationFromInputs(state: PhysicalWorldState, output: PhysicalWorldState['items'][string]): {
  grade: PhysicalOrganicCompostBatch['contaminationGrade']; reasons: string[];
} {
  const reasons = new Set<string>();
  let grade: PhysicalOrganicCompostBatch['contaminationGrade'] = 'clean';
  for (const entry of output.provenance) {
    if (entry.startsWith('contaminant:rejected') || entry.startsWith('contamination:rejected')) {
      grade = 'rejected'; reasons.add(entry);
    } else if (entry.startsWith('contaminant:contaminated') || entry.startsWith('contamination:contaminated')) {
      if (grade !== 'rejected') grade = 'contaminated';
      reasons.add(entry);
    } else if (entry.startsWith('contaminant:trace') || entry.startsWith('contamination:trace')) {
      if (grade === 'clean') grade = 'trace';
      reasons.add(entry);
    }
    if (entry.startsWith('input:')) {
      const input = state.items[entry.slice('input:'.length)];
      const definition = input ? state.definitions[input.definitionId] : undefined;
      if (definition?.tags.includes('compost-contaminant')) {
        if (grade !== 'rejected') grade = 'contaminated';
        reasons.add(`feedstock:${input?.definitionId ?? 'unknown'}:compost-contaminant`);
      }
      if (definition?.tags.includes('compost-rejected')) {
        grade = 'rejected';
        reasons.add(`feedstock:${input?.definitionId ?? 'unknown'}:compost-rejected`);
      }
      if (input?.provenance.some(value => value.startsWith('contaminant:rejected') || value.startsWith('contamination:rejected'))) {
        grade = 'rejected'; reasons.add(`input:${input.id}:rejected`);
      } else if (input?.provenance.some(value => value.startsWith('contaminant:contaminated') || value.startsWith('contamination:contaminated'))) {
        if (grade !== 'rejected') grade = 'contaminated';
        reasons.add(`input:${input.id}:contaminated`);
      } else if (input?.provenance.some(value => value.startsWith('contaminant:trace') || value.startsWith('contamination:trace'))) {
        if (grade === 'clean') grade = 'trace';
        reasons.add(`input:${input.id}:trace`);
      }
    }
  }
  return { grade, reasons: [...reasons].sort() };
}

/** Register only output ItemEntities explicitly named by a completed recipe event. */
export function registerPhysicalCompostBatchesFromEvents(
  source: PhysicalWorldState,
  events: readonly PhysicalWorldEvent[],
): PhysicalWorldState {
  const workstation = source.workstations?.[PHYSICAL_COMPOST_STATION_ID];
  const output = workstation ? source.containers[workstation.outputContainerId] : undefined;
  if (!output) return source;
  const batches: Record<string, PhysicalOrganicCompostBatch> = { ...(source.organicCompost?.batches ?? {}) };
  const newEvents: PhysicalWorldEvent[] = [];
  for (const event of events) {
    if (event.type !== 'RecipeCompleted' || !event.recipeId || !event.entityIds?.includes(PHYSICAL_COMPOST_STATION_ID)) continue;
    for (const itemId of event.entityIds) {
      const item = source.items[itemId];
      if (!isCompostItem(item) || !output.itemIds.includes(itemId) || batches[itemId]) continue;
      const contamination = contaminationFromInputs(source, item);
      const moisturePercent = item.moisturePercent ?? 55;
      const definition = source.definitions[item.definitionId];
      const massGramsPerUnit = (item.massKgPerUnit ?? definition?.unitMassKg ?? 0.045) * 1000;
      const waterMassGramsPerUnit = massGramsPerUnit * moisturePercent / 100;
      const dryMassGramsPerUnit = massGramsPerUnit - waterMassGramsPerUnit;
      const quarantined = contamination.grade === 'contaminated' || contamination.grade === 'rejected';
      const batch: PhysicalOrganicCompostBatch = {
        itemId, stationId: PHYSICAL_COMPOST_STATION_ID, recipeId: event.recipeId,
        stage: quarantined ? 'quarantined' : 'active', moisturePercent,
        temperatureC: quarantined ? 25 : 42, maturityPercent: 0,
        contaminationGrade: contamination.grade, contaminationReasons: contamination.reasons,
        turnCount: 0, aerationDebt: 0, startedTick: source.worldTick, lastUpdatedTick: source.worldTick,
        dryMassGramsPerUnit, waterMassGramsPerUnit, version: 0,
      };
      batches[itemId] = batch;
      const eventId = `event:compost-register:${stableHash(event.commandId)}:${stableHash(itemId)}`;
      newEvents.push({
        schemaVersion: 1, eventId, commandId: event.commandId, sequence: source.events.length + newEvents.length + 1,
        worldTick: source.worldTick, type: quarantined ? 'CompostBatchQuarantined' : 'CompostBatchRegistered',
        actorId: event.actorId, itemId, entityIds: [itemId, PHYSICAL_COMPOST_STATION_ID], recipeId: event.recipeId,
      });
    }
  }
  if (newEvents.length === 0) return source;
  return {
    ...source, worldVersion: source.worldVersion + 1,
    organicCompost: { ...(source.organicCompost ?? {}), batches }, events: [...source.events, ...newEvents],
  };
}

/** Advances compost biology and natural spring recharge once per logical world tick, never per render frame. */
export function advancePhysicalOrganicCompostBatches(source: PhysicalWorldState): PhysicalWorldState {
  const compostState = source.organicCompost;
  if (!compostState) return source;
  const current = compostState.batches ?? {};
  const workstation = source.workstations?.[PHYSICAL_COMPOST_STATION_ID];
  const output = workstation ? source.containers[workstation.outputContainerId] : undefined;
  const batches: Record<string, PhysicalOrganicCompostBatch> = { ...current };
  const newEvents: PhysicalWorldEvent[] = [];
  let changed = false;
  if (output) for (const [itemId, previous] of Object.entries(current)) {
    const item = source.items[itemId];
    const remainsOnMaturationYard = item?.location.kind === 'container'
      && item.location.containerId === output.id && output.itemIds.includes(itemId);
    if (!remainsOnMaturationYard || previous.lastUpdatedTick >= source.worldTick
        || previous.stage === 'mature' || previous.stage === 'quarantined') continue;
    const moistureInRange = previous.moisturePercent >= COMPOST_ACTIVE_MOISTURE_MIN
      && previous.moisturePercent <= COMPOST_ACTIVE_MOISTURE_MAX;
    const aerationReady = previous.aerationDebt <= COMPOST_AERATION_DEBT_LIMIT;
    const canMature = moistureInRange && aerationReady;
    const step = previous.contaminationGrade === 'trace' ? COMPOST_MATURITY_STEP * 0.65 : COMPOST_MATURITY_STEP;
    const maturityPercent = canMature ? Math.min(100, previous.maturityPercent + step) : previous.maturityPercent;
    const stage = maturityPercent >= 100 ? 'mature' : maturityPercent >= 65 ? 'curing' : 'active';
    const temperatureC = stage === 'active'
      ? Math.min(62, 42 + (maturityPercent / 65) * 20)
      : stage === 'curing' ? Math.max(32, 62 - ((maturityPercent - 65) / 35) * 30) : 32;
    const next: PhysicalOrganicCompostBatch = {
      ...previous, stage, maturityPercent: Math.round(maturityPercent * 10) / 10,
      temperatureC: Math.round(temperatureC * 10) / 10,
      aerationDebt: Math.min(12, previous.aerationDebt + 1),
      lastUpdatedTick: source.worldTick, version: previous.version + 1,
    };
    if (stage === 'mature') {
      const eventId = `event:compost-mature:${stableHash(itemId)}:${source.worldTick}`;
      newEvents.push({
        schemaVersion: 1, eventId, commandId: `compost-mature:${itemId}:${source.worldTick}`,
        sequence: source.events.length + newEvents.length + 1, worldTick: source.worldTick,
        type: 'CompostBatchMatured', actorId: PHYSICAL_COMPOST_ACTOR_ID, itemId,
        entityIds: [itemId, PHYSICAL_COMPOST_STATION_ID], recipeId: previous.recipeId,
      });
    }
    batches[itemId] = next;
    changed = true;
  }

  let waterSource = compostState.waterSource;
  if (waterSource && source.worldTick > waterSource.lastRechargeTick) {
    const elapsedTicks = source.worldTick - waterSource.lastRechargeTick;
    const requestedRecharge = elapsedTicks * waterSource.rechargeMillilitresPerTick;
    const recharged = Math.min(waterSource.capacityMillilitres - waterSource.availableMillilitres, requestedRecharge);
    if (recharged > 0 || waterSource.lastRechargeTick !== source.worldTick) {
      waterSource = { ...waterSource, availableMillilitres: waterSource.availableMillilitres + recharged,
        lastRechargeTick: source.worldTick, version: waterSource.version + 1 };
      changed = true;
      if (recharged > 0) {
        const commandId = `compost-water-recharge:${waterSource.id}:${source.worldTick}`;
        newEvents.push({ schemaVersion: 1, eventId: `event:${commandId}`, commandId,
          sequence: source.events.length + newEvents.length + 1, worldTick: source.worldTick,
          type: 'CompostWaterSourceRecharged', actorId: PHYSICAL_COMPOST_ACTOR_ID,
          quantity: recharged, entityIds: [waterSource.id],
        });
      }
    }
  }
  if (!changed) return source;
  const nextState: PhysicalWorldState = {
    ...source, worldVersion: source.worldVersion + 1,
    organicCompost: { ...compostState, batches, ...(waterSource ? { waterSource } : {}) },
    events: newEvents.length ? [...source.events, ...newEvents] : source.events,
  };
  const invariantErrors = validatePhysicalWorldInvariants(nextState);
  return invariantErrors.length === 0 ? nextState : source;
}


/** Exact whole-millilitre water requirement for the same mass equation used by hydration. */
export function getRequiredPhysicalCompostWaterMillilitres(
  source: PhysicalWorldState, itemId: string, targetMoisturePercent = PHYSICAL_COMPOST_TARGET_MOISTURE_PERCENT,
): number | null {
  const item = source.items[itemId];
  const batch = source.organicCompost?.batches[itemId];
  const definition = item ? source.definitions[item.definitionId] : undefined;
  if (!item || !batch || !isCompostItem(item) || !definition || !Number.isFinite(targetMoisturePercent)
      || targetMoisturePercent <= batch.moisturePercent || targetMoisturePercent >= 100) return null;
  const mass = (item.massKgPerUnit ?? definition.unitMassKg) * 1000;
  const waterNow = batch.waterMassGramsPerUnit ?? mass * batch.moisturePercent / 100;
  const dry = batch.dryMassGramsPerUnit ?? mass - waterNow;
  if (!(dry > 0)) return null;
  const targetWater = dry * targetMoisturePercent / (100 - targetMoisturePercent);
  return Math.max(1, Math.ceil((targetWater - waterNow) * item.quantity - 1e-7));
}

export interface DrawPhysicalCompostWaterCommand {
  type: 'draw-physical-compost-water';
  commandId: string;
  actorId: string;
  destinationContainerId: string;
  quantityMillilitres: number;
  /** When supplied, a real physical water vessel must be in the carrier container. */
  waterVesselItemId?: string;
  expectedWorldVersion: number;
  /** Minimum natural-well reserve left after the draw; shared by all autonomous consumers. */
  minimumRemainingMillilitres?: number;
}

export interface HydratePhysicalCompostBatchCommand {
  type: 'hydrate-physical-compost-batch';
  commandId: string;
  actorId: string;
  itemId: string;
  waterItemId: string;
  waterContainerId: string;
  targetMoisturePercent?: number;
  waterVesselItemId?: string;
  workerJobId?: string;
  expectedWorldVersion: number;
}

function canAccessContainer(actorId: string, container: ContainerEntity): boolean {
  return container.access.policy === 'open'
    || (container.access.policy === 'owner' && container.access.ownerId === actorId)
    || (container.access.policy === 'allowlist' && container.access.actorIds.includes(actorId));
}

function makeReceipt(commandId: string, commandFingerprint: string, resultingWorldVersion: number,
  eventId: string, affectedEntityIds: readonly string[]): CommandReceipt {
  return { commandId, success: true, eventIds: [eventId], resultingWorldVersion, commandFingerprint, affectedEntityIds };
}

/** Draws water from the finite natural spring; the water itself is a real, mass-bearing ItemEntity. */
export function drawPhysicalCompostWater(
  source: PhysicalWorldState,
  command: DrawPhysicalCompostWaterCommand,
  context: PhysicalWorldDomainContext,
): TransferItemResult {
  const commandFingerprint = JSON.stringify(command);
  const replay = commandReplay(source, command.commandId, commandFingerprint);
  if (replay) return replay;
  if (!command.commandId.trim() || command.commandId.length > 160 || !command.actorId.trim()
      || (command.minimumRemainingMillilitres !== undefined && (!Number.isSafeInteger(command.minimumRemainingMillilitres) || command.minimumRemainingMillilitres < 0))
      || !Number.isSafeInteger(command.expectedWorldVersion) || command.expectedWorldVersion < 0
      || !Number.isSafeInteger(command.quantityMillilitres) || command.quantityMillilitres < 1
      || command.quantityMillilitres > PHYSICAL_COMPOST_WATER_DRAW_MILLILITRES) {
    return fail(source, command.commandId || 'invalid-command', 'INVALID_COMMAND', 'Quantité de puisage invalide (1 à 1 000 ml).');
  }
  if (command.expectedWorldVersion !== source.worldVersion) return fail(source, command.commandId, 'STALE_WORLD_VERSION', 'Le monde a changé ; inspecte de nouveau le puits.');
  const actor = source.actors[command.actorId];
  if (!actor) return fail(source, command.commandId, 'ACTOR_NOT_FOUND', 'Acteur introuvable.');
  const waterSource = source.organicCompost?.waterSource;
  if (!waterSource || waterSource.id !== PHYSICAL_COMPOST_WATER_SOURCE_ID) return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'La source d’eau du compost est indisponible.');
  if (distance(actor.position, waterSource.interactionPosition) > actor.interactionRangeMetres + 0.035) return fail(source, command.commandId, 'OUT_OF_RANGE', 'Approche-toi du puits pour prélever de l’eau.');
  if (!context.hasLineOfSightToPosition(actor, waterSource.interactionPosition)) return fail(source, command.commandId, 'NO_LINE_OF_SIGHT', 'Le puits est masqué ou inaccessible.');
  const remainingAfterDraw = waterSource.availableMillilitres - command.quantityMillilitres;
  // The domain-wide floor is enforced by the transaction boundary, not trusted
  // to each caller. A specialized consumer may request an even higher reserve,
  // but no caller (including the player UI) can lower the shared spring floor.
  const minimumRemaining = Math.max(
    PHYSICAL_COMPOST_WATER_SOURCE_RESERVE_ML,
    PHYSICAL_COMPOST_WATER_SHARED_RESERVE_ML,
    command.minimumRemainingMillilitres ?? 0,
  );
  if (waterSource.availableMillilitres < command.quantityMillilitres || remainingAfterDraw < minimumRemaining) {
    return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', `Réserve d’eau partagée insuffisante · ${waterSource.availableMillilitres} ml disponibles, ${minimumRemaining} ml à préserver.`);
  }
  const destination = source.containers[command.destinationContainerId];
  if (!destination || !canAccessContainer(actor.id, destination)) return fail(source, command.commandId, 'NO_ACCESS', 'Le récipient de transport ne t’appartient pas ou est inaccessible.');
  if (command.waterVesselItemId) {
    const vessel = source.items[command.waterVesselItemId];
    const vesselDefinition = vessel ? source.definitions[vessel.definitionId] : undefined;
    if (!vessel || vessel.definitionId !== PHYSICAL_COMPOST_WATER_VESSEL_ID || vessel.quantity !== 1
        || vessel.location.kind !== 'container' || vessel.location.containerId !== destination.id
        || !destination.itemIds.includes(vessel.id) || !vesselDefinition?.tags.includes('tool:water-container')
        || vessel.condition < 1 || getReservedItemQuantity(source, vessel.id) > 0) {
      return fail(source, command.commandId, 'MISSING_TOOL', 'Un récipient d’eau physique en bon état doit être transporté jusqu’au puits.');
    }
  }
  const definition = source.definitions[PHYSICAL_COMPOST_WATER_ITEM_ID];
  const load = getContainerLoad(source, destination.id);
  if (!definition || !load) return fail(source, command.commandId, 'WORLD_INVARIANT_FAILED', 'Le récipient ou la définition de l’eau est invalide.');
  if (destination.allowedTags?.length && !definition.tags.some(tag => destination.allowedTags?.includes(tag))) return fail(source, command.commandId, 'TAG_NOT_ACCEPTED', 'Ce récipient ne peut pas transporter d’eau.');
  const reservedOutput = getReservedOutputCapacity(source, destination.id);
  const reservedHaul = getReservedHaulCapacity(source, destination.id);
  const massKg = definition.unitMassKg * command.quantityMillilitres;
  const volumeLitres = definition.unitVolumeLitres * command.quantityMillilitres;
  if (load.massKg + reservedOutput.massKg + reservedHaul.massKg + massKg > destination.capacityMassKg + 1e-6) return fail(source, command.commandId, 'CAPACITY_MASS_EXCEEDED', 'Le sac ne peut pas porter davantage d’eau.');
  if (load.volumeLitres + reservedOutput.volumeLitres + reservedHaul.volumeLitres + volumeLitres > destination.capacityVolumeLitres + 1e-6) return fail(source, command.commandId, 'CAPACITY_VOLUME_EXCEEDED', 'Le sac ne peut pas contenir davantage d’eau.');
  if (load.slots + reservedOutput.slots + reservedHaul.slots + 1 > destination.maxSlots) return fail(source, command.commandId, 'CAPACITY_SLOTS_EXCEEDED', 'Aucun emplacement libre pour le récipient d’eau.');
  const itemId = `compost-water-${stableHash(command.commandId)}`;
  if (source.items[itemId]) return fail(source, command.commandId, 'ITEM_ID_CONFLICT', 'Ce puisage possède déjà un objet associé.');
  const item = {
    id: itemId, definitionId: PHYSICAL_COMPOST_WATER_ITEM_ID, quantity: command.quantityMillilitres,
    location: { kind: 'container' as const, containerId: destination.id }, condition: 100, ownerId: actor.id,
    provenance: [`world-node:${waterSource.id}`, `water-draw:${command.commandId}`, 'unit:millilitre'], version: 0,
  };
  const eventId = `event:compost-water-drawn:${stableHash(command.commandId)}`;
  const nextWorldVersion = source.worldVersion + 1;
  const nextSource = { ...waterSource, availableMillilitres: waterSource.availableMillilitres - command.quantityMillilitres, version: waterSource.version + 1 };
  const event: PhysicalWorldEvent = { schemaVersion: 1, eventId, commandId: command.commandId,
    sequence: source.events.length + 1, worldTick: source.worldTick, type: 'CompostWaterDrawn',
    actorId: actor.id, itemId, quantity: command.quantityMillilitres, entityIds: [itemId, destination.id, waterSource.id],
  };
  const receipt = makeReceipt(command.commandId, commandFingerprint, nextWorldVersion, eventId, [itemId, destination.id, waterSource.id]);
  const nextState: PhysicalWorldState = { ...source, worldVersion: nextWorldVersion,
    items: { ...source.items, [itemId]: item },
    containers: { ...source.containers, [destination.id]: { ...destination, itemIds: [...destination.itemIds, itemId], version: destination.version + 1 } },
    organicCompost: { ...(source.organicCompost ?? { batches: {} }), waterSource: nextSource },
    events: [...source.events, event], receipts: { ...source.receipts, [command.commandId]: receipt },
  };
  const invariantErrors = validatePhysicalWorldInvariants(nextState);
  if (invariantErrors.length) return fail(source, command.commandId, 'WORLD_INVARIANT_FAILED', invariantErrors.join('; '));
  return { ok: true, state: nextState, receipt };
}

/** Applies only water carried as a real ItemEntity; water mass is transferred into the exact compost bag. */
export function hydratePhysicalCompostBatch(
  source: PhysicalWorldState,
  command: HydratePhysicalCompostBatchCommand,
  context: PhysicalWorldDomainContext,
): TransferItemResult {
  const commandFingerprint = JSON.stringify(command);
  const replay = commandReplay(source, command.commandId, commandFingerprint);
  if (replay) return replay;
  const targetMoisture = command.targetMoisturePercent ?? PHYSICAL_COMPOST_TARGET_MOISTURE_PERCENT;
  if (!command.commandId.trim() || command.commandId.length > 160 || !command.actorId.trim()
      || !Number.isSafeInteger(command.expectedWorldVersion) || command.expectedWorldVersion < 0
      || !Number.isFinite(targetMoisture) || targetMoisture < COMPOST_ACTIVE_MOISTURE_MIN || targetMoisture > COMPOST_ACTIVE_MOISTURE_MAX) {
    return fail(source, command.commandId || 'invalid-command', 'INVALID_COMMAND', 'Commande d’arrosage invalide.');
  }
  if (command.expectedWorldVersion !== source.worldVersion) return fail(source, command.commandId, 'STALE_WORLD_VERSION', 'Le monde a changé ; inspecte de nouveau le lot.');
  const actor = source.actors[command.actorId];
  if (!actor) return fail(source, command.commandId, 'ACTOR_NOT_FOUND', 'Acteur introuvable.');
  const workstation = source.workstations?.[PHYSICAL_COMPOST_STATION_ID];
  if (!workstation || !workstation.active || workstation.condition <= 0) return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Le composteur est hors service.');
  if (distance(actor.position, workstation.position) > actor.interactionRangeMetres + 0.035) return fail(source, command.commandId, 'OUT_OF_RANGE', 'Approche-toi du composteur pour arroser le lot.');
  if (!context.hasLineOfSightToWorkstation(actor, workstation)) return fail(source, command.commandId, 'NO_LINE_OF_SIGHT', 'Le composteur est masqué ou inaccessible.');
  const batch = source.organicCompost?.batches[command.itemId];
  const compostItem = source.items[command.itemId];
  const output = source.containers[workstation.outputContainerId];
  if (!batch || !compostItem || !isCompostItem(compostItem) || compostItem.location.kind !== 'container'
      || compostItem.location.containerId !== output?.id || !output?.itemIds.includes(compostItem.id)) {
    return fail(source, command.commandId, 'ITEM_NOT_FOUND', 'Ce lot physique n’est plus dans la zone de maturation.');
  }
  if (batch.maintenanceJobId && batch.maintenanceJobId !== command.workerJobId) return fail(source, command.commandId, 'ITEM_RESERVED', 'Ce lot est réservé à un ordre de maintenance autonome.');
  if (command.workerJobId && batch.maintenanceJobId !== command.workerJobId) return fail(source, command.commandId, 'ITEM_RESERVED', 'Cet ordre ne possède pas la réservation du lot.');
  if (batch.stage === 'mature' || batch.stage === 'quarantined' || batch.contaminationGrade === 'contaminated' || batch.contaminationGrade === 'rejected') {
    return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Seul un lot actif ou en maturation, non contaminé, peut être arrosé.');
  }
  if (batch.moisturePercent >= targetMoisture) return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', `Le lot est déjà à ${Math.round(batch.moisturePercent)}% d’humidité.`);
  if (command.waterVesselItemId) {
    const vessel = source.items[command.waterVesselItemId];
    const vesselDefinition = vessel ? source.definitions[vessel.definitionId] : undefined;
    if (!vessel || vessel.definitionId !== PHYSICAL_COMPOST_WATER_VESSEL_ID || vessel.quantity !== 1
        || vessel.location.kind !== 'container' || vessel.location.containerId !== command.waterContainerId
        || !vesselDefinition?.tags.includes('tool:water-container') || vessel.condition < 1
        || getReservedItemQuantity(source, vessel.id) > 0) {
      return fail(source, command.commandId, 'MISSING_TOOL', 'Le récipient d’eau physique doit rester dans le sac du travailleur jusqu’à l’arrosage.');
    }
  }
  const water = source.items[command.waterItemId];
  const waterContainer = source.containers[command.waterContainerId];
  if (!water || water.definitionId !== PHYSICAL_COMPOST_WATER_ITEM_ID || water.location.kind !== 'container'
      || water.location.containerId !== command.waterContainerId || !waterContainer?.itemIds.includes(water.id)
      || !waterContainer || !canAccessContainer(actor.id, waterContainer)) {
    return fail(source, command.commandId, 'ITEM_NOT_FOUND', 'Aucun lot d’eau physique accessible dans le récipient.');
  }
  if (getReservedItemQuantity(source, water.id) > 0) return fail(source, command.commandId, 'ITEM_RESERVED', 'Cette eau est réservée à une autre tâche.');
  if (water.ownerId && water.ownerId !== actor.id && !context.canTransferOwnedItem?.(actor, water, waterContainer)) return fail(source, command.commandId, 'NO_ACCESS', 'Cette eau appartient à un autre acteur.');
  const definition = source.definitions[PHYSICAL_COMPOST_ITEM_ID];
  const waterDefinition = source.definitions[PHYSICAL_COMPOST_WATER_ITEM_ID];
  if (!definition || !waterDefinition || water.quantity < 1) return fail(source, command.commandId, 'DEFINITION_NOT_FOUND', 'Définition du compost ou de l’eau introuvable.');
  const massGramsPerUnit = (compostItem.massKgPerUnit ?? definition.unitMassKg) * 1000;
  const waterMassGramsPerUnit = batch.waterMassGramsPerUnit
    ?? massGramsPerUnit * batch.moisturePercent / 100;
  const dryMassGramsPerUnit = batch.dryMassGramsPerUnit
    ?? massGramsPerUnit - waterMassGramsPerUnit;
  if (!(dryMassGramsPerUnit > 0) || waterMassGramsPerUnit < 0) return fail(source, command.commandId, 'WORLD_INVARIANT_FAILED', 'Composition massique du compost invalide.');
  const targetWaterGramsPerUnit = dryMassGramsPerUnit * targetMoisture / (100 - targetMoisture);
  const requiredMillilitres = Math.max(1, Math.ceil((targetWaterGramsPerUnit - waterMassGramsPerUnit) * compostItem.quantity - 1e-7));
  if (water.quantity < requiredMillilitres) return fail(source, command.commandId, 'CAPACITY_MASS_EXCEEDED', `Il manque ${requiredMillilitres - water.quantity} ml d’eau pour atteindre ${targetMoisture}%.`);
  const nextWaterMassPerUnit = waterMassGramsPerUnit + requiredMillilitres / compostItem.quantity;
  const nextTotalMassPerUnit = dryMassGramsPerUnit + nextWaterMassPerUnit;
  const nextMoisture = nextWaterMassPerUnit / nextTotalMassPerUnit * 100;
  const remainingWater = water.quantity - requiredMillilitres;
  const nextWaterItem = remainingWater > 0
    ? { ...water, quantity: remainingWater, version: water.version + 1 }
    : { ...water, location: { kind: 'consumed' as const, reason: `compost-hydration:${command.commandId}` }, version: water.version + 1 };
  const nextBatch: PhysicalOrganicCompostBatch = { ...batch, moisturePercent: nextMoisture,
    dryMassGramsPerUnit, waterMassGramsPerUnit: nextWaterMassPerUnit, lastUpdatedTick: source.worldTick, version: batch.version + 1 };
  const nextCompostItem = { ...compostItem, moisturePercent: nextMoisture, massKgPerUnit: nextTotalMassPerUnit / 1000, version: compostItem.version + 1 };
  const nextWaterContainer = { ...waterContainer, itemIds: remainingWater > 0 ? waterContainer.itemIds : waterContainer.itemIds.filter(id => id !== water.id), version: waterContainer.version + 1 };
  const waterMassKg = requiredMillilitres * waterDefinition.unitMassKg;
  const eventId = `event:compost-hydrate:${stableHash(command.commandId)}`;
  const nextWorldVersion = source.worldVersion + 1;
  const event: PhysicalWorldEvent = { schemaVersion: 1, eventId, commandId: command.commandId,
    sequence: source.events.length + 1, worldTick: source.worldTick, type: 'CompostBatchHydrated',
    actorId: actor.id, itemId: compostItem.id, quantity: requiredMillilitres,
    entityIds: [compostItem.id, water.id, waterContainer.id, workstation.id], recipeId: batch.recipeId,
    massBalance: { mode: 'conserved', inputMassKg: waterMassKg, outputMassKg: waterMassKg, deltaKg: 0 },
  };
  const receipt = makeReceipt(command.commandId, commandFingerprint, nextWorldVersion, eventId,
    [compostItem.id, water.id, waterContainer.id, workstation.id]);
  const nextState: PhysicalWorldState = { ...source, worldVersion: nextWorldVersion,
    items: { ...source.items, [compostItem.id]: nextCompostItem, [water.id]: nextWaterItem },
    containers: { ...source.containers, [waterContainer.id]: nextWaterContainer },
    organicCompost: { ...(source.organicCompost ?? { batches: {} }),
      batches: { ...source.organicCompost?.batches, [compostItem.id]: nextBatch } },
    events: [...source.events, event], receipts: { ...source.receipts, [command.commandId]: receipt },
  };
  const invariantErrors = validatePhysicalWorldInvariants(nextState);
  if (invariantErrors.length) return fail(source, command.commandId, 'WORLD_INVARIANT_FAILED', invariantErrors.join('; '));
  return { ok: true, state: nextState, receipt };
}

export interface TurnPhysicalCompostCommand {
  type: 'turn-physical-compost';
  commandId: string;
  actorId: string;
  itemId: string;
  toolItemId: string;
  toolContainerId: string;
  workerJobId?: string;
  expectedWorldVersion: number;
}

function fail(
  state: PhysicalWorldState,
  commandId: string,
  code: PhysicalWorldErrorCode,
  message: string,
): TransferItemResult {
  return { ok: false, state, error: { commandId, success: false, code, message } };
}

function commandReplay(state: PhysicalWorldState, commandId: string, commandFingerprint: string): TransferItemResult | null {
  const receipt = state.receipts[commandId];
  if (!receipt) return null;
  if (receipt.commandFingerprint !== commandFingerprint) {
    return fail(state, commandId, 'COMMAND_ID_REUSED', 'Cette clé de commande a déjà été utilisée avec une autre action de compostage.');
  }
  return { ok: true, state, receipt: { ...receipt, replayed: true } };
}

/** Physical manual operation: an actor turns one real compost lot using a real garden tool. */
export function turnPhysicalCompostBatch(
  source: PhysicalWorldState,
  command: TurnPhysicalCompostCommand,
  context: PhysicalWorldDomainContext,
): TransferItemResult {
  const commandFingerprint = JSON.stringify(command);
  const replay = commandReplay(source, command.commandId, commandFingerprint);
  if (replay) return replay;
  if (!command.commandId.trim() || command.commandId.length > 160 || !command.actorId.trim()
      || !Number.isSafeInteger(command.expectedWorldVersion) || command.expectedWorldVersion < 0) {
    return fail(source, command.commandId || 'invalid-command', 'INVALID_COMMAND', 'Commande de retournement invalide.');
  }
  if (command.expectedWorldVersion !== source.worldVersion) return fail(source, command.commandId, 'STALE_WORLD_VERSION', 'Le monde a changé ; inspecte de nouveau le compost avant de le retourner.');
  const actor = source.actors[command.actorId];
  if (!actor) return fail(source, command.commandId, 'ACTOR_NOT_FOUND', 'Acteur introuvable.');
  const workstation = source.workstations?.[PHYSICAL_COMPOST_STATION_ID];
  if (!workstation || !workstation.active || workstation.condition <= 0) return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Le composteur est hors service.');
  const workstationAccess = workstation.access;
  const hasWorkstationAccess = workstationAccess.policy === 'open'
    || (workstationAccess.policy === 'owner' && workstationAccess.ownerId === actor.id)
    || (workstationAccess.policy === 'allowlist' && workstationAccess.actorIds.includes(actor.id));
  if (!hasWorkstationAccess) return fail(source, command.commandId, 'NO_ACCESS', 'Accès refusé au composteur.');
  if (distance(actor.position, workstation.position) > actor.interactionRangeMetres + 0.035) return fail(source, command.commandId, 'OUT_OF_RANGE', 'Le composteur est hors de portée.');
  if (!context.hasLineOfSightToWorkstation(actor, workstation)) return fail(source, command.commandId, 'NO_LINE_OF_SIGHT', 'Le composteur est masqué ou inaccessible.');
  const batch = source.organicCompost?.batches[command.itemId];
  const compostItem = source.items[command.itemId];
  const output = source.containers[workstation.outputContainerId];
  if (!batch || !compostItem || !isCompostItem(compostItem) || compostItem.location.kind !== 'container'
      || compostItem.location.containerId !== output?.id || !output?.itemIds.includes(compostItem.id)) {
    return fail(source, command.commandId, 'ITEM_NOT_FOUND', 'Ce lot de compost physique n’est plus sur le tas de maturation.');
  }
  if (batch.maintenanceJobId && batch.maintenanceJobId !== command.workerJobId) return fail(source, command.commandId, 'ITEM_RESERVED', 'Ce lot est réservé à un ordre de maintenance autonome.');
  if (command.workerJobId && batch.maintenanceJobId !== command.workerJobId) return fail(source, command.commandId, 'ITEM_RESERVED', 'Cet ordre ne possède pas la réservation du lot.');
  if (batch.stage === 'mature') return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Ce lot est déjà mûr ; il peut être récupéré pour les parcelles.');
  if (batch.stage === 'quarantined' || batch.contaminationGrade === 'contaminated' || batch.contaminationGrade === 'rejected') {
    return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Lot mis en quarantaine : retire les contaminants avant toute valorisation.');
  }
  if (batch.lastTurnTick === source.worldTick) return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Ce lot a déjà été retourné pendant ce tick.');
  if (batch.aerationDebt < COMPOST_TURN_READY_DEBT) return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Le tas vient d’être aéré. Laisse la fermentation avancer avant le prochain retournement.');
  const toolContainer = source.containers[command.toolContainerId];
  const tool = source.items[command.toolItemId];
  const toolContainerAccess = toolContainer?.access;
  const hasToolContainerAccess = !!toolContainerAccess && (toolContainerAccess.policy === 'open'
    || (toolContainerAccess.policy === 'owner' && toolContainerAccess.ownerId === actor.id)
    || (toolContainerAccess.policy === 'allowlist' && toolContainerAccess.actorIds.includes(actor.id)));
  const toolDefinition = tool ? source.definitions[tool.definitionId] : undefined;
  if (!toolContainer || !hasToolContainerAccess || !tool || tool.location.kind !== 'container' || tool.location.containerId !== toolContainer.id
      || !toolContainer.itemIds.includes(tool.id) || !toolDefinition?.tags.includes('tool:garden')
      || toolDefinition.maxStack !== 1 || tool.quantity !== 1) {
    return fail(source, command.commandId, 'MISSING_TOOL', 'Un outil de jardinage physique (fourche ou aérateur) est nécessaire pour retourner le compost.');
  }
  if (tool.condition < COMPOST_TOOL_WEAR_PER_TURN) return fail(source, command.commandId, 'MISSING_TOOL', 'L’outil de jardinage est trop usé pour retourner le tas.');
  if (getReservedItemQuantity(source, tool.id) > 0) return fail(source, command.commandId, 'ITEM_RESERVED', 'Cet outil est réservé à une autre tâche.');
  if (tool.ownerId && tool.ownerId !== actor.id && !context.canTransferOwnedItem?.(actor, tool, toolContainer)) {
    return fail(source, command.commandId, 'NO_ACCESS', 'Cet outil appartient à un autre acteur.');
  }
  const eventId = `event:compost-turn:${stableHash(command.commandId)}`;
  const nextWorldVersion = source.worldVersion + 1;
  const nextBatch: PhysicalOrganicCompostBatch = {
    ...batch, turnCount: batch.turnCount + 1, aerationDebt: 0, lastTurnTick: source.worldTick,
    temperatureC: Math.min(65, batch.temperatureC + 1.5), version: batch.version + 1,
  };
  const event: PhysicalWorldEvent = {
    schemaVersion: 1, eventId, commandId: command.commandId, sequence: source.events.length + 1,
    worldTick: source.worldTick, type: 'CompostBatchTurned', actorId: actor.id, itemId: compostItem.id,
    quantity: 1, entityIds: [compostItem.id, tool.id, workstation.id], recipeId: batch.recipeId,
  };
  const receipt: CommandReceipt = {
    commandId: command.commandId, success: true, eventIds: [eventId], resultingWorldVersion: nextWorldVersion,
    commandFingerprint, affectedEntityIds: [compostItem.id, tool.id, workstation.id],
  };
  const nextState: PhysicalWorldState = {
    ...source, worldVersion: nextWorldVersion,
    items: { ...source.items, [tool.id]: { ...tool, condition: Math.max(0, tool.condition - COMPOST_TOOL_WEAR_PER_TURN), version: tool.version + 1 } },
    workstations: { ...source.workstations, [workstation.id]: { ...workstation, version: workstation.version + 1 } },
    organicCompost: { ...(source.organicCompost ?? { batches: {} }), batches: { ...source.organicCompost?.batches, [compostItem.id]: nextBatch } },
    events: [...source.events, event], receipts: { ...source.receipts, [command.commandId]: receipt },
  };
  const invariantErrors = validatePhysicalWorldInvariants(nextState);
  if (invariantErrors.length) return fail(source, command.commandId, 'WORLD_INVARIANT_FAILED', invariantErrors.join('; '));
  return { ok: true, state: nextState, receipt };
}

export const PHYSICAL_COMPOST_LAYOUT = Object.freeze({
  position: { ...COMPOST_POSITION },
  machineHalfWidth: 0.42,
  machineHalfDepth: 0.32,
  input: { position: layoutPoint(COMPOST_POSITION, -0.9, 0.2), interactionPosition: layoutPoint(COMPOST_POSITION, -0.9, 0.85), halfWidth: 0.2, halfDepth: 0.22 },
  output: { position: layoutPoint(COMPOST_POSITION, 0.9, 0.2), interactionPosition: layoutPoint(COMPOST_POSITION, 0.9, 0.85), halfWidth: 0.2, halfDepth: 0.22 },
});
function layoutPoint(origin: WorldVector3, dx: number, dz: number): WorldVector3 {
  return { x: origin.x + dx, y: origin.y, z: origin.z + dz };
}
