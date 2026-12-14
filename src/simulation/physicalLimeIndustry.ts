/** Physical limestone extraction and locally-produced hydraulic-lime line for Basse-Rive. */
import {
  executeTransferItem,
  getContainerLoad,
  getReservedItemQuantity,
  validatePhysicalWorldInvariants,
  isValidPhysicalBiogenicFuelProfile,
  type ContainerEntity,
  type ItemDefinition,
  type ItemEntity,
  type PhysicalLimeMineralProfile,
  type PhysicalLimeQuarryWorkerJob,
  type PhysicalLimeFuelQuarantineAction,
  type PhysicalLimeFuelQuarantineReason,
  type PhysicalLimeFuelQuarantineRecord,
  type PhysicalLimeFuelTreatmentJob,
  type PhysicalLimeFuelTreatmentPhase,
  type PhysicalLimeWaterWorkerJob,
  type PhysicalBiogenicFuelProfile,
  type PhysicalRecipeDefinition,
  type PhysicalWorldEvent,
  type PhysicalWorldState,
  type WorldVector3,
} from './physicalWorldCore';
import type { PhysicalWorldDomainContext } from './physicalWorldCommands';
import type { PhysicalHaulRequest } from './physicalHaulingScheduler';
import { HEMP_LOGISTICS_DISPATCHER_ID, HEMP_STALK_DECORTICATOR_OUTPUT_ID } from './physicalHempIndustry';
import { drawPhysicalCompostWater, PHYSICAL_COMPOST_INPUT_ID, PHYSICAL_COMPOST_RECIPE_DECORTICATION_DUST, PHYSICAL_COMPOST_WATER_ITEM_ID, PHYSICAL_COMPOST_WATER_SOURCE_ID, PHYSICAL_COMPOST_WATER_VESSEL_ID, PHYSICAL_COMPOST_WATER_INTERACTION_POSITION, PHYSICAL_COMPOST_WATER_SOURCE_RESERVE_ML } from './physicalOrganicCompost';
import { HEMP_LIME_BINDER_ID, HEMP_LIME_BINDER_PALLET_ID, HEMP_LIME_WATER_RESERVOIR_ID } from './physicalHempConstruction';
import { physicalResidentGoodsBagId } from './physicalHouseholdGoods';
import { findPedestrianPath, isPedestrianSegmentClear } from './localPedestrianNavigation';
import { PHYSICAL_LIME_INDUSTRY_LAYOUT, type LimeIndustryStationLayout } from './physicalLimeIndustryLayout';
import {
  HEMP_DECORTICATION_DUST_ID,
  PHYSICAL_LIME_KILN_ID,
  PHYSICAL_LIME_KILN_RECIPE_ID,
  PHYSICAL_LIME_SLACKER_ID,
  PHYSICAL_LIME_GRINDER_ID,
  PHYSICAL_LIMESTONE_KILN_FEED_ID,
  PHYSICAL_QUICKLIME_ID,
} from './physicalLimeKilnIds';
export {
  PHYSICAL_LIME_KILN_ID, PHYSICAL_LIME_KILN_RECIPE_ID,
  PHYSICAL_LIME_SLACKER_ID, PHYSICAL_LIME_GRINDER_ID,
  PHYSICAL_LIMESTONE_KILN_FEED_ID, PHYSICAL_QUICKLIME_ID,
} from './physicalLimeKilnIds';

export const PHYSICAL_LIMESTONE_RAW_ID = 'pierre_calcaire_brute_physique';
export const PHYSICAL_LIMESTONE_CRUSHING_FINES_ID = 'fines_concassage_calcaire_physiques';
export const PHYSICAL_SLACKED_LIME_ID = 'chaux_hydraulique_eteinte_brute_physique';
export const PHYSICAL_LIME_GRINDING_FINES_ID = 'fines_broyage_chaux_physiques';
export const PHYSICAL_LIME_QUARRY_PICKAXE_ID = 'pioche_carriere_calcaire_physique';
export const PHYSICAL_LIME_WATER_VESSEL_ITEM_ID = 'basse-rive-lime-yard-water-vessel';
export const PHYSICAL_LIME_WATER_REPLENISH_TARGET_ML = 1_000;
export const PHYSICAL_LIME_WATER_SOURCE_RESERVE_ML = PHYSICAL_COMPOST_WATER_SOURCE_RESERVE_ML;

export const PHYSICAL_LIME_QUARRY_ID = 'basse-rive-limestone-quarry';
export const PHYSICAL_LIME_QUARRY_TOOLS_ID = `${PHYSICAL_LIME_QUARRY_ID}-tools`;
export const PHYSICAL_LIME_QUARRY_OUTPUT_ID = `${PHYSICAL_LIME_QUARRY_ID}-output`;
export const PHYSICAL_LIME_CRUSHER_ID = 'basse-rive-limestone-crusher';

export const PHYSICAL_LIME_MAINTENANCE_STORES_ID = 'basse-rive-lime-maintenance-stores';
export const PHYSICAL_LIME_MAINTENANCE_PARTS = {
  kilnRefractoryBrick: { itemId: 'basse-rive-lime-kiln-refractory-brick-01', definitionId: 'brique_refractaire_four' },
  kilnDoorGasket: { itemId: 'basse-rive-lime-kiln-door-gasket-01', definitionId: 'joint_porte_four_chaux' },
  slakerSeal: { itemId: 'basse-rive-lime-slaker-seal-01', definitionId: 'joint_etancheite_slaker' },
  slakerPaddle: { itemId: 'basse-rive-lime-slaker-paddle-01', definitionId: 'pale_agitateur_slaker' },
  grinderSpindle: { itemId: 'basse-rive-lime-grinder-spindle-01', definitionId: 'axe_broyeur_chaux' },
  grinderBelt: { itemId: 'basse-rive-lime-grinder-belt-01', definitionId: 'courroie_broyeur_chaux' },
} as const;
export const PHYSICAL_LIME_MAINTENANCE_TOOLS = {
  kiln: { itemId: 'basse-rive-repair-refractory-mallet', definitionId: 'maillet_refractaire' },
  slaker: { itemId: 'basse-rive-repair-hydraulic-spanner', definitionId: 'cle_hydraulique' },
  grinder: { itemId: 'basse-rive-repair-belt-tensioner', definitionId: 'cle_tension_courroie' },
  safety: { itemId: 'basse-rive-repair-lockout-ppe-kit', definitionId: 'kit_consignation_epi' },
} as const;

export const PHYSICAL_LIME_CRUSHER_INPUT_ID = `${PHYSICAL_LIME_CRUSHER_ID}-input`;
export const PHYSICAL_LIME_CRUSHER_OUTPUT_ID = `${PHYSICAL_LIME_CRUSHER_ID}-output`;
export const PHYSICAL_LIME_KILN_INPUT_ID = `${PHYSICAL_LIME_KILN_ID}-input`;
export const PHYSICAL_LIME_KILN_OUTPUT_ID = `${PHYSICAL_LIME_KILN_ID}-output`;
export const PHYSICAL_LIME_SLACKER_INPUT_ID = `${PHYSICAL_LIME_SLACKER_ID}-input`;
export const PHYSICAL_LIME_SLACKER_OUTPUT_ID = `${PHYSICAL_LIME_SLACKER_ID}-output`;
export const PHYSICAL_LIME_GRINDER_INPUT_ID = `${PHYSICAL_LIME_GRINDER_ID}-input`;
export const PHYSICAL_LIME_GRINDER_OUTPUT_ID = `${PHYSICAL_LIME_GRINDER_ID}-output`;
export const PHYSICAL_LIME_FUEL_QUARANTINE_ID = 'basse-rive-lime-fuel-quarantine';
export const PHYSICAL_LIME_FUEL_DRYER_ID = 'basse-rive-lime-fuel-dryer';
export const PHYSICAL_LIME_FUEL_REJECT_ID = 'basse-rive-lime-fuel-reject';
export const PHYSICAL_LIME_FUEL_DRYING_TARGET_MOISTURE_PERCENT = 12;
export const PHYSICAL_LIME_FUEL_DRYING_RATE_PERCENT_PER_TICK = 2;

export const PHYSICAL_LIME_CRUSHING_RECIPE_ID = 'limestone-crushing-and-sizing';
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
  PHYSICAL_LIME_GRINDER_INPUT_ID, HEMP_LIME_BINDER_PALLET_ID, PHYSICAL_LIME_FUEL_QUARANTINE_ID,
  PHYSICAL_LIME_FUEL_DRYER_ID, PHYSICAL_LIME_FUEL_REJECT_ID, PHYSICAL_COMPOST_INPUT_ID,
]);

const SURFACE_Y = -0.08;
const WORKER_SPEED = 5.5;
const QUARRY_MINING_TICKS = 3;
const PATH_CLEARANCE = 0.34;
const PATH_STEP = 0.12;
const ACTIVE_PHASES = new Set(['to-tools', 'to-face', 'mining', 'return-tools', 'blocked']);
const ACTIVE_WATER_PHASES = new Set(['to-tools', 'to-well', 'to-reservoir', 'return-tools', 'blocked']);
const WATER_WORKER_SPEED = 80;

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
const kilnFuelRequirement = { fuelType: 'hemp-decortication-dust' as const, minimumDryMatterGrams: 24, maximumMoisturePercent: 15, maximumContaminationPpm: 5_000, minimumLowerHeatingValueMjPerKg: 12 };

const definitions: readonly ItemDefinition[] = [
  { id: PHYSICAL_LIMESTONE_RAW_ID, maxStack: 1, unitMassKg: .5, unitVolumeLitres: .32, tags: ['material', 'mineral', 'limestone', 'quarry-stone', 'building-input'] },
  { id: PHYSICAL_LIMESTONE_KILN_FEED_ID, maxStack: 1, unitMassKg: .4, unitVolumeLitres: .22, tags: ['material', 'mineral', 'limestone', 'lime-kiln-feed'] },
  { id: PHYSICAL_LIMESTONE_CRUSHING_FINES_ID, maxStack: 1, unitMassKg: .2, unitVolumeLitres: .15, tags: ['material', 'mineral', 'byproduct', 'limestone-fines'] },
  { id: PHYSICAL_QUICKLIME_ID, maxStack: 1, unitMassKg: .54656, unitVolumeLitres: .38, tags: ['material', 'mineral', 'lime-intermediate', 'quicklime'] },
  { id: PHYSICAL_SLACKED_LIME_ID, maxStack: 1, unitMassKg: .62456, unitVolumeLitres: .42, tags: ['material', 'mineral', 'lime-intermediate', 'slaked-lime'] },
  { id: PHYSICAL_LIME_GRINDING_FINES_ID, maxStack: 1, unitMassKg: .02456, unitVolumeLitres: .025, tags: ['material', 'mineral', 'byproduct', 'lime-fines'] },
  { id: PHYSICAL_LIME_QUARRY_PICKAXE_ID, maxStack: 1, unitMassKg: 2.4, unitVolumeLitres: 1.8, tags: ['tool', 'tool:quarry', 'tool:mining', 'household-good'] },
  { id: PHYSICAL_COMPOST_WATER_VESSEL_ID, maxStack: 1, unitMassKg: 0.45, unitVolumeLitres: 1.2, tags: ['tool', 'tool:water-container', 'water-container', 'household-good'] },
  { id: 'brique_refractaire_four', maxStack: 1, unitMassKg: 0.85, unitVolumeLitres: 0.42, tags: ['material', 'component', 'repair-input', 'maintenance-part', 'refractory'] },
  { id: 'joint_porte_four_chaux', maxStack: 1, unitMassKg: 0.22, unitVolumeLitres: 0.18, tags: ['material', 'component', 'repair-input', 'maintenance-part', 'kiln-seal'] },
  { id: 'joint_etancheite_slaker', maxStack: 1, unitMassKg: 0.18, unitVolumeLitres: 0.12, tags: ['material', 'component', 'repair-input', 'maintenance-part', 'hydraulic-seal'] },
  { id: 'pale_agitateur_slaker', maxStack: 1, unitMassKg: 0.62, unitVolumeLitres: 0.38, tags: ['material', 'component', 'repair-input', 'maintenance-part', 'agitator-paddle'] },
  { id: 'axe_broyeur_chaux', maxStack: 1, unitMassKg: 0.92, unitVolumeLitres: 0.46, tags: ['material', 'component', 'repair-input', 'maintenance-part', 'grinder-spindle'] },
  { id: 'courroie_broyeur_chaux', maxStack: 1, unitMassKg: 0.28, unitVolumeLitres: 0.24, tags: ['material', 'component', 'repair-input', 'maintenance-part', 'drive-belt'] },
  { id: 'maillet_refractaire', maxStack: 1, unitMassKg: 0.92, unitVolumeLitres: 0.66, tags: ['tool', 'maintenance-tool', 'tool:refractory'] },
  { id: 'cle_hydraulique', maxStack: 1, unitMassKg: 0.78, unitVolumeLitres: 0.54, tags: ['tool', 'maintenance-tool', 'tool:hydraulic'] },
  { id: 'cle_tension_courroie', maxStack: 1, unitMassKg: 0.72, unitVolumeLitres: 0.58, tags: ['tool', 'maintenance-tool', 'tool:precision'] },
  { id: 'kit_consignation_epi', maxStack: 1, unitMassKg: 0.86, unitVolumeLitres: 1.05, tags: ['tool', 'maintenance-safety', 'tool:lockout-ppe'] },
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
      { definitionId: HEMP_DECORTICATION_DUST_ID, quantity: 4, biogenicFuelRequirement: kilnFuelRequirement },
    ],
    outputs: [{ definitionId: PHYSICAL_QUICKLIME_ID, quantity: 1, limeMineralProfile: quicklimeProfile }],
    durationTicks: 18,
    massBalance: {
      mode: 'documented-loss', declaredMassKg: .37344, dynamicFromRecipeInputs: 'lime-kiln-thermal',
      reason: 'kiln calcination: the actual limestone composition, moisture, hemp-dust dry matter and fuel energy determine calcination CO2 and combustion loss at recipe commit; ambient oxygen is outside this solid-mass gameplay boundary',
      processEmissions: {
        calcinationCo2Grams: PHYSICAL_LIME_KILN_CO2_GRAMS_PER_BATCH,
        fuelDerivedLossGrams: 120,
        note: 'Nominal starter-batch calibration only; the authoritative ledger is computed from the reserved feed and fuel ItemEntity profiles at recipe commit.',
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
    durationTicks: 3, massBalance: { mode: 'conserved', dynamicFromRecipeInputs: 'lime-slaking' }, outputQualityMode: 'weighted-average',
  },
  {
    id: PHYSICAL_LIME_GRINDING_RECIPE_ID, stationTags: ['hydraulic-lime-grinding'],
    inputs: [{ definitionId: PHYSICAL_SLACKED_LIME_ID, quantity: 1, limeMineralRequirement: {
      stage: 'slaked', allowedGrades: ['A'], minimumHydraulicPhaseIndex: .6, minimumCalcinationConversionPercent: 80,
    } }],
    outputs: [
      { definitionId: HEMP_LIME_BINDER_ID, quantity: 1, hempLimeBinderProfile: binderProfile },
      { definitionId: PHYSICAL_LIME_GRINDING_FINES_ID, quantity: 1 },
    ], durationTicks: 5, massBalance: { mode: 'conserved', dynamicFromRecipeInputs: 'lime-grinding' }, outputQualityMode: 'minimum-input',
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
  const storesLayout = layout.maintenanceStores;
  containers[PHYSICAL_LIME_MAINTENANCE_STORES_ID] ??= buffer(PHYSICAL_LIME_MAINTENANCE_STORES_ID, 'chest', storesLayout.position, storesLayout.interactionPosition, 24, 18, 16, ['material', 'component', 'maintenance-part']);
  containers[PHYSICAL_LIME_QUARRY_TOOLS_ID] ??= buffer(PHYSICAL_LIME_QUARRY_TOOLS_ID, 'generic', layout.toolRack.position, layout.toolRack.interactionPosition, 12, 8, 6, ['tool:quarry', 'tool:mining', 'tool:water-container']);
  if (!containers[PHYSICAL_LIME_QUARRY_TOOLS_ID].allowedTags?.includes('tool:water-container')) {
    const rack = containers[PHYSICAL_LIME_QUARRY_TOOLS_ID];
    containers[PHYSICAL_LIME_QUARRY_TOOLS_ID] = { ...rack, allowedTags: [...(rack.allowedTags ?? []), 'tool:water-container'], version: rack.version + 1 };
  }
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
  const quarantineLayout = layout.fuelQuarantine;
  containers[PHYSICAL_LIME_FUEL_QUARANTINE_ID] ??= buffer(PHYSICAL_LIME_FUEL_QUARANTINE_ID, 'generic', quarantineLayout.position, quarantineLayout.interactionPosition, 24, 24, 48, ['quarantine', 'hemp', 'byproduct', 'compost-input']);
  const dryerLayout = layout.fuelDryer;
  containers[PHYSICAL_LIME_FUEL_DRYER_ID] ??= buffer(PHYSICAL_LIME_FUEL_DRYER_ID, 'generic', dryerLayout.position, dryerLayout.interactionPosition, 18, 18, 32, ['hemp', 'byproduct']);
  const rejectLayout = layout.fuelReject;
  containers[PHYSICAL_LIME_FUEL_REJECT_ID] ??= buffer(PHYSICAL_LIME_FUEL_REJECT_ID, 'generic', rejectLayout.position, rejectLayout.interactionPosition, 18, 18, 32, ['hemp', 'byproduct', 'quarantine']);

  const items: Record<string, ItemEntity> = { ...source.items };
  const toolsRackId = 'basse-rive-repair-bench-tools';
  const priorMaintenancePartsSeeded = priorLime?.maintenancePartsSeeded === true;
  if (!priorMaintenancePartsSeeded) {
    const toolsRack = containers[toolsRackId];
    if (toolsRack) {
      const seededTools = [
        { ...PHYSICAL_LIME_MAINTENANCE_TOOLS.kiln, provenance: ['starter-tool:industrial-maintenance', 'procedure:kiln-refractory'] },
        { ...PHYSICAL_LIME_MAINTENANCE_TOOLS.slaker, provenance: ['starter-tool:industrial-maintenance', 'procedure:slaker-hydraulic'] },
        { ...PHYSICAL_LIME_MAINTENANCE_TOOLS.grinder, provenance: ['starter-tool:industrial-maintenance', 'procedure:grinder-drive'] },
        { ...PHYSICAL_LIME_MAINTENANCE_TOOLS.safety, provenance: ['starter-tool:industrial-maintenance', 'safety:lockout-tagout-ppe'] },
      ];
      let rack = toolsRack;
      for (const entry of seededTools) {
        if (items[entry.itemId]) continue;
        items[entry.itemId] = { id: entry.itemId, definitionId: entry.definitionId, quantity: 1,
          location: { kind: 'container', containerId: toolsRackId }, condition: 100,
          provenance: [...entry.provenance, 'migration:preview42-maintenance-kit'], version: 0 };
        rack = { ...rack, itemIds: [...rack.itemIds, entry.itemId], version: rack.version + 1 };
      }
      containers[toolsRackId] = rack;
    }
    let stores = containers[PHYSICAL_LIME_MAINTENANCE_STORES_ID];
    const entries = Object.values(PHYSICAL_LIME_MAINTENANCE_PARTS);
    for (const entry of entries) {
      if (items[entry.itemId]) continue;
      items[entry.itemId] = { id: entry.itemId, definitionId: entry.definitionId, quantity: 1,
        location: { kind: 'container', containerId: PHYSICAL_LIME_MAINTENANCE_STORES_ID }, condition: 100,
        ownerId: PHYSICAL_LIME_YARD_OWNER, provenance: ['starter-stock:finite-industrial-maintenance', 'migration:preview42-maintenance-parts'], version: 0 };
      stores = { ...stores, itemIds: [...stores.itemIds, entry.itemId], version: stores.version + 1 };
    }
    containers[PHYSICAL_LIME_MAINTENANCE_STORES_ID] = stores;
  }
  if (firstCreation) {
    items['basse-rive-lime-quarry-starter-pick'] = {
      id: 'basse-rive-lime-quarry-starter-pick', definitionId: PHYSICAL_LIME_QUARRY_PICKAXE_ID, quantity: 1,
      location: { kind: 'container', containerId: PHYSICAL_LIME_QUARRY_TOOLS_ID }, condition: 100,
      ownerId: PHYSICAL_LIME_QUARRY_OWNER, provenance: ['starter-tool:basse-rive-limestone-quarry', 'migration:preview35-lime-industry'], version: 0,
    };
    containers[PHYSICAL_LIME_QUARRY_TOOLS_ID] = { ...containers[PHYSICAL_LIME_QUARRY_TOOLS_ID],
      itemIds: [...containers[PHYSICAL_LIME_QUARRY_TOOLS_ID].itemIds, 'basse-rive-lime-quarry-starter-pick'], version: containers[PHYSICAL_LIME_QUARRY_TOOLS_ID].version + 1 };
  }
  const priorWaterVesselSeeded = priorLime?.waterVesselSeeded === true;
  if (!priorWaterVesselSeeded && !items[PHYSICAL_LIME_WATER_VESSEL_ITEM_ID]) {
    items[PHYSICAL_LIME_WATER_VESSEL_ITEM_ID] = {
      id: PHYSICAL_LIME_WATER_VESSEL_ITEM_ID, definitionId: PHYSICAL_COMPOST_WATER_VESSEL_ID, quantity: 1,
      location: { kind: 'container', containerId: PHYSICAL_LIME_QUARRY_TOOLS_ID }, condition: 100,
      ownerId: PHYSICAL_LIME_YARD_OWNER, provenance: ['starter-tool:basse-rive-lime-water-vessel', 'migration:preview36-lime-water-worker'], version: 0,
    };
    containers[PHYSICAL_LIME_QUARRY_TOOLS_ID] = { ...containers[PHYSICAL_LIME_QUARRY_TOOLS_ID],
      itemIds: [...containers[PHYSICAL_LIME_QUARRY_TOOLS_ID].itemIds, PHYSICAL_LIME_WATER_VESSEL_ITEM_ID], version: containers[PHYSICAL_LIME_QUARRY_TOOLS_ID].version + 1 };
  }
  const workstations: Record<string, import('./physicalWorldCore').PhysicalWorkstation> = { ...(source.workstations ?? {}) };
  const actors: Record<string, import('./physicalWorldCore').PhysicalActor> = { ...source.actors };
  const mechanicActorId = 'resident:mireille-mendiante';
  const mechanicActor = actors[mechanicActorId];
  if (mechanicActor) actors[mechanicActorId] = { ...mechanicActor, skills: { mechanical: 1, refractory: 2, hydraulic: 2, precision: 2, lockout: 2, ...(mechanicActor.skills ?? {}) } };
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
    const currentCondition = current?.condition ?? 100;
    const operationalStatus = current?.operationalStatus ?? (currentCondition <= 12 ? 'failed' : currentCondition <= 55 ? 'degraded' : 'ready');
    workstations[spec.id] = current
      ? { ...current, tags: [...new Set([...current.tags, spec.tag])], position: stationPosition(entry), inputContainerId: spec.inputId,
          outputContainerId: spec.outputId, active: true, operationalStatus, autoSupply, version: current.version + 1 }
      : { id: spec.id, tags: [spec.tag, 'physical-lime-industry'], position: stationPosition(entry), inputContainerId: spec.inputId,
          outputContainerId: spec.outputId, access: { policy: 'open' }, active: true, condition: 100, operationalStatus: 'ready', version: 0, autoSupply };
    const actorId = `automation:${spec.id}`;
    actors[actorId] ??= { id: actorId, position: stationPosition(entry), interactionRangeMetres: 3.5 };
  }
  actors[HEMP_LOGISTICS_DISPATCHER_ID] ??= { id: HEMP_LOGISTICS_DISPATCHER_ID, position: stationPosition(layout.stations[0]), interactionRangeMetres: 4 };
  const nextLime = { ...(priorLime ?? { quarry, workerJobs: {}, starterToolSeeded: true }),
    waterWorkerJobs: priorLime?.waterWorkerJobs ?? {}, fuelQuarantineRecords: priorLime?.fuelQuarantineRecords ?? {},
    fuelTreatmentJobs: priorLime?.fuelTreatmentJobs ?? {}, equipmentIncidents: priorLime?.equipmentIncidents ?? {},
    maintenanceJobs: priorLime?.maintenanceJobs ?? {}, waterVesselSeeded: true, maintenancePartsSeeded: true };
  const changed = firstCreation || definitions.some(definition => !source.definitions[definition.id])
    || !source.containers[PHYSICAL_LIME_QUARRY_TOOLS_ID] || !source.containers[PHYSICAL_LIME_QUARRY_OUTPUT_ID]
    || stationSpecs.some(spec => !source.workstations?.[spec.id] || !source.containers[spec.inputId] || !source.containers[spec.outputId])
    || !source.containers[HEMP_LIME_BINDER_PALLET_ID] || !source.containers[PHYSICAL_LIME_FUEL_QUARANTINE_ID]
    || !source.containers[PHYSICAL_LIME_FUEL_DRYER_ID] || !source.containers[PHYSICAL_LIME_FUEL_REJECT_ID]
    || !source.containers[PHYSICAL_LIME_MAINTENANCE_STORES_ID] || !priorMaintenancePartsSeeded
    || Object.values(PHYSICAL_LIME_MAINTENANCE_TOOLS).some(entry => !source.items[entry.itemId])
    || Object.values(PHYSICAL_LIME_MAINTENANCE_PARTS).some(entry => !source.items[entry.itemId])
    || ['mechanical', 'refractory', 'hydraulic', 'precision', 'lockout'].some(skill => source.actors['resident:mireille-mendiante']?.skills?.[skill] === undefined)
    || priorLime?.fuelTreatmentJobs === undefined || priorLime?.equipmentIncidents === undefined || priorLime?.maintenanceJobs === undefined
    || priorLime?.fuelQuarantineRecords === undefined || !priorWaterVesselSeeded
    || !containers[PHYSICAL_LIME_QUARRY_TOOLS_ID].allowedTags?.includes('tool:water-container')
    || recipes.some(recipe => !source.recipes?.[recipe.id]);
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

export interface PhysicalLimeFuelQuarantineDecision {
  reason: PhysicalLimeFuelQuarantineReason;
  recommendedAction: PhysicalLimeFuelQuarantineAction;
}

/** Uses the exact persisted kiln requirement; this classifies lots but never changes their profile. */
export function classifyPhysicalLimeFuelForKiln(item: Pick<ItemEntity, 'biogenicFuelProfile'>): PhysicalLimeFuelQuarantineDecision | null {
  const profile = item.biogenicFuelProfile as PhysicalBiogenicFuelProfile | undefined;
  if (!profile) return { reason: 'missing-profile', recommendedAction: 'reject' };
  if ((profile as { fuelType?: string }).fuelType !== kilnFuelRequirement.fuelType) {
    return { reason: 'wrong-fuel-type', recommendedAction: 'reject' };
  }
  if (!isValidPhysicalBiogenicFuelProfile(profile)) return { reason: 'invalid-profile', recommendedAction: 'reject' };
  if (profile.contaminationPpm > kilnFuelRequirement.maximumContaminationPpm) {
    return { reason: 'excess-contamination', recommendedAction: 'reject' };
  }
  if (profile.moisturePercent > kilnFuelRequirement.maximumMoisturePercent) {
    return { reason: 'excess-moisture', recommendedAction: 'dry' };
  }
  if (profile.dryMatterGrams < kilnFuelRequirement.minimumDryMatterGrams) {
    return { reason: 'insufficient-dry-matter', recommendedAction: 'compost' };
  }
  if (profile.lowerHeatingValueMjPerKg < kilnFuelRequirement.minimumLowerHeatingValueMjPerKg) {
    return { reason: 'low-heating-value', recommendedAction: 'compost' };
  }
  return null;
}

function quarantineToken(value: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = (hash * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return hash.toString(36);
}

/** Only known hemp-dust storage locations may feed the quality quarantine. */
export function buildPhysicalLimeFuelQuarantinePlan(state: PhysicalWorldState): PhysicalHaulRequest[] {
  const destination = state.containers[PHYSICAL_LIME_FUEL_QUARANTINE_ID];
  if (!destination) return [];
  const sourceIds = [HEMP_STALK_DECORTICATOR_OUTPUT_ID, PHYSICAL_LIME_KILN_INPUT_ID];
  const requests: PhysicalHaulRequest[] = [];
  for (const sourceId of sourceIds) {
    const source = state.containers[sourceId];
    if (!source) continue;
    for (const itemId of [...source.itemIds].sort()) {
      const item = state.items[itemId];
      if (!item || item.definitionId !== HEMP_DECORTICATION_DUST_ID || item.location.kind !== 'container'
          || item.location.containerId !== source.id || !classifyPhysicalLimeFuelForKiln(item)) continue;
      const activeJob = Object.values(state.haulingJobs ?? {}).some(job =>
        job.destinationContainerId === destination.id && job.itemId === item.id
        && ['to-source', 'to-destination', 'blocked'].includes(job.phase));
      if (activeJob) continue;
      const quantity = item.quantity - getReservedItemQuantity(state, item.id);
      if (quantity <= 0) continue;
      const token = quarantineToken(`${item.id}|${item.version}|${state.worldTick}`);
      requests.push({
        id: `lime-fuel-q:${token}`,
        jobId: `lime-fuel-quarantine:${token}`,
        reservationId: `lime-fuel-q-res:${token}`,
        itemId: item.id,
        quantity,
        sourceContainerId: source.id,
        destinationContainerId: destination.id,
        dispatcherActorId: HEMP_LOGISTICS_DISPATCHER_ID,
        priority: 91,
        createdTick: state.worldTick,
      });
    }
  }
  return requests;
}
function treatmentDestination(action: PhysicalLimeFuelQuarantineAction): string {
  if (action === 'dry') return PHYSICAL_LIME_FUEL_DRYER_ID;
  if (action === 'compost') return PHYSICAL_COMPOST_INPUT_ID;
  return PHYSICAL_LIME_FUEL_REJECT_ID;
}

function treatmentPhaseForDestination(destinationContainerId: string): PhysicalLimeFuelTreatmentPhase {
  if (destinationContainerId === PHYSICAL_LIME_FUEL_DRYER_ID) return 'to-dryer';
  if (destinationContainerId === PHYSICAL_LIME_KILN_INPUT_ID) return 'to-kiln';
  if (destinationContainerId === PHYSICAL_COMPOST_INPUT_ID) return 'to-compost';
  return 'to-reject';
}

/** Plans only the next physical operation; all moves remain real A* hauling jobs. */
export function buildPhysicalLimeFuelTreatmentPlan(state: PhysicalWorldState): PhysicalHaulRequest[] {
  const lime = state.limeIndustry;
  if (!lime) return [];
  const requests: PhysicalHaulRequest[] = [];
  for (const record of Object.values(lime.fuelQuarantineRecords ?? {}).sort((a, b) => a.id.localeCompare(b.id))) {
    const item = state.items[record.itemId];
    const existing = lime.fuelTreatmentJobs?.[record.id];
    if (!item || item.definitionId !== HEMP_DECORTICATION_DUST_ID || item.location.kind !== 'container') continue;
    let action: PhysicalLimeFuelQuarantineAction;
    let destinationContainerId: string;
    if (!existing && record.status === 'quarantined' && item.location.containerId === record.quarantineContainerId) {
      action = record.recommendedAction;
      destinationContainerId = treatmentDestination(action);
    } else if (existing?.phase === 'awaiting-disposition') {
      const decision = classifyPhysicalLimeFuelForKiln(item);
      action = decision?.recommendedAction ?? 'dry';
      destinationContainerId = decision ? treatmentDestination(decision.recommendedAction) : PHYSICAL_LIME_KILN_INPUT_ID;
      if (destinationContainerId === item.location.containerId) continue;
    } else continue;
    const source = state.containers[item.location.containerId];
    const destination = state.containers[destinationContainerId];
    if (!source || !destination) continue;
    const active = Object.values(state.haulingJobs ?? {}).some(job => job.itemId === item.id
      && job.destinationContainerId === destinationContainerId
      && ['to-source', 'to-destination', 'blocked'].includes(job.phase));
    if (active) continue;
    const quantity = item.quantity - getReservedItemQuantity(state, item.id);
    if (quantity <= 0) continue;
    const token = quarantineToken(`${record.id}|${item.id}|${item.version}|${destinationContainerId}|${state.worldTick}`);
    requests.push({ id: `lime-fuel-treatment-request:${token}`, jobId: `lime-fuel-treatment:${token}`,
      reservationId: `lime-fuel-treatment-reservation:${token}`, itemId: item.id, quantity,
      sourceContainerId: source.id, destinationContainerId: destination.id,
      dispatcherActorId: HEMP_LOGISTICS_DISPATCHER_ID, priority: 89, createdTick: state.worldTick });
  }
  return requests;
}

function appendFuelTreatmentEvent(
  state: PhysicalWorldState,
  type: PhysicalWorldEvent['type'],
  job: PhysicalLimeFuelTreatmentJob,
  record: PhysicalLimeFuelQuarantineRecord,
): PhysicalWorldState {
  const item = state.items[job.itemId];
  const profile = item?.biogenicFuelProfile;
  const commandId = `lime-fuel-treatment-event:${type}:${job.id}:${job.version}:${state.worldTick}`;
  if (state.receipts[commandId]) return state;
  const eventId = `event:${commandId}`;
  const event: PhysicalWorldEvent = {
    schemaVersion: 1, eventId, commandId, sequence: state.events.length + 1, worldTick: state.worldTick,
    type, actorId: HEMP_LOGISTICS_DISPATCHER_ID, itemId: job.itemId, jobId: job.id,
    ...(job.haulingJobId ? { haulingJobId: job.haulingJobId } : {}),
    entityIds: [job.itemId, record.id, job.destinationContainerId ?? record.quarantineContainerId],
    qualityReason: job.remeasuredReason ?? record.reason, recommendedAction: job.remeasuredAction ?? job.action,
    ...(job.remeasuredAcceptedForKiln !== undefined ? { fuelAcceptedForKiln: job.remeasuredAcceptedForKiln } : {}),
    ...(profile && isValidPhysicalBiogenicFuelProfile(profile) ? { fuelMeasurement: {
      dryMatterGrams: profile.dryMatterGrams, moisturePercent: profile.moisturePercent,
      contaminationPpm: profile.contaminationPpm, lowerHeatingValueMjPerKg: profile.lowerHeatingValueMjPerKg,
      evaporatedWaterGrams: job.evaporatedWaterGrams,
    } } : {}),
  };
  return { ...state, worldVersion: state.worldVersion + 1, events: [...state.events, event], receipts: {
    ...state.receipts,
    [commandId]: { commandId, success: true, eventIds: [eventId], resultingWorldVersion: state.worldVersion + 1,
      commandFingerprint: `lime-fuel-treatment:${type}:${job.id}:${job.itemId}`,
      movedItemId: job.itemId, movedQuantity: item?.quantity ?? 0, affectedEntityIds: event.entityIds ?? [] },
  } };
}

function writeFuelTreatmentState(
  source: PhysicalWorldState,
  job: PhysicalLimeFuelTreatmentJob,
  recordStatus: PhysicalLimeFuelQuarantineRecord['status'],
  blockedReason?: string,
): PhysicalWorldState {
  const lime = source.limeIndustry;
  if (!lime) return source;
  const previousJob = lime.fuelTreatmentJobs?.[job.id];
  const records = { ...(lime.fuelQuarantineRecords ?? {}) };
  const previousRecord = records[job.quarantineRecordId];
  const nextJob = { ...job, updatedTick: source.worldTick, version: (previousJob?.version ?? -1) + 1,
    ...(blockedReason ? { blockedReason: blockedReason.slice(0, 512) } : {}) };
  const nextRecord = previousRecord ? { ...previousRecord, status: recordStatus, updatedTick: source.worldTick,
    version: previousRecord.version + 1,
    ...(blockedReason ? { blockedReason: blockedReason.slice(0, 512) } : { blockedReason: undefined }) } : undefined;
  return { ...source, worldVersion: source.worldVersion + 1, limeIndustry: {
    ...lime, fuelTreatmentJobs: { ...(lime.fuelTreatmentJobs ?? {}), [job.id]: nextJob },
    ...(nextRecord ? { fuelQuarantineRecords: { ...records, [nextRecord.id]: nextRecord } } : {}),
  } };
}

/** Links an actual dispatcher assignment to the source quarantine audit record. */
export function registerPhysicalLimeFuelTreatmentAssignments(
  source: PhysicalWorldState,
  requests: readonly PhysicalHaulRequest[],
  assignments: readonly { requestId: string; jobId: string; workerActorId: string; quantity: number }[],
): PhysicalWorldState {
  if (!source.limeIndustry || !assignments.length) return source;
  let state = source;
  const requestById = new Map(requests.map(request => [request.id, request]));
  for (const assignment of assignments) {
    const request = requestById.get(assignment.requestId);
    if (!request || !request.jobId?.startsWith('lime-fuel-treatment:')) continue;
    const record = Object.values(state.limeIndustry?.fuelQuarantineRecords ?? {}).find(candidate => candidate.itemId === request.itemId);
    if (!record) continue;
    const phase = treatmentPhaseForDestination(request.destinationContainerId);
    const decision = classifyPhysicalLimeFuelForKiln(state.items[request.itemId]);
    const prior = state.limeIndustry?.fuelTreatmentJobs?.[record.id];
    const job: PhysicalLimeFuelTreatmentJob = {
      ...(prior ?? { id: record.id, quarantineRecordId: record.id, itemId: request.itemId,
        evaporatedWaterGrams: 0, version: -1, lastProcessedTick: state.worldTick, updatedTick: state.worldTick }),
      id: record.id, quarantineRecordId: record.id, itemId: request.itemId,
      phase, action: phase === 'to-kiln' ? 'dry' : (decision?.recommendedAction ?? record.recommendedAction),
      haulingJobId: assignment.jobId, destinationContainerId: request.destinationContainerId,
      lastProcessedTick: state.worldTick, updatedTick: state.worldTick,
    };
    state = writeFuelTreatmentState(state, job, phase === 'to-kiln' ? 'to-kiln' : 'treating');
  }
  return state;
}

/** Advances arrivals, drying, remeasurement and terminal dispositions on authoritative world ticks. */
export function advancePhysicalLimeFuelTreatments(source: PhysicalWorldState): PhysicalWorldState {
  if (!source.limeIndustry) return source;
  let state = source;
  for (const id of Object.keys(state.limeIndustry?.fuelTreatmentJobs ?? {}).sort()) {
    let job = state.limeIndustry?.fuelTreatmentJobs?.[id];
    if (!job) continue;
    let record = state.limeIndustry?.fuelQuarantineRecords?.[job.quarantineRecordId];
    let item: ItemEntity | undefined = state.items[job.itemId];
    if (!record || !item) continue;
    const haul = job.haulingJobId ? state.haulingJobs?.[job.haulingJobId] : undefined;
    if (haul?.phase === 'blocked' && job.phase !== 'blocked') {
      state = writeFuelTreatmentState(state, { ...job, phase: 'blocked' }, 'blocked', haul.blockedReason ?? 'Transport du lot bloqué.');
      job = state.limeIndustry?.fuelTreatmentJobs?.[id];
      record = job ? state.limeIndustry?.fuelQuarantineRecords?.[job.quarantineRecordId] : undefined;
      if (job && record) state = appendFuelTreatmentEvent(state, 'BiogenicFuelTreatmentBlocked', job, record);
      continue;
    }
    if (haul?.phase === 'completed' && item.location.kind === 'container' && item.location.containerId === haul.destinationContainerId) {
      if (job.phase === 'to-dryer') {
        const moisture = item.biogenicFuelProfile?.moisturePercent;
        if (moisture === undefined || !item.biogenicFuelProfile || !isValidPhysicalBiogenicFuelProfile(item.biogenicFuelProfile)) {
          state = writeFuelTreatmentState(state, { ...job, phase: 'blocked' }, 'blocked', 'Profil absent/invalide: séchage impossible.');
        } else {
          state = writeFuelTreatmentState(state, { ...job, phase: 'drying', startedTick: state.worldTick,
            lastProcessedTick: state.worldTick, initialMoisturePercent: moisture, finalMoisturePercent: moisture }, 'drying');
          job = state.limeIndustry?.fuelTreatmentJobs?.[id];
          record = job ? state.limeIndustry?.fuelQuarantineRecords?.[job.quarantineRecordId] : undefined;
          if (job && record) state = appendFuelTreatmentEvent(state, 'BiogenicFuelDryingStarted', job, record);
        }
      } else if (job.phase === 'to-kiln') {
        state = writeFuelTreatmentState(state, { ...job, phase: 'released' }, 'released');
        job = state.limeIndustry?.fuelTreatmentJobs?.[id]; record = job ? state.limeIndustry?.fuelQuarantineRecords?.[job.quarantineRecordId] : undefined;
        if (job && record) state = appendFuelTreatmentEvent(state, 'BiogenicFuelReleased', job, record);
      } else if (job.phase === 'to-compost') {
        state = writeFuelTreatmentState(state, { ...job, phase: 'composting' }, 'composting');
        job = state.limeIndustry?.fuelTreatmentJobs?.[id]; record = job ? state.limeIndustry?.fuelQuarantineRecords?.[job.quarantineRecordId] : undefined;
        if (job && record) state = appendFuelTreatmentEvent(state, 'BiogenicFuelSentToCompost', job, record);
      } else if (job.phase === 'to-reject') {
        state = writeFuelTreatmentState(state, { ...job, phase: 'rejected' }, 'rejected');
        job = state.limeIndustry?.fuelTreatmentJobs?.[id]; record = job ? state.limeIndustry?.fuelQuarantineRecords?.[job.quarantineRecordId] : undefined;
        if (job && record) state = appendFuelTreatmentEvent(state, 'BiogenicFuelRejected', job, record);
      }
    }
    job = state.limeIndustry?.fuelTreatmentJobs?.[id];
    record = job ? state.limeIndustry?.fuelQuarantineRecords?.[job.quarantineRecordId] : undefined;
    item = job ? state.items[job.itemId] : undefined;
    if (!job || !record || !item) continue;
    const compostRecipeCompleted = state.events.some(event => event.type === 'RecipeCompleted'
      && event.recipeId === PHYSICAL_COMPOST_RECIPE_DECORTICATION_DUST && event.entityIds?.includes(item.id));
    if (job.phase === 'composting' && item.location.kind === 'consumed' && compostRecipeCompleted) {
      state = writeFuelTreatmentState(state, { ...job, phase: 'composted' }, 'composted');
      job = state.limeIndustry?.fuelTreatmentJobs?.[id]; record = job ? state.limeIndustry?.fuelQuarantineRecords?.[job.quarantineRecordId] : undefined;
      if (job && record) state = appendFuelTreatmentEvent(state, 'BiogenicFuelComposted', job, record);
      continue;
    }
    if (job.phase !== 'drying' || item.location.kind !== 'container' || item.location.containerId !== PHYSICAL_LIME_FUEL_DRYER_ID
        || !item.biogenicFuelProfile || !isValidPhysicalBiogenicFuelProfile(item.biogenicFuelProfile)) continue;
    const elapsedTicks = Math.max(0, state.worldTick - job.lastProcessedTick);
    if (!elapsedTicks) continue;
    const previous = item.biogenicFuelProfile;
    const moisture = Math.max(PHYSICAL_LIME_FUEL_DRYING_TARGET_MOISTURE_PERCENT,
      previous.moisturePercent - PHYSICAL_LIME_FUEL_DRYING_RATE_PERCENT_PER_TICK * elapsedTicks);
    const previousWetMass = previous.dryMatterGrams / (1 - previous.moisturePercent / 100);
    const nextWetMass = previous.dryMatterGrams / (1 - moisture / 100);
    const nextHeatingValue = previous.lowerHeatingValueMjPerKg * (1 - moisture / 100) / (1 - previous.moisturePercent / 100);
    const nextProfile: PhysicalBiogenicFuelProfile = { ...previous, moisturePercent: Number(moisture.toFixed(4)), lowerHeatingValueMjPerKg: Number(nextHeatingValue.toFixed(4)) };
    const nextItem: ItemEntity = { ...item, biogenicFuelProfile: nextProfile, massKgPerUnit: Number((nextWetMass / 1000).toFixed(6)), version: item.version + 1 };
    const evaporated = Math.max(0, (previousWetMass - nextWetMass) * item.quantity);
    state = { ...state, worldVersion: state.worldVersion + 1, items: { ...state.items, [nextItem.id]: nextItem } };
    const totalEvaporated = job.evaporatedWaterGrams + evaporated;
    const finished = moisture <= PHYSICAL_LIME_FUEL_DRYING_TARGET_MOISTURE_PERCENT;
    const nextJob: PhysicalLimeFuelTreatmentJob = { ...job, phase: finished ? 'awaiting-disposition' : 'drying',
      lastProcessedTick: state.worldTick, finalMoisturePercent: nextProfile.moisturePercent,
      evaporatedWaterGrams: Number(totalEvaporated.toFixed(4)), ...(finished ? { remeasuredTick: state.worldTick } : {}), updatedTick: state.worldTick };
    state = writeFuelTreatmentState(state, nextJob, finished ? 'ready-for-review' : 'drying');
    if (finished) {
      const decision = classifyPhysicalLimeFuelForKiln(state.items[nextItem.id]);
      const latestJob = state.limeIndustry?.fuelTreatmentJobs?.[id];
      const latestRecord = state.limeIndustry?.fuelQuarantineRecords?.[id];
      if (latestJob && latestRecord) {
        const audited = { ...latestJob, ...(decision ? { remeasuredReason: decision.reason, remeasuredAction: decision.recommendedAction } : {}),
          remeasuredAcceptedForKiln: decision === null, remeasuredTick: state.worldTick, version: latestJob.version + 1, updatedTick: state.worldTick };
        state = { ...state, worldVersion: state.worldVersion + 1, limeIndustry: {
          ...state.limeIndustry!, fuelTreatmentJobs: { ...state.limeIndustry!.fuelTreatmentJobs!, [id]: audited },
        } };
        state = appendFuelTreatmentEvent(state, 'BiogenicFuelRemeasured', audited, latestRecord);
      }
    }
  }
  return state;
}

function appendQuarantineEvent(
  state: PhysicalWorldState,
  type: PhysicalWorldEvent['type'],
  commandId: string,
  actorId: string,
  record: PhysicalLimeFuelQuarantineRecord,
): PhysicalWorldState {
  const prior = state.receipts[commandId];
  if (prior) return state;
  const eventId = `event:${commandId}`;
  const event: PhysicalWorldEvent = {
    schemaVersion: 1, eventId, commandId, sequence: state.events.length + 1, worldTick: state.worldTick,
    type, actorId, itemId: record.itemId, jobId: record.haulingJobId,
    haulingJobId: record.haulingJobId, entityIds: [record.itemId, record.sourceContainerId, record.quarantineContainerId],
    qualityReason: record.reason, recommendedAction: record.recommendedAction,
  };
  return { ...state, worldVersion: state.worldVersion + 1, events: [...state.events, event], receipts: {
    ...state.receipts,
    [commandId]: { commandId, success: true, eventIds: [eventId], resultingWorldVersion: state.worldVersion + 1,
      commandFingerprint: `lime-fuel-quarantine:${type}:${record.haulingJobId}:${record.itemId}`,
      movedItemId: record.itemId, movedQuantity: state.items[record.itemId]?.quantity ?? 0,
      affectedEntityIds: event.entityIds ?? [] },
  } };
}

/** Persists lifecycle transitions for every physical haul into the quarantine bay. Safe on every tick and after JSON replay. */
export function syncPhysicalLimeFuelQuarantineRecords(source: PhysicalWorldState): PhysicalWorldState {
  const quarantineId = PHYSICAL_LIME_FUEL_QUARANTINE_ID;
  if (!source.limeIndustry || !source.containers[quarantineId]) return source;
  let state = source;
  let records: Record<string, PhysicalLimeFuelQuarantineRecord> = { ...(source.limeIndustry.fuelQuarantineRecords ?? {}) };
  for (const job of Object.values(source.haulingJobs ?? {}).filter(job => job.destinationContainerId === quarantineId).sort((a, b) => a.id.localeCompare(b.id))) {
    const item = state.items[job.itemId];
    if (!item || item.definitionId !== HEMP_DECORTICATION_DUST_ID) continue;
    const previous = records[job.id];
    if (previous && !['reserved', 'in-transit', 'quarantined', 'blocked', 'cancelled'].includes(previous.status)) continue;
    const decision = classifyPhysicalLimeFuelForKiln(item) ?? (previous ? { reason: previous.reason, recommendedAction: previous.recommendedAction } : null);
    if (!decision) continue;
    const atQuarantine = item.location.kind === 'container' && item.location.containerId === quarantineId;
    const status: PhysicalLimeFuelQuarantineRecord['status'] = job.phase === 'cancelled' ? 'cancelled'
      : job.phase === 'blocked' ? 'blocked'
        : job.phase === 'completed' && atQuarantine ? 'quarantined'
          : job.phase === 'to-destination' || atQuarantine ? 'in-transit' : 'reserved';
    const next: PhysicalLimeFuelQuarantineRecord = {
      id: job.id, haulingJobId: job.id, itemId: item.id,
      sourceItemId: previous?.sourceItemId ?? item.id,
      sourceContainerId: job.sourceContainerId ?? previous?.sourceContainerId ?? (item.location.kind === 'container' ? item.location.containerId : quarantineId),
      quarantineContainerId: quarantineId,
      reason: decision.reason, recommendedAction: decision.recommendedAction, status,
      ...(item.ownerId ? { ownerId: item.ownerId } : {}),
      detectedTick: previous?.detectedTick ?? job.createdTick,
      updatedTick: job.updatedTick,
      version: previous ? previous.version + (previous.status !== status || previous.itemId !== item.id
        || previous.reason !== decision.reason || previous.recommendedAction !== decision.recommendedAction
        || previous.ownerId !== item.ownerId || previous.blockedReason !== job.blockedReason ? 1 : 0) : 0,
      ...(job.blockedReason ? { blockedReason: job.blockedReason.slice(0, 512) } : {}),
    };
    if (previous && previous.status === next.status && previous.itemId === next.itemId
        && previous.blockedReason === next.blockedReason && previous.ownerId === next.ownerId) continue;
    records[job.id] = next;
    state = { ...state, worldVersion: state.worldVersion + 1, limeIndustry: {
      ...state.limeIndustry!, fuelQuarantineRecords: records,
    } };
    if (!previous) {
      state = appendQuarantineEvent(state, 'BiogenicFuelQuarantineRegistered', `lime-fuel-quarantine-registered:${job.id}`,
        job.workerActorId, next);
    } else if (status === 'quarantined' && previous.status !== 'quarantined') {
      state = appendQuarantineEvent(state, 'BiogenicFuelQuarantined', `lime-fuel-quarantined:${job.id}`,
        job.workerActorId, next);
    } else if (status === 'blocked' && previous.status !== 'blocked') {
      state = appendQuarantineEvent(state, 'BiogenicFuelQuarantineBlocked', `lime-fuel-quarantine-blocked:${job.id}`,
        job.workerActorId, next);
    }
  }
  return state;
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
  return Object.values(state.limeIndustry?.workerJobs ?? {}).some(job => job.residentId === residentId && activeWorkerPhases(job))
    || Object.values(state.limeIndustry?.waterWorkerJobs ?? {}).some(job => job.residentId === residentId && ACTIVE_WATER_PHASES.has(job.phase));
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


function activeWaterWorker(job: PhysicalLimeWaterWorkerJob): boolean { return ACTIVE_WATER_PHASES.has(job.phase); }

function saveWaterJob(state: PhysicalWorldState, job: PhysicalLimeWaterWorkerJob): PhysicalWorldState {
  return { ...state, worldVersion: state.worldVersion + 1,
    limeIndustry: { ...(state.limeIndustry ?? { quarry: undefined as never, starterToolSeeded: true, workerJobs: {} }),
      waterWorkerJobs: { ...(state.limeIndustry?.waterWorkerJobs ?? {}), [job.id]: job } } };
}

function moveWaterWorker(state: PhysicalWorldState, job: PhysicalLimeWaterWorkerJob): { state: PhysicalWorldState; job: PhysicalLimeWaterWorkerJob; arrived: boolean } {
  const actor = state.actors[job.actorId];
  if (!actor || !job.path.length) return { state, job, arrived: false };
  let position = { ...actor.position };
  let heading = actor.heading ?? 0;
  let index = Math.max(0, Math.min(job.pathIndex, job.path.length));
  let remaining = WATER_WORKER_SPEED;
  while (index < job.path.length && remaining > .001) {
    const target = job.path[index];
    const dx = target.x - position.x; const dz = target.z - position.z; const distance = Math.hypot(dx, dz);
    if (distance <= .04) { position = { ...target }; index += 1; continue; }
    heading = Math.atan2(dx, dz);
    if (distance <= remaining) { position = { ...target }; remaining -= distance; index += 1; }
    else { const ratio = remaining / distance; position = { x: position.x + dx * ratio, y: SURFACE_Y, z: position.z + dz * ratio }; remaining = 0; }
  }
  const bag = state.containers[job.workerContainerId];
  const next = { ...state, worldVersion: state.worldVersion + 1,
    actors: { ...state.actors, [actor.id]: { ...actor, position, heading } },
    ...(bag ? { containers: { ...state.containers, [bag.id]: { ...bag, position: { ...position }, interactionPosition: { ...position }, version: bag.version + 1 } } } : {}) };
  const movedJob = { ...job, pathIndex: index, updatedTick: state.worldTick, version: job.version + 1 };
  return { state: next, job: movedJob, arrived: index >= job.path.length };
}

function setWaterRoute(
  state: PhysicalWorldState, job: PhysicalLimeWaterWorkerJob,
  phase: PhysicalLimeWaterWorkerJob['phase'], target: WorldVector3,
): PhysicalWorldState {
  const actor = state.actors[job.actorId];
  if (!actor) return saveWaterJob(state, { ...job, phase: 'blocked', path: [], pathIndex: 0, blockedReason: 'resident-actor-missing', updatedTick: state.worldTick, version: job.version + 1 });
  const path = route(actor.position, target);
  if (!path) return saveWaterJob(state, { ...job, phase: 'blocked', path: [], pathIndex: 0, blockedReason: 'water-worker-route-blocked', updatedTick: state.worldTick, version: job.version + 1 });
  return saveWaterJob(state, { ...job, phase, path, pathIndex: path.length > 1 ? 1 : path.length,
    blockedReason: undefined, updatedTick: state.worldTick, version: job.version + 1 });
}

function transferWaterWorkerItem(
  state: PhysicalWorldState, job: PhysicalLimeWaterWorkerJob, itemId: string, destinationContainerId: string,
  commandSuffix: string, context: PhysicalWorldDomainContext,
): PhysicalWorldState | null {
  const item = state.items[itemId];
  if (!item || item.location.kind !== 'container') return null;
  const result = executeTransferItem(state, { type: 'transfer-item', commandId: `lime-water:${job.id}:${commandSuffix}`,
    actorId: job.actorId, itemId, quantity: item.quantity, destinationContainerId, expectedWorldVersion: state.worldVersion }, context);
  return result.ok ? result.state : null;
}

function advanceWaterWorkerJob(
  initial: PhysicalWorldState, original: PhysicalLimeWaterWorkerJob, context: PhysicalWorldDomainContext,
): PhysicalWorldState {
  let state = initial; let job = original;
  const actor = state.actors[job.actorId]; const bag = state.containers[job.workerContainerId];
  const vessel = state.items[job.vesselItemId];
  const rack = state.containers[PHYSICAL_LIME_QUARRY_TOOLS_ID];
  const reservoir = state.containers[HEMP_LIME_WATER_RESERVOIR_ID];
  const spring = state.organicCompost?.waterSource;
  if (!actor || !bag || !rack || !reservoir) {
    return saveWaterJob(state, { ...job, phase: 'blocked', path: [], pathIndex: 0, blockedReason: 'lime-water-worker-infrastructure-missing', updatedTick: state.worldTick, version: job.version + 1 });
  }
  if (!vessel || vessel.condition <= 0) {
    if (job.phase === 'blocked' && job.blockedReason === 'water-vessel-missing-or-worn') return state;
    return saveWaterJob(state, { ...job, phase: 'blocked', path: [], pathIndex: 0, blockedReason: 'water-vessel-missing-or-worn', updatedTick: state.worldTick, version: job.version + 1 });
  }
  if (job.phase === 'blocked') {
    const vesselInBag = vessel.location.kind === 'container' && vessel.location.containerId === bag.id;
    const waterInBag = !!job.waterItemId && state.items[job.waterItemId]?.location.kind === 'container'
      && (state.items[job.waterItemId]?.location as { kind: 'container'; containerId: string }).containerId === bag.id;
    const waterDelivered = !!job.waterItemId && state.items[job.waterItemId]?.location.kind === 'container'
      && (state.items[job.waterItemId]?.location as { kind: 'container'; containerId: string }).containerId === reservoir.id;
    const target = waterDelivered ? (rack.interactionPosition ?? rack.position)
      : waterInBag ? (reservoir.interactionPosition ?? reservoir.position)
        : vesselInBag ? PHYSICAL_COMPOST_WATER_INTERACTION_POSITION
          : (rack.interactionPosition ?? rack.position);
    const phase = waterDelivered ? 'return-tools' : waterInBag ? 'to-reservoir' : vesselInBag ? 'to-well' : 'to-tools';
    if (!target) return state;
    state = setWaterRoute(state, job, phase, target);
    job = state.limeIndustry!.waterWorkerJobs![job.id];
    if (job.phase === 'blocked') return state;
  }
  if (job.path.length) {
    const moved = moveWaterWorker(state, job); state = moved.state; job = moved.job; state = saveWaterJob(state, job);
    if (!moved.arrived) return state;
  }
  if (job.phase === 'to-tools') {
    const moved = transferWaterWorkerItem(state, job, job.vesselItemId, bag.id, 'vessel-pickup', context);
    if (!moved) return saveWaterJob(state, { ...job, phase: 'blocked', path: [], pathIndex: 0, blockedReason: 'water-vessel-not-transferable', updatedTick: state.worldTick, version: job.version + 1 });
    state = moved;
    return setWaterRoute(state, job, 'to-well', PHYSICAL_COMPOST_WATER_INTERACTION_POSITION);
  }
  if (job.phase === 'to-well') {
    if (!spring || spring.availableMillilitres <= PHYSICAL_LIME_WATER_SOURCE_RESERVE_ML) {
      return saveWaterJob(state, { ...job, phase: 'blocked', path: [], pathIndex: 0, blockedReason: 'shared-natural-water-reserve-low', updatedTick: state.worldTick, version: job.version + 1 });
    }
    const currentWater = reservoir.itemIds.reduce((sum, itemId) => {
      const item = state.items[itemId]; return sum + (item?.definitionId === PHYSICAL_COMPOST_WATER_ITEM_ID ? item.quantity : 0);
    }, 0);
    const drawQuantity = Math.min(1_000, PHYSICAL_LIME_WATER_REPLENISH_TARGET_ML - currentWater,
      spring.availableMillilitres - PHYSICAL_LIME_WATER_SOURCE_RESERVE_ML);
    if (drawQuantity < 1) return setWaterRoute(state, job, 'return-tools', rack.interactionPosition ?? rack.position!);
    const commandId = `lime-water-draw:${job.id}`;
    const drawn = drawPhysicalCompostWater(state, { type: 'draw-physical-compost-water', commandId, actorId: job.actorId,
      destinationContainerId: bag.id, quantityMillilitres: drawQuantity, waterVesselItemId: job.vesselItemId,
      expectedWorldVersion: state.worldVersion, minimumRemainingMillilitres: PHYSICAL_LIME_WATER_SOURCE_RESERVE_ML }, context);
    if (!drawn.ok) return saveWaterJob(state, { ...job, phase: 'blocked', path: [], pathIndex: 0, blockedReason: `water-draw-${drawn.error.code.toLowerCase()}`, updatedTick: state.worldTick, version: job.version + 1 });
    state = drawn.state;
    const waterItemId = (drawn.receipt.affectedEntityIds ?? []).find(id => state.items[id]?.definitionId === PHYSICAL_COMPOST_WATER_ITEM_ID);
    if (!waterItemId) return saveWaterJob(state, { ...job, phase: 'blocked', path: [], pathIndex: 0, blockedReason: 'water-draw-item-missing', updatedTick: state.worldTick, version: job.version + 1 });
    const nextJob = { ...job, waterItemId, updatedTick: state.worldTick, version: job.version + 1 };
    state = saveWaterJob(state, nextJob);
    return setWaterRoute(state, nextJob, 'to-reservoir', reservoir.interactionPosition ?? reservoir.position!);
  }
  if (job.phase === 'to-reservoir') {
    const waterItem = job.waterItemId ? state.items[job.waterItemId] : undefined;
    if (!waterItem || waterItem.location.kind !== 'container' || waterItem.location.containerId !== bag.id) {
      return saveWaterJob(state, { ...job, phase: 'blocked', path: [], pathIndex: 0, blockedReason: 'carried-water-lot-missing', updatedTick: state.worldTick, version: job.version + 1 });
    }
    const moved = transferWaterWorkerItem(state, job, waterItem.id, reservoir.id, 'water-delivery', context);
    if (!moved) return saveWaterJob(state, { ...job, phase: 'blocked', path: [], pathIndex: 0, blockedReason: 'water-reservoir-delivery-failed', updatedTick: state.worldTick, version: job.version + 1 });
    state = moved;
    const movedItem = state.items[waterItem.id];
    state = { ...state, worldVersion: state.worldVersion + 1, items: { ...state.items,
      [movedItem.id]: { ...movedItem, ownerId: PHYSICAL_LIME_YARD_OWNER, version: movedItem.version + 1 } } };
    state = appendEvent(state, 'HempLimeWaterStocked', `lime-water-stocked:${job.id}`, job.actorId, waterItem.id, job.id,
      [waterItem.id, reservoir.id, PHYSICAL_COMPOST_WATER_SOURCE_ID], waterItem.quantity);
    return setWaterRoute(state, job, 'return-tools', rack.interactionPosition ?? rack.position!);
  }
  if (job.phase === 'return-tools') {
    const returned = transferWaterWorkerItem(state, job, job.vesselItemId, rack.id, 'vessel-return', context);
    if (!returned) return saveWaterJob(state, { ...job, phase: 'blocked', path: [], pathIndex: 0, blockedReason: 'water-vessel-return-failed', updatedTick: state.worldTick, version: job.version + 1 });
    state = returned;
    const completed = { ...job, phase: 'completed' as const, path: [], pathIndex: 0, updatedTick: state.worldTick, version: job.version + 1 };
    state = saveWaterJob(state, completed);
    return appendEvent(state, 'LimeWaterWorkerJobCompleted', `lime-water-completed:${job.id}`, job.actorId, job.waterItemId, job.id,
      [job.vesselItemId, ...(job.waterItemId ? [job.waterItemId] : []), reservoir.id, rack.id]);
  }
  return state;
}

/** Resident-operated water supply for the lime-yard reservoir. A physical bucket and real well ItemEntity are carried on A* paths. */
export function advancePhysicalLimeWaterWorkers(
  source: PhysicalWorldState, context: PhysicalWorldDomainContext, unavailableResidentIds: readonly string[] = [],
): { state: PhysicalWorldState; assignedJobIds: readonly string[]; completedJobIds: readonly string[]; blockedJobIds: readonly string[]; activeResidentIds: readonly string[] } {
  if (!source.limeIndustry || !source.householdFood || !source.householdGoods || !source.organicCompost?.waterSource) {
    return { state: source, assignedJobIds: [], completedJobIds: [], blockedJobIds: [], activeResidentIds: [] };
  }
  let state = source;
  const initialJobs = source.limeIndustry.waterWorkerJobs ?? {};
  const before = new Map(Object.entries(initialJobs).map(([id, job]) => [id, job.phase]));
  const activeAtStart = Object.values(initialJobs).filter(activeWaterWorker).map(job => job.residentId);
  const activeJobs = Object.values(initialJobs).filter(activeWaterWorker).sort((a, b) => a.createdTick - b.createdTick || a.id.localeCompare(b.id));
  for (const job of activeJobs) state = advanceWaterWorkerJob(state, job, context);
  const completedJobIds = Object.entries(state.limeIndustry?.waterWorkerJobs ?? {})
    .filter(([id, job]) => before.has(id) && job.phase === 'completed' && before.get(id) !== 'completed').map(([id]) => id);
  const blockedJobIds = Object.entries(state.limeIndustry?.waterWorkerJobs ?? {})
    .filter(([id, job]) => before.has(id) && job.phase === 'blocked').map(([id]) => id);
  const unavailable = new Set([...unavailableResidentIds, ...activeAtStart]);
  const reservoir = state.containers[HEMP_LIME_WATER_RESERVOIR_ID];
  const stocked = reservoir?.itemIds.reduce((sum, itemId) => {
    const item = state.items[itemId]; return sum + (item?.definitionId === PHYSICAL_COMPOST_WATER_ITEM_ID ? item.quantity - getReservedItemQuantity(state, itemId) : 0);
  }, 0) ?? PHYSICAL_LIME_WATER_REPLENISH_TARGET_ML;
  const spring = state.organicCompost?.waterSource;
  const limeState = state.limeIndustry;
  const foodState = state.householdFood;
  const hasActive = Object.values(limeState?.waterWorkerJobs ?? {}).some(activeWaterWorker);
  const vessel = state.containers[PHYSICAL_LIME_QUARRY_TOOLS_ID]?.itemIds.map(id => state.items[id]).find(item => item?.definitionId === PHYSICAL_COMPOST_WATER_VESSEL_ID
    && item.quantity === 1 && item.condition > 0 && getReservedItemQuantity(state, item.id) === 0);
  if (limeState && foodState && spring && !hasActive && stocked < PHYSICAL_LIME_WATER_REPLENISH_TARGET_ML && spring.availableMillilitres > PHYSICAL_LIME_WATER_SOURCE_RESERVE_ML && vessel) {
    const residents = Object.values(foodState.households).flatMap(home => home.residentIds).sort();
    const residentId = residents.find(id => !residentBusy(state, id, unavailable)
      && !!state.actors[`resident:${id}`] && !!state.containers[physicalResidentGoodsBagId(id)]);
    if (residentId) {
      const actorId = `resident:${residentId}`; const bagId = physicalResidentGoodsBagId(residentId);
      const path = route(state.actors[actorId].position, state.containers[PHYSICAL_LIME_QUARRY_TOOLS_ID].interactionPosition ?? state.containers[PHYSICAL_LIME_QUARRY_TOOLS_ID].position!);
      if (path) {
        const jobId = `lime-water-worker:${state.worldTick}:${residentId}`;
        const job: PhysicalLimeWaterWorkerJob = { id: jobId, residentId, actorId, workerContainerId: bagId,
          vesselItemId: vessel.id, phase: 'to-tools', path, pathIndex: path.length > 1 ? 1 : path.length,
          createdTick: state.worldTick, updatedTick: state.worldTick, version: 0 };
        state = saveWaterJob(state, job);
        state = appendEvent(state, 'LimeWaterWorkerJobAssigned', `lime-water-assigned:${jobId}`, actorId, vessel.id, jobId,
          [jobId, vessel.id, bagId, PHYSICAL_COMPOST_WATER_SOURCE_ID, HEMP_LIME_WATER_RESERVOIR_ID]);
      }
    }
  }
  const activeResidentIds = [...new Set([...activeAtStart, ...Object.values(state.limeIndustry?.waterWorkerJobs ?? {})
    .filter(activeWaterWorker).map(job => job.residentId)])].sort();
  return { state, assignedJobIds: Object.values(state.limeIndustry?.waterWorkerJobs ?? {}).filter(job => !before.has(job.id)).map(job => job.id),
    completedJobIds, blockedJobIds, activeResidentIds };
}
