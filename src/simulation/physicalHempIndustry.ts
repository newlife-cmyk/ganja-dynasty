/**
 * Physical industrial-hemp seed value chain for Basse-Rive.
 * Every output is an ItemEntity in a workstation output container, inherits its
 * parent lot/provenance and is eligible for the same physical hauling system.
 */
import type { ContainerEntity, ItemDefinition, PhysicalRecipeDefinition, PhysicalWorldState, PhysicalWorkstation, WorldVector3 } from './physicalWorldCore';
import { HEMP_SEED_PROCESSING_LAYOUT, getHempSeedStationLayout } from './physicalHempIndustryLayout';
import {
  HEMP_CLEANED_SEED_DEFINITION_ID,
  HEMP_RAW_SEED_DEFINITION_ID,
  HEMP_SEED_CHAFF_DEFINITION_ID,
} from './physicalAgriculture';

export const HEMP_LOGISTICS_DISPATCHER_ID = 'automation:basse-rive-logistics';
export const HEMP_PROCESSING_ZONE_ID = 'zone_verte';

export const HEMP_SEED_CLEANER_ID = 'basse-rive-hemp-seed-cleaner';
export const HEMP_SEED_DEHULLER_ID = 'basse-rive-hemp-seed-dehuller';
export const HEMP_SEED_OIL_PRESS_ID = 'basse-rive-hemp-seed-oil-press';
export const HEMP_SEED_BUTTER_MILL_ID = 'basse-rive-hemp-seed-butter-mill';
export const HEMP_SEED_PROTEIN_MILL_ID = 'basse-rive-hemp-seed-protein-mill';
export const HEMP_SEED_HULL_MILL_ID = 'basse-rive-hemp-seed-hull-mill';
export const HEMP_SEED_KITCHEN_ID = 'basse-rive-hemp-seed-kitchen';
export const HEMP_STALK_RETTING_ID = 'basse-rive-hemp-stalk-retting';
export const HEMP_STALK_DRYER_ID = 'basse-rive-hemp-stalk-dryer';
export const HEMP_STALK_DECORTICATOR_ID = 'basse-rive-hemp-stalk-decorticator';

export const HEMP_SEED_CLEANER_INPUT_ID = `${HEMP_SEED_CLEANER_ID}-input`;
export const HEMP_SEED_CLEANER_OUTPUT_ID = `${HEMP_SEED_CLEANER_ID}-output`;
export const HEMP_SEED_DEHULLER_INPUT_ID = `${HEMP_SEED_DEHULLER_ID}-input`;
export const HEMP_SEED_DEHULLER_OUTPUT_ID = `${HEMP_SEED_DEHULLER_ID}-output`;
export const HEMP_SEED_OIL_PRESS_INPUT_ID = `${HEMP_SEED_OIL_PRESS_ID}-input`;
export const HEMP_SEED_OIL_PRESS_OUTPUT_ID = `${HEMP_SEED_OIL_PRESS_ID}-output`;
export const HEMP_SEED_BUTTER_MILL_INPUT_ID = `${HEMP_SEED_BUTTER_MILL_ID}-input`;
export const HEMP_SEED_BUTTER_MILL_OUTPUT_ID = `${HEMP_SEED_BUTTER_MILL_ID}-output`;
export const HEMP_SEED_PROTEIN_MILL_INPUT_ID = `${HEMP_SEED_PROTEIN_MILL_ID}-input`;
export const HEMP_SEED_PROTEIN_MILL_OUTPUT_ID = `${HEMP_SEED_PROTEIN_MILL_ID}-output`;
export const HEMP_SEED_HULL_MILL_INPUT_ID = `${HEMP_SEED_HULL_MILL_ID}-input`;
export const HEMP_SEED_HULL_MILL_OUTPUT_ID = `${HEMP_SEED_HULL_MILL_ID}-output`;
export const HEMP_SEED_KITCHEN_INPUT_ID = `${HEMP_SEED_KITCHEN_ID}-input`;
export const HEMP_SEED_KITCHEN_OUTPUT_ID = `${HEMP_SEED_KITCHEN_ID}-output`;
export const HEMP_STALK_RETTING_INPUT_ID = `${HEMP_STALK_RETTING_ID}-input`;
export const HEMP_STALK_RETTING_OUTPUT_ID = `${HEMP_STALK_RETTING_ID}-output`;
export const HEMP_STALK_DRYER_INPUT_ID = `${HEMP_STALK_DRYER_ID}-input`;
export const HEMP_STALK_DRYER_OUTPUT_ID = `${HEMP_STALK_DRYER_ID}-output`;
export const HEMP_STALK_DECORTICATOR_INPUT_ID = `${HEMP_STALK_DECORTICATOR_ID}-input`;
export const HEMP_STALK_DECORTICATOR_OUTPUT_ID = `${HEMP_STALK_DECORTICATOR_ID}-output`;

export const HEMP_SEED_CLEANING_RECIPE_ID = 'hemp-seed-cleaning-drying';
export const HEMP_SEED_DEHULLING_RECIPE_ID = 'hemp-seed-dehulling';
export const HEMP_SEED_OIL_RECIPE_ID = 'hemp-seed-cold-press';
export const HEMP_SEED_BUTTER_RECIPE_ID = 'hemp-seed-butter-grinding';
export const HEMP_SEED_PROTEIN_FLOUR_RECIPE_ID = 'hemp-seed-cake-milling';
export const HEMP_SEED_HULL_FLOUR_RECIPE_ID = 'hemp-seed-hull-milling';
export const HEMP_SEED_KITCHEN_RECIPE_ID = 'hemp-seed-galette-cooking';
export const HEMP_STALK_RETTING_RECIPE_ID = 'hemp-stalk-field-dew-retting';
export const HEMP_STALK_DRYING_RECIPE_ID = 'hemp-stalk-controlled-drying';
export const HEMP_STALK_DECORTICATION_RECIPE_ID = 'hemp-stalk-mechanical-decortication';

export const HEMP_SEED_HEARTS_ID = 'coeur_graines_chanvre';
export const HEMP_SEED_HULLS_ID = 'coques_graines_chanvre';
export const HEMP_SEED_OIL_ID = 'huile_chanvre_physique';
export const HEMP_SEED_CAKE_ID = 'tourteau_chanvre';
export const HEMP_SEED_BUTTER_ID = 'beurre_graines_chanvre';
export const HEMP_SEED_PROTEIN_FLOUR_ID = 'farine_proteinee_chanvre';
export const HEMP_SEED_HULL_FLOUR_ID = 'farine_fibres_chanvre';
export const HEMP_SEED_PROCESSING_FINES_ID = 'fines_graines_chanvre';
export const HEMP_SEED_GALETTE_ID = 'galette_chanvre';
export const HEMP_SEED_KITCHEN_SCRAPS_ID = 'residus_cuisine_chanvre';

export const HEMP_RETTED_STALK_ID = 'tige_chanvre_rouie';
export const HEMP_DRY_STALK_ID = 'tige_chanvre_seche';
export const HEMP_LONG_BAST_FIBRE_ID = 'fibre_bast_longue_chanvre_physique';
export const HEMP_TOW_FIBRE_ID = 'etoupe_chanvre_physique';
export const HEMP_DECORTICATION_HURD_ID = 'chenevotte_teillage_chanvre_physique';
export const HEMP_DECORTICATION_DUST_ID = 'poussiere_teillage_chanvre_physique';

export const HEMP_SEED_PROCESSING_POSITIONS: Readonly<Record<string, WorldVector3>> = Object.fromEntries(
  HEMP_SEED_PROCESSING_LAYOUT.map(entry => [entry.id, { x: entry.position[0], y: -0.08, z: entry.position[1] }]),
);

const seedProductDefinitions: readonly ItemDefinition[] = [
  { id: HEMP_SEED_HEARTS_ID, maxStack: 30, unitMassKg: 0.03, unitVolumeLitres: 0.04, tags: ['food', 'ingredient', 'bio', 'hemp', 'seed', 'hemp-food'] },
  { id: HEMP_SEED_HULLS_ID, maxStack: 30, unitMassKg: 0.045, unitVolumeLitres: 0.07, tags: ['material', 'bio', 'hemp', 'byproduct', 'fiber', 'compost-input'] },
  { id: HEMP_SEED_OIL_ID, maxStack: 20, unitMassKg: 0.035, unitVolumeLitres: 0.04, tags: ['food', 'ingredient', 'bio', 'hemp', 'oil', 'cosmetic-input', 'industrial-input'] },
  { id: HEMP_SEED_CAKE_ID, maxStack: 20, unitMassKg: 0.055, unitVolumeLitres: 0.07, tags: ['food', 'ingredient', 'bio', 'hemp', 'byproduct', 'protein-input'] },
  { id: HEMP_SEED_BUTTER_ID, maxStack: 20, unitMassKg: 0.085, unitVolumeLitres: 0.09, tags: ['food', 'ingredient', 'bio', 'hemp', 'hemp-food'] },
  { id: HEMP_SEED_PROTEIN_FLOUR_ID, maxStack: 20, unitMassKg: 0.05, unitVolumeLitres: 0.07, tags: ['food', 'ingredient', 'bio', 'hemp', 'protein', 'flour'] },
  { id: HEMP_SEED_HULL_FLOUR_ID, maxStack: 20, unitMassKg: 0.04, unitVolumeLitres: 0.07, tags: ['food', 'ingredient', 'bio', 'hemp', 'fiber', 'flour'] },
  { id: HEMP_SEED_PROCESSING_FINES_ID, maxStack: 30, unitMassKg: 0.005, unitVolumeLitres: 0.01, tags: ['material', 'bio', 'hemp', 'byproduct', 'compost-input'] },
  { id: HEMP_SEED_GALETTE_ID, maxStack: 12, unitMassKg: 0.115, unitVolumeLitres: 0.15, tags: ['food', 'meal', 'ingredient', 'hemp', 'hemp-food', 'perishable'], shelfLifeTicks: 48, nutrition: 28 },
  { id: HEMP_SEED_KITCHEN_SCRAPS_ID, maxStack: 30, unitMassKg: 0.01, unitVolumeLitres: 0.03, tags: ['material', 'organic-waste', 'byproduct', 'compost-input'] },
];

const stalkProductDefinitions: readonly ItemDefinition[] = [
  { id: HEMP_RETTED_STALK_ID, maxStack: 12, unitMassKg: 0.45, unitVolumeLitres: 0.78, tags: ['material', 'bio', 'hemp', 'retted-biomass', 'harvest'] },
  { id: HEMP_DRY_STALK_ID, maxStack: 12, unitMassKg: 0.18, unitVolumeLitres: 0.42, tags: ['material', 'bio', 'hemp', 'dry-biomass', 'harvest'] },
  { id: HEMP_LONG_BAST_FIBRE_ID, maxStack: 20, unitMassKg: 0.075, unitVolumeLitres: 0.72, tags: ['material', 'fiber', 'hemp', 'byproduct', 'textile-input', 'cordage-input'] },
  { id: HEMP_TOW_FIBRE_ID, maxStack: 20, unitMassKg: 0.03, unitVolumeLitres: 0.34, tags: ['material', 'fiber', 'hemp', 'byproduct', 'textile-input', 'paper-input'] },
  { id: HEMP_DECORTICATION_HURD_ID, maxStack: 30, unitMassKg: 0.225, unitVolumeLitres: 0.95, tags: ['material', 'hemp', 'byproduct', 'building-input', 'compost-input'] },
  { id: HEMP_DECORTICATION_DUST_ID, maxStack: 30, unitMassKg: 0.03, unitVolumeLitres: 0.22, tags: ['material', 'hemp', 'byproduct', 'compost-input'] },
];
const productDefinitions: readonly ItemDefinition[] = [...seedProductDefinitions, ...stalkProductDefinitions];

const seedRecipes: readonly PhysicalRecipeDefinition[] = [
  {
    id: HEMP_SEED_CLEANING_RECIPE_ID, stationTags: ['hemp-seed-cleaning'],
    inputs: [{ definitionId: HEMP_RAW_SEED_DEFINITION_ID, quantity: 4 }],
    outputs: [{ definitionId: HEMP_CLEANED_SEED_DEFINITION_ID, quantity: 4 }, { definitionId: HEMP_SEED_CHAFF_DEFINITION_ID, quantity: 1 }],
    durationTicks: 5, massBalance: { mode: 'documented-loss', declaredMassKg: 0.005, reason: 'drying-evaporation' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 9,
  },
  {
    id: HEMP_SEED_DEHULLING_RECIPE_ID, stationTags: ['hemp-seed-dehulling'],
    inputs: [{ definitionId: HEMP_CLEANED_SEED_DEFINITION_ID, quantity: 3 }],
    outputs: [{ definitionId: HEMP_SEED_HEARTS_ID, quantity: 3 }, { definitionId: HEMP_SEED_HULLS_ID, quantity: 1 }],
    durationTicks: 6, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 8,
  },
  {
    id: HEMP_SEED_OIL_RECIPE_ID, stationTags: ['hemp-seed-press'],
    inputs: [{ definitionId: HEMP_SEED_HEARTS_ID, quantity: 3 }],
    outputs: [{ definitionId: HEMP_SEED_OIL_ID, quantity: 1 }, { definitionId: HEMP_SEED_CAKE_ID, quantity: 1 }],
    durationTicks: 8, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average',
  },
  {
    id: HEMP_SEED_BUTTER_RECIPE_ID, stationTags: ['hemp-seed-food-mill'],
    inputs: [{ definitionId: HEMP_SEED_HEARTS_ID, quantity: 3 }],
    outputs: [{ definitionId: HEMP_SEED_BUTTER_ID, quantity: 1 }, { definitionId: HEMP_SEED_PROCESSING_FINES_ID, quantity: 1 }],
    durationTicks: 7, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average',
  },
  {
    id: HEMP_SEED_PROTEIN_FLOUR_RECIPE_ID, stationTags: ['hemp-seed-protein-mill'],
    inputs: [{ definitionId: HEMP_SEED_CAKE_ID, quantity: 1 }],
    outputs: [{ definitionId: HEMP_SEED_PROTEIN_FLOUR_ID, quantity: 1 }, { definitionId: HEMP_SEED_PROCESSING_FINES_ID, quantity: 1 }],
    durationTicks: 5, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average',
  },
  {
    id: HEMP_SEED_HULL_FLOUR_RECIPE_ID, stationTags: ['hemp-seed-hull-mill'],
    inputs: [{ definitionId: HEMP_SEED_HULLS_ID, quantity: 1 }],
    outputs: [{ definitionId: HEMP_SEED_HULL_FLOUR_ID, quantity: 1 }, { definitionId: HEMP_SEED_PROCESSING_FINES_ID, quantity: 1 }],
    durationTicks: 4, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average',
  },
  {
    id: HEMP_SEED_KITCHEN_RECIPE_ID, stationTags: ['hemp-food-kitchen'],
    inputs: [
      { definitionId: HEMP_SEED_OIL_ID, quantity: 1 },
      { definitionId: HEMP_SEED_PROTEIN_FLOUR_ID, quantity: 1 },
      { definitionId: HEMP_SEED_HULL_FLOUR_ID, quantity: 1 },
    ],
    outputs: [
      { definitionId: HEMP_SEED_GALETTE_ID, quantity: 1 },
      { definitionId: HEMP_SEED_KITCHEN_SCRAPS_ID, quantity: 1 },
    ],
    durationTicks: 6, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average',
  },
];

const stalkRecipes: readonly PhysicalRecipeDefinition[] = [
  {
    id: HEMP_STALK_RETTING_RECIPE_ID, stationTags: ['hemp-stalk-retting'],
    inputs: [{ definitionId: 'tige_chanvre_fraiche', quantity: 2 }],
    outputs: [{ definitionId: HEMP_RETTED_STALK_ID, quantity: 2 }],
    // The field-retting duration is deliberately a game-time abstraction;
    // real-world dew retting takes weeks and depends strongly on weather.
    durationTicks: 32, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 64,
  },
  {
    id: HEMP_STALK_DRYING_RECIPE_ID, stationTags: ['hemp-stalk-drying'],
    inputs: [{ definitionId: HEMP_RETTED_STALK_ID, quantity: 2 }],
    outputs: [{ definitionId: HEMP_DRY_STALK_ID, quantity: 2 }],
    durationTicks: 10, massBalance: { mode: 'documented-loss', declaredMassKg: 0.54, reason: 'drying-evaporation-and-retting-volatiles' },
    outputQualityMode: 'weighted-average', outputMoisturePercent: 12,
  },
  {
    id: HEMP_STALK_DECORTICATION_RECIPE_ID, stationTags: ['hemp-stalk-decortication'],
    inputs: [{ definitionId: HEMP_DRY_STALK_ID, quantity: 2 }],
    outputs: [
      { definitionId: HEMP_LONG_BAST_FIBRE_ID, quantity: 1 },
      { definitionId: HEMP_TOW_FIBRE_ID, quantity: 1 },
      { definitionId: HEMP_DECORTICATION_HURD_ID, quantity: 1 },
      { definitionId: HEMP_DECORTICATION_DUST_ID, quantity: 1 },
    ],
    durationTicks: 8, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 12,
  },
];
const recipes: readonly PhysicalRecipeDefinition[] = [...seedRecipes, ...stalkRecipes];

interface StationSpec { id: string; inputId: string; outputId: string; tags: readonly string[]; recipeId: string; priority: number; sourceReserve?: Readonly<Record<string, number>>; }
const specs: readonly StationSpec[] = [
  { id: HEMP_SEED_CLEANER_ID, inputId: HEMP_SEED_CLEANER_INPUT_ID, outputId: HEMP_SEED_CLEANER_OUTPUT_ID, tags: ['hemp-seed-cleaning'], recipeId: HEMP_SEED_CLEANING_RECIPE_ID, priority: 94 },
  { id: HEMP_SEED_DEHULLER_ID, inputId: HEMP_SEED_DEHULLER_INPUT_ID, outputId: HEMP_SEED_DEHULLER_OUTPUT_ID, tags: ['hemp-seed-dehulling'], recipeId: HEMP_SEED_DEHULLING_RECIPE_ID, priority: 88, sourceReserve: { [HEMP_CLEANED_SEED_DEFINITION_ID]: 1 } },
  { id: HEMP_SEED_OIL_PRESS_ID, inputId: HEMP_SEED_OIL_PRESS_INPUT_ID, outputId: HEMP_SEED_OIL_PRESS_OUTPUT_ID, tags: ['hemp-seed-press'], recipeId: HEMP_SEED_OIL_RECIPE_ID, priority: 81 },
  { id: HEMP_SEED_BUTTER_MILL_ID, inputId: HEMP_SEED_BUTTER_MILL_INPUT_ID, outputId: HEMP_SEED_BUTTER_MILL_OUTPUT_ID, tags: ['hemp-seed-food-mill'], recipeId: HEMP_SEED_BUTTER_RECIPE_ID, priority: 81 },
  { id: HEMP_SEED_PROTEIN_MILL_ID, inputId: HEMP_SEED_PROTEIN_MILL_INPUT_ID, outputId: HEMP_SEED_PROTEIN_MILL_OUTPUT_ID, tags: ['hemp-seed-protein-mill'], recipeId: HEMP_SEED_PROTEIN_FLOUR_RECIPE_ID, priority: 72 },
  { id: HEMP_SEED_HULL_MILL_ID, inputId: HEMP_SEED_HULL_MILL_INPUT_ID, outputId: HEMP_SEED_HULL_MILL_OUTPUT_ID, tags: ['hemp-seed-hull-mill'], recipeId: HEMP_SEED_HULL_FLOUR_RECIPE_ID, priority: 70 },
  { id: HEMP_SEED_KITCHEN_ID, inputId: HEMP_SEED_KITCHEN_INPUT_ID, outputId: HEMP_SEED_KITCHEN_OUTPUT_ID, tags: ['hemp-food-kitchen'], recipeId: HEMP_SEED_KITCHEN_RECIPE_ID, priority: 64 },
  { id: HEMP_STALK_RETTING_ID, inputId: HEMP_STALK_RETTING_INPUT_ID, outputId: HEMP_STALK_RETTING_OUTPUT_ID, tags: ['hemp-stalk-retting'], recipeId: HEMP_STALK_RETTING_RECIPE_ID, priority: 79 },
  { id: HEMP_STALK_DRYER_ID, inputId: HEMP_STALK_DRYER_INPUT_ID, outputId: HEMP_STALK_DRYER_OUTPUT_ID, tags: ['hemp-stalk-drying'], recipeId: HEMP_STALK_DRYING_RECIPE_ID, priority: 76 },
  { id: HEMP_STALK_DECORTICATOR_ID, inputId: HEMP_STALK_DECORTICATOR_INPUT_ID, outputId: HEMP_STALK_DECORTICATOR_OUTPUT_ID, tags: ['hemp-stalk-decortication'], recipeId: HEMP_STALK_DECORTICATION_RECIPE_ID, priority: 73 },
];

function makeBuffer(id: string, kind: ContainerEntity['kind'], position: WorldVector3, interactionPosition: WorldVector3): ContainerEntity {
  return { id, kind, itemIds: [], capacityMassKg: 24, capacityVolumeLitres: 30, maxSlots: 16, access: { policy: 'open' }, position: { ...position }, interactionPosition: { ...interactionPosition }, version: 0 };
}

/** Additive/idempotent migration. It adds empty machine infrastructure only; it never creates harvest or product stock. */
export function ensurePhysicalHempIndustryInfrastructure(source: PhysicalWorldState): PhysicalWorldState {
  const ready = specs.every(spec => !!source.workstations?.[spec.id] && !!source.containers[spec.inputId] && !!source.containers[spec.outputId])
    && productDefinitions.every(definition => !!source.definitions[definition.id])
    && recipes.every(recipe => !!source.recipes?.[recipe.id])
    && !!source.actors[HEMP_LOGISTICS_DISPATCHER_ID];
  if (ready) return source;

  const definitions: Record<string, ItemDefinition> = { ...source.definitions };
  for (const definition of productDefinitions) definitions[definition.id] ??= definition;
  const containers: Record<string, ContainerEntity> = { ...source.containers };
  const workstations: Record<string, PhysicalWorkstation> = { ...(source.workstations ?? {}) };
  const actors = { ...source.actors };
  const mergedRecipes: Record<string, PhysicalRecipeDefinition> = { ...(source.recipes ?? {}) };

  for (const recipe of recipes) mergedRecipes[recipe.id] ??= recipe;
  for (const spec of specs) {
    const position = HEMP_SEED_PROCESSING_POSITIONS[spec.id];
    const layout = getHempSeedStationLayout(spec.id);
    if (!layout) continue;
    const inputPosition = { x: layout.input.position[0], y: position.y, z: layout.input.position[1] };
    const inputInteraction = { x: layout.input.interactionPosition[0], y: position.y, z: layout.input.interactionPosition[1] };
    const outputPosition = { x: layout.output.position[0], y: position.y, z: layout.output.position[1] };
    const outputInteraction = { x: layout.output.interactionPosition[0], y: position.y, z: layout.output.interactionPosition[1] };
    containers[spec.inputId] ??= makeBuffer(spec.inputId, 'workbench-input', inputPosition, inputInteraction);
    containers[spec.outputId] ??= makeBuffer(spec.outputId, 'workbench-output', outputPosition, outputInteraction);
    const current = workstations[spec.id];
    workstations[spec.id] = {
      id: spec.id, tags: spec.tags, position: { ...position }, inputContainerId: spec.inputId, outputContainerId: spec.outputId,
      access: { policy: 'open' }, active: true, condition: current?.condition ?? 100, version: current?.version ?? 0,
      ...(current?.lastSupplyRequestedTick !== undefined ? { lastSupplyRequestedTick: current.lastSupplyRequestedTick } : {}),
      autoSupply: current?.autoSupply ?? {
        enabled: true, recipeId: spec.recipeId, targetBatches: 1, priority: spec.priority,
        dispatcherActorId: HEMP_LOGISTICS_DISPATCHER_ID,
        sourceContainerKinds: spec.id === HEMP_SEED_KITCHEN_ID
          ? ['chest', 'shelf', 'generic', 'cargo', 'market']
          : ['chest', 'shelf', 'generic', 'cargo', 'workbench-output'],
        ...(spec.sourceReserve ? { sourceReserveByDefinitionId: spec.sourceReserve } : {}),
        autoStart: true,
      },
    };
    const actorId = `automation:${spec.id}`;
    actors[actorId] ??= { id: actorId, position: { ...position }, interactionRangeMetres: 3.5 };
  }
  // All hemp stations share the already-authorized Basse-Rive dispatcher identity.
  actors[HEMP_LOGISTICS_DISPATCHER_ID] ??= {
    id: HEMP_LOGISTICS_DISPATCHER_ID,
    position: { ...HEMP_SEED_PROCESSING_POSITIONS[HEMP_SEED_CLEANER_ID] }, interactionRangeMetres: 4,
  };
  return {
    ...source,
    worldVersion: source.worldVersion + 1,
    definitions, containers, workstations, recipes: mergedRecipes, actors,
    reservations: source.reservations ?? {}, workOrders: source.workOrders ?? {}, haulingJobs: source.haulingJobs ?? {},
  };
}

export const PHYSICAL_HEMP_HAUL_DESTINATION_IDS = new Set([...specs.map(spec => spec.inputId), 'basse-rive-organic-composter-input']);
export const PHYSICAL_HEMP_SEED_RECIPE_IDS = seedRecipes.map(recipe => recipe.id);
export const PHYSICAL_HEMP_STALK_RECIPE_IDS = stalkRecipes.map(recipe => recipe.id);
