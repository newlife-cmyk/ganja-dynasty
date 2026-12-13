/**
 * Physical industrial-hemp seed and stalk value chains for Basse-Rive.
 * Every output is an ItemEntity in a workstation output container, inherits its
 * parent lot/provenance and is eligible for the same physical hauling system.
 */
import { classifyPhysicalHempFiberGrade, type ContainerEntity, type ItemDefinition, type PhysicalHempCordageProfile, type PhysicalHempFiberProfile, type PhysicalHempYarnProfile, type PhysicalHempPulpProfile, type PhysicalHempPaperProfile, type PhysicalHempHurdProfile, type PhysicalRecipeDefinition, type PhysicalWorldState, type PhysicalWorkstation, type WorldVector3 } from './physicalWorldCore';
import { HEMP_PAPER_WATER_RESERVOIR_LAYOUT, HEMP_SEED_PROCESSING_LAYOUT, getHempSeedStationLayout } from './physicalHempIndustryLayout';
import { HEMP_DECORTICATION_DUST_ID } from './physicalLimeKilnIds';
export { HEMP_DECORTICATION_DUST_ID } from './physicalLimeKilnIds';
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
/** The historic decorticator station is retained as the breaking-roller station ID for save compatibility. */
export const HEMP_STALK_BREAKER_ID = HEMP_STALK_DECORTICATOR_ID;
export const HEMP_STALK_SCUTCHER_ID = 'basse-rive-hemp-stalk-scutcher';
export const HEMP_STALK_HACKLER_ID = 'basse-rive-hemp-stalk-hackler';
export const HEMP_YARN_SPINNER_ID = 'basse-rive-hemp-yarn-spinner';
export const HEMP_CORDAGE_TWISTER_ID = 'basse-rive-hemp-cordage-twister';
export const HEMP_TOW_CARDER_ID = 'basse-rive-hemp-tow-carder';
export const HEMP_PAPER_PULP_VAT_ID = 'basse-rive-hemp-paper-pulp-vat';
export const HEMP_PAPER_FORMER_ID = 'basse-rive-hemp-paper-former';
export const HEMP_PAPER_WATER_RESERVOIR_ID = 'basse-rive-hemp-paper-water-reservoir';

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
export const HEMP_STALK_SCUTCHER_INPUT_ID = `${HEMP_STALK_SCUTCHER_ID}-input`;
export const HEMP_STALK_SCUTCHER_OUTPUT_ID = `${HEMP_STALK_SCUTCHER_ID}-output`;
export const HEMP_STALK_HACKLER_INPUT_ID = `${HEMP_STALK_HACKLER_ID}-input`;
export const HEMP_STALK_HACKLER_OUTPUT_ID = `${HEMP_STALK_HACKLER_ID}-output`;
export const HEMP_YARN_SPINNER_INPUT_ID = `${HEMP_YARN_SPINNER_ID}-input`;
export const HEMP_YARN_SPINNER_OUTPUT_ID = `${HEMP_YARN_SPINNER_ID}-output`;
export const HEMP_CORDAGE_TWISTER_INPUT_ID = `${HEMP_CORDAGE_TWISTER_ID}-input`;
export const HEMP_CORDAGE_TWISTER_OUTPUT_ID = `${HEMP_CORDAGE_TWISTER_ID}-output`;
export const HEMP_TOW_CARDER_INPUT_ID = `${HEMP_TOW_CARDER_ID}-input`;
export const HEMP_TOW_CARDER_OUTPUT_ID = `${HEMP_TOW_CARDER_ID}-output`;
export const HEMP_PAPER_PULP_VAT_INPUT_ID = `${HEMP_PAPER_PULP_VAT_ID}-input`;
export const HEMP_PAPER_PULP_VAT_OUTPUT_ID = `${HEMP_PAPER_PULP_VAT_ID}-output`;
export const HEMP_PAPER_FORMER_INPUT_ID = `${HEMP_PAPER_FORMER_ID}-input`;
export const HEMP_PAPER_FORMER_OUTPUT_ID = `${HEMP_PAPER_FORMER_ID}-output`;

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
export const HEMP_STALK_BREAKING_RECIPE_ID = 'hemp-stalk-fluted-roller-breaking';
export const HEMP_STALK_SCUTCHING_RECIPE_ID = 'hemp-stalk-blade-scutching';
export const HEMP_STALK_HACKLING_RECIPE_ID = 'hemp-stalk-comb-hackling';
export const HEMP_FINE_SPINNING_RECIPE_ID = 'hemp-long-fibre-fine-spinning';
export const HEMP_STANDARD_SPINNING_RECIPE_ID = 'hemp-long-fibre-standard-spinning';
export const HEMP_FINE_CORDAGE_RECIPE_ID = 'hemp-fine-yarn-two-ply-cordage';
export const HEMP_STANDARD_CORDAGE_RECIPE_ID = 'hemp-standard-yarn-two-ply-cordage';
export const HEMP_SCUTCH_TOW_CARDING_RECIPE_ID = 'hemp-scutch-tow-carding';
export const HEMP_HACKLED_TOW_CARDING_RECIPE_ID = 'hemp-hackled-tow-carding';
export const HEMP_PAPER_PULPING_RECIPE_ID = 'hemp-short-fibre-water-pulping';
export const HEMP_PAPER_FORMING_RECIPE_ID = 'hemp-utility-paper-forming-drying';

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
export const HEMP_BROKEN_BAST_ID = 'fibre_bast_brisée_chanvre_physique';
export const HEMP_SCUTCHED_BAST_ID = 'fibre_bast_teillée_chanvre_physique';
export const HEMP_SCUTCH_TOW_ID = 'etoupe_teillage_chanvre_physique';
export const HEMP_SCUTCHING_DUST_ID = 'fines_scutching_chanvre_physique';
export const HEMP_HACKLED_LONG_BAST_FIBRE_ID = 'fibre_bast_peignee_longue_chanvre_physique';
export const HEMP_HACKLED_TOW_FIBRE_ID = 'etoupe_peignage_chanvre_physique';
export const HEMP_HACKLING_FINES_ID = 'fines_peignage_chanvre_physique';
export const HEMP_FINE_YARN_ID = 'fil_fin_chanvre_physique';
export const HEMP_STANDARD_YARN_ID = 'fil_standard_chanvre_physique';
export const HEMP_SPINNING_WASTE_ID = 'dechets_filature_chanvre_physique';
export const HEMP_FINE_CORDAGE_ID = 'cordage_fin_chanvre_physique';
export const HEMP_STANDARD_CORDAGE_ID = 'cordage_standard_chanvre_physique';
export const HEMP_CORDAGE_WASTE_ID = 'dechets_torsion_chanvre_physique';
export const HEMP_CARDED_TOW_ID = 'fibre_courte_cardee_chanvre_physique';
export const HEMP_CARDING_FINES_ID = 'fines_cardage_chanvre_physique';
export const HEMP_WET_PAPER_PULP_ID = 'pate_papier_chanvre_humide_physique';
export const HEMP_PAPER_SHEET_ID = 'feuille_papier_chanvre_a4_physique';
export const HEMP_PAPER_TRIMMINGS_ID = 'chutes_papier_chanvre_physiques';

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
  { id: HEMP_BROKEN_BAST_ID, maxStack: 20, unitMassKg: 0.105, unitVolumeLitres: 0.72, tags: ['material', 'fiber', 'hemp', 'intermediate', 'textile-input'] },
  { id: HEMP_SCUTCHED_BAST_ID, maxStack: 20, unitMassKg: 0.077, unitVolumeLitres: 0.62, tags: ['material', 'fiber', 'hemp', 'intermediate', 'textile-input'] },
  { id: HEMP_SCUTCH_TOW_ID, maxStack: 20, unitMassKg: 0.023, unitVolumeLitres: 0.28, tags: ['material', 'fiber', 'hemp', 'byproduct', 'textile-input', 'paper-input'] },
  { id: HEMP_SCUTCHING_DUST_ID, maxStack: 30, unitMassKg: 0.005, unitVolumeLitres: 0.06, tags: ['material', 'hemp', 'byproduct', 'compost-input'] },
  { id: HEMP_HACKLED_LONG_BAST_FIBRE_ID, maxStack: 20, unitMassKg: 0.06, unitVolumeLitres: 0.58, tags: ['material', 'fiber', 'hemp', 'byproduct', 'textile-input', 'cordage-input', 'hackled-long-fibre'] },
  { id: HEMP_HACKLED_TOW_FIBRE_ID, maxStack: 20, unitMassKg: 0.012, unitVolumeLitres: 0.16, tags: ['material', 'fiber', 'hemp', 'byproduct', 'textile-input', 'paper-input'] },
  { id: HEMP_HACKLING_FINES_ID, maxStack: 30, unitMassKg: 0.005, unitVolumeLitres: 0.05, tags: ['material', 'hemp', 'byproduct', 'compost-input'] },
  { id: HEMP_FINE_YARN_ID, maxStack: 20, unitMassKg: 0.054, unitVolumeLitres: 0.42, tags: ['material', 'fiber', 'hemp', 'hemp-yarn', 'textile-input', 'cordage-input'] },
  { id: HEMP_STANDARD_YARN_ID, maxStack: 20, unitMassKg: 0.054, unitVolumeLitres: 0.44, tags: ['material', 'fiber', 'hemp', 'hemp-yarn', 'textile-input', 'cordage-input'] },
  { id: HEMP_SPINNING_WASTE_ID, maxStack: 30, unitMassKg: 0.006, unitVolumeLitres: 0.07, tags: ['material', 'hemp', 'byproduct', 'compost-input'] },
  { id: HEMP_FINE_CORDAGE_ID, maxStack: 20, unitMassKg: 0.1, unitVolumeLitres: 0.52, tags: ['material', 'fiber', 'hemp', 'hemp-cordage', 'cordage', 'household-good'] },
  { id: HEMP_STANDARD_CORDAGE_ID, maxStack: 20, unitMassKg: 0.1, unitVolumeLitres: 0.56, tags: ['material', 'fiber', 'hemp', 'hemp-cordage', 'cordage', 'household-good'] },
  { id: HEMP_CORDAGE_WASTE_ID, maxStack: 30, unitMassKg: 0.008, unitVolumeLitres: 0.08, tags: ['material', 'hemp', 'byproduct', 'compost-input'] },
  { id: HEMP_CARDED_TOW_ID, maxStack: 1, unitMassKg: 0.010, unitVolumeLitres: 0.12, tags: ['material', 'fiber', 'hemp', 'carded-tow', 'paper-input', 'household-good'] },
  { id: HEMP_CARDING_FINES_ID, maxStack: 30, unitMassKg: 0.001, unitVolumeLitres: 0.002, tags: ['material', 'hemp', 'byproduct', 'paper-process-residue', 'household-good'] },
  { id: HEMP_WET_PAPER_PULP_ID, maxStack: 1, unitMassKg: 0.160, unitVolumeLitres: 0.20, tags: ['material', 'hemp', 'wet-pulp', 'paper-input', 'household-good'] },
  { id: HEMP_PAPER_SHEET_ID, maxStack: 1, unitMassKg: 0.003125, unitVolumeLitres: 0.0008, tags: ['material', 'hemp', 'paper', 'paper-sheet', 'household-good'] },
  { id: HEMP_PAPER_TRIMMINGS_ID, maxStack: 30, unitMassKg: 0.0010416666666666667, unitVolumeLitres: 0.0004, tags: ['material', 'hemp', 'byproduct', 'paper-trimmings', 'household-good'] },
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

function fiberProfile(
  profile: Omit<PhysicalHempFiberProfile, 'grade'>,
): PhysicalHempFiberProfile {
  const grade = classifyPhysicalHempFiberGrade(profile);
  if (!grade) throw new Error(`Invalid authored hemp fibre profile: ${JSON.stringify(profile)}`);
  return { ...profile, grade };
}

const rawHurdProfile: PhysicalHempHurdProfile = {
  stage: 'raw', dryMatterGrams: 198, moisturePercent: 12,
  finesPercent: 9, contaminationPpm: 16_000, meanParticleLengthMm: 24,
};

const decorticationFuelProfile = {
  fuelType: 'hemp-decortication-dust' as const, dryMatterGrams: 26.4, moisturePercent: 12,
  contaminationPpm: 3_000, lowerHeatingValueMjPerKg: 15,
};

const legacyStalkRecipes: readonly PhysicalRecipeDefinition[] = [
  {
    // Keep the original recipe available to finish saved preview.28 work orders
    // and replay old receipts. New production uses the three explicit stages.
    id: HEMP_STALK_DECORTICATION_RECIPE_ID, stationTags: ['hemp-stalk-decortication'],
    inputs: [{ definitionId: HEMP_DRY_STALK_ID, quantity: 2 }],
    outputs: [
      { definitionId: HEMP_LONG_BAST_FIBRE_ID, quantity: 1 },
      { definitionId: HEMP_TOW_FIBRE_ID, quantity: 1 },
      { definitionId: HEMP_DECORTICATION_HURD_ID, quantity: 1, hempHurdProfile: rawHurdProfile },
      { definitionId: HEMP_DECORTICATION_DUST_ID, quantity: 1, biogenicFuelProfile: decorticationFuelProfile },
    ],
    durationTicks: 8, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 12,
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
    id: HEMP_STALK_BREAKING_RECIPE_ID, stationTags: ['hemp-stalk-breaking', 'hemp-stalk-decortication'],
    inputs: [{ definitionId: HEMP_DRY_STALK_ID, quantity: 2 }],
    outputs: [
      { definitionId: HEMP_BROKEN_BAST_ID, quantity: 1 },
      { definitionId: HEMP_DECORTICATION_HURD_ID, quantity: 1, hempHurdProfile: rawHurdProfile },
      { definitionId: HEMP_DECORTICATION_DUST_ID, quantity: 1, biogenicFuelProfile: decorticationFuelProfile },
    ],
    durationTicks: 7, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 12,
  },
  {
    id: HEMP_STALK_SCUTCHING_RECIPE_ID, stationTags: ['hemp-stalk-scutching'],
    inputs: [{ definitionId: HEMP_BROKEN_BAST_ID, quantity: 1 }],
    outputs: [
      { definitionId: HEMP_SCUTCHED_BAST_ID, quantity: 1, hempFiberProfile: fiberProfile({
        fiberClass: 'long-bast', lengthP10Mm: 230, meanLengthMm: 460, lengthP90Mm: 700,
        residualHurdPercent: 2.2, finesPercent: 1.5, moisturePercent: 12,
      }) },
      { definitionId: HEMP_SCUTCH_TOW_ID, quantity: 1, hempFiberProfile: fiberProfile({
        fiberClass: 'tow', lengthP10Mm: 50, meanLengthMm: 125, lengthP90Mm: 240,
        residualHurdPercent: 2.4, finesPercent: 2.5, moisturePercent: 12,
      }) },
      { definitionId: HEMP_SCUTCHING_DUST_ID, quantity: 1 },
    ],
    durationTicks: 6, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 12,
  },
  {
    id: HEMP_STALK_HACKLING_RECIPE_ID, stationTags: ['hemp-stalk-hackling'],
    inputs: [{ definitionId: HEMP_SCUTCHED_BAST_ID, quantity: 1 }],
    outputs: [
      { definitionId: HEMP_HACKLED_LONG_BAST_FIBRE_ID, quantity: 1, hempFiberProfile: fiberProfile({
        fiberClass: 'long-bast', lengthP10Mm: 360, meanLengthMm: 580, lengthP90Mm: 760,
        residualHurdPercent: 0.7, finesPercent: 0.8, moisturePercent: 12,
      }) },
      { definitionId: HEMP_HACKLED_TOW_FIBRE_ID, quantity: 1, hempFiberProfile: fiberProfile({
        fiberClass: 'tow', lengthP10Mm: 30, meanLengthMm: 85, lengthP90Mm: 180,
        residualHurdPercent: 2.0, finesPercent: 3.2, moisturePercent: 12,
      }) },
      { definitionId: HEMP_HACKLING_FINES_ID, quantity: 1 },
    ],
    durationTicks: 7, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 12,
  },
];
const gradeA_YARN_PROFILE: PhysicalHempYarnProfile = {
  yarnClass: 'fine', sourceFiberGrade: 'A', sourceMeanLengthMm: 580, yarnCountTex: 30, twistTurnsPerMetre: 320,
};
const gradeB_YARN_PROFILE: PhysicalHempYarnProfile = {
  yarnClass: 'standard', sourceFiberGrade: 'B', sourceMeanLengthMm: 380, yarnCountTex: 50, twistTurnsPerMetre: 220,
};
const gradeA_CORDAGE_PROFILE: PhysicalHempCordageProfile = {
  yarnClass: 'fine', sourceFiberGrade: 'A', plyCount: 2, layTwistTurnsPerMetre: 90,
};
const gradeB_CORDAGE_PROFILE: PhysicalHempCordageProfile = {
  yarnClass: 'standard', sourceFiberGrade: 'B', plyCount: 2, layTwistTurnsPerMetre: 70,
};

const downstreamHempRecipes: readonly PhysicalRecipeDefinition[] = [
  {
    id: HEMP_FINE_SPINNING_RECIPE_ID, stationTags: ['hemp-yarn-spinning'],
    inputs: [{ definitionId: HEMP_HACKLED_LONG_BAST_FIBRE_ID, quantity: 1, hempFiberRequirement: {
      fiberClass: 'long-bast', allowedGrades: ['A'], minimumP10Mm: 300, minimumMeanLengthMm: 400,
      maximumMoisturePercent: 15, maximumResidualHurdPercent: 1.5, maximumFinesPercent: 1.5,
    } }],
    outputs: [
      { definitionId: HEMP_FINE_YARN_ID, quantity: 1, hempYarnProfile: gradeA_YARN_PROFILE },
      { definitionId: HEMP_SPINNING_WASTE_ID, quantity: 1 },
    ],
    durationTicks: 8, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 10,
  },
  {
    id: HEMP_STANDARD_SPINNING_RECIPE_ID, stationTags: ['hemp-yarn-spinning'],
    inputs: [{ definitionId: HEMP_HACKLED_LONG_BAST_FIBRE_ID, quantity: 1, hempFiberRequirement: {
      fiberClass: 'long-bast', allowedGrades: ['B'], minimumP10Mm: 150, minimumMeanLengthMm: 300,
      maximumMoisturePercent: 15, maximumResidualHurdPercent: 3, maximumFinesPercent: 2,
    } }],
    outputs: [
      { definitionId: HEMP_STANDARD_YARN_ID, quantity: 1, hempYarnProfile: gradeB_YARN_PROFILE },
      { definitionId: HEMP_SPINNING_WASTE_ID, quantity: 1 },
    ],
    durationTicks: 8, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 10,
  },
  {
    id: HEMP_FINE_CORDAGE_RECIPE_ID, stationTags: ['hemp-cordage-twisting'],
    inputs: [{ definitionId: HEMP_FINE_YARN_ID, quantity: 2 }],
    outputs: [
      { definitionId: HEMP_FINE_CORDAGE_ID, quantity: 1, hempCordageProfile: gradeA_CORDAGE_PROFILE },
      { definitionId: HEMP_CORDAGE_WASTE_ID, quantity: 1 },
    ],
    durationTicks: 7, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 10,
  },
  {
    id: HEMP_STANDARD_CORDAGE_RECIPE_ID, stationTags: ['hemp-cordage-twisting'],
    inputs: [{ definitionId: HEMP_STANDARD_YARN_ID, quantity: 2 }],
    outputs: [
      { definitionId: HEMP_STANDARD_CORDAGE_ID, quantity: 1, hempCordageProfile: gradeB_CORDAGE_PROFILE },
      { definitionId: HEMP_CORDAGE_WASTE_ID, quantity: 1 },
    ],
    durationTicks: 7, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 10,
  },
];

const cardedTowProfile = fiberProfile({
  fiberClass: 'tow', lengthP10Mm: 25, meanLengthMm: 72, lengthP90Mm: 145,
  residualHurdPercent: 1.6, finesPercent: 1.4, moisturePercent: 10,
});
const paperPulpProfile: PhysicalHempPulpProfile = {
  dryPlantMatterGrams: 10, addedWaterMillilitres: 150, contaminationPpm: 120,
  moisturePercent: 93.75, sourceTowGrade: 'C',
};
const utilityPaperSheetProfile: PhysicalHempPaperProfile = {
  sheetWidthMm: 210, sheetHeightMm: 297, basisWeightGsm: 48.1000481,
  dryPlantMatterGrams: 3, moisturePercent: 4, finish: 'utility',
};
const utilityPaperTrimmingsProfile: PhysicalHempPaperProfile = {
  sheetWidthMm: 70, sheetHeightMm: 297, basisWeightGsm: 48.1000481,
  dryPlantMatterGrams: 1, moisturePercent: 4, finish: 'utility',
};

const paperRecipes: readonly PhysicalRecipeDefinition[] = [
  {
    id: HEMP_SCUTCH_TOW_CARDING_RECIPE_ID, stationTags: ['hemp-tow-carding'],
    inputs: [{ definitionId: HEMP_SCUTCH_TOW_ID, quantity: 1, hempFiberRequirement: {
      fiberClass: 'tow', allowedGrades: ['C'], minimumMeanLengthMm: 25,
      maximumMoisturePercent: 15, maximumResidualHurdPercent: 3, maximumFinesPercent: 3.5,
    } }],
    outputs: [
      { definitionId: HEMP_CARDED_TOW_ID, quantity: 1, hempFiberProfile: cardedTowProfile },
      { definitionId: HEMP_CARDING_FINES_ID, quantity: 13 },
    ],
    durationTicks: 5, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 10,
  },
  {
    id: HEMP_HACKLED_TOW_CARDING_RECIPE_ID, stationTags: ['hemp-tow-carding'],
    inputs: [{ definitionId: HEMP_HACKLED_TOW_FIBRE_ID, quantity: 1, hempFiberRequirement: {
      fiberClass: 'tow', allowedGrades: ['C'], minimumMeanLengthMm: 25,
      maximumMoisturePercent: 15, maximumResidualHurdPercent: 3, maximumFinesPercent: 3.5,
    } }],
    outputs: [
      { definitionId: HEMP_CARDED_TOW_ID, quantity: 1, hempFiberProfile: cardedTowProfile },
      { definitionId: HEMP_CARDING_FINES_ID, quantity: 2 },
    ],
    durationTicks: 5, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 10,
  },
  {
    id: HEMP_PAPER_PULPING_RECIPE_ID, stationTags: ['hemp-paper-pulping'],
    inputs: [
      { definitionId: HEMP_CARDED_TOW_ID, quantity: 1, hempFiberRequirement: {
        fiberClass: 'tow', allowedGrades: ['C'], minimumMeanLengthMm: 25,
        maximumMoisturePercent: 12, maximumResidualHurdPercent: 2, maximumFinesPercent: 2,
      } },
      { definitionId: 'eau_compost_physique', quantity: 150 },
    ],
    outputs: [{ definitionId: HEMP_WET_PAPER_PULP_ID, quantity: 1, hempPulpProfile: paperPulpProfile }],
    durationTicks: 7, massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 93.75,
  },
  {
    id: HEMP_PAPER_FORMING_RECIPE_ID, stationTags: ['hemp-paper-forming'],
    inputs: [{ definitionId: HEMP_WET_PAPER_PULP_ID, quantity: 1, hempPulpRequirement: {
      minimumDryMatterGrams: 10, maximumContaminationPpm: 1000,
      minimumMoisturePercent: 90, maximumMoisturePercent: 96,
    } }],
    outputs: [
      { definitionId: HEMP_PAPER_SHEET_ID, quantity: 3, hempPaperProfile: utilityPaperSheetProfile },
      { definitionId: HEMP_PAPER_TRIMMINGS_ID, quantity: 1, hempPaperProfile: utilityPaperTrimmingsProfile },
    ],
    durationTicks: 9,
    massBalance: { mode: 'documented-loss', declaredMassKg: 0.1495833333333333, reason: 'paper-press-drainage-and-drying-water-loss' },
    outputQualityMode: 'weighted-average', outputMoisturePercent: 4,
  },
];

const recipes: readonly PhysicalRecipeDefinition[] = [...seedRecipes, ...legacyStalkRecipes, ...stalkRecipes, ...downstreamHempRecipes, ...paperRecipes];

interface StationBufferCapacity { massKg: number; volumeLitres: number; slots: number; }
interface StationSpec {
  id: string;
  inputId: string;
  outputId: string;
  tags: readonly string[];
  recipeId: string;
  recipeIds?: readonly string[];
  priority: number;
  sourceContainerIdsByDefinitionId?: Readonly<Record<string, readonly string[]>>;
  sourceReserve?: Readonly<Record<string, number>>;
  inputCapacity?: StationBufferCapacity;
  outputCapacity?: StationBufferCapacity;
  replaceRecipe?: boolean;
}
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
  { id: HEMP_STALK_DECORTICATOR_ID, inputId: HEMP_STALK_DECORTICATOR_INPUT_ID, outputId: HEMP_STALK_DECORTICATOR_OUTPUT_ID,
    tags: ['hemp-stalk-decortication', 'hemp-stalk-breaking'], recipeId: HEMP_STALK_BREAKING_RECIPE_ID, priority: 73, replaceRecipe: true,
    inputCapacity: { massKg: 3, volumeLitres: 12, slots: 6 }, outputCapacity: { massKg: 2, volumeLitres: 12, slots: 6 } },
  { id: HEMP_STALK_SCUTCHER_ID, inputId: HEMP_STALK_SCUTCHER_INPUT_ID, outputId: HEMP_STALK_SCUTCHER_OUTPUT_ID,
    tags: ['hemp-stalk-scutching'], recipeId: HEMP_STALK_SCUTCHING_RECIPE_ID, priority: 71,
    inputCapacity: { massKg: 1.2, volumeLitres: 7, slots: 4 }, outputCapacity: { massKg: 0.8, volumeLitres: 7, slots: 6 } },
  { id: HEMP_STALK_HACKLER_ID, inputId: HEMP_STALK_HACKLER_INPUT_ID, outputId: HEMP_STALK_HACKLER_OUTPUT_ID,
    tags: ['hemp-stalk-hackling'], recipeId: HEMP_STALK_HACKLING_RECIPE_ID, priority: 69,
    inputCapacity: { massKg: 0.8, volumeLitres: 7, slots: 4 }, outputCapacity: { massKg: 0.6, volumeLitres: 7, slots: 6 } },
  { id: HEMP_YARN_SPINNER_ID, inputId: HEMP_YARN_SPINNER_INPUT_ID, outputId: HEMP_YARN_SPINNER_OUTPUT_ID,
    tags: ['hemp-yarn-spinning'], recipeId: HEMP_FINE_SPINNING_RECIPE_ID,
    recipeIds: [HEMP_FINE_SPINNING_RECIPE_ID, HEMP_STANDARD_SPINNING_RECIPE_ID], priority: 66,
    inputCapacity: { massKg: 1.2, volumeLitres: 8, slots: 6 }, outputCapacity: { massKg: 1.2, volumeLitres: 8, slots: 8 } },
  { id: HEMP_CORDAGE_TWISTER_ID, inputId: HEMP_CORDAGE_TWISTER_INPUT_ID, outputId: HEMP_CORDAGE_TWISTER_OUTPUT_ID,
    tags: ['hemp-cordage-twisting'], recipeId: HEMP_FINE_CORDAGE_RECIPE_ID,
    recipeIds: [HEMP_FINE_CORDAGE_RECIPE_ID, HEMP_STANDARD_CORDAGE_RECIPE_ID], priority: 63,
    inputCapacity: { massKg: 1.2, volumeLitres: 8, slots: 6 }, outputCapacity: { massKg: 1.2, volumeLitres: 8, slots: 8 } },
  { id: HEMP_TOW_CARDER_ID, inputId: HEMP_TOW_CARDER_INPUT_ID, outputId: HEMP_TOW_CARDER_OUTPUT_ID,
    tags: ['hemp-tow-carding'], recipeId: HEMP_SCUTCH_TOW_CARDING_RECIPE_ID,
    recipeIds: [HEMP_SCUTCH_TOW_CARDING_RECIPE_ID, HEMP_HACKLED_TOW_CARDING_RECIPE_ID], priority: 61,
    inputCapacity: { massKg: 0.6, volumeLitres: 4, slots: 4 }, outputCapacity: { massKg: 1.2, volumeLitres: 6, slots: 16 } },
  { id: HEMP_PAPER_PULP_VAT_ID, inputId: HEMP_PAPER_PULP_VAT_INPUT_ID, outputId: HEMP_PAPER_PULP_VAT_OUTPUT_ID,
    tags: ['hemp-paper-pulping'], recipeId: HEMP_PAPER_PULPING_RECIPE_ID, priority: 58,
    sourceContainerIdsByDefinitionId: { eau_compost_physique: [HEMP_PAPER_WATER_RESERVOIR_ID] },
    inputCapacity: { massKg: 0.6, volumeLitres: 0.8, slots: 4 }, outputCapacity: { massKg: 0.8, volumeLitres: 1.0, slots: 4 } },
  { id: HEMP_PAPER_FORMER_ID, inputId: HEMP_PAPER_FORMER_INPUT_ID, outputId: HEMP_PAPER_FORMER_OUTPUT_ID,
    tags: ['hemp-paper-forming'], recipeId: HEMP_PAPER_FORMING_RECIPE_ID, priority: 55,
    inputCapacity: { massKg: 0.8, volumeLitres: 1.0, slots: 3 }, outputCapacity: { massKg: 0.5, volumeLitres: 0.5, slots: 20 } },
];

function makeBuffer(
  id: string,
  kind: ContainerEntity['kind'],
  position: WorldVector3,
  interactionPosition: WorldVector3,
  capacity: StationBufferCapacity = { massKg: 24, volumeLitres: 30, slots: 16 },
): ContainerEntity {
  return { id, kind, itemIds: [], capacityMassKg: capacity.massKg, capacityVolumeLitres: capacity.volumeLitres,
    maxSlots: capacity.slots, access: { policy: 'open' }, position: { ...position }, interactionPosition: { ...interactionPosition }, version: 0 };
}

/** Additive/idempotent migration. It adds empty machine infrastructure only; it never creates harvest or product stock. */
export function ensurePhysicalHempIndustryInfrastructure(source: PhysicalWorldState): PhysicalWorldState {
  const ready = specs.every(spec => {
    const station = source.workstations?.[spec.id];
    return !!station && spec.tags.every(tag => station.tags.includes(tag))
      && (!spec.replaceRecipe || station.autoSupply?.recipeId === spec.recipeId)
      && (!spec.recipeIds || spec.recipeIds.every(recipeId => station.autoSupply?.recipeIds?.includes(recipeId)))
      && (!spec.sourceContainerIdsByDefinitionId || JSON.stringify(station.autoSupply?.sourceContainerIdsByDefinitionId) === JSON.stringify(spec.sourceContainerIdsByDefinitionId))
      && !!source.containers[spec.inputId] && !!source.containers[spec.outputId];
  })
    && productDefinitions.every(definition => !!source.definitions[definition.id])
    && recipes.every(recipe => !!source.recipes?.[recipe.id])
    && !!source.containers[HEMP_PAPER_WATER_RESERVOIR_ID]
    && source.containers[HEMP_PAPER_WATER_RESERVOIR_ID].kind === 'generic'
    && source.containers[HEMP_PAPER_WATER_RESERVOIR_ID].allowedTags?.includes('paper-pulp-water')
    && !!source.actors[HEMP_LOGISTICS_DISPATCHER_ID];
  if (ready) return source;

  const definitions: Record<string, ItemDefinition> = { ...source.definitions };
  for (const definition of productDefinitions) definitions[definition.id] ??= definition;
  const containers: Record<string, ContainerEntity> = { ...source.containers };
  const workstations: Record<string, PhysicalWorkstation> = { ...(source.workstations ?? {}) };
  const reservoir = source.containers[HEMP_PAPER_WATER_RESERVOIR_ID];
  if (!reservoir) {
    containers[HEMP_PAPER_WATER_RESERVOIR_ID] = {
      id: HEMP_PAPER_WATER_RESERVOIR_ID, kind: 'generic', itemIds: [], capacityMassKg: 12, capacityVolumeLitres: 12,
      maxSlots: 12, access: { policy: 'open' }, allowedTags: ['paper-pulp-water'],
      position: { x: HEMP_PAPER_WATER_RESERVOIR_LAYOUT.position[0], y: -0.08, z: HEMP_PAPER_WATER_RESERVOIR_LAYOUT.position[1] },
      interactionPosition: { x: HEMP_PAPER_WATER_RESERVOIR_LAYOUT.interactionPosition[0], y: -0.08, z: HEMP_PAPER_WATER_RESERVOIR_LAYOUT.interactionPosition[1] }, version: 0,
    };
  } else if (!reservoir.allowedTags?.includes('paper-pulp-water')) {
    containers[HEMP_PAPER_WATER_RESERVOIR_ID] = { ...reservoir, allowedTags: [...new Set([...(reservoir.allowedTags ?? []), 'paper-pulp-water'])], version: reservoir.version + 1 };
  }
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
    containers[spec.inputId] ??= makeBuffer(spec.inputId, 'workbench-input', inputPosition, inputInteraction, spec.inputCapacity);
    containers[spec.outputId] ??= makeBuffer(spec.outputId, 'workbench-output', outputPosition, outputInteraction, spec.outputCapacity);
    const current = workstations[spec.id];
    const existingPolicy = current?.autoSupply;
    const nextPolicy = existingPolicy
      ? { ...existingPolicy, ...(spec.replaceRecipe ? { recipeId: spec.recipeId } : {}), ...(spec.recipeIds ? { recipeIds: [...spec.recipeIds] } : {}), ...(spec.sourceContainerIdsByDefinitionId ? { sourceContainerIdsByDefinitionId: spec.sourceContainerIdsByDefinitionId } : {}) }
      : {
        enabled: true, recipeId: spec.recipeId, ...(spec.recipeIds ? { recipeIds: [...spec.recipeIds] } : {}), targetBatches: 1, priority: spec.priority,
        ...(spec.sourceContainerIdsByDefinitionId ? { sourceContainerIdsByDefinitionId: spec.sourceContainerIdsByDefinitionId } : {}),
        dispatcherActorId: HEMP_LOGISTICS_DISPATCHER_ID,
        sourceContainerKinds: spec.id === HEMP_SEED_KITCHEN_ID
          ? ['chest', 'shelf', 'generic', 'cargo', 'market'] as const
          : ['chest', 'shelf', 'generic', 'cargo', 'workbench-output'] as const,
        ...(spec.sourceReserve ? { sourceReserveByDefinitionId: spec.sourceReserve } : {}),
        autoStart: true,
      };
    workstations[spec.id] = {
      id: spec.id, tags: [...new Set([...(current?.tags ?? []), ...spec.tags])], position: { ...position }, inputContainerId: spec.inputId, outputContainerId: spec.outputId,
      access: current?.access ?? { policy: 'open' }, active: current?.active ?? true, condition: current?.condition ?? 100, version: current?.version ?? 0,
      ...(current?.lastSupplyRequestedTick !== undefined ? { lastSupplyRequestedTick: current.lastSupplyRequestedTick } : {}),
      autoSupply: nextPolicy,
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
export const PHYSICAL_HEMP_SPINNING_RECIPE_IDS = downstreamHempRecipes.filter(recipe => recipe.stationTags.includes('hemp-yarn-spinning')).map(recipe => recipe.id);
export const PHYSICAL_HEMP_CORDAGE_RECIPE_IDS = downstreamHempRecipes.filter(recipe => recipe.stationTags.includes('hemp-cordage-twisting')).map(recipe => recipe.id);
export const PHYSICAL_HEMP_PAPER_RECIPE_IDS = paperRecipes.map(recipe => recipe.id);
/** Retained for saves that already contain an in-flight preview.28 decortication work order. */
export const PHYSICAL_HEMP_LEGACY_STALK_RECIPE_IDS = legacyStalkRecipes.map(recipe => recipe.id);
