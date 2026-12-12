/** Physical hemp-lime construction material chain for Basse-Rive. */
import type {
  ContainerEntity, ItemDefinition, PhysicalHempHurdProfile, PhysicalHempLimeBinderProfile,
  PhysicalHempLimeProductProfile, PhysicalRecipeDefinition, PhysicalWorldState,
  PhysicalConstructionSite, PhysicalInstallSocket, PhysicalWorkstation, WorldVector3,
} from './physicalWorldCore';
import { HEMP_DECORTICATION_HURD_ID, HEMP_LOGISTICS_DISPATCHER_ID } from './physicalHempIndustry';
import { PHYSICAL_COMPOST_WATER_ITEM_ID } from './physicalOrganicCompost';
import { HEMP_LIME_CONSTRUCTION_LAYOUT, type HempConstructionStationLayout } from './physicalHempConstructionLayout';
import type { PhysicalHaulRequest } from './physicalHaulingScheduler';

export const HEMP_LIME_CLEAN_HURD_ID = 'chenevotte_propre_chanvre_physique';
export const HEMP_LIME_CLEANING_FINES_ID = 'fines_nettoyage_chenevotte_physique';
export const HEMP_LIME_BINDER_ID = 'liant_chaux_hydraulique_chanvre_physique';
export const HEMP_LIME_WET_MIX_ID = 'melange_chanvrelime_humide_physique';
export const HEMP_LIME_WET_BLOCK_ID = 'bloc_chanvrelime_frais_physique';
export const HEMP_LIME_CURED_BLOCK_ID = 'bloc_chanvrelime_cure_physique';

export const HEMP_LIME_HURD_CLEANER_ID = 'basse-rive-hemp-hurd-cleaner';
export const HEMP_LIME_MIXER_ID = 'basse-rive-hemp-lime-mixer';
export const HEMP_LIME_PRESS_ID = 'basse-rive-hemp-lime-press';
export const HEMP_LIME_CURING_ID = 'basse-rive-hemp-lime-curing';
export const HEMP_LIME_WATER_RESERVOIR_ID = 'basse-rive-hemp-lime-water-reservoir';
export const HEMP_LIME_BINDER_PALLET_ID = 'basse-rive-hemp-lime-binder-pallet';
export const HEMP_LIME_SITE_STAGING_ID = 'basse-rive-hemp-lime-site-staging';
export const HEMP_LIME_WALL_SITE_ID = 'basse-rive-hemp-lime-sample-wall-site';
export const HEMP_LIME_WALL_MODULE_ID = 'hemp-lime-sample-partition-4x2';
export const HEMP_LIME_WALL_BLOCK_COUNT = 8;

export const HEMP_LIME_HURD_CLEANER_INPUT_ID = `${HEMP_LIME_HURD_CLEANER_ID}-input`;
export const HEMP_LIME_HURD_CLEANER_OUTPUT_ID = `${HEMP_LIME_HURD_CLEANER_ID}-output`;
export const HEMP_LIME_MIXER_INPUT_ID = `${HEMP_LIME_MIXER_ID}-input`;
export const HEMP_LIME_MIXER_OUTPUT_ID = `${HEMP_LIME_MIXER_ID}-output`;
export const HEMP_LIME_PRESS_INPUT_ID = `${HEMP_LIME_PRESS_ID}-input`;
export const HEMP_LIME_PRESS_OUTPUT_ID = `${HEMP_LIME_PRESS_ID}-output`;
export const HEMP_LIME_CURING_INPUT_ID = `${HEMP_LIME_CURING_ID}-input`;
export const HEMP_LIME_CURING_OUTPUT_ID = `${HEMP_LIME_CURING_ID}-output`;

export const HEMP_LIME_HURD_CLEANING_RECIPE_ID = 'hemp-lime-hurd-cleaning';
export const HEMP_LIME_MIXING_RECIPE_ID = 'hemp-lime-precast-mixing';
export const HEMP_LIME_BLOCK_PRESS_RECIPE_ID = 'hemp-lime-block-moulding';
export const HEMP_LIME_BLOCK_CURING_RECIPE_ID = 'hemp-lime-block-curing';

export const HEMP_LIME_CONSTRUCTION_HAUL_DESTINATION_IDS = new Set([
  HEMP_LIME_HURD_CLEANER_INPUT_ID, HEMP_LIME_MIXER_INPUT_ID, HEMP_LIME_PRESS_INPUT_ID,
  HEMP_LIME_CURING_INPUT_ID, HEMP_LIME_WATER_RESERVOIR_ID, HEMP_LIME_BINDER_PALLET_ID, HEMP_LIME_SITE_STAGING_ID,
]);

const rawHurdProfile: PhysicalHempHurdProfile = {
  stage: 'raw', dryMatterGrams: 198, moisturePercent: 12, finesPercent: 9,
  contaminationPpm: 16_000, meanParticleLengthMm: 24,
};
const cleanHurdProfile: PhysicalHempHurdProfile = {
  stage: 'clean', dryMatterGrams: 171.6, moisturePercent: 12, finesPercent: .8,
  contaminationPpm: 450, meanParticleLengthMm: 18,
};
const binderProfile: PhysicalHempLimeBinderProfile = {
  binderType: 'hydraulic-lime', grade: 'A', dryBinderGrams: 600, moisturePercent: 0,
};

function limeMixProfile(stage: PhysicalHempLimeProductProfile['stage'], cured = false): PhysicalHempLimeProductProfile {
  const dryHurdMatterGrams = 343.2;
  const dryBinderGrams = 600;
  const hurdMoistureMillilitres = 46.8;
  const addedWaterMillilitres = 500;
  const retainedWaterMillilitres = cured ? 150 : 0;
  const totalWater = cured ? retainedWaterMillilitres : hurdMoistureMillilitres + addedWaterMillilitres;
  return {
    productKind: stage === 'mixed' ? 'mix' : 'block', stage,
    dryHurdMatterGrams, hurdMoistureMillilitres, dryBinderGrams,
    addedWaterMillilitres, retainedWaterMillilitres,
    contaminationPpm: 450,
    moisturePercent: totalWater / (dryHurdMatterGrams + dryBinderGrams + totalWater) * 100,
    volumeLitres: 3,
    ...(stage === 'mixed' ? {} : { widthMm: 200, heightMm: 150, depthMm: 100 }),
    curingTicksRequired: 28, curingTicksCompleted: cured ? 28 : 0,
  };
}

const mixedProfile = limeMixProfile('mixed');
const pressedProfile = limeMixProfile('pressed-wet');
const curedProfile = limeMixProfile('cured', true);

const definitions: readonly ItemDefinition[] = [
  { id: HEMP_LIME_CLEAN_HURD_ID, maxStack: 1, unitMassKg: .195, unitVolumeLitres: .76, tags: ['material', 'bio', 'hemp', 'hemp-lime-hurd', 'building-input'] },
  { id: HEMP_LIME_CLEANING_FINES_ID, maxStack: 1, unitMassKg: .03, unitVolumeLitres: .07, tags: ['material', 'hemp', 'byproduct', 'hemp-lime-cleaning-fines'] },
  { id: HEMP_LIME_BINDER_ID, maxStack: 1, unitMassKg: .6, unitVolumeLitres: .45, tags: ['material', 'mineral', 'binder', 'hydraulic-lime', 'hemp-lime-binder', 'building-input'] },
  { id: HEMP_LIME_WET_MIX_ID, maxStack: 1, unitMassKg: 1.49, unitVolumeLitres: 2.4, tags: ['hemp', 'hemp-lime-wet-mix', 'industrial-intermediate'] },
  { id: HEMP_LIME_WET_BLOCK_ID, maxStack: 1, unitMassKg: 1.49, unitVolumeLitres: 3, tags: ['hemp', 'hemp-lime-wet-block', 'curing-input'] },
  { id: HEMP_LIME_CURED_BLOCK_ID, maxStack: 1, unitMassKg: 1.0932, unitVolumeLitres: 3, tags: ['material', 'building-material', 'hemp', 'hemp-lime-construction-ready', 'household-good'] },
];

const recipes: readonly PhysicalRecipeDefinition[] = [
  {
    id: HEMP_LIME_HURD_CLEANING_RECIPE_ID, stationTags: ['hemp-lime-hurd-cleaning'],
    inputs: [{ definitionId: HEMP_DECORTICATION_HURD_ID, quantity: 1, hempHurdRequirement: {
      stage: 'raw', allowUnprofiled: true, maximumMoisturePercent: 20,
      maximumFinesPercent: 12, maximumContaminationPpm: 25_000,
    } }],
    outputs: [
      { definitionId: HEMP_LIME_CLEAN_HURD_ID, quantity: 1, hempHurdProfile: cleanHurdProfile },
      { definitionId: HEMP_LIME_CLEANING_FINES_ID, quantity: 1 },
    ],
    durationTicks: 4, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 12,
  },
  {
    id: HEMP_LIME_MIXING_RECIPE_ID, stationTags: ['hemp-lime-mixing'],
    inputs: [
      { definitionId: HEMP_LIME_CLEAN_HURD_ID, quantity: 2, hempHurdRequirement: {
        stage: 'clean', maximumMoisturePercent: 15, maximumFinesPercent: 2, maximumContaminationPpm: 1_000,
        minimumMeanParticleLengthMm: 12,
      } },
      { definitionId: HEMP_LIME_BINDER_ID, quantity: 1, hempLimeBinderRequirement: {
        binderType: 'hydraulic-lime', allowedGrades: ['A'], maximumMoisturePercent: .5,
      } },
      { definitionId: PHYSICAL_COMPOST_WATER_ITEM_ID, quantity: 500 },
    ],
    outputs: [{ definitionId: HEMP_LIME_WET_MIX_ID, quantity: 1, hempLimeProductProfile: mixedProfile }],
    durationTicks: 6, massBalance: { mode: 'conserved' }, outputQualityMode: 'minimum-input', outputMoisturePercent: mixedProfile.moisturePercent,
  },
  {
    id: HEMP_LIME_BLOCK_PRESS_RECIPE_ID, stationTags: ['hemp-lime-block-press'],
    inputs: [{ definitionId: HEMP_LIME_WET_MIX_ID, quantity: 1, hempLimeProductRequirement: {
      stage: 'mixed', maximumContaminationPpm: 1_000, minimumMoisturePercent: 30, maximumMoisturePercent: 45,
    } }],
    outputs: [{ definitionId: HEMP_LIME_WET_BLOCK_ID, quantity: 1, hempLimeProductProfile: pressedProfile }],
    durationTicks: 4, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: pressedProfile.moisturePercent,
  },
  {
    id: HEMP_LIME_BLOCK_CURING_RECIPE_ID, stationTags: ['hemp-lime-curing'],
    inputs: [{ definitionId: HEMP_LIME_WET_BLOCK_ID, quantity: 1, hempLimeProductRequirement: {
      stage: 'pressed-wet', maximumContaminationPpm: 1_000, minimumMoisturePercent: 30, maximumMoisturePercent: 45,
    } }],
    outputs: [{ definitionId: HEMP_LIME_CURED_BLOCK_ID, quantity: 1, hempLimeProductProfile: curedProfile }],
    durationTicks: 28, massBalance: { mode: 'documented-loss', declaredMassKg: .3968, reason: 'water-drying-during-hydraulic-lime-curing' },
    outputQualityMode: 'weighted-average', outputMoisturePercent: curedProfile.moisturePercent,
  },
];

interface Capacity { massKg: number; volumeLitres: number; slots: number; }
interface StationSpec {
  id: string; inputId: string; outputId: string; tag: string; recipeId: string; priority: number;
  sourceContainerIdsByDefinitionId?: Readonly<Record<string, readonly string[]>>;
  input: Capacity; output: Capacity;
}
const stationSpecs: readonly StationSpec[] = [
  { id: HEMP_LIME_HURD_CLEANER_ID, inputId: HEMP_LIME_HURD_CLEANER_INPUT_ID, outputId: HEMP_LIME_HURD_CLEANER_OUTPUT_ID,
    tag: 'hemp-lime-hurd-cleaning', recipeId: HEMP_LIME_HURD_CLEANING_RECIPE_ID, priority: 56,
    input: { massKg: 1.8, volumeLitres: 8, slots: 6 }, output: { massKg: 1.8, volumeLitres: 8, slots: 8 } },
  { id: HEMP_LIME_MIXER_ID, inputId: HEMP_LIME_MIXER_INPUT_ID, outputId: HEMP_LIME_MIXER_OUTPUT_ID,
    tag: 'hemp-lime-mixing', recipeId: HEMP_LIME_MIXING_RECIPE_ID, priority: 52,
    sourceContainerIdsByDefinitionId: { [PHYSICAL_COMPOST_WATER_ITEM_ID]: [HEMP_LIME_WATER_RESERVOIR_ID], [HEMP_LIME_BINDER_ID]: [HEMP_LIME_BINDER_PALLET_ID] },
    input: { massKg: 8, volumeLitres: 12, slots: 8 }, output: { massKg: 5, volumeLitres: 8, slots: 4 } },
  { id: HEMP_LIME_PRESS_ID, inputId: HEMP_LIME_PRESS_INPUT_ID, outputId: HEMP_LIME_PRESS_OUTPUT_ID,
    tag: 'hemp-lime-block-press', recipeId: HEMP_LIME_BLOCK_PRESS_RECIPE_ID, priority: 48,
    input: { massKg: 5, volumeLitres: 8, slots: 4 }, output: { massKg: 5, volumeLitres: 12, slots: 8 } },
  { id: HEMP_LIME_CURING_ID, inputId: HEMP_LIME_CURING_INPUT_ID, outputId: HEMP_LIME_CURING_OUTPUT_ID,
    tag: 'hemp-lime-curing', recipeId: HEMP_LIME_BLOCK_CURING_RECIPE_ID, priority: 44,
    input: { massKg: 18, volumeLitres: 27, slots: 12 }, output: { massKg: 32, volumeLitres: 48, slots: 24 } },
];

function buffer(id: string, kind: ContainerEntity['kind'], position: WorldVector3, interactionPosition: WorldVector3,
  capacity: Capacity, allowedTags: readonly string[]): ContainerEntity {
  return { id, kind, itemIds: [], capacityMassKg: capacity.massKg, capacityVolumeLitres: capacity.volumeLitres, maxSlots: capacity.slots,
    access: { policy: 'open' }, allowedTags, position: { ...position }, interactionPosition: { ...interactionPosition }, version: 0 };
}

function position(point: readonly [number, number]): WorldVector3 { return { x: point[0], y: -.08, z: point[1] }; }

export function ensurePhysicalHempConstructionInfrastructure(source: PhysicalWorldState): PhysicalWorldState {
  const dispatcherReady = !!source.actors[HEMP_LOGISTICS_DISPATCHER_ID];
  const stationsReady = stationSpecs.every(spec => {
    const workstation = source.workstations?.[spec.id];
    const input = source.containers[spec.inputId]; const output = source.containers[spec.outputId];
    return !!workstation && workstation.active && workstation.operationalStatus !== 'failed' && workstation.operationalStatus !== 'maintenance' && workstation.tags.includes(spec.tag)
      && workstation.autoSupply?.recipeId === spec.recipeId && workstation.autoSupply.autoStart
      && (!spec.sourceContainerIdsByDefinitionId || JSON.stringify(workstation.autoSupply.sourceContainerIdsByDefinitionId) === JSON.stringify(spec.sourceContainerIdsByDefinitionId))
      && !!input?.interactionPosition && !!output?.interactionPosition;
  });
  const containersReady = [HEMP_LIME_WATER_RESERVOIR_ID, HEMP_LIME_BINDER_PALLET_ID, HEMP_LIME_SITE_STAGING_ID]
    .every(id => !!source.containers[id]);
  const wallSiteReady = source.constructionSites?.[HEMP_LIME_WALL_SITE_ID]?.placementSocketIds.length === HEMP_LIME_WALL_BLOCK_COUNT
    && source.constructionSites[HEMP_LIME_WALL_SITE_ID].placementSocketIds.every(id => !!source.installSockets?.[id]);
  if (dispatcherReady && stationsReady && containersReady && wallSiteReady && source.constructionWorkerJobs !== undefined
      && definitions.every(def => !!source.definitions[def.id])
      && recipes.every(recipe => !!source.recipes?.[recipe.id])) return source;

  let changed = false;
  const nextDefinitions = { ...source.definitions };
  for (const definition of definitions) if (!nextDefinitions[definition.id]) { nextDefinitions[definition.id] = definition; changed = true; }
  const waterDefinition = nextDefinitions[PHYSICAL_COMPOST_WATER_ITEM_ID];
  if (waterDefinition && !waterDefinition.tags.includes('hemp-lime-process-water')) {
    nextDefinitions[PHYSICAL_COMPOST_WATER_ITEM_ID] = { ...waterDefinition, tags: [...waterDefinition.tags, 'hemp-lime-process-water'] };
    changed = true;
  }
  const containers: Record<string, ContainerEntity> = { ...source.containers };
  for (const spec of stationSpecs) {
    const layout = HEMP_LIME_CONSTRUCTION_LAYOUT.stations.find(entry => entry.id === spec.id) as HempConstructionStationLayout | undefined;
    if (!layout) continue;
    const inputPosition = position(layout.input.position); const inputInteraction = position(layout.input.interactionPosition);
    const outputPosition = position(layout.output.position); const outputInteraction = position(layout.output.interactionPosition);
    if (!containers[spec.inputId]) {
      containers[spec.inputId] = buffer(spec.inputId, 'workbench-input', inputPosition, inputInteraction, spec.input,
        spec.id === HEMP_LIME_HURD_CLEANER_ID ? ['building-input'] : spec.id === HEMP_LIME_MIXER_ID
          ? ['hemp-lime-hurd', 'hemp-lime-binder', 'hemp-lime-process-water'] : spec.id === HEMP_LIME_PRESS_ID
            ? ['hemp-lime-wet-mix'] : ['hemp-lime-wet-block']);
      changed = true;
    }
    if (!containers[spec.outputId]) {
      containers[spec.outputId] = buffer(spec.outputId, 'workbench-output', outputPosition, outputInteraction, spec.output,
        spec.id === HEMP_LIME_HURD_CLEANER_ID ? ['hemp-lime-hurd', 'hemp-lime-cleaning-fines'] : spec.id === HEMP_LIME_MIXER_ID
          ? ['hemp-lime-wet-mix'] : spec.id === HEMP_LIME_PRESS_ID ? ['hemp-lime-wet-block'] : ['hemp-lime-construction-ready']);
      changed = true;
    }
  }
  const waterLayout = HEMP_LIME_CONSTRUCTION_LAYOUT.waterReservoir;
  if (!containers[HEMP_LIME_WATER_RESERVOIR_ID]) {
    containers[HEMP_LIME_WATER_RESERVOIR_ID] = buffer(HEMP_LIME_WATER_RESERVOIR_ID, 'generic', position(waterLayout.position), position(waterLayout.interactionPosition),
      { massKg: 12, volumeLitres: 12, slots: 12 }, ['hemp-lime-process-water']);
    changed = true;
  }
  const binderLayout = HEMP_LIME_CONSTRUCTION_LAYOUT.binderPallet;
  if (!containers[HEMP_LIME_BINDER_PALLET_ID]) {
    containers[HEMP_LIME_BINDER_PALLET_ID] = buffer(HEMP_LIME_BINDER_PALLET_ID, 'generic', position(binderLayout.position), position(binderLayout.interactionPosition),
      { massKg: 36, volumeLitres: 30, slots: 24 }, ['hemp-lime-binder']);
    changed = true;
  }
  const siteLayout = HEMP_LIME_CONSTRUCTION_LAYOUT.siteStaging;
  if (!containers[HEMP_LIME_SITE_STAGING_ID]) {
    containers[HEMP_LIME_SITE_STAGING_ID] = buffer(HEMP_LIME_SITE_STAGING_ID, 'generic', position(siteLayout.position), position(siteLayout.interactionPosition),
      { massKg: 500, volumeLitres: 1_000, slots: 120 }, ['hemp-lime-construction-ready']);
    changed = true;
  }

  const workstations: Record<string, PhysicalWorkstation> = { ...(source.workstations ?? {}) };
  const actors = { ...source.actors };
  for (const spec of stationSpecs) {
    const layout = HEMP_LIME_CONSTRUCTION_LAYOUT.stations.find(entry => entry.id === spec.id);
    if (!layout) continue;
    const stationPosition = position(layout.position);
    const current = workstations[spec.id];
    const nextPolicy = current?.autoSupply
      ? { ...current.autoSupply, enabled: true, recipeId: spec.recipeId, recipeIds: [spec.recipeId], autoStart: true, priority: spec.priority,
          dispatcherActorId: HEMP_LOGISTICS_DISPATCHER_ID, targetBatches: 1,
          ...(spec.sourceContainerIdsByDefinitionId ? { sourceContainerIdsByDefinitionId: spec.sourceContainerIdsByDefinitionId } : {}),
          inputDefinitionIds: recipes.find(recipe => recipe.id === spec.recipeId)?.inputs.map(input => input.definitionId) ?? [],
          sourceContainerKinds: ['chest', 'shelf', 'generic', 'cargo', 'workbench-output'] as const }
      : { enabled: true, recipeId: spec.recipeId, recipeIds: [spec.recipeId], targetBatches: 1, priority: spec.priority,
          dispatcherActorId: HEMP_LOGISTICS_DISPATCHER_ID, ...(spec.sourceContainerIdsByDefinitionId ? { sourceContainerIdsByDefinitionId: spec.sourceContainerIdsByDefinitionId } : {}), inputDefinitionIds: recipes.find(recipe => recipe.id === spec.recipeId)?.inputs.map(input => input.definitionId) ?? [],
          sourceContainerKinds: ['chest', 'shelf', 'generic', 'cargo', 'workbench-output'] as const, autoStart: true };
    workstations[spec.id] = current
      ? { ...current, tags: [...new Set([...current.tags, spec.tag])], position: stationPosition, active: true,
          inputContainerId: spec.inputId, outputContainerId: spec.outputId, autoSupply: nextPolicy, version: current.version + 1 }
      : { id: spec.id, tags: [spec.tag, 'hemp-lime-construction'], position: stationPosition,
          inputContainerId: spec.inputId, outputContainerId: spec.outputId, access: { policy: 'open' }, active: true,
          condition: 100, version: 0, autoSupply: nextPolicy };
    actors[`automation:${spec.id}`] ??= { id: `automation:${spec.id}`, position: stationPosition, interactionRangeMetres: 3 };
    changed = true;
  }
  const recipeMap = { ...(source.recipes ?? {}) };
  for (const recipe of recipes) if (!recipeMap[recipe.id]) { recipeMap[recipe.id] = recipe; changed = true; }
  actors['automation:basse-rive-hemp-lime-yard'] ??= {
    id: 'automation:basse-rive-hemp-lime-yard', position: position(HEMP_LIME_CONSTRUCTION_LAYOUT.stations[0].position), interactionRangeMetres: 4,
  };

  const installSockets: Record<string, PhysicalInstallSocket> = { ...(source.installSockets ?? {}) };
  const wallLayout = HEMP_LIME_CONSTRUCTION_LAYOUT.sampleWall;
  const placementSocketIds = Array.from({ length: HEMP_LIME_WALL_BLOCK_COUNT }, (_, index) => `${HEMP_LIME_WALL_SITE_ID}:block-${String(index + 1).padStart(2, '0')}`);
  for (let course = 0; course < wallLayout.courses; course += 1) {
    for (let column = 0; column < wallLayout.columns; column += 1) {
      const index = course * wallLayout.columns + column;
      const socketId = placementSocketIds[index];
      if (installSockets[socketId]) continue;
      const xOffset = (column - (wallLayout.columns - 1) / 2) * wallLayout.blockWidth;
      installSockets[socketId] = {
        id: socketId, targetEntityId: HEMP_LIME_WALL_SITE_ID,
        slotId: `block-${String(index + 1).padStart(2, '0')}`,
        position: { x: wallLayout.position[0] + xOffset, y: -.08 + wallLayout.blockHeight / 2 + course * wallLayout.blockHeight, z: wallLayout.position[1] },
        requiredTags: ['hemp-lime-construction-ready'], access: { policy: 'open' }, version: 0,
      };
      changed = true;
    }
  }
  const existingSite = source.constructionSites?.[HEMP_LIME_WALL_SITE_ID];
  const installedBlockCount = placementSocketIds.reduce((count, socketId) => count + (installSockets[socketId]?.installedItemId ? 1 : 0), 0);
  const nextSite: PhysicalConstructionSite = {
    id: HEMP_LIME_WALL_SITE_ID, moduleId: HEMP_LIME_WALL_MODULE_ID, zoneId: 'zone_verte',
    position: position(wallLayout.position), accessPosition: position(wallLayout.accessPosition), access: { policy: 'open' },
    stagingContainerId: HEMP_LIME_SITE_STAGING_ID, requiredDefinitionId: HEMP_LIME_CURED_BLOCK_ID,
    requiredBlockCount: HEMP_LIME_WALL_BLOCK_COUNT, placementSocketIds, installedBlockCount,
    status: installedBlockCount === 0 ? 'planned' : installedBlockCount === HEMP_LIME_WALL_BLOCK_COUNT ? 'complete' : 'in-progress',
    version: existingSite?.version ?? 0,
  };
  const constructionSites = { ...(source.constructionSites ?? {}), [HEMP_LIME_WALL_SITE_ID]: nextSite };
  if (!existingSite || JSON.stringify(existingSite) !== JSON.stringify(nextSite)) changed = true;

  if (!changed && source.definitions === nextDefinitions) return source;
  return {
    ...source, worldVersion: source.worldVersion + 1,
    definitions: nextDefinitions, containers, workstations, recipes: recipeMap, actors, installSockets, constructionSites,
    reservations: source.reservations ?? {}, workOrders: source.workOrders ?? {}, haulingJobs: source.haulingJobs ?? {},
    constructionWorkerJobs: source.constructionWorkerJobs ?? {},
  };
}

export const PHYSICAL_HEMP_CONSTRUCTION_HAUL_DESTINATION_IDS = HEMP_LIME_CONSTRUCTION_HAUL_DESTINATION_IDS;


/** Creates haul intents for cured blocks; the same ItemEntity is delivered to the site stockpile. */
export function buildPhysicalHempConstructionDeliveryPlan(state: PhysicalWorldState): readonly PhysicalHaulRequest[] {
  const curing = state.workstations?.[HEMP_LIME_CURING_ID];
  const source = curing ? state.containers[curing.outputContainerId] : undefined;
  const destination = state.containers[HEMP_LIME_SITE_STAGING_ID];
  if (!source || !destination) return [];
  const activeItemIds = new Set(Object.values(state.haulingJobs ?? {})
    .filter(job => job.destinationContainerId === destination.id && ['to-source', 'to-destination', 'blocked'].includes(job.phase))
    .map(job => job.itemId));
  return source.itemIds.flatMap(itemId => {
    const item = state.items[itemId];
    if (!item || item.definitionId !== HEMP_LIME_CURED_BLOCK_ID || item.location.kind !== 'container'
        || item.location.containerId !== source.id || activeItemIds.has(item.id)) return [];
    return [{ id: `hemp-lime-site-delivery:${item.id}`, itemId: item.id, quantity: item.quantity,
      sourceContainerId: source.id, destinationContainerId: destination.id, dispatcherActorId: HEMP_LOGISTICS_DISPATCHER_ID,
      priority: 43, createdTick: state.worldTick }];
  });
}
