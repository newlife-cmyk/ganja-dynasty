import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const simulationRoot = fileURLToPath(new URL('../src/simulation/', import.meta.url));
const buildDirectory = await mkdtemp(join(tmpdir(), 'ganja-lime-field-fuel-'));
let assertions = 0;
const verify = (condition, message) => { assert.ok(condition, message); assertions += 1; };
const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };

try {
  const sources = [
    'physicalWorldCore.ts', 'physicalWorldCommands.ts', 'physicalWorldFactory.ts', 'physicalWorldSpatial.ts',
    'physicalAgriculture.ts', 'physicalHempIndustry.ts', 'physicalHouseholdGoodsPricing.ts',
    'physicalHouseholdGoods.ts', 'physicalHouseholdFood.ts', 'physicalOrganicCompost.ts',
    'physicalLimeIndustry.ts', 'physicalHempConstruction.ts', 'localPedestrianNavigation.ts',
    'physicalHaulingScheduler.ts', 'physicalWorkstationSupply.ts', 'physicalWorldHauling.ts',
    'physicalWorldAutomation.ts', 'physicalHempConstructionLayout.ts', 'physicalHempIndustryLayout.ts',
    'physicalLimeIndustryLayout.ts',
  ].map(name => join(simulationRoot, name));
  const compilation = spawnSync('tsc', [
    '--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node',
    '--skipLibCheck', '--outDir', buildDirectory, ...sources,
  ], { encoding: 'utf8' });
  assert.equal(compilation.status, 0, `${compilation.stdout}\n${compilation.stderr}`);
  await writeFile(join(buildDirectory, 'package.json'), '{"type":"commonjs"}');

  const require = createRequire(import.meta.url);
  const output = join(buildDirectory, 'simulation/');
  const factory = require(join(output, 'physicalWorldFactory.js'));
  const core = require(join(output, 'physicalWorldCore.js'));
  const spatial = require(join(output, 'physicalWorldSpatial.js'));
  const agriculture = require(join(output, 'physicalAgriculture.js'));
  const hemp = require(join(output, 'physicalHempIndustry.js'));
  const food = require(join(output, 'physicalHouseholdFood.js'));
  const goods = require(join(output, 'physicalHouseholdGoods.js'));
  const lime = require(join(output, 'physicalLimeIndustry.js'));
  const construction = require(join(output, 'physicalHempConstruction.js'));
  const automation = require(join(output, 'physicalWorldAutomation.js'));
  const supply = require(join(output, 'physicalWorkstationSupply.js'));

  let world = factory.createBasseRivePhysicalWorld().state;
  const context = spatial.createBasseRivePhysicalCommandContext();
  const budId = factory.BUD_ACTOR_ID;
  const budBackpackId = factory.BUD_BACKPACK_ID;
  const workerIds = ['field-hauler-a', 'field-hauler-b', 'field-hauler-c'];
  world = food.ensurePhysicalHouseholdFoodInfrastructure(world, workerIds.map(id => ({
    id, village: 'basse_rive', home: 'Maison du Moulin',
  })));
  world = goods.ensurePhysicalHouseholdGoodsInfrastructure(world);

  // This integration test isolates the crop-to-fuel route. The quarry is an
  // exhausted, internally consistent deposit; limestone production is tested
  // independently in verify-physical-lime-industry.mjs.
  const quarry = world.limeIndustry.quarry;
  world = {
    ...world,
    limeIndustry: { ...world.limeIndustry, quarry: {
      ...quarry, remainingReserveGrams: 0, extractedMassGrams: quarry.initialReserveGrams,
    } },
  };
  const enabledStations = new Set([
    hemp.HEMP_STALK_RETTING_ID,
    hemp.HEMP_STALK_DRYER_ID,
    hemp.HEMP_STALK_DECORTICATOR_ID,
    hemp.HEMP_STALK_SCUTCHER_ID,
    construction.HEMP_LIME_HURD_CLEANER_ID,
    lime.PHYSICAL_LIME_KILN_ID,
  ]);
  world = {
    ...world,
    workstations: Object.fromEntries(Object.entries(world.workstations).map(([id, workstation]) => [id, {
      ...workstation,
      ...(workstation.autoSupply ? { autoSupply: { ...workstation.autoSupply, enabled: enabledStations.has(id) } } : {}),
    }])),
  };
  verify(factory.isValidPhysicalWorldState(world), 'test world remains valid after selecting the isolated fuel route');
  verify(core.validatePhysicalWorldInvariants(world).length === 0, 'test world starts with valid item, container and reservation invariants');

  const tickFailures = [];
  const tick = () => {
    const result = automation.advancePhysicalWorldWithAutomation(world, context, {
      // Reserve this resident for the independent water-worker feature. Three
      // other residents remain available to the field and workstation hauls.
      unavailableResidentIds: ['field-hauler-c', 'lime-water-worker'],
    });
    world = result.state;
    tickFailures.push(...result.failures);
    return result;
  };

  const seed = world.items[agriculture.HEMP_SEED_WORLD_ITEM_ID];
  verify(!!seed && seed.location.kind === 'world', 'new-world fibre seed sack is a real world item');
  world = {
    ...world,
    actors: { ...world.actors, [budId]: { ...world.actors[budId], position: { ...seed.interactionPosition } } },
  };
  const collected = core.executeTransferItem(world, {
    type: 'transfer-item', commandId: 'lime-field-fuel:collect-seeds', actorId: budId,
    itemId: seed.id, quantity: seed.quantity, destinationContainerId: budBackpackId,
    expectedWorldVersion: world.worldVersion,
  }, context);
  verify(collected.ok, 'BUD collects the original seed item into the physical backpack');
  if (!collected.ok) throw new Error(collected.error.message);
  world = collected.state;

  const cropIds = [];
  const harvestItemIds = [];
  for (let cropIndex = 0; cropIndex < 3; cropIndex += 1) {
    const plot = world.agriculture.plots[agriculture.HEMP_PLOT_ID];
    world = {
      ...world,
      actors: { ...world.actors, [budId]: { ...world.actors[budId], position: { ...plot.interactionPosition } } },
    };
    const seedItemId = world.containers[budBackpackId].itemIds.find(id =>
      world.items[id]?.definitionId === agriculture.HEMP_SEED_DEFINITION_ID);
    verify(!!seedItemId, `physical seed remains available for crop ${cropIndex + 1}`);
    const planted = agriculture.plantPhysicalCrop(world, {
      type: 'plant-physical-crop', commandId: `lime-field-fuel:plant:${cropIndex}`,
      actorId: budId, plotId: plot.id, seedItemId, sourceContainerId: budBackpackId,
      cultivarId: agriculture.HEMP_CULTIVAR_ID, expectedWorldVersion: world.worldVersion,
    }, context);
    verify(planted.ok, `crop ${cropIndex + 1} is planted by the authoritative field command`);
    if (!planted.ok) throw new Error(planted.error.message);
    world = planted.state;
    const cropId = world.agriculture.plots[plot.id].cropId;
    cropIds.push(cropId);
    for (let step = 0; step < agriculture.HEMP_CROP_MATURITY_TICKS; step += 1) tick();
    equal(world.agriculture.crops[cropId].stage, 'mature', `crop ${cropIndex + 1} reaches maturity through simulation ticks`);
    const harvestPlot = world.agriculture.plots[plot.id];
    world = {
      ...world,
      actors: { ...world.actors, [budId]: { ...world.actors[budId], position: { ...harvestPlot.interactionPosition } } },
    };
    const harvested = agriculture.harvestPhysicalCrop(world, {
      type: 'harvest-physical-crop', commandId: `lime-field-fuel:harvest:${cropIndex}`,
      actorId: budId, plotId: plot.id, expectedWorldVersion: world.worldVersion,
    }, context);
    verify(harvested.ok, `mature crop ${cropIndex + 1} produces a physical stalk lot`);
    if (!harvested.ok) throw new Error(harvested.error.message);
    world = harvested.state;
    harvestItemIds.push(world.agriculture.crops[cropId].harvestedItemId);
    const harvestedItem = world.items[harvestItemIds[cropIndex]];
    verify(harvestedItem?.provenance.some(value => value === `crop:${cropId}`),
      `harvest ${cropIndex + 1} records its crop provenance`);
    equal(harvestedItem.ownerId, agriculture.PHYSICAL_HEMP_FARM_OWNER,
      `harvest ${cropIndex + 1} is owned by the communal hemp farm until processing`);
    const testHauler = world.actors['resident:field-hauler-a'];
    const testBag = world.containers[goods.physicalResidentGoodsBagId('field-hauler-a')];
    verify(context.canTransferOwnedItem(testHauler, harvestedItem, undefined, testBag),
      `harvested stalk ${cropIndex + 1} can be delegated only into the named resident's own carry bag`);
    verify(!context.canTransferOwnedItem(testHauler, harvestedItem, undefined,
      world.containers[hemp.HEMP_STALK_DRYER_INPUT_ID]),
    `harvested stalk ${cropIndex + 1} cannot bypass its carry bag and skip retting`);
    verify(context.canTransferOwnedItem(testHauler, harvestedItem, testBag,
      world.containers[hemp.HEMP_STALK_RETTING_INPUT_ID]),
    `resident can deliver carried stalk ${cropIndex + 1} only into the retting input`);
  }

  verify(!!world.containers[lime.PHYSICAL_LIME_KILN_INPUT_ID], 'physical lime kiln input buffer exists');
  const countKilnFuel = () => world.containers[lime.PHYSICAL_LIME_KILN_INPUT_ID].itemIds.map(id => world.items[id]).filter(item =>
    item?.definitionId === hemp.HEMP_DECORTICATION_DUST_ID);
  for (let step = 0; step < 420 && countKilnFuel().length < 4; step += 1) tick();
  const kilnInput = world.containers[lime.PHYSICAL_LIME_KILN_INPUT_ID];
  const fuelLots = countKilnFuel();
  equal(fuelLots.length, 4, 'four real field-derived dust ItemEntities reach the kiln input without fuel fixtures');
  verify(new Set(fuelLots.map(item => item.id)).size === 4, 'four kiln fuel lots retain four distinct physical identities');
  verify(fuelLots.every(item => item.location.kind === 'container' && item.location.containerId === kilnInput.id),
    'all fuel ItemEntities physically occupy the kiln input buffer');
  verify(fuelLots.every(item => core.isValidPhysicalBiogenicFuelProfile(item.biogenicFuelProfile)),
    'every delivered dust lot has a valid measured fuel profile');
  verify(fuelLots.every(item => item.provenance.some(value => value.startsWith('harvest:'))
    && item.provenance.some(value => value.startsWith('crop:'))),
  'every delivered fuel lot traces through the actual field harvest and crop');
  const kilnFuelRequirement = world.recipes[lime.PHYSICAL_LIME_KILN_RECIPE_ID].inputs.find(input =>
    input.definitionId === hemp.HEMP_DECORTICATION_DUST_ID);
  verify(fuelLots.every(item => core.matchesPhysicalRecipeInput(item, kilnFuelRequirement)),
    'the actual field-derived lots satisfy the kiln recipe fuel profile gate');
  verify(fuelLots.every(item => Object.values(world.haulingJobs).some(job => job.itemId === item.id
    && job.destinationContainerId === kilnInput.id && job.phase === 'completed')),
  'each same ItemEntity has a completed A* haul receipt to the kiln');
  verify(tickFailures.every(failure => failure.code !== 'NO_ACCESS'),
    'the real field and co-product logistics complete without ownership/access denials');

  const remainingDustRequests = supply.buildPhysicalWorkstationSupplyPlan(world).requests.filter(request =>
    request.destinationContainerId === kilnInput.id && fuelLots.some(item => item.id === request.itemId));
  equal(remainingDustRequests.length, 0, 'delivered kiln fuel is not requested or reserved a second time');

  const saved = JSON.parse(JSON.stringify(world));
  verify(factory.isValidPhysicalWorldState(saved), 'JSON save/load preserves the field-to-kiln physical world');
  equal(core.validatePhysicalWorldInvariants(saved).length, 0, 'JSON save/load preserves all physical invariants');
  verify(saved.agriculture.crops && cropIds.every(id => saved.agriculture.crops[id]?.stage === 'harvested'),
    'all three crop receipts remain persisted after the fuel is delivered');

  console.log(`Physical lime field-to-fuel integration: ${assertions} assertions passed (world tick ${world.worldTick}; ${fuelLots.length} physical fuel lots delivered).`);
} finally {
  await rm(buildDirectory, { recursive: true, force: true });
}
