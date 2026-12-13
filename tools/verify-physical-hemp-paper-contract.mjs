import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-hemp-paper-contract-'));
try {
  const glob = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' });
  if (glob.status !== 0) throw new Error(`could not enumerate simulation modules: ${glob.stderr}`);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir,
    ...glob.stdout.trim().split('\n').filter(Boolean)], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`paper contract TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
  const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
  const hemp = require(join(buildDir, 'simulation/physicalHempIndustry.js'));
  const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
  const world = factory.createBasseRivePhysicalWorld().state;
  const context = spatial.createBasseRivePhysicalCommandContext();
  let assertions = 0;
  const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const reservoir = world.containers[hemp.HEMP_PAPER_WATER_RESERVOIR_ID];
  check(!!reservoir && reservoir.kind === 'generic' && reservoir.itemIds.length === 0
    && reservoir.allowedTags?.includes('paper-pulp-water'), 'paper mill water reservoir is installed, tag-restricted and starts empty');
  check(world.definitions[hemp.HEMP_PAPER_SHEET_ID]?.tags.includes('paper-sheet')
    && world.definitions[hemp.HEMP_PAPER_TRIMMINGS_ID]?.tags.includes('paper-trimmings'), 'paper products have dedicated physical item definitions');
  const stationIds = [hemp.HEMP_TOW_CARDER_ID, hemp.HEMP_PAPER_PULP_VAT_ID, hemp.HEMP_PAPER_FORMER_ID];
  check(stationIds.every(id => world.workstations[id]?.active && world.containers[world.workstations[id].inputContainerId]
    && world.containers[world.workstations[id].outputContainerId]), 'carder, pulp vat and paper former have persistent active input/output buffers');
  check(stationIds.every(id => world.containers[world.workstations[id].outputContainerId].itemIds.length === 0), 'all paper-line workstation buffers start without fabricated stock');

  const recipeIds = [hemp.HEMP_SCUTCH_TOW_CARDING_RECIPE_ID, hemp.HEMP_HACKLED_TOW_CARDING_RECIPE_ID,
    hemp.HEMP_PAPER_PULPING_RECIPE_ID, hemp.HEMP_PAPER_FORMING_RECIPE_ID];
  check(hemp.PHYSICAL_HEMP_PAPER_RECIPE_IDS.length === 4 && recipeIds.every(id => world.recipes[id]), 'four dedicated tow-carding and paper recipes are registered');
  const pulpRecipe = world.recipes[hemp.HEMP_PAPER_PULPING_RECIPE_ID];
  const towInput = pulpRecipe.inputs.find(input => input.definitionId === hemp.HEMP_CARDED_TOW_ID);
  const waterInput = pulpRecipe.inputs.find(input => input.definitionId === 'eau_compost_physique');
  check(!!towInput?.hempFiberRequirement && towInput.hempFiberRequirement.fiberClass === 'tow'
    && towInput.hempFiberRequirement.allowedGrades?.length === 1 && towInput.hempFiberRequirement.allowedGrades[0] === 'C',
    'paper pulp only accepts carded short tow grade C, not long textile bast');
  check(waterInput?.quantity === 150, 'each pulp batch explicitly consumes 150 ml from the physical water item');
  const formingRecipe = world.recipes[hemp.HEMP_PAPER_FORMING_RECIPE_ID];
  check(!!formingRecipe.inputs[0]?.hempPulpRequirement && formingRecipe.outputs.some(output => output.definitionId === hemp.HEMP_PAPER_SHEET_ID)
    && formingRecipe.outputs.some(output => output.definitionId === hemp.HEMP_PAPER_TRIMMINGS_ID), 'forming filters wet-pulp measurements and preserves sheet trimmings as a separate coproduct');

  const shortTowProfile = { fiberClass: 'tow', grade: 'C', lengthP10Mm: 25, meanLengthMm: 72, lengthP90Mm: 145,
    residualHurdPercent: 1.6, finesPercent: 1.4, moisturePercent: 10 };
  const gradeAProfile = { fiberClass: 'long-bast', grade: 'A', lengthP10Mm: 360, meanLengthMm: 580, lengthP90Mm: 760,
    residualHurdPercent: .7, finesPercent: .8, moisturePercent: 12 };
  check(core.matchesPhysicalRecipeInput({ hempFiberProfile: shortTowProfile }, towInput), 'valid grade-C carded tow matches the pulp recipe');
  check(!core.matchesPhysicalRecipeInput({ hempFiberProfile: gradeAProfile }, towInput), 'grade-A long bast cannot bypass the short-tow recipe gate');
  const pulpRequirement = formingRecipe.inputs[0];
  const validPulp = { dryPlantMatterGrams: 10, addedWaterMillilitres: 150, contaminationPpm: 120,
    moisturePercent: 93.75, sourceTowGrade: 'C' };
  const dirtyPulp = { ...validPulp, contaminationPpm: 2200 };
  check(core.isValidPhysicalHempPulpProfile(validPulp)
    && core.matchesPhysicalRecipeInput({ hempPulpProfile: validPulp }, pulpRequirement), 'correctly hydrated low-contamination pulp matches the forming recipe');
  check(!core.matchesPhysicalRecipeInput({ hempPulpProfile: dirtyPulp }, pulpRequirement), 'contaminated pulp is rejected before paper forming');
  const sheetProfile = world.recipes[hemp.HEMP_PAPER_FORMING_RECIPE_ID].outputs.find(output => output.definitionId === hemp.HEMP_PAPER_SHEET_ID).hempPaperProfile;
  check(core.isValidPhysicalHempPaperProfile(sheetProfile) && sheetProfile.sheetWidthMm === 210 && sheetProfile.sheetHeightMm === 297
    && Math.abs(sheetProfile.basisWeightGsm - 48.1000481) < 1e-5, 'individual paper stock carries a validated A4 and basis-weight profile');
  check(formingRecipe.massBalance?.mode === 'documented-loss'
    && formingRecipe.massBalance.reason === 'paper-press-drainage-and-drying-water-loss', 'pressing and drying disclose water drainage as a documented mass loss');

  const communityWater = { id: 'paper-water-test', definitionId: 'eau_compost_physique', quantity: 150,
    location: { kind: 'container', containerId: reservoir.id }, ownerId: 'community:basse-rive-paper-mill', version: 0 };
  const resident = { id: 'resident:paper-worker', position: { x: 0, y: 0, z: 0 }, interactionRangeMetres: 2 };
  const cargo = { id: 'paper-worker-cargo', kind: 'backpack', itemIds: [communityWater.id], access: { policy: 'owner', ownerId: resident.id } };
  const automation = { id: `automation:${hemp.HEMP_PAPER_PULP_VAT_ID}`, position: { x: 0, y: 0, z: 0 }, interactionRangeMetres: 2 };
  const pulpInput = world.containers[hemp.HEMP_PAPER_PULP_VAT_INPUT_ID];
  check(context.canTransferOwnedItem(resident, communityWater, reservoir), 'resident logistics may pick up community-owned water from the dedicated reservoir');
  check(context.canTransferOwnedItem(resident, communityWater, cargo), 'resident may deliver its own carried community water after pickup');
  check(!context.canTransferOwnedItem({ ...resident, id: 'resident:other-worker' }, communityWater, cargo), 'another worker cannot transfer water from a worker-owned cargo container');
  check(context.canTransferOwnedItem(automation, communityWater, pulpInput), 'paper vat automation may consume community water only from its own input buffer');
  check(core.validatePhysicalWorldInvariants(world).length === 0, 'fresh paper infrastructure preserves all world invariants');

  console.log(JSON.stringify({ assertions, paperRecipes: recipeIds, stations: stationIds, reservoirInitiallyEmpty: reservoir.itemIds.length === 0 }));
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
