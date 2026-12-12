/** Physical limestone extraction and locally-produced hydraulic-lime line for Basse-Rive. */
import {
  executeTransferItem,
  getContainerLoad,
  getReservedItemQuantity,
  validatePhysicalWorldInvariants,
  type ContainerEntity,
  type ItemDefinition,
  type ItemEntity,
  type PhysicalLimeMineralProfile,
  type PhysicalLimeQuarryWorkerJob,
  type PhysicalRecipeDefinition,
  type PhysicalWorldEvent,
  type PhysicalWorldState,
  type WorldVector3,
} from './physicalWorldCore';
import type { PhysicalWorldDomainContext } from './physicalWorldCommands';
import type { PhysicalHaulRequest } from './physicalHaulingScheduler';
import { HEMP_DECORTICATION_DUST_ID, HEMP_LOGISTICS_DISPATCHER_ID, HEMP_STALK_DECORTICATOR_OUTPUT_ID } from './physicalHempIndustry';
import { PHYSICAL_COMPOST_WATER_ITEM_ID } from './physicalOrganicCompost';
import { HEMP_LIME_BINDER_ID, HEMP_LIME_BINDER_PALLET_ID, HEMP_LIME_WATER_RESERVOIR_ID } from './physicalHempConstruction';
import { physicalResidentGoodsBagId } from './physicalHouseholdGoods';
import { findPedestrianPath, isPedestrianSegmentClear } from './localPedestrianNavigation';
import { PHYSICAL_LIME_INDUSTRY_LAYOUT, type LimeIndustryStationLayout } from './physicalLimeIndustryLayout';

export const PHYSICAL_LIMESTONE_RAW_ID = 'pierre_calcaire_brute_physique';
export const PHYSICAL_LIMESTONE_KILN_FEED_ID = 'pierre_calcaire_calibree_physique';
export const PHYSICAL_LIMESTONE_CRUSHING_FINES_ID = 'fines_concassage_calcaire_physiques';
export const PHYSICAL_QUICKLIME_ID = 'chaux_vive_hydraulique_intermediaire_physique';
export const PHYSICAL_SLACKED_LIME_ID = 'chaux_hydraulique_eteinte_brute_physique';
export const PHYSICAL_LIME_GRINDING_FINES_ID = 'fines_broyage_chaux_physiques';
export const PHYSICAL_LIME_QUARRY_PICKAXE_ID = 'pioche_carriere_calcaire_physique';

export const PHYSICAL_LIME_QUARRY_ID = 'basse-rive-limestone-quarry';
export const PHYSICAL_LIME_QUARRY_TOOLS_ID = `${PHYSICAL_LIME_QUARRY_ID}-tools`;
export const PHYSICAL_LIME_QUARRY_OUTPUT_ID = `${PHYSICAL_LIME_QUARRY_ID}-output`;
export const PHYSICAL_LIME_CRUSHER_ID = 'basse-rive-limestone-crusher';
export const PHYSICAL_LIME_KILN_ID = 'basse-rive-hydraulic-lime-kiln';
export const PHYSICAL_LIME_SLACKER_ID = 'basse-rive-lime-slaker';
export const PHYSICAL_LIME_GRINDER_ID = 'basse-rive-lime-grinder';

export const PHYSICAL_LIME_CRUSHER_INPUT_ID = `${PHYSICAL_LIME_CRUSHER_ID}-input`;
export const PHYSICAL_LIME_CRUSHER_OUTPUT_ID = `${PHYSICAL_LIME_CRUSHER_ID}-output`;
export const PHYSICAL_LIME_KILN_INPUT_ID = `${PHYSICAL_LIME_KILN_ID}-input`;
export const PHYSICAL_LIME_KILN_OUTPUT_ID = `${PHYSICAL_LIME_KILN_ID}-output`;
export const PHYSICAL_LIME_SLACKER_INPUT_ID = `${PHYSICAL_LIME_SLACKER_ID}-input`;
export const PHYSICAL_LIME_SLACKER_OUTPUT_ID = `${PHYSICAL_LIME_SLACKER_ID}-output`;
export const PHYSICAL_LIME_GRINDER_INPUT_ID = `${PHYSICAL_LIME_GRINDER_ID}-input`;
export const PHYSICAL_LIME_GRINDER_OUTPUT_ID = `${PHYSICAL_LIME_GRINDER_ID}-output`;

export const PHYSICAL_LIME_CRUSHING_RECIPE_ID = 'limestone-crushing-and-sizing';
export const PHYSICAL_LIME_KILN_RECIPE_ID = 'natural-hydraulic-lime-calcination';
export const PHYSICAL_LIME_SLAKING_RECIPE_ID = 'hydraulic-lime-controlled-slaking';
export const PHYSICAL_LIME_GRINDING_RECIPE_ID = 'hydraulic-lime-finish-grinding';

export const PHYSICAL_LIME_QUARRY_OWNER = 'community:basse-rive-lime-quarry';
export const PHYSICAL_LIME_YARD_OWNER = 'community:basse-rive-lime-yard';
export const PHYSICAL_LIME_QUARRY_RESERVE_GRAMS = 24_000;
export const PHYSICAL_LIME_EXTRACTION_BATCH_GRAMS = 500;
export const PHYSICAL_LIME_QUARRY_WEAR_PER_BATCH = 2;
export const PHYSICAL_LIME_KILN_CO2_GRAMS_PER_BATCH = 253.44;
export const PHYSICAL_LIME_HAUL_DESTINATION_IDS = new Set([
  PHYSICAL_LIME_CRUSHER_INPUT_ID, PHYSICAL_LIME_KILN_INPUT_ID, PHYSICAL_LIME_SLACKER_INPUT_ID,
  PHYSICAL_LIME_GRINDER_INPUT_ID, HEMP_LIME_BINDER_PALLET_ID,
]);

const SURFACE_Y = -0.08;
const WORKER_SPEED = 5.5;
const QUARRY_MINING_TICKS = 3;
const PATH_CLEARANCE = 0.34;
const PATH_STEP = 0.12;
const ACTIVE_PHASES = new Set(['to-tools', 'to-face', 'mining', 'return-tools', 'blocked']);

function point(position: readonly [number, number]): WorldVector3 { return { x: position[0], y: SURFACE_Y, z: position[1] }; }
function stationPosition(layout: LimeIndustryStationLayout): WorldVector3 { return point(layout.position); }
function buffer(
  id: string, kind: ContainerEntity['kind'], position: readonly [number, number], interaction: readonly [number, number],
  massKg: number, volumeLitres: number, slots: number, allowedTags: readonly string[],
): ContainerEntity {
  return { id, kind, itemIds: [], capacityMassKg: massKg, capacityVolumeLitres: volumeLitres, maxSlots: slots,
    access: { policy: 'open' }, allowedTags, position: point(position), interactionPosition: point(interaction), version: 0 };
}

const rawStoneProfile: PhysicalLimeMineralProfile = {
  stage: 'quarry', grade: 'A', carbonatePercent: 80, silicaAluminaPercent: 16, magnesiumPercent: 4,
  contaminationPpm: 1_200, moisturePercent: 5, particleSizeMm: 140, kilnTemperatureC: 0, kilnResidenceTicks: 0,
  calcinationConversionPercent: 0, co2ReleasedGrams: 0, hydraulicPhaseIndex: 0, freeLimePercent: 0, slakedFractionPercent: 0,
};
const kilnFeedProfile: PhysicalLimeMineralProfile = { ...rawStoneProfile, stage: 'kiln-feed', moisturePercent: 4, particleSizeMm: 32 };
const quicklimeProfile: PhysicalLimeMineralProfile = {
  ...rawStoneProfile, stage: 'quicklime', moisturePercent: 0, particleSizeMm: 1.4, kilnTemperatureC: 1_050,
  kilnResidenceTicks: 18, calcinationConversionPercent: 90, co2ReleasedGrams: PHYSICAL_LIME_KILN_CO2_GRAMS_PER_BATCH,
  hydraulicPhaseIndex: 0.68, freeLimePercent: 40, slakedFractionPercent: 0,
};
const slakedLimeProfile: PhysicalLimeMineralProfile = {
  ...quicklimeProfile, stage: 'slaked', particleSizeMm: 0.25, slakedFractionPercent: 75, freeLimePercent: 10,
};
const binderProfile = { binderType: 'hydraulic-lime' as const, grade: 'A' as const, dryBinderGrams: 600, moisturePercent: 0 };

const definitions: readonly ItemDefinition[] = [
  { id: PHYSICAL_LIMESTONE_RAW_ID, maxStack: 1, unitMassKg: .5, unitVolumeLitres: .32, tags: ['material', 'mineral', 'limestone', 'quarry-stone', 'building-input'] },
  { id: PHYSICAL_LIMESTONE_KILN_FEED_ID, maxStack: 1, unitMassKg: .4, unitVolumeLitres: .22, tags: ['material', 'mineral', 'limestone', 'lime-kiln-feed'] },
  { id: PHYSICAL_LIMESTONE_CRUSHING_FINES_ID, maxStack: 1, unitMassKg: .2, unitVolumeLitres: .15, tags: ['material', 'mineral', 'byproduct', 'limestone-fines'] },
  { id: PHYSICAL_QUICKLIME_ID, maxStack: 1, unitMassKg: .54656, unitVolumeLitres: .38, tags: ['material', 'mineral', 'lime-intermediate', 'quicklime'] },
  { id: PHYSICAL_SLACKED_LIME_ID, maxStack: 1, unitMassKg: .62456, unitVolumeLitres: .42, tags: ['material', 'mineral', 'lime-intermediate', 'slaked-lime'] },
  { id: PHYSICAL_LIME_GRINDING_FINES_ID, maxStack: 1, unitMassKg: .02456, unitVolumeLitres: .025, tags: ['material', 'mineral', 'byproduct', 'lime-fines'] },
  { id: PHYSICAL_LIME_QUARRY_PICKAXE_ID, maxStack: 1, unitMassKg: 2.4, unitVolumeLitres: 1.8, tags: ['tool', 'tool:quarry', 'tool:mining', 'household-good'] },
];

const recipes: readonly PhysicalRecipeDefinition[] = [
  {
    id: PHYSICAL_LIME_CRUSHING_RECIPE_ID, stationTags: ['limestone-crushing'],
    inputs: [{ definitionId: PHYSICAL_LIMESTONE_RAW_ID, quantity: 2, limeMineralRequirement: {
      stage: 'quarry', allowedGrades: ['A'], maximumContaminationPpm: 5_000, maximumMoisturePercent: 12,
    } }],
    outputs: [
      { definitionId: PHYSICAL_LIMESTONE_KILN_FEED_ID, quantity: 2, limeMineralProfile: kilnFeedProfile },
      { definitionId: PHYSICAL_LIMESTONE_CRUSHING_FINES_ID, quantity: 1 },
    ], durationTicks: 4, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average',
  },
  {
    id: PHYSICAL_LIME_KILN_RECIPE_ID, stationTags: ['hydraulic-lime-kiln'],
    inputs: [
      { definitionId: PHYSICAL_LIMESTONE_KILN_FEED_ID, quantity: 2, limeMineralRequirement: {
        stage: 'kiln-feed', allowedGrades: ['A'], minimumSilicaAluminaPercent: 14,
        maximumContaminationPpm: 5_000, maximumMoisturePercent: 6, maximumParticleSizeMm: 40,
      } },
      { definitionId: HEMP_DECORTICATION_DUST_ID, quantity: 4 },
    ],
    outputs: [{ definitionId: PHYSICAL_QUICKLIME_ID, quantity: 1, limeMineralProfile: quicklimeProfile }],
    durationTicks: 18,
    massBalance: {
      mode: 'documented-loss', declaredMassKg: .37344,
      reason: 'kiln calcination: 253.44 g mineral CO2 plus 120 g biomass-derived flue loss; ambient oxygen is outside this solid-mass gameplay boundary',
      processEmissions: {
        calcinationCo2Grams: PHYSICAL_LIME_KILN_CO2_GRAMS_PER_BATCH,
        fuelDerivedLossGrams: 120,
        note: 'Separate process ledger: carbonate calcination CO2 and hemp-dust combustion loss. The recipe inputs are real limestone and four real 30 g hemp-decortication-dust units.',
      },
    }, outputQualityMode: 'minimum-input',
  },
  {
    id: PHYSICAL_LIME_SLAKING_RECIPE_ID, stationTags: ['hydraulic-lime-slaking'],
    inputs: [
      { definitionId: PHYSICAL_QUICKLIME_ID, quantity: 1, limeMineralRequirement: {
        stage: 'quicklime', allowedGrades: ['A'], minimumKilnTemperatureC: 1_000, maximumKilnTemperatureC: 1_100,
        minimumHydraulicPhaseIndex: .6, minimumCalcinationConversionPercent: 80,
      } },
      { definitionId: PHYSICAL_COMPOST_WATER_ITEM_ID, quantity: 78 },
    ],
    outputs: [{ definitionId: PHYSICAL_SLACKED_LIME_ID, quantity: 1, limeMineralProfile: slakedLimeProfile }],
    durationTicks: 3, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average',
  },
  {
    id: PHYSICAL_LIME_GRINDING_RECIPE_ID, stationTags: ['hydraulic-lime-grinding'],
    inputs: [{ definitionId: PHYSICAL_SLACKED_LIME_ID, quantity: 1, limeMineralRequirement: {
      stage: 'slaked', allowedGrades: ['A'], minimumHydraulicPhaseIndex: .6, minimumCalcinationConversionPercent: 80,
    } }],
    outputs: [
      { definitionId: HEMP_LIME_BINDER_ID, quantity: 1, hempLimeBinderProfile: binderProfile },
      { definitionId: PHYSICAL_LIME_GRINDING_FINES_ID, quantity: 1 },
    ], durationTicks: 5, massBalance: { mode: 'conserved' }, outputQualityMode: 'minimum-input',
  },
];

interface Capacity { massKg: number; volumeLitres: number; slots: number; }
interface StationSpec {
  id: string; inputId: string; outputId: string; tag: string; recipeId: string; priority: number;
  input: Capacity; output: Capacity;
  sourceContainerIdsByDefinitionId?: Readonly<Record<string, readonly string[]>>;
  sourceReserveByDefinitionId?: Readonly<Record<string, number>>;
}
const stationSpecs: readonly StationSpec[] = [
  { id: PHYSICAL_LIME_CRUSHER_ID, inputId: PHYSICAL_LIME_CRUSHER_INPUT_ID, outputId: PHYSICAL_LIME_CRUSHER_OUTPUT_ID,
    tag: 'limestone-crushing', recipeId: PHYSICAL_LIME_CRUSHING_RECIPE_ID, priority: 61,
    sourceContainerIdsByDefinitionId: { [PHYSICAL_LIMESTONE_RAW_ID]: [PHYSICAL_LIME_QUARRY_OUTPUT_ID] },
    input: { massKg: 12, volumeLitres: 9, slots: 16 }, output: { massKg: 18, volumeLitres: 12, slots: 24 } },
  { id: PHYSICAL_LIME_KILN_ID, inputId: PHYSICAL_LIME_KILN_INPUT_ID, outputId: PHYSICAL_LIME_KILN_OUTPUT_ID,
    tag: 'hydraulic-lime-kiln', recipeId: PHYSICAL_LIME_KILN_RECIPE_ID, priority: 58,
    sourceContainerIdsByDefinitionId: {
      [PHYSICAL_LIMESTONE_KILN_FEED_ID]: [PHYSICAL_LIME_CRUSHER_OUTPUT_ID],
      [HEMP_DECORTICATION_DUST_ID]: [HEMP_STALK_DECORTICATOR_OUTPUT_ID],
    }, input: { massKg: 12, volumeLitres: 10, slots: 12 }, output: { massKg: 18, volumeLitres: 16, slots: 18 } },
  { id: PHYSICAL_LIME_SLACKER_ID, inputId: PHYSICAL_LIME_SLACKER_INPUT_ID, outputId: PHYSICAL_LIME_SLACKER_OUTPUT_ID,
    tag: 'hydraulic-lime-slaking', recipeId: PHYSICAL_LIME_SLAKING_RECIPE_ID, priority: 55,
    sourceContainerIdsByDefinitionId: {
      [PHYSICAL_QUICKLIME_ID]: [PHYSICAL_LIME_KILN_OUTPUT_ID],
      [PHYSICAL_COMPOST_WATER_ITEM_ID]: [HEMP_LIME_WATER_RESERVOIR_ID],
    }, sourceReserveByDefinitionId: { [PHYSICAL_COMPOST_WATER_ITEM_ID]: 500 }, input: { massKg: 8, volumeLitres: 8, slots: 8 }, output: { massKg: 8, volumeLitres: 8, slots: 8 } },
  { id: PHYSICAL_LIME_GRINDER_ID, inputId: PHYSICAL_LIME_GRINDER_INPUT_ID, outputId: PHYSICAL_LIME_GRINDER_OUTPUT_ID,
    tag: 'hydraulic-lime-grinding', recipeId: PHYSICAL_LIME_GRINDING_RECIPE_ID, priority: 52,
    sourceContainerIdsByDefinitionId: { [PHYSICAL_SLACKED_LIME_ID]: [PHYSICAL_LIME_SLACKER_OUTPUT_ID] },
    input: { massKg: 8, volumeLitres: 8, slots: 8 }, output: { massKg: 12, volumeLitres: 12, slots: 12 } },
];

function activeWorkerPhases(job: PhysicalLimeQuarryWorkerJob): boolean { return ACTIVE_PHASES.has(job.phase); }

/** Additive migration creates empty industrial buffers and one finite geological deposit. Only the starter pick is provisioned once. */
export function ensurePhysicalLimeIndustryInfrastructure(source: PhysicalWorldState): PhysicalWorldState {
  const priorLime = source.limeIndustry;
  const firstCreation = !priorLime;
  const layout = PHYSICAL_LIME_INDUSTRY_LAYOUT;
  const quarry = priorLime?.quarry ?? {
    id: PHYSICAL_LIME_QUARRY_ID,
    initialReserveGrams: PHYSICAL_LIME_QUARRY_RESERVE_GRAMS,
    remainingReserveGrams: PHYSICAL_LIME_QUARRY_RESERVE_GRAMS,
    extractedMassGrams: 0,
    carbonatePercent: 80, silicaAluminaPercent: 16, magnesiumPercent: 4, contaminationPpm: 1_200,
    facePosition: point(layout.quarryFace.position), interactionPosition: point(layout.quarryFace.interactionPosition),
    toolContainerId: PHYSICAL_LIME_QUARRY_TOOLS_ID, outputContainerId: PHYSICAL_LIME_QUARRY_OUTPUT_ID,
    extractionBatchGrams: PHYSICAL_LIME_EXTRACTION_BATCH_GRAMS, toolWearPerBatch: PHYSICAL_LIME_QUARRY_WEAR_PER_BATCH,
    miningTicksPerBatch: QUARRY_MINING_TICKS, version: 0,
  };
  const definitionsMap: Record<string, ItemDefinition> = { ...source.definitions };
  for (const definition of definitions) definitionsMap[definition.id] ??= definition;
  const containers: Record<string, ContainerEntity> = { ...source.containers };
  containers[PHYSICAL_LIME_QUARRY_TOOLS_ID] ??= buffer(PHYSICAL_LIME_QUARRY_TOOLS_ID, 'generic', layout.toolRack.position, layout.toolRack.interactionPosition, 12, 8, 6, ['tool:quarry', 'tool:mining']);
  containers[PHYSICAL_LIME_QUARRY_OUTPUT_ID] ??= buffer(PHYSICAL_LIME_QUARRY_OUTPUT_ID, 'generic', layout.quarryOutput.position, layout.quarryOutput.interactionPosition, 500, 450, 500, ['quarry-stone', 'limestone']);
  for (const spec of stationSpecs) {
    const stationLayout = layout.stations.find(entry => entry.id === spec.id);
    if (!stationLayout) continue;
    containers[spec.inputId] ??= buffer(spec.inputId, 'workbench-input', stationLayout.input.position, stationLayout.input.interactionPosition,
      spec.input.massKg, spec.input.volumeLitres, spec.input.slots,
      spec.id === PHYSICAL_LIME_KILN_ID ? ['lime-kiln-feed', 'compost-input'] : spec.id === PHYSICAL_LIME_SLACKER_ID
        ? ['quicklime', 'hemp-lime-process-water'] : spec.id === PHYSICAL_LIME_GRINDER_ID ? ['slaked-lime'] : ['quarry-stone']);
    containers[spec.outputId] ??= buffer(spec.outputId, 'workbench-output', stationLayout.output.position, stationLayout.output.interactionPosition,
      spec.output.massKg, spec.output.volumeLitres, spec.output.slots,
      spec.id === PHYSICAL_LIME_CRUSHER_ID ? ['lime-kiln-feed', 'limestone-fines'] : spec.id === PHYSICAL_LIME_KILN_ID
        ? ['quicklime'] : spec.id === PHYSICAL_LIME_SLACKER_ID ? ['slaked-lime'] : ['hemp-lime-binder', 'lime-fines']);
  }
  const binderLayout = layout.binderOutput;
  containers[HEMP_LIME_BINDER_PALLET_ID] ??= buffer(HEMP_LIME_BINDER_PALLET_ID, 'generic', binderLayout.position, binderLayout.interactionPosition, 36, 30, 24, ['hemp-lime-binder']);

  const items: Record<string, ItemEntity> = { ...source.items };
  if (firstCreation) {
    items['basse-rive-lime-quarry-starter-pick'] = {
      id: 'basse-rive-lime-quarry-starter-pick', definitionId: PHYSICAL_LIME_QUARRY_PICKAXE_ID, quantity: 1,
      location: { kind: 'container', containerId: PHYSICAL_LIME_QUARRY_TOOLS_ID }, condition: 100,
      ownerId: PHYSICAL_LIME_QUARRY_OWNER, provenance: ['starter-tool:basse-rive-limestone-quarry', 'migration:preview35-lime-industry'], version: 0,
    };
    containers[PHYSICAL_LIME_QUARRY_TOOLS_ID] = { ...containers[PHYSICAL_LIME_QUARRY_TOOLS_ID],
      itemIds: [...containers[PHYSICAL_LIME_QUARRY_TOOLS_ID].itemIds, 'basse-rive-lime-quarry-starter-pick'], version: containers[PHYSICAL_LIME_QUARRY_TOOLS_ID].version + 1 };
  }
  const workstations: Record<string, import('./physicalWorldCore').PhysicalWorkstation> = { ...(source.workstations ?? {}) };
  const actors: Record<string, import('./physicalWorldCore').PhysicalActor> = { ...source.actors };
  const recipeMap: Record<string, PhysicalRecipeDefinition> = { ...(source.recipes ?? {}) };
  for (const recipe of recipes) recipeMap[recipe.id] ??= recipe;
  for (const spec of stationSpecs) {
    const entry = layout.stations.find(station => station.id === spec.id);
    if (!entry) continue;
    const current = workstations[spec.id];
    const inputDefinitionIds = recipes.find(recipe => recipe.id === spec.recipeId)?.inputs.map(input => input.definitionId) ?? [];
    const autoSupply = current?.autoSupply
      ? { ...current.autoSupply, enabled: true, recipeId: spec.recipeId, recipeIds: [spec.recipeId], targetBatches: 1,
          priority: spec.priority, dispatcherActorId: HEMP_LOGISTICS_DISPATCHER_ID, inputDefinitionIds,
          sourceContainerKinds: ['chest', 'shelf', 'generic', 'cargo', 'workbench-output'] as const,
          sourceContainerIdsByDefinitionId: spec.sourceContainerIdsByDefinitionId, sourceReserveByDefinitionId: spec.sourceReserveByDefinitionId, autoStart: true }
      : { enabled: true, recipeId: spec.recipeId, recipeIds: [spec.recipeId], targetBatches: 1, priority: spec.priority,
          dispatcherActorId: HEMP_LOGISTICS_DISPATCHER_ID, inputDefinitionIds,
          sourceContainerKinds: ['chest', 'shelf', 'generic', 'cargo', 'workbench-output'] as const,
          sourceContainerIdsByDefinitionId: spec.sourceContainerIdsByDefinitionId, sourceReserveByDefinitionId: spec.sourceReserveByDefinitionId, autoStart: true };
    workstations[spec.id] = current
      ? { ...current, tags: [...new Set([...current.tags, spec.tag])], position: stationPosition(entry), inputContainerId: spec.inputId,
          outputContainerId: spec.outputId, active: true, autoSupply, version: current.version + 1 }
      : { id: spec.id, tags: [spec.tag, 'physical-lime-industry'], position: stationPosition(entry), inputContainerId: spec.inputId,
          outputContainerId: spec.outputId, access: { policy: 'open' }, active: true, condition: 100, version: 0, autoSupply };
    const actorId = `automation:${spec.id}`;
    actors[actorId] ??= { id: actorId, position: stationPosition(entry), interactionRangeMetres: 3.5 };
  }
  actors[HEMP_LOGISTICS_DISPATCHER_ID] ??= { id: HEMP_LOGISTICS_DISPATCHER_ID, position: stationPosition(layout.stations[0]), interactionRangeMetres: 4 };
  const nextLime = priorLime ?? { quarry, workerJobs: {}, starterToolSeeded: true };
  const changed = firstCreation || definitions.some(definition => !source.definitions[definition.id])
    || !source.containers[PHYSICAL_LIME_QUARRY_TOOLS_ID] || !source.containers[PHYSICAL_LIME_QUARRY_OUTPUT_ID]
    || stationSpecs.some(spec => !source.workstations?.[spec.id] || !source.containers[spec.inputId] || !source.containers[spec.outputId])
    || !source.containers[HEMP_LIME_BINDER_PALLET_ID] || recipes.some(recipe => !source.recipes?.[recipe.id]);
  if (!changed && source.limeIndustry) return source;
  const next: PhysicalWorldState = {
    ...source, worldVersion: source.worldVersion + 1, definitions: definitionsMap, items, containers,
    workstations, recipes: recipeMap, actors,
    limeIndustry: nextLime,
    reservations: source.reservations ?? {}, workOrders: source.workOrders ?? {}, haulingJobs: source.haulingJobs ?? {},
  };
  const errors = validatePhysicalWorldInvariants(next);
  if (errors.length) throw new Error(`Physical lime infrastructure invalid: ${errors.join('; ')}`);
  return next;
}

export function buildPhysicalLimeBinderDeliveryPlan(state: PhysicalWorldState): PhysicalHaulRequest[] {
  const source = state.containers[PHYSICAL_LIME_GRINDER_OUTPUT_ID];
  const destination = state.containers[HEMP_LIME_BINDER_PALLET_ID];
  if (!source || !destination) return [];
  return source.itemIds.flatMap(itemId => {
    const item = state.items[itemId];
    if (!item || item.definitionId !== HEMP_LIME_BINDER_ID || item.location.kind !== 'container'
        || item.location.containerId !== source.id) return [];
    const quantity = item.quantity - getReservedItemQuantity(state, item.id);
    if (quantity <= 0) return [];
    return [{ id: `lime-binder-delivery:${item.id}:${item.version}`, itemId: item.id, quantity,
      sourceContainerId: source.id, destinationContainerId: destination.id, dispatcherActorId: HEMP_LOGISTICS_DISPATCHER_ID,
      priority: 72, createdTick: state.worldTick }];
  });
}

function route(start: WorldVector3, end: WorldVector3): WorldVector3[] | null {
  const result = findPedestrianPath([start.x, start.z], [end.x, end.z], { clearance: PATH_CLEARANCE, cellSize: .5, maxCells: 24_000, searchMargin: 8 });
  if (!result?.points.length) return null;
  const path = result.points.map(([x, z]) => ({ x, y: SURFACE_Y, z }));
  for (let i = 1; i < path.length; i += 1) {
    if (!isPedestrianSegmentClear([path[i - 1].x, path[i - 1].z], [path[i].x, path[i].z], PATH_CLEARANCE, PATH_STEP)) return null;
  }
  return path;
}
function saveJob(state: PhysicalWorldState, job: PhysicalLimeQuarryWorkerJob): PhysicalWorldState {
  return { ...state, worldVersion: state.worldVersion + 1,
    limeIndustry: { ...(state.limeIndustry ?? { quarry: undefined as never, starterToolSeeded: true, workerJobs: {} }),
      workerJobs: { ...(state.limeIndustry?.workerJobs ?? {}), [job.id]: job } } };
}
function updateActorPosition(state: PhysicalWorldState, actorId: string, position: WorldVector3, heading?: number): PhysicalWorldState {
  const actor = state.actors[actorId];
  if (!actor) return state;
  const bagId = physicalResidentGoodsBagId(actorId.slice('resident:'.length));
  const bag = state.containers[bagId];
  return { ...state, worldVersion: state.worldVersion + 1,
    actors: { ...state.actors, [actorId]: { ...actor, position: { ...position }, ...(heading !== undefined ? { heading } : {}) } },
    ...(bag ? { containers: { ...state.containers, [bagId]: { ...bag, position: { ...position }, interactionPosition: { ...position }, version: bag.version + 1 } } } : {}) };
}
function movePath(state: PhysicalWorldState, job: PhysicalLimeQuarryWorkerJob): { state: PhysicalWorldState; job: PhysicalLimeQuarryWorkerJob; arrived: boolean } {
  const actor = state.actors[job.actorId];
  if (!actor || job.path.length === 0) return { state, job, arrived: false };
  let position = { ...actor.position }; let heading = actor.heading ?? 0; let index = Math.max(0, Math.min(job.pathIndex, job.path.length));
  let remaining = WORKER_SPEED;
  while (index < job.path.length && remaining > .001) {
    const target = job.path[index]; const dx = target.x - position.x; const dz = target.z - position.z; const distance = Math.hypot(dx, dz);
    if (distance <= .04) { position = { ...target }; index += 1; continue; }
    heading = Math.atan2(dx, dz);
    if (distance <= remaining) { position = { ...target }; remaining -= distance; index += 1; }
    else { const ratio = remaining / distance; position = { x: position.x + dx * ratio, y: SURFACE_Y, z: position.z + dz * ratio }; remaining = 0; }
  }
  const nextState = updateActorPosition(state, job.actorId, position, heading);
  const nextJob = { ...job, pathIndex: index, updatedTick: state.worldTick, version: job.version + 1 };
  return { state: nextState, job: nextJob, arrived: index >= job.path.length };
}
function setBlocked(state: PhysicalWorldState, job: PhysicalLimeQuarryWorkerJob, reason: string): PhysicalWorldState {
  return saveJob(state, { ...job, phase: 'blocked', path: [], pathIndex: 0, blockedReason: reason, updatedTick: state.worldTick, version: job.version + 1 });
}
function transferTool(state: PhysicalWorldState, job: PhysicalLimeQuarryWorkerJob, destinationContainerId: string, context: PhysicalWorldDomainContext): PhysicalWorldState | null {
  const result = executeTransferItem(state, {
    type: 'transfer-item', commandId: `lime-quarry-tool:${job.id}:${destinationContainerId}`,
    actorId: job.actorId, itemId: job.toolItemId, quantity: 1, destinationContainerId, expectedWorldVersion: state.worldVersion,
  }, context);
  return result.ok ? result.state : null;
}
function appendEvent(state: PhysicalWorldState, type: PhysicalWorldEvent['type'], commandId: string, actorId: string,
  itemId: string | undefined, jobId: string, entityIds: readonly string[], quantity?: number): PhysicalWorldState {
  const prior = state.receipts[commandId];
  if (prior) return state;
  const eventId = `event:${commandId}`;
  const event: PhysicalWorldEvent = { schemaVersion: 1, eventId, commandId, sequence: state.events.length + 1,
    worldTick: state.worldTick, type, actorId, ...(itemId ? { itemId } : {}), jobId, entityIds: [...entityIds], ...(quantity !== undefined ? { quantity } : {}) };
  return { ...state, worldVersion: state.worldVersion + 1, events: [...state.events, event], receipts: {
    ...state.receipts, [commandId]: { commandId, success: true, eventIds: [eventId], resultingWorldVersion: state.worldVersion + 1,
      commandFingerprint: `lime-quarry:${type}:${jobId}:${itemId ?? 'none'}`, ...(itemId ? { movedItemId: itemId } : {}),
      ...(quantity !== undefined ? { movedQuantity: quantity } : {}), affectedEntityIds: [...entityIds] },
  } };
}
function commitExtraction(state: PhysicalWorldState, job: PhysicalLimeQuarryWorkerJob): PhysicalWorldState | null {
  const quarry = state.limeIndustry?.quarry; const tool = state.items[job.toolItemId]; const output = quarry ? state.containers[quarry.outputContainerId] : undefined;
  const definition = state.definitions[PHYSICAL_LIMESTONE_RAW_ID];
  if (!quarry || !tool || !output || !definition || tool.location.kind !== 'container'
      || tool.location.containerId !== job.workerContainerId || (tool.condition ?? 0) < quarry.toolWearPerBatch
      || quarry.remainingReserveGrams < quarry.extractionBatchGrams) return null;
  const load = getContainerLoad(state, output.id);
  if (!load || load.massKg + definition.unitMassKg > output.capacityMassKg
      || load.volumeLitres + definition.unitVolumeLitres > output.capacityVolumeLitres || load.slots + 1 > output.maxSlots) return null;
  const itemId = `limestone-quarry-stone:${job.id}`;
  const item: ItemEntity = { id: itemId, definitionId: PHYSICAL_LIMESTONE_RAW_ID, quantity: 1,
    location: { kind: 'container', containerId: output.id }, condition: 100, ownerId: PHYSICAL_LIME_QUARRY_OWNER,
    limeMineralProfile: { ...rawStoneProfile, carbonatePercent: quarry.carbonatePercent,
      silicaAluminaPercent: quarry.silicaAluminaPercent, magnesiumPercent: quarry.magnesiumPercent,
      contaminationPpm: quarry.contaminationPpm },
    provenance: [`quarry:${quarry.id}`, `mining-job:${job.id}`, `deposit-reserve:${quarry.initialReserveGrams}g`], version: 0 };
  const nextJob: PhysicalLimeQuarryWorkerJob = { ...job, phase: 'return-tools', path: [], pathIndex: 0,
    miningTicksRemaining: 0, updatedTick: state.worldTick, version: job.version + 1 };
  let next: PhysicalWorldState = {
    ...state, worldVersion: state.worldVersion + 1,
    items: { ...state.items, [itemId]: item, [tool.id]: { ...tool, condition: Math.max(0, (tool.condition ?? 100) - quarry.toolWearPerBatch), version: tool.version + 1 } },
    containers: { ...state.containers, [output.id]: { ...output, itemIds: [...output.itemIds, itemId], version: output.version + 1 } },
    limeIndustry: { ...state.limeIndustry!, quarry: { ...quarry, remainingReserveGrams: quarry.remainingReserveGrams - quarry.extractionBatchGrams,
      extractedMassGrams: quarry.extractedMassGrams + quarry.extractionBatchGrams, version: quarry.version + 1 },
      workerJobs: { ...state.limeIndustry!.workerJobs, [job.id]: nextJob } },
  };
  next = appendEvent(next, 'LimestoneExtracted', `lime-quarry-extract:${job.id}`, job.actorId, itemId, job.id,
    [quarry.id, output.id, tool.id, itemId, job.id], 1);
  return next;
}
function setPath(state: PhysicalWorldState, job: PhysicalLimeQuarryWorkerJob, phase: PhysicalLimeQuarryWorkerJob['phase'], target: WorldVector3): PhysicalWorldState {
  const actor = state.actors[job.actorId];
  if (!actor) return setBlocked(state, job, 'resident-actor-missing');
  const path = route(actor.position, target);
  if (!path) return setBlocked(state, job, 'route-to-quarry-blocked');
  return saveJob(state, { ...job, phase, path, pathIndex: path.length > 1 ? 1 : path.length,
    blockedReason: undefined, updatedTick: state.worldTick, version: job.version + 1 });
}
function residentBusy(state: PhysicalWorldState, residentId: string, unavailable: ReadonlySet<string>): boolean {
  const actorId = `resident:${residentId}`;
  if (unavailable.has(residentId)) return true;
  if (Object.values(state.haulingJobs ?? {}).some(job => job.workerActorId === actorId && ['to-source', 'to-destination', 'blocked'].includes(job.phase))) return true;
  if (Object.values(state.householdFood?.households ?? {}).some(home => home.shoppingTrip?.residentId === residentId)) return true;
  if (Object.values(state.householdFood?.residents ?? {}).some(need => need.residentId === residentId && !!need.mealJourney)) return true;
  if (Object.values(state.householdGoods?.households ?? {}).some(home => home.shoppingTrip?.residentId === residentId)) return true;
  if (Object.values(state.organicCompost?.workerJobs ?? {}).some(job => job.residentId === residentId && ['to-equipment', 'to-well', 'to-compost', 'return-equipment'].includes(job.phase))) return true;
  if (Object.values(state.constructionWorkerJobs ?? {}).some(job => job.residentId === residentId && ['to-staging', 'to-site'].includes(job.phase))) return true;
  return Object.values(state.limeIndustry?.workerJobs ?? {}).some(job => job.residentId === residentId && activeWorkerPhases(job));
}

function advanceJob(initial: PhysicalWorldState, original: PhysicalLimeQuarryWorkerJob, context: PhysicalWorldDomainContext): PhysicalWorldState {
  let state = initial; let job = original;
  if (!activeWorkerPhases(job)) return state;
  const actor = state.actors[job.actorId]; const bag = state.containers[job.workerContainerId]; const quarry = state.limeIndustry?.quarry;
  if (!actor || !bag || !quarry || !state.items[job.toolItemId]) return setBlocked(state, job, 'worker-tool-or-quarry-missing');
  const tool = state.items[job.toolItemId];
  if (job.phase === 'blocked') {
    const carryingTool = tool.location.kind === 'container' && tool.location.containerId === bag.id;
    const alreadyMined = state.containers[quarry.outputContainerId].itemIds.some(id => state.items[id]?.provenance.includes(`mining-job:${job.id}`));
    const targetPhase = carryingTool ? (alreadyMined ? 'return-tools' : 'to-face') : 'to-tools';
    const targetPosition = carryingTool ? (alreadyMined ? (state.containers[quarry.toolContainerId].interactionPosition ?? state.containers[quarry.toolContainerId].position)! : quarry.interactionPosition)
      : (state.containers[quarry.toolContainerId].interactionPosition ?? state.containers[quarry.toolContainerId].position)!;
    state = setPath(state, job, targetPhase, targetPosition);
    job = state.limeIndustry!.workerJobs[job.id];
    if (job.phase === 'blocked') return state;
  }
  if (job.phase === 'return-tools' && !job.path.length) {
    const rack = state.containers[quarry.toolContainerId];
    const target = rack?.interactionPosition ?? rack?.position;
    if (!target) return setBlocked(state, job, 'quarry-tool-rack-has-no-interaction-point');
    state = setPath(state, job, 'return-tools', target);
    job = state.limeIndustry!.workerJobs[job.id];
    if (job.phase === 'blocked' || job.path.length > 0) return state;
  }
  if (job.phase === 'to-tools' || job.phase === 'to-face' || job.phase === 'return-tools') {
    if (job.path.length) {
      const moved = movePath(state, job); state = moved.state; job = moved.job; state = saveJob(state, job);
      if (!moved.arrived) return state;
    }
    if (job.phase === 'to-tools') {
      const moved = transferTool(state, job, bag.id, context);
      if (!moved) return setBlocked(state, job, 'starter-pick-not-transferable-from-tool-rack');
      state = moved;
      state = setPath(state, job, 'to-face', quarry.interactionPosition);
      return state;
    }
    if (job.phase === 'to-face') {
      const path = route(actor.position, quarry.interactionPosition);
      if (!path) return setBlocked(state, job, 'quarry-face-route-blocked');
      return saveJob(state, { ...job, phase: 'mining', path: [], pathIndex: 0,
        miningTicksRemaining: quarry.miningTicksPerBatch, updatedTick: state.worldTick, version: job.version + 1 });
    }
    if (job.phase === 'return-tools') {
      const moved = transferTool(state, job, quarry.toolContainerId, context);
      if (!moved) return setBlocked(state, job, 'cannot-return-quarry-pick-to-tool-rack');
      state = moved;
      const completed = { ...job, phase: 'completed' as const, path: [], pathIndex: 0, updatedTick: state.worldTick, version: job.version + 1 };
      state = saveJob(state, completed);
      return appendEvent(state, 'LimestoneQuarryWorkerJobCompleted', `lime-quarry-completed:${job.id}`, job.actorId, undefined, job.id,
        [quarry.id, quarry.toolContainerId, job.toolItemId, job.id]);
    }
  }
  if (job.phase === 'mining') {
    const currentTool = state.items[job.toolItemId];
    if (!currentTool || currentTool.location.kind !== 'container' || currentTool.location.containerId !== bag.id
        || (currentTool.condition ?? 0) < quarry.toolWearPerBatch) return setBlocked(state, job, 'quarry-pick-worn-or-missing');
    if (quarry.remainingReserveGrams < quarry.extractionBatchGrams) {
      const completed = { ...job, phase: 'completed' as const, path: [], pathIndex: 0, miningTicksRemaining: 0, updatedTick: state.worldTick, version: job.version + 1 };
      return appendEvent(saveJob(state, completed), 'LimestoneQuarryWorkerJobCompleted', `lime-quarry-deposit-exhausted:${job.id}`, job.actorId, undefined, job.id, [quarry.id, job.id]);
    }
    if (job.miningTicksRemaining > 1) return saveJob(state, { ...job, miningTicksRemaining: job.miningTicksRemaining - 1, updatedTick: state.worldTick, version: job.version + 1 });
    const mined = commitExtraction(state, job);
    if (!mined) return setBlocked(state, job, 'quarry-output-stockpile-full-or-tool-unavailable');
    const nextJob = mined.limeIndustry!.workerJobs[job.id];
    const rack = mined.containers[quarry.toolContainerId];
    const target = rack?.interactionPosition ?? rack?.position;
    return target ? setPath(mined, nextJob, 'return-tools', target) : setBlocked(mined, nextJob, 'quarry-tool-rack-has-no-interaction-point');
  }
  return state;
}

/** One resident at a time operates the physical quarry face; couriers haul the resulting stone ItemEntity to the crusher. */
export function advancePhysicalLimestoneQuarryWorkers(
  source: PhysicalWorldState, context: PhysicalWorldDomainContext, unavailableResidentIds: readonly string[] = [],
): { state: PhysicalWorldState; assignedJobIds: readonly string[]; completedJobIds: readonly string[]; blockedJobIds: readonly string[]; activeResidentIds: readonly string[] } {
  if (!source.limeIndustry || !source.householdFood || !source.householdGoods) {
    return { state: source, assignedJobIds: [], completedJobIds: [], blockedJobIds: [], activeResidentIds: [] };
  }
  let state = source;
  const initialLime = source.limeIndustry;
  const households = source.householdFood.households;
  const before = new Map(Object.entries(initialLime.workerJobs).map(([id, job]) => [id, job.phase]));
  const activeAtStart = Object.values(initialLime.workerJobs).filter(activeWorkerPhases).map(job => job.residentId);
  const currentJobs = Object.values(initialLime.workerJobs).filter(activeWorkerPhases).sort((a, b) => a.createdTick - b.createdTick || a.id.localeCompare(b.id));
  for (const job of currentJobs) state = advanceJob(state, job, context);
  const completedJobIds = Object.entries(state.limeIndustry?.workerJobs ?? {}).filter(([id, job]) => before.has(id) && job.phase === 'completed' && before.get(id) !== 'completed').map(([id]) => id);
  const blockedJobIds = Object.entries(state.limeIndustry?.workerJobs ?? {}).filter(([id, job]) => before.has(id) && job.phase === 'blocked').map(([id]) => id);
  const unavailable = new Set([...unavailableResidentIds, ...activeAtStart]);
  let assignedJobIds: string[] = [];
  const limeState = state.limeIndustry;
  if (!limeState) return { state, assignedJobIds: [], completedJobIds, blockedJobIds, activeResidentIds: activeAtStart };
  const quarry = limeState.quarry;
  const hasActive = Object.values(limeState.workerJobs).some(activeWorkerPhases);
  const pick = state.containers[quarry.toolContainerId]?.itemIds.map(id => state.items[id]).find(item => item?.definitionId === PHYSICAL_LIME_QUARRY_PICKAXE_ID
    && item.quantity === 1 && (item.condition ?? 0) >= quarry.toolWearPerBatch && getReservedItemQuantity(state, item.id) === 0);
  if (!hasActive && quarry.remainingReserveGrams >= quarry.extractionBatchGrams && pick) {
    const residents = Object.values(households).flatMap(home => home.residentIds).sort();
    const residentId = residents.find(id => !residentBusy(state, id, unavailable)
      && !!state.actors[`resident:${id}`] && !!state.containers[physicalResidentGoodsBagId(id)]);
    if (residentId) {
      const actorId = `resident:${residentId}`; const bagId = physicalResidentGoodsBagId(residentId);
      const path = route(state.actors[actorId].position, state.containers[quarry.toolContainerId].interactionPosition ?? state.containers[quarry.toolContainerId].position!);
      if (path) {
        const jobId = `lime-quarry-worker:${state.worldTick}:${residentId}`;
        const job: PhysicalLimeQuarryWorkerJob = { id: jobId, residentId, actorId, workerContainerId: bagId, toolItemId: pick.id,
          phase: 'to-tools', path, pathIndex: path.length > 1 ? 1 : path.length, miningTicksRemaining: quarry.miningTicksPerBatch,
          createdTick: state.worldTick, updatedTick: state.worldTick, version: 0 };
        state = saveJob(state, job);
        state = appendEvent(state, 'LimestoneQuarryWorkerJobAssigned', `lime-quarry-assigned:${job.id}`, actorId, pick.id, job.id,
          [quarry.id, job.id, pick.id, bagId]);
        assignedJobIds.push(job.id);
      }
    }
  }
  const activeResidentIds = [...new Set([...activeAtStart, ...Object.values(state.limeIndustry?.workerJobs ?? {}).filter(activeWorkerPhases).map(job => job.residentId)])].sort();
  return { state, assignedJobIds, completedJobIds, blockedJobIds, activeResidentIds };
}
