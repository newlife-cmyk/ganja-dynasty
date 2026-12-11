/**
 * Physical organic-waste recovery for Basse-Rive.
 * The yard receives real spoiled food and hemp processing co-products through
 * the common courier. Mature compost is a physical ItemEntity, not an ecology
 * counter or a renderer-side spawn.
 */
import type { ContainerEntity, ItemDefinition, PhysicalRecipeDefinition, PhysicalWorldState, PhysicalWorkstation, WorldVector3 } from './physicalWorldCore';
import { HEMP_SEED_PROCESSING_POSITIONS } from './physicalHempIndustry';
import { HEMP_SEED_CHAFF_DEFINITION_ID } from './physicalAgriculture';
import { HEMP_SEED_HULLS_ID, HEMP_SEED_PROCESSING_FINES_ID, HEMP_SEED_KITCHEN_SCRAPS_ID } from './physicalHempIndustry';
import { HEMP_LOGISTICS_DISPATCHER_ID } from './physicalHempIndustry';
import { PHYSICAL_COMPOST_ITEM_ID } from './physicalCompostTypes';
export { PHYSICAL_COMPOST_ITEM_ID } from './physicalCompostTypes';

export const PHYSICAL_COMPOST_STATION_ID = 'basse-rive-organic-composter';
export const PHYSICAL_COMPOST_INPUT_ID = `${PHYSICAL_COMPOST_STATION_ID}-input`;
export const PHYSICAL_COMPOST_OUTPUT_ID = `${PHYSICAL_COMPOST_STATION_ID}-output`;
export const PHYSICAL_COMPOST_ACTOR_ID = `automation:${PHYSICAL_COMPOST_STATION_ID}`;
export const PHYSICAL_COMPOST_SPOILED_GALETTE_ID = 'galette_chanvre_perimee_compost';
export const PHYSICAL_COMPOST_RECIPE_SPOILED_FOOD = 'organic-composting-spoiled-hemp-food';
export const PHYSICAL_COMPOST_RECIPE_KITCHEN_SCRAPS = 'organic-composting-kitchen-scraps';
export const PHYSICAL_COMPOST_RECIPE_SEED_CHAFF = 'organic-composting-hemp-seed-chaff';
export const PHYSICAL_COMPOST_RECIPE_PROCESSING_FINES = 'organic-composting-hemp-fines';
export const PHYSICAL_COMPOST_RECIPE_HULLS = 'organic-composting-hemp-hulls';
export const PHYSICAL_COMPOST_RECIPE_IDS = [
  PHYSICAL_COMPOST_RECIPE_SPOILED_FOOD,
  PHYSICAL_COMPOST_RECIPE_KITCHEN_SCRAPS,
  PHYSICAL_COMPOST_RECIPE_SEED_CHAFF,
  PHYSICAL_COMPOST_RECIPE_PROCESSING_FINES,
  PHYSICAL_COMPOST_RECIPE_HULLS,
] as const;

const COMPOST_DURATION_TICKS = 24;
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

const recipes: readonly PhysicalRecipeDefinition[] = [
  {
    id: PHYSICAL_COMPOST_RECIPE_SPOILED_FOOD,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: PHYSICAL_COMPOST_SPOILED_GALETTE_ID, quantity: 1 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 2 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'documented-loss', declaredMassKg: 0.025, reason: 'composting-moisture-and-volatile-loss' },
    outputQualityMode: 'weighted-average', outputMoisturePercent: 35,
  },
  {
    id: PHYSICAL_COMPOST_RECIPE_KITCHEN_SCRAPS,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: HEMP_SEED_KITCHEN_SCRAPS_ID, quantity: 5 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 1 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'documented-loss', declaredMassKg: 0.005, reason: 'composting-moisture-and-volatile-loss' },
    outputQualityMode: 'weighted-average', outputMoisturePercent: 35,
  },
  {
    id: PHYSICAL_COMPOST_RECIPE_SEED_CHAFF,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: HEMP_SEED_CHAFF_DEFINITION_ID, quantity: 3 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 1 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 35,
  },
  {
    id: PHYSICAL_COMPOST_RECIPE_PROCESSING_FINES,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: HEMP_SEED_PROCESSING_FINES_ID, quantity: 9 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 1 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 35,
  },
  {
    id: PHYSICAL_COMPOST_RECIPE_HULLS,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: HEMP_SEED_HULLS_ID, quantity: 1 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 1 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 35,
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

/** Additive/idempotent. Creates only definitions, a station and empty buffers; never creates organic stock or compost. */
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
  const containers = { ...source.containers };
  containers[PHYSICAL_COMPOST_INPUT_ID] ??= buffer(PHYSICAL_COMPOST_INPUT_ID, 'workbench-input', layout.inputPosition, layout.inputAccess, ['compost-input', 'organic-waste']);
  containers[PHYSICAL_COMPOST_OUTPUT_ID] ??= buffer(PHYSICAL_COMPOST_OUTPUT_ID, 'workbench-output', layout.outputPosition, layout.outputAccess, ['soil-amendment', 'compost']);
  const workstations = { ...(source.workstations ?? {}) };
  const existing = workstations[PHYSICAL_COMPOST_STATION_ID];
  const recipesMap = { ...(source.recipes ?? {}) };
  for (const recipe of recipes) recipesMap[recipe.id] ??= recipe;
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
  const unchanged = source.definitions[PHYSICAL_COMPOST_ITEM_ID]
    && source.definitions[PHYSICAL_COMPOST_SPOILED_GALETTE_ID]
    && source.containers[PHYSICAL_COMPOST_INPUT_ID]
    && source.containers[PHYSICAL_COMPOST_OUTPUT_ID]
    && source.workstations?.[PHYSICAL_COMPOST_STATION_ID]
    && source.actors[PHYSICAL_COMPOST_ACTOR_ID]
    && PHYSICAL_COMPOST_RECIPE_IDS.every(id => source.recipes?.[id]);
  if (unchanged) return source;
  return {
    ...source,
    worldVersion: source.worldVersion + 1,
    definitions,
    containers,
    workstations,
    recipes: recipesMap,
    actors: { ...source.actors, [actor.id]: actor },
  };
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
