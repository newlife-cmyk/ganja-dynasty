import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-hemp-construction-'));
try {
  const glob = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' });
  if (glob.status !== 0) throw new Error(`could not enumerate simulation modules: ${glob.stderr}`);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir,
    ...glob.stdout.trim().split('\n').filter(Boolean)], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`hemp construction TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
  const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
  const construction = require(join(buildDir, 'simulation/physicalHempConstruction.js'));
  const industry = require(join(buildDir, 'simulation/physicalHempIndustry.js'));
  const commerce = require(join(buildDir, 'simulation/physicalHempCommerce.js'));
  const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
  const nav = require(join(buildDir, 'simulation/localPedestrianNavigation.js'));
  const industryLayout = require(join(buildDir, 'simulation/physicalHempIndustryLayout.js'));
  const constructionLayout = require(join(buildDir, 'simulation/physicalHempConstructionLayout.js'));
  const world = factory.createBasseRivePhysicalWorld().state;
  const check = (condition, message) => assert.ok(condition, message);
  let assertions = 0;
  const verify = (condition, message) => { check(condition, message); assertions += 1; };

  const stations = [construction.HEMP_LIME_HURD_CLEANER_ID, construction.HEMP_LIME_MIXER_ID,
    construction.HEMP_LIME_PRESS_ID, construction.HEMP_LIME_CURING_ID];
  verify(stations.every(id => world.workstations[id]?.active && world.containers[world.workstations[id].inputContainerId]
    && world.containers[world.workstations[id].outputContainerId]), 'cleaner, mixer, press and curing yard have active persistent input/output buffers');
  verify(world.workstations[construction.HEMP_LIME_MIXER_ID].autoSupply.sourceContainerIdsByDefinitionId['eau_compost_physique'][0] === construction.HEMP_LIME_WATER_RESERVOIR_ID
    && world.workstations[construction.HEMP_LIME_MIXER_ID].autoSupply.sourceContainerIdsByDefinitionId[construction.HEMP_LIME_BINDER_ID][0] === construction.HEMP_LIME_BINDER_PALLET_ID,
    'lime mixer water and binder supply are restricted to their dedicated physical source containers');
  verify(world.workstations[industry.HEMP_PAPER_PULP_VAT_ID].autoSupply.sourceContainerIdsByDefinitionId['eau_compost_physique'][0] === industry.HEMP_PAPER_WATER_RESERVOIR_ID,
    'paper pulp water cannot be siphoned from the lime reservoir');
  verify(stations.every(id => world.containers[world.workstations[id].inputContainerId].itemIds.length === 0
    && world.containers[world.workstations[id].outputContainerId].itemIds.length === 0), 'all construction workstations start empty');
  verify([construction.HEMP_LIME_WATER_RESERVOIR_ID, construction.HEMP_LIME_BINDER_PALLET_ID, construction.HEMP_LIME_SITE_STAGING_ID]
    .every(id => world.containers[id]?.itemIds.length === 0), 'water reservoir, binder pallet and site staging start empty');
  verify(world.definitions[construction.HEMP_LIME_BINDER_ID] && world.items && !Object.values(world.items).some(item => item.definitionId === construction.HEMP_LIME_BINDER_ID),
    'hydraulic lime is defined as an importable physical item but no binder stock is fabricated');

  const cleanRecipe = world.recipes[construction.HEMP_LIME_HURD_CLEANING_RECIPE_ID];
  const mixRecipe = world.recipes[construction.HEMP_LIME_MIXING_RECIPE_ID];
  const pressRecipe = world.recipes[construction.HEMP_LIME_BLOCK_PRESS_RECIPE_ID];
  const cureRecipe = world.recipes[construction.HEMP_LIME_BLOCK_CURING_RECIPE_ID];
  verify([cleanRecipe, mixRecipe, pressRecipe, cureRecipe].every(Boolean), 'four independent cleaning, mixing, pressing and curing recipes are registered');
  verify(cleanRecipe.massBalance.mode === 'conserved' && mixRecipe.massBalance.mode === 'conserved'
    && pressRecipe.massBalance.mode === 'conserved', 'cleaning, mixing and pressing declare conserved mass balances');
  verify(cureRecipe.massBalance.mode === 'documented-loss' && Math.abs(cureRecipe.massBalance.declaredMassKg - .3968) < 1e-9
    && cureRecipe.massBalance.reason.includes('drying'), 'curing explicitly accounts for 793.6 g of water loss');

  const rawRequirement = cleanRecipe.inputs[0];
  const raw = { hempHurdProfile: { stage: 'raw', dryMatterGrams: 198, moisturePercent: 12, finesPercent: 9, contaminationPpm: 16_000, meanParticleLengthMm: 24 } };
  const dirtyRaw = { hempHurdProfile: { ...raw.hempHurdProfile, contaminationPpm: 60_000, finesPercent: 25 } };
  verify(core.matchesPhysicalRecipeInput(raw, rawRequirement), 'cleaner accepts a within-spec raw hurd lot');
  verify(!core.matchesPhysicalRecipeInput(dirtyRaw, rawRequirement), 'cleaner rejects contaminated/fines-heavy hurd');
  const mixHurdRequirement = mixRecipe.inputs.find(input => input.definitionId === construction.HEMP_LIME_CLEAN_HURD_ID);
  const clean = { hempHurdProfile: { stage: 'clean', dryMatterGrams: 171.6, moisturePercent: 12, finesPercent: .8, contaminationPpm: 450, meanParticleLengthMm: 18 } };
  verify(core.matchesPhysicalRecipeInput(clean, mixHurdRequirement), 'mixer accepts prepared clean hurd');
  verify(!core.matchesPhysicalRecipeInput(raw, mixHurdRequirement), 'mixer rejects uncleaned raw hurd');
  const binderRequirement = mixRecipe.inputs.find(input => input.definitionId === construction.HEMP_LIME_BINDER_ID);
  const binderA = { hempLimeBinderProfile: { binderType: 'hydraulic-lime', grade: 'A', dryBinderGrams: 600, moisturePercent: 0 } };
  const binderB = { hempLimeBinderProfile: { ...binderA.hempLimeBinderProfile, grade: 'B' } };
  verify(core.matchesPhysicalRecipeInput(binderA, binderRequirement), 'mixer accepts dry grade-A hydraulic lime');
  verify(!core.matchesPhysicalRecipeInput(binderB, binderRequirement), 'mixer rejects unapproved binder grade B');
  verify(mixRecipe.inputs.some(input => input.definitionId === 'eau_compost_physique' && input.quantity === 500),
    'mixer requires 500 ml of a real water ItemEntity');

  const mixProfile = mixRecipe.outputs[0].hempLimeProductProfile;
  const pressedProfile = pressRecipe.outputs[0].hempLimeProductProfile;
  const curedProfile = cureRecipe.outputs[0].hempLimeProductProfile;
  verify(core.isValidPhysicalHempLimeProductProfile(mixProfile) && mixProfile.stage === 'mixed'
    && Math.abs(core.physicalHempLimeProfileMassKg(mixProfile) - 1.49) < 1e-9, 'wet mix profile records 1.49 kg including retained hurd moisture and process water');
  verify(core.isValidPhysicalHempLimeProductProfile(pressedProfile) && pressedProfile.stage === 'pressed-wet'
    && pressedProfile.widthMm === 200 && pressedProfile.heightMm === 150 && pressedProfile.depthMm === 100, 'press creates dimensioned wet 200×150×100 mm blocks');
  verify(core.isValidPhysicalHempLimeProductProfile(curedProfile) && curedProfile.stage === 'cured'
    && curedProfile.curingTicksCompleted === curedProfile.curingTicksRequired && Math.abs(core.physicalHempLimeProfileMassKg(curedProfile) - 1.0932) < 1e-9,
    'cured block is construction-ready only after 28 logical ticks and retains 150 ml water');
  verify(Math.abs(1.49 - core.physicalHempLimeProfileMassKg(curedProfile) - .3968) < 1e-9,
    'drying loss plus cured block mass equals wet block mass');

  const market = world.commerce.markets[commerce.BASSE_RIVE_HEMP_MARKET_ID];
  verify(market.buyPricesMinorUnits[construction.HEMP_LIME_BINDER_ID] > 0
    && market.sellPricesMinorUnits[construction.HEMP_LIME_BINDER_ID] > 0
    && market.buyPricesMinorUnits[construction.HEMP_LIME_CURED_BLOCK_ID] > 0
    && market.sellPricesMinorUnits[construction.HEMP_LIME_CURED_BLOCK_ID] > 0,
    'binder and cured hemp-lime blocks have integer buy/sell market quotes');
  const cleanerLayout = constructionLayout.HEMP_LIME_CONSTRUCTION_LAYOUT.stations.find(entry => entry.id === construction.HEMP_LIME_HURD_CLEANER_ID);
  const paperFormerLayout = industryLayout.getHempSeedStationLayout('basse-rive-hemp-paper-former');
  verify(!!cleanerLayout && !!paperFormerLayout && !!nav.findPedestrianPath(paperFormerLayout.output.interactionPosition, cleanerLayout.input.interactionPosition),
    'local A* route connects the existing Basse-Rive hemp/paper line to the new hurd-cleaner input');
  verify(construction.HEMP_LIME_CONSTRUCTION_HAUL_DESTINATION_IDS.has(construction.HEMP_LIME_WATER_RESERVOIR_ID)
    && construction.HEMP_LIME_CONSTRUCTION_HAUL_DESTINATION_IDS.has(construction.HEMP_LIME_BINDER_PALLET_ID)
    && construction.HEMP_LIME_CONSTRUCTION_HAUL_DESTINATION_IDS.has(construction.HEMP_LIME_SITE_STAGING_ID),
    'dispatcher can deliver water, binder and cured blocks to their physical destinations');
  const context = spatial.createBasseRivePhysicalCommandContext();
  verify(context.canTransferOwnedItem({ id: 'resident:lime-worker', position: { x: 0, y: 0, z: 0 }, interactionRangeMetres: 2 },
    { id: 'community-water', ownerId: 'community:basse-rive-hemp-lime-yard' }, world.containers[construction.HEMP_LIME_WATER_RESERVOIR_ID]),
    'resident logistics may collect community-owned water from the lime reservoir');
  verify(core.validatePhysicalWorldInvariants(world).length === 0, 'new world and all empty construction infrastructure satisfy physical invariants');
  const roundTrip = JSON.parse(JSON.stringify(world));
  verify(core.validatePhysicalWorldInvariants(roundTrip).length === 0
    && roundTrip.workstations[construction.HEMP_LIME_CURING_ID].autoSupply.recipeId === construction.HEMP_LIME_BLOCK_CURING_RECIPE_ID,
    'save/load round-trip preserves curing workstation and all physical construction contracts');
  verify(construction.ensurePhysicalHempConstructionInfrastructure(world) === world, 'construction infrastructure migration is idempotent');

  console.log(JSON.stringify({ assertions, stations, recipes: [cleanRecipe.id, mixRecipe.id, pressRecipe.id, cureRecipe.id],
    waterInitiallyEmpty: world.containers[construction.HEMP_LIME_WATER_RESERVOIR_ID].itemIds.length === 0,
    binderInitiallyEmpty: world.containers[construction.HEMP_LIME_BINDER_PALLET_ID].itemIds.length === 0 }));
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
