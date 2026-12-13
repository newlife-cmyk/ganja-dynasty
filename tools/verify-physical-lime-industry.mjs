import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-lime-industry-'));
try {
  const glob = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' });
  if (glob.status !== 0) throw new Error(`could not enumerate simulation modules: ${glob.stderr}`);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir,
    ...glob.stdout.trim().split('\n').filter(Boolean)], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`lime industry TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const sim = join(buildDir, 'simulation/');
  const factory = require(join(sim, 'physicalWorldFactory.js'));
  const core = require(join(sim, 'physicalWorldCore.js'));
  const commands = require(join(sim, 'physicalWorldCommands.js'));
  const food = require(join(sim, 'physicalHouseholdFood.js'));
  const goods = require(join(sim, 'physicalHouseholdGoods.js'));
  const spatial = require(join(sim, 'physicalWorldSpatial.js'));
  const lime = require(join(sim, 'physicalLimeIndustry.js'));
  const kilnThermal = require(join(sim, 'physicalLimeKilnThermalProcess.js'));
  const layout = require(join(sim, 'physicalLimeIndustryLayout.js'));
  const hemp = require(join(sim, 'physicalHempIndustry.js'));
  const agriculture = require(join(sim, 'physicalAgriculture.js'));
  const construction = require(join(sim, 'physicalHempConstruction.js'));
  const compost = require(join(sim, 'physicalOrganicCompost.js'));
  const navigation = require(join(sim, 'localPedestrianNavigation.js'));
  const workstationSupply = require(join(sim, 'physicalWorkstationSupply.js'));
  const hauling = require(join(sim, 'physicalWorldHauling.js'));
  const scheduler = require(join(sim, 'physicalHaulingScheduler.js'));
  const automation = require(join(sim, 'physicalWorldAutomation.js'));
  const hempLayout = require(join(sim, 'physicalHempIndustryLayout.js'));

  let assertions = 0;
  const verify = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };
  const close = (actual, expected, epsilon, message) => { assert.ok(Math.abs(actual - expected) <= epsilon, `${message}: actual=${actual}, expected=${expected}`); assertions += 1; };

  let world = factory.createBasseRivePhysicalWorld().state;
  const context = spatial.createBasseRivePhysicalCommandContext();
  verify(!!world.limeIndustry, 'new worlds receive the additive local lime-industry state');
  equal(world.limeIndustry.quarry.remainingReserveGrams, lime.PHYSICAL_LIME_QUARRY_RESERVE_GRAMS, 'the quarry begins with a finite, explicit geological reserve');
  equal(world.limeIndustry.quarry.extractedMassGrams, 0, 'the geological reserve begins unmined');
  equal(world.containers[lime.PHYSICAL_LIME_QUARRY_OUTPUT_ID].itemIds.length, 0, 'the quarry stockpile begins empty');
  equal(world.containers[lime.PHYSICAL_LIME_QUARRY_TOOLS_ID].itemIds.length, 2, 'one starter pick and one water vessel are provided, not fuel or process stock');
  verify(world.containers[lime.PHYSICAL_LIME_QUARRY_TOOLS_ID].itemIds.some(id => world.items[id]?.definitionId === compost.PHYSICAL_COMPOST_WATER_VESSEL_ID), 'the lime yard provisions one physical water vessel for autonomous replenishment');
  equal(world.containers[construction.HEMP_LIME_BINDER_PALLET_ID].itemIds.length, 0, 'the local binder pallet begins empty');
  for (const stationId of [lime.PHYSICAL_LIME_CRUSHER_ID, lime.PHYSICAL_LIME_KILN_ID, lime.PHYSICAL_LIME_SLACKER_ID, lime.PHYSICAL_LIME_GRINDER_ID]) {
    const station = world.workstations[stationId];
    verify(station?.active && station.autoSupply?.enabled && station.autoSupply.autoStart, `${stationId} is an active autonomous workstation`);
    equal(world.containers[station.inputContainerId].itemIds.length, 0, `${stationId} starts with an empty input buffer`);
    equal(world.containers[station.outputContainerId].itemIds.length, 0, `${stationId} starts with an empty output buffer`);
    verify(world.containers[station.inputContainerId].maxSlots > 0 && world.containers[station.outputContainerId].maxSlots > 0,
      `${stationId} has finite input and output capacity`);
  }
  verify([lime.PHYSICAL_LIME_CRUSHING_RECIPE_ID, lime.PHYSICAL_LIME_KILN_RECIPE_ID,
    lime.PHYSICAL_LIME_SLAKING_RECIPE_ID, lime.PHYSICAL_LIME_GRINDING_RECIPE_ID].every(id => !!world.recipes[id]),
    'crushing, calcination, slaking and finish grinding recipes are persisted');
  verify(core.validatePhysicalWorldInvariants(world).length === 0, 'fresh lime infrastructure satisfies world invariants');
  const legacyLimeIndustry = { ...world.limeIndustry };
  delete legacyLimeIndustry.kilnThermal;
  const legacySaveWithoutThermalState = { ...world, limeIndustry: legacyLimeIndustry };
  verify(core.validatePhysicalWorldInvariants(legacySaveWithoutThermalState).length === 0,
    'version-14 saves from before the thermal extension remain valid without a kilnThermal field');
  const stationLayout = id => layout.PHYSICAL_LIME_INDUSTRY_LAYOUT.stations.find(entry => entry.id === id);
  const decorticatorLayout = hempLayout.getHempSeedStationLayout(hemp.HEMP_STALK_DECORTICATOR_ID);
  const routeChecks = [
    [layout.PHYSICAL_LIME_INDUSTRY_LAYOUT.toolRack.interactionPosition, layout.PHYSICAL_LIME_INDUSTRY_LAYOUT.quarryFace.interactionPosition, 'quarry rack → extraction face'],
    [layout.PHYSICAL_LIME_INDUSTRY_LAYOUT.quarryOutput.interactionPosition, stationLayout(lime.PHYSICAL_LIME_CRUSHER_ID).input.interactionPosition, 'quarry stockpile → crusher'],
    [stationLayout(lime.PHYSICAL_LIME_CRUSHER_ID).output.interactionPosition, stationLayout(lime.PHYSICAL_LIME_KILN_ID).input.interactionPosition, 'crusher → kiln'],
    [decorticatorLayout.output.interactionPosition, stationLayout(lime.PHYSICAL_LIME_KILN_ID).input.interactionPosition, 'real hemp decorticator → kiln fuel input'],
    [stationLayout(lime.PHYSICAL_LIME_KILN_ID).output.interactionPosition, stationLayout(lime.PHYSICAL_LIME_SLACKER_ID).input.interactionPosition, 'kiln → slaker'],
    [world.organicCompost.waterSource.interactionPosition, stationLayout(lime.PHYSICAL_LIME_SLACKER_ID).input.interactionPosition, 'physical well → slaker water input'],
    [stationLayout(lime.PHYSICAL_LIME_SLACKER_ID).output.interactionPosition, stationLayout(lime.PHYSICAL_LIME_GRINDER_ID).input.interactionPosition, 'slaker → grinder'],
    [stationLayout(lime.PHYSICAL_LIME_GRINDER_ID).output.interactionPosition, layout.PHYSICAL_LIME_INDUSTRY_LAYOUT.binderOutput.interactionPosition, 'grinder → shared binder pallet'],
  ];
  const roadPoint = value => Array.isArray(value) ? value : [value.x, value.z];
  for (const [start, end, label] of routeChecks) {
    const route = navigation.findPedestrianPath(roadPoint(start), roadPoint(end), { clearance: 0.34 });
    verify(!!route && route.points.length >= 2, `A* route is navigable for ${label}`);
  }

  const slakerWaterReserve = world.workstations[lime.PHYSICAL_LIME_SLACKER_ID].autoSupply.sourceReserveByDefinitionId?.[compost.PHYSICAL_COMPOST_WATER_ITEM_ID];
  equal(slakerWaterReserve, 500, 'the slaker preserves 500 ml for the existing hemp-lime mixer');
  const reserveWaterId = 'lime-industry-test-water-reserve';
  const reserveContainerId = construction.HEMP_LIME_WATER_RESERVOIR_ID;
  const reserveWater = { id: reserveWaterId, definitionId: compost.PHYSICAL_COMPOST_WATER_ITEM_ID, quantity: 500,
    location: { kind: 'container', containerId: reserveContainerId }, ownerId: 'community:basse-rive-hemp-lime-yard',
    provenance: ['test:real-water-drawn-from-well'], version: 0 };
  const reserveWorld = { ...world, items: { ...world.items, [reserveWaterId]: reserveWater }, containers: {
    ...world.containers, [reserveContainerId]: { ...world.containers[reserveContainerId], itemIds: [...world.containers[reserveContainerId].itemIds, reserveWaterId] },
  } };
  const reservePlan = workstationSupply.buildPhysicalWorkstationSupplyPlan(reserveWorld);
  verify(!reservePlan.requests.some(request => request.itemId === reserveWaterId && request.destinationContainerId === lime.PHYSICAL_LIME_SLACKER_INPUT_ID),
    'the slaker cannot siphon the 500 ml reserved for the hemp-lime mixer');
  const mixerWaterRequest = reservePlan.requests.find(request => request.itemId === reserveWaterId && request.destinationContainerId === construction.HEMP_LIME_MIXER_INPUT_ID);
  equal(mixerWaterRequest?.quantity, 500, 'the existing mixer retains access to its full 500 ml recipe input');

  // Lime-yard water and binder use a second community owner key in preview.35/36.
  // The transfer policy must accept both owner namespaces at the correct buffers.
  const limeOwnedWater = { ...reserveWater, id: 'lime-yard-owned-water-permission-check', ownerId: lime.PHYSICAL_LIME_YARD_OWNER };
  const residentWaterHauler = { id: 'resident:lime-water-permission-check' };
  verify(context.canTransferOwnedItem(residentWaterHauler, limeOwnedWater, world.containers[reserveContainerId]),
    'a resident may move newly lime-yard-owned water out of the dedicated community reservoir');
  verify(context.canTransferOwnedItem({ id: `automation:${construction.HEMP_LIME_MIXER_ID}` }, limeOwnedWater,
    world.containers[construction.HEMP_LIME_MIXER_INPUT_ID]),
  'the hemp-lime mixer may consume lime-yard-owned water from its own input buffer');
  verify(context.canTransferOwnedItem({ id: `automation:${lime.PHYSICAL_LIME_SLACKER_ID}` }, limeOwnedWater,
    world.containers[lime.PHYSICAL_LIME_SLACKER_INPUT_ID]),
  'the slaker may consume lime-yard-owned water from its own input buffer');
  verify(context.canTransferOwnedItem(residentWaterHauler, reserveWater, world.containers[reserveContainerId]),
    'legacy hemp-lime-yard owner IDs remain transferable for existing saves');
  verify(!context.canTransferOwnedItem({ id: 'resident:unrelated' }, limeOwnedWater,
    world.containers[hemp.HEMP_PAPER_WATER_RESERVOIR_ID]),
  'lime-yard water cannot be taken from an unrelated paper-mill container');
  verify(!context.canTransferOwnedItem({ id: 'automation:unrelated-station' }, limeOwnedWater,
    world.containers[construction.HEMP_LIME_MIXER_INPUT_ID]),
  'lime-yard ownership cannot be consumed by an unrelated workstation actor');
  const quarryHauler = { id: 'resident:quarry-hauler-permission-check' };
  const quarryHaulerBag = { id: 'test-quarry-hauler-bag', kind: 'basket', itemIds: [], maxSlots: 8,
    capacityMassKg: 20, capacityVolumeLitres: 20, access: { policy: 'owner', ownerId: quarryHauler.id }, version: 0 };
  const carriedQuarryStone = { id: 'test-carried-quarry-stone', definitionId: lime.PHYSICAL_LIMESTONE_RAW_ID,
    quantity: 1, location: { kind: 'container', containerId: quarryHaulerBag.id },
    ownerId: lime.PHYSICAL_LIME_QUARRY_OWNER, provenance: ['test:quarry-extraction'], version: 0 };
  verify(context.canTransferOwnedItem(quarryHauler, carriedQuarryStone, quarryHaulerBag),
    'a resident can deliver quarry-owned stone from their own basket to the crusher after pickup');
  verify(!context.canTransferOwnedItem({ id: 'resident:other-hauler' }, carriedQuarryStone, quarryHaulerBag),
    'another resident cannot take a quarry-owned stone from a worker basket they do not own');

  const migrated = lime.ensurePhysicalLimeIndustryInfrastructure(world);
  verify(migrated === world, 'additive infrastructure migration is referentially idempotent');
  equal(migrated.containers[lime.PHYSICAL_LIME_QUARRY_TOOLS_ID].itemIds.length, 2, 'migration cannot duplicate the starter pick or water vessel');
  const seededVessel = world.items[lime.PHYSICAL_LIME_WATER_VESSEL_ITEM_ID];
  const { [seededVessel.id]: _removedVessel, ...itemsWithoutVessel } = world.items;
  const worldWithoutVessel = { ...world, items: itemsWithoutVessel, containers: {
    ...world.containers, [lime.PHYSICAL_LIME_QUARRY_TOOLS_ID]: { ...world.containers[lime.PHYSICAL_LIME_QUARRY_TOOLS_ID],
      itemIds: world.containers[lime.PHYSICAL_LIME_QUARRY_TOOLS_ID].itemIds.filter(id => id !== seededVessel.id) },
  } };
  const migratedWithoutVessel = lime.ensurePhysicalLimeIndustryInfrastructure(worldWithoutVessel);
  verify(!migratedWithoutVessel.items[lime.PHYSICAL_LIME_WATER_VESSEL_ITEM_ID], 'the one-time migration marker prevents respawning a lost lime-yard water vessel');

  // Real resident quarry loop: A* pathing, physical tool transfer, extraction, finite reserve and tool return.
  world = food.ensurePhysicalHouseholdFoodInfrastructure(world, [
    { id: 'lime-miner', village: 'basse_rive', home: 'Maison du Moulin' },
    { id: 'z-lime-hauler', village: 'basse_rive', home: 'Maison du Moulin' },
  ]);
  world = goods.ensurePhysicalHouseholdGoodsInfrastructure(world);
  const toolApproach = layout.PHYSICAL_LIME_INDUSTRY_LAYOUT.toolRack.interactionPosition;
  const minerActor = { ...world.actors['resident:lime-miner'], position: { x: toolApproach[0], y: -0.08, z: toolApproach[1] }, interactionRangeMetres: 2.2 };
  const minerBagId = goods.physicalResidentGoodsBagId('lime-miner');
  const haulerId = 'resident:z-lime-hauler';
  const haulerBagId = goods.physicalResidentGoodsBagId('z-lime-hauler');
  const quarryLoadPosition = layout.PHYSICAL_LIME_INDUSTRY_LAYOUT.quarryOutput.interactionPosition;
  const haulerActor = { ...world.actors[haulerId], position: { x: quarryLoadPosition[0], y: -0.08, z: quarryLoadPosition[1] }, interactionRangeMetres: 2.2 };
  world = { ...world, actors: { ...world.actors, [minerActor.id]: minerActor, [haulerId]: haulerActor }, containers: {
    ...world.containers,
    [minerBagId]: { ...world.containers[minerBagId], position: minerActor.position, interactionPosition: minerActor.position },
    [haulerBagId]: { ...world.containers[haulerBagId], position: haulerActor.position, interactionPosition: haulerActor.position },
  } };
  verify(core.validatePhysicalWorldInvariants(world).length === 0, 'a staffed quarry with a physical worker bag remains valid');

  // The first attempt is intentionally blocked by a full output store. No stone or reserve debit is allowed.
  const quarryOutput = world.containers[lime.PHYSICAL_LIME_QUARRY_OUTPUT_ID];
  world = { ...world, containers: { ...world.containers, [quarryOutput.id]: { ...quarryOutput, capacityMassKg: 0 } } };
  let tick = core.advancePhysicalWorldTick(world, 1);
  let worker = lime.advancePhysicalLimestoneQuarryWorkers(tick, context, ['z-lime-hauler']);
  world = worker.state;
  verify(worker.assignedJobIds.length === 1, 'one available resident is autonomously assigned to the quarry');
  let blocked = false;
  for (let index = 0; index < 20; index += 1) {
    world = core.advancePhysicalWorldTick(world, 1);
    worker = lime.advancePhysicalLimestoneQuarryWorkers(world, context, ['z-lime-hauler']);
    world = worker.state;
    if (worker.blockedJobIds.length) { blocked = true; break; }
  }
  verify(blocked, 'the miner reports a blocked extraction when the physical output stockpile is full');
  equal(world.limeIndustry.quarry.remainingReserveGrams, lime.PHYSICAL_LIME_QUARRY_RESERVE_GRAMS, 'a failed extraction never debits the finite deposit');
  equal(world.containers[lime.PHYSICAL_LIME_QUARRY_OUTPUT_ID].itemIds.length, 0, 'a failed extraction never creates a phantom stone item');
  const restoredOutput = world.containers[lime.PHYSICAL_LIME_QUARRY_OUTPUT_ID];
  world = { ...world, containers: { ...world.containers, [restoredOutput.id]: { ...restoredOutput, capacityMassKg: 500 } } };
  for (let index = 0; index < 35; index += 1) {
    world = core.advancePhysicalWorldTick(world, 1);
    worker = lime.advancePhysicalLimestoneQuarryWorkers(world, context, ['z-lime-hauler']);
    world = worker.state;
    if (world.containers[lime.PHYSICAL_LIME_QUARRY_OUTPUT_ID].itemIds.length === 1
        && Object.values(world.limeIndustry.workerJobs).every(job => job.phase === 'completed')) break;
  }
  const rawStoneIds = world.containers[lime.PHYSICAL_LIME_QUARRY_OUTPUT_ID].itemIds;
  equal(rawStoneIds.length, 1, 'the resumed quarry worker extracts one real 500 g limestone ItemEntity');
  equal(world.limeIndustry.quarry.remainingReserveGrams, lime.PHYSICAL_LIME_QUARRY_RESERVE_GRAMS - lime.PHYSICAL_LIME_EXTRACTION_BATCH_GRAMS,
    'a successful extraction decrements the reserve by exactly the mined batch');
  equal(world.items['basse-rive-lime-quarry-starter-pick'].condition, 98, 'the physical pick takes the configured durability wear');
  equal(world.items['basse-rive-lime-quarry-starter-pick'].location.containerId, lime.PHYSICAL_LIME_QUARRY_TOOLS_ID,
    'the resident returns the same pick to the shared tool rack');
  verify(world.items[rawStoneIds[0]].provenance.includes(`quarry:${lime.PHYSICAL_LIME_QUARRY_ID}`), 'the extracted stone records its geological source');
  const savedMiner = JSON.parse(JSON.stringify(world));
  verify(factory.isValidPhysicalWorldState(savedMiner) && core.validatePhysicalWorldInvariants(savedMiner).length === 0,
    'save/load preserves the depleted reserve, worker receipts and mined object identity');

  // Recipe contracts and profile gates.
  const crushingRecipe = world.recipes[lime.PHYSICAL_LIME_CRUSHING_RECIPE_ID];
  const rawProfile = world.items[rawStoneIds[0]].limeMineralProfile;
  verify(core.matchesPhysicalRecipeInput(world.items[rawStoneIds[0]], crushingRecipe.inputs[0]),
    'quarry-grade stone meets the calibrated crushing recipe profile');
  const rejectedStone = { ...world.items[rawStoneIds[0]], limeMineralProfile: { ...rawProfile, contaminationPpm: 9_000 } };
  verify(!core.matchesPhysicalRecipeInput(rejectedStone, crushingRecipe.inputs[0]),
    'contaminated quarry stone is refused by the crushing recipe gate');
  const kilnRecipe = world.recipes[lime.PHYSICAL_LIME_KILN_RECIPE_ID];
  const kilnRequirement = kilnRecipe.inputs[0];
  const kilnFuelRequirement = kilnRecipe.inputs.find(input => input.definitionId === hemp.HEMP_DECORTICATION_DUST_ID);
  verify(!!kilnFuelRequirement?.biogenicFuelRequirement, 'the kiln recipe persists a dedicated biogenic-fuel acceptance contract');
  const validFuel = { id: 'lime-valid-fuel-profile-fixture', definitionId: hemp.HEMP_DECORTICATION_DUST_ID, quantity: 1,
    location: { kind: 'container', containerId: hemp.HEMP_STALK_DECORTICATOR_OUTPUT_ID },
    biogenicFuelProfile: { fuelType: 'hemp-decortication-dust', dryMatterGrams: 26.4, moisturePercent: 12, contaminationPpm: 3_000, lowerHeatingValueMjPerKg: 15 } };
  verify(core.matchesPhysicalRecipeInput(validFuel, kilnFuelRequirement), 'measured dry decortication dust meets the kiln fuel gate');
  verify(!core.matchesPhysicalRecipeInput({ ...validFuel, biogenicFuelProfile: { ...validFuel.biogenicFuelProfile, moisturePercent: 20 } }, kilnFuelRequirement), 'wet hemp dust is refused by the kiln fuel gate');
  verify(!core.matchesPhysicalRecipeInput({ ...validFuel, biogenicFuelProfile: { ...validFuel.biogenicFuelProfile, contaminationPpm: 6_000 } }, kilnFuelRequirement), 'contaminated hemp dust is refused by the kiln fuel gate');
  verify(!core.matchesPhysicalRecipeInput({ ...validFuel, biogenicFuelProfile: undefined }, kilnFuelRequirement), 'unprofiled dust cannot be used as kiln fuel');
  const kilnFeedDefinition = world.definitions[lime.PHYSICAL_LIMESTONE_KILN_FEED_ID];
  const validFeed = { id: 'feed-profile-fixture', definitionId: kilnFeedDefinition.id, quantity: 1,
    location: { kind: 'container', containerId: lime.PHYSICAL_LIME_KILN_INPUT_ID }, condition: 100,
    limeMineralProfile: { ...rawProfile, stage: 'kiln-feed', moisturePercent: 4, particleSizeMm: 32 }, provenance: ['fixture:calibrated-crusher-feed'], version: 0 };
  verify(core.matchesPhysicalRecipeInput(validFeed, kilnRequirement), 'calibrated kiln feed meets silica, moisture, size and contamination constraints');
  verify(!core.matchesPhysicalRecipeInput({ ...validFeed, limeMineralProfile: { ...validFeed.limeMineralProfile, grade: 'B' } }, kilnRequirement),
    'grade-B mineral feed is refused by the grade-A hydraulic kiln recipe');

  // Drive each actual recipe through the same persisted start/complete transaction path.
  const addItem = (state, containerId, item) => {
    const container = state.containers[containerId];
    return { ...state, worldVersion: state.worldVersion + 1,
      items: { ...state.items, [item.id]: item },
      containers: { ...state.containers, [containerId]: { ...container, itemIds: [...container.itemIds, item.id], version: container.version + 1 } } };
  };
  const moveItem = (state, itemId, destinationId) => {
    const item = state.items[itemId];
    assert.ok(item && item.location.kind === 'container', `item ${itemId} exists in a physical container`);
    const sourceId = item.location.containerId;
    const source = state.containers[sourceId];
    const destination = state.containers[destinationId];
    return { ...state, worldVersion: state.worldVersion + 1,
      items: { ...state.items, [itemId]: { ...item, location: { kind: 'container', containerId: destinationId }, version: item.version + 1 } },
      containers: { ...state.containers,
        [sourceId]: { ...source, itemIds: source.itemIds.filter(id => id !== itemId), version: source.version + 1 },
        [destinationId]: { ...destination, itemIds: [...destination.itemIds, itemId], version: destination.version + 1 },
      } };
  };
  const addStack = (state, containerId, id, definitionId, quantity, provenance, profile, ownerId = 'bud') => {
    const item = { id, definitionId, quantity, location: { kind: 'container', containerId }, condition: 100,
      ...(ownerId ? { ownerId } : {}), ...(profile?.limeMineralProfile ? { limeMineralProfile: profile.limeMineralProfile } : {}),
      ...(profile?.biogenicFuelProfile ? { biogenicFuelProfile: profile.biogenicFuelProfile } : {}), provenance, version: 0 };
    return addItem(state, containerId, item);
  };
  const runRecipe = (state, stationId, recipeId, jobId) => {
    const station = state.workstations[stationId];
    const actorId = `automation:${stationId}`;
    const recipe = state.recipes[recipeId];
    let result = commands.executeStartWorkOrder(state, { type: 'start-work-order', commandId: `${jobId}:start`, actorId,
      workstationId: stationId, recipeId, jobId, batchCount: 1, expectedWorldVersion: state.worldVersion }, context);
    assert.ok(result.ok, `${recipeId} starts: ${result.ok ? '' : `${result.error.code}: ${result.error.message}`}`);
    let next = result.state;
    if (stationId === lime.PHYSICAL_LIME_KILN_ID) {
      for (let tick = 0; tick < recipe.durationTicks; tick += 1) {
        next = core.advancePhysicalWorldTick(next, 1);
        next = kilnThermal.advancePhysicalLimeKilnThermalProcess(next);
        const cycle = next.limeIndustry?.kilnThermal?.activeCycle;
        verify(!!cycle && cycle.workOrderId === jobId, `thermal simulation tracks kiln work order at tick ${tick + 1}`);
        verify(cycle.currentTemperatureC >= 20 && cycle.currentTemperatureC <= cycle.targetTemperatureC,
          `kiln temperature remains within the deterministic energy target at tick ${tick + 1}`);
        equal(kilnThermal.advancePhysicalLimeKilnThermalProcess(next), next,
          `thermal tick processing is idempotent at world tick ${next.worldTick}`);
      }
      const thermalCycle = next.limeIndustry?.kilnThermal?.activeCycle;
      verify(thermalCycle?.samples.length >= 4, 'the kiln stores a bounded thermal sample history during the active cycle');
      verify(thermalCycle?.peakTemperatureC >= 1_000, 'the starter kiln batch reaches the quicklime process temperature');
    } else {
      next = core.advancePhysicalWorldTick(next, recipe.durationTicks);
    }
    result = commands.executeCompleteRecipe(next, { type: 'complete-recipe', commandId: `${jobId}:complete`, actorId,
      workstationId: stationId, recipeId, jobId, batchCount: 1, expectedWorldVersion: next.worldVersion }, context);
    assert.ok(result.ok, `${recipeId} completes: ${result.ok ? '' : `${result.error.code}: ${result.error.message}`}`);
    assertions += 2;
    return result.state;
  };

  // Two raw stones are produced by the quarry test; repeat mining one more time for a valid crusher batch.
  for (let index = 0; index < 25 && world.containers[lime.PHYSICAL_LIME_QUARRY_OUTPUT_ID].itemIds.length < 2; index += 1) {
    world = core.advancePhysicalWorldTick(world, 1);
    world = lime.advancePhysicalLimestoneQuarryWorkers(world, context, ['z-lime-hauler']).state;
  }
  let availableRawIds = [...world.containers[lime.PHYSICAL_LIME_QUARRY_OUTPUT_ID].itemIds];
  verify(availableRawIds.length >= 2, 'the finite quarry can produce the two-stone crusher batch');
  const physicalSupplyPlan = workstationSupply.buildPhysicalWorkstationSupplyPlan(world);
  const quarryStoneRequests = physicalSupplyPlan.requests.filter(request => request.destinationContainerId === lime.PHYSICAL_LIME_CRUSHER_INPUT_ID);
  equal(quarryStoneRequests.length, 2, 'the crusher auto-supply planner creates two separate requests for the mined stone lots');
  const haulDispatch = scheduler.dispatchPhysicalHaulingRequests(world, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, quarryStoneRequests, context);
  equal(haulDispatch.assigned.length, 2, `two residents are assigned physical quarry deliveries; failures=${JSON.stringify(haulDispatch.failures)}`);
  verify(new Set(haulDispatch.assigned.map(assignment => assignment.workerActorId)).size === 2,
    'two independent couriers receive one reserved stone lot each');
  world = haulDispatch.state;
  for (let index = 0; index < 160 && world.containers[lime.PHYSICAL_LIME_CRUSHER_INPUT_ID].itemIds.length < 2; index += 1) {
    world = core.advancePhysicalWorldTick(world, 1);
    world = hauling.advancePhysicalHaulingJobs(world, context).state;
  }
  verify(availableRawIds.slice(0, 2).every(id => world.items[id]?.location.kind === 'container'
    && world.items[id]?.location.containerId === lime.PHYSICAL_LIME_CRUSHER_INPUT_ID),
    'the same two mined ItemEntity IDs physically arrive in the crusher input through A* hauling');
  verify(Object.values(world.haulingJobs ?? {}).filter(job => quarryStoneRequests.some(request => request.itemId === job.itemId))
    .every(job => job.phase === 'completed'), 'both stone haul jobs commit delivery receipts without duplicate items');
  const dustSource = hemp.HEMP_STALK_DECORTICATOR_OUTPUT_ID;
  const kilnFuelItemIds = [];
  for (let index = 0; index < 4; index += 1) {
    const id = `lime-kiln-hemp-dust-${index}`;
    kilnFuelItemIds.push(id);
    world = addStack(world, dustSource, id, hemp.HEMP_DECORTICATION_DUST_ID, 1,
      ['fixture:actual-hemp-decortication-coproduct', 'fuel:lime-kiln'], { biogenicFuelProfile: {
        fuelType: 'hemp-decortication-dust', dryMatterGrams: 26.4, moisturePercent: 12, contaminationPpm: 3_000, lowerHeatingValueMjPerKg: 15,
      } }, null);
  }
  const plannedFuelRequests = workstationSupply.buildPhysicalWorkstationSupplyPlan(world).requests.filter(request =>
    request.destinationContainerId === lime.PHYSICAL_LIME_KILN_INPUT_ID && kilnFuelItemIds.includes(request.itemId));
  equal(plannedFuelRequests.length, 4, 'automatic workstation supply selects all four eligible physical dust lots from the decorticator output');
  const firstFuelDispatch = scheduler.dispatchPhysicalHaulingRequests(world, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, plannedFuelRequests, context);
  verify(firstFuelDispatch.assigned.length >= 1, `at least one resident is assigned a real kiln-fuel delivery; failures=${JSON.stringify(firstFuelDispatch.failures)}`);
  world = firstFuelDispatch.state;
  for (let index = 0; index < 240 && kilnFuelItemIds.some(id => world.items[id]?.location.kind !== 'container' || world.items[id]?.location.containerId !== lime.PHYSICAL_LIME_KILN_INPUT_ID); index += 1) {
    world = core.advancePhysicalWorldTick(world, 1);
    world = hauling.advancePhysicalHaulingJobs(world, context).state;
    const remainingFuelRequests = workstationSupply.buildPhysicalWorkstationSupplyPlan(world).requests.filter(request =>
      request.destinationContainerId === lime.PHYSICAL_LIME_KILN_INPUT_ID && kilnFuelItemIds.includes(request.itemId));
    if (remainingFuelRequests.length) {
      const nextFuelDispatch = scheduler.dispatchPhysicalHaulingRequests(world, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, remainingFuelRequests, context);
      world = nextFuelDispatch.state;
    }
  }
  verify(kilnFuelItemIds.every(id => world.items[id]?.location.kind === 'container' && world.items[id]?.location.containerId === lime.PHYSICAL_LIME_KILN_INPUT_ID),
    'the same four profiled decortication-dust ItemEntity IDs are autonomously hauled by residents into the kiln input');
  const crushingInput = lime.PHYSICAL_LIME_CRUSHER_INPUT_ID;
  for (const itemId of availableRawIds.slice(0, 2)) {
    if (world.items[itemId]?.location.kind !== 'container' || world.items[itemId]?.location.containerId !== crushingInput) {
      world = moveItem(world, itemId, crushingInput);
    }
  }
  world = runRecipe(world, lime.PHYSICAL_LIME_CRUSHER_ID, lime.PHYSICAL_LIME_CRUSHING_RECIPE_ID, 'lime-crusher-test-batch');
  const crusherOutput = world.containers[lime.PHYSICAL_LIME_CRUSHER_OUTPUT_ID];
  const feedIds = crusherOutput.itemIds.filter(id => world.items[id].definitionId === lime.PHYSICAL_LIMESTONE_KILN_FEED_ID);
  const crushingFines = crusherOutput.itemIds.filter(id => world.items[id].definitionId === lime.PHYSICAL_LIMESTONE_CRUSHING_FINES_ID);
  equal(feedIds.length, 2, 'the crusher physically produces two sized kiln-feed lots');
  equal(crushingFines.length, 1, 'the crusher retains a separate physical fines coproduct');
  close(feedIds.reduce((sum, id) => sum + world.definitions[world.items[id].definitionId].unitMassKg, 0)
    + world.definitions[lime.PHYSICAL_LIMESTONE_CRUSHING_FINES_ID].unitMassKg, 1, 1e-8, 'crushing conserves the 1 kg stone input');
  const kilnInput = lime.PHYSICAL_LIME_KILN_INPUT_ID;
  for (const id of feedIds) world = moveItem(world, id, kilnInput);
  verify(world.containers[dustSource].itemIds.every(id => !kilnFuelItemIds.includes(id)), 'the kiln fuel items leave their hemp-decortication source container through A* hauling');
  world = runRecipe(world, lime.PHYSICAL_LIME_KILN_ID, lime.PHYSICAL_LIME_KILN_RECIPE_ID, 'lime-kiln-test-batch');
  const kilnOutput = world.containers[lime.PHYSICAL_LIME_KILN_OUTPUT_ID];
  const quicklimeId = kilnOutput.itemIds.find(id => world.items[id].definitionId === lime.PHYSICAL_QUICKLIME_ID);
  verify(!!quicklimeId, 'the kiln outputs one physical hydraulic quicklime intermediate');
  const quicklime = world.items[quicklimeId];
  equal(quicklime.limeMineralProfile.kilnTemperatureC, 1_050, 'the quicklime records the gameplay kiln temperature');
  equal(quicklime.limeMineralProfile.kilnResidenceTicks, 18, 'the quicklime records its residence ticks');
  close(quicklime.limeMineralProfile.co2ReleasedGrams, world.limeIndustry.kilnThermal.lastCompletedCycle.co2ReleasedGrams, 0.01,
    'the mineral profile records the calcination CO2 calculated from the actual feed and fuel lots');
  const kilnEvent = world.events.find(event => event.type === 'RecipeCompleted' && event.recipeId === lime.PHYSICAL_LIME_KILN_RECIPE_ID);
  verify(!!kilnEvent?.massBalance?.processEmissions, 'the kiln transaction persists a separate process-emissions ledger');
  close(kilnEvent.massBalance.processEmissions.calcinationCo2Grams, quicklime.limeMineralProfile.co2ReleasedGrams, 0.001,
    'the calcination ledger reconciles with the actual quicklime profile');
  close(kilnEvent.massBalance.processEmissions.fuelDerivedLossGrams, 120, 1e-8, 'the combustion ledger records the fuel-derived loss separately');
  close(kilnEvent.massBalance.deltaKg, (kilnEvent.massBalance.processEmissions.calcinationCo2Grams
    + kilnEvent.massBalance.processEmissions.fuelDerivedLossGrams) / 1000, 0.001,
    'the physical kiln transaction reconciles its recorded solid mass delta with calculated process emissions');
  verify(quicklime.massKgPerUnit < world.definitions[quicklime.definitionId].unitMassKg + 0.01,
    'the produced quicklime ItemEntity carries its recipe-derived mass instead of a fixed catalogue mass');

  // The slaker draws one real 78 ml water stack from the existing lime-yard reservoir.
  const waterSource = construction.HEMP_LIME_WATER_RESERVOIR_ID;
  const waterDefinition = compost.PHYSICAL_COMPOST_WATER_ITEM_ID;
  world = addStack(world, waterSource, 'lime-industry-water-78ml', waterDefinition, 78,
    ['fixture:water-drawn-from-physical-well', 'lime-process-water']);
  world = moveItem(world, quicklimeId, lime.PHYSICAL_LIME_SLACKER_INPUT_ID);
  world = moveItem(world, 'lime-industry-water-78ml', lime.PHYSICAL_LIME_SLACKER_INPUT_ID);
  verify(world.items['lime-industry-water-78ml'].quantity === 78, 'the slaking batch carries 78 ml of physical process water');
  equal(kilnThermal.getPhysicalLimeKilnCoolingBlock(world, [quicklimeId]), quicklimeId,
    'the quicklime lot remains unavailable to downstream slaking while above its safe transfer temperature');
  for (let tick = 0; tick < 12 && world.limeIndustry.kilnThermal.coolingLots.length; tick += 1) {
    world = core.advancePhysicalWorldTick(world, 1);
    world = kilnThermal.advancePhysicalLimeKilnThermalProcess(world);
  }
  equal(kilnThermal.getPhysicalLimeKilnCoolingBlock(world, [quicklimeId]), undefined,
    'the actual kiln lot becomes transferable only after physical cooling below the safe threshold');
  world = runRecipe(world, lime.PHYSICAL_LIME_SLACKER_ID, lime.PHYSICAL_LIME_SLAKING_RECIPE_ID, 'lime-slaking-test-batch');
  const slakedOutput = world.containers[lime.PHYSICAL_LIME_SLACKER_OUTPUT_ID];
  const slakedId = slakedOutput.itemIds.find(id => world.items[id].definitionId === lime.PHYSICAL_SLACKED_LIME_ID);
  verify(!!slakedId && world.items[slakedId].limeMineralProfile.stage === 'slaked', 'controlled slaking creates a tracked slaked-lime intermediate');
  equal(world.items[slakedId].limeMineralProfile.co2ReleasedGrams, quicklime.limeMineralProfile.co2ReleasedGrams,
    'slaking inherits the actual mineral and calcination profile from the quicklime ItemEntity');
  equal(world.items[slakedId].limeMineralProfile.kilnTemperatureC, quicklime.limeMineralProfile.kilnTemperatureC,
    'slaking retains the recorded kiln peak temperature for material traceability');
  const slakedMassKg = world.items[slakedId].massKgPerUnit;
  world = moveItem(world, slakedId, lime.PHYSICAL_LIME_GRINDER_INPUT_ID);
  world = runRecipe(world, lime.PHYSICAL_LIME_GRINDER_ID, lime.PHYSICAL_LIME_GRINDING_RECIPE_ID, 'lime-grinding-test-batch');
  const grinderOutput = world.containers[lime.PHYSICAL_LIME_GRINDER_OUTPUT_ID];
  const binderIds = grinderOutput.itemIds.filter(id => world.items[id].definitionId === construction.HEMP_LIME_BINDER_ID);
  const grindingFines = grinderOutput.itemIds.filter(id => world.items[id].definitionId === lime.PHYSICAL_LIME_GRINDING_FINES_ID);
  equal(binderIds.length, 1, 'the grinder creates one physical binder lot using the existing mixer definition ID');
  equal(grindingFines.length, 1, 'the grinder retains its own physical fines coproduct');
  equal(world.items[binderIds[0]].hempLimeBinderProfile?.binderType, 'hydraulic-lime', 'the finished binder passes the existing hemp-lime mixer binder contract');
  equal(world.items[binderIds[0]].hempLimeBinderProfile?.grade, 'A', 'the finished binder carries its grade profile into the existing production line');
  const finishedBinder = world.items[binderIds[0]];
  const grindingFinesItem = world.items[grindingFines[0]];
  close(finishedBinder.massKgPerUnit + grindingFinesItem.massKgPerUnit, slakedMassKg, 1e-6,
    'grinding preserves the real input mass across the binder and physical fines coproduct');
  close(finishedBinder.hempLimeBinderProfile.dryBinderGrams, finishedBinder.massKgPerUnit * 1000, 0.001,
    'the inherited binder dry-mass profile reconciles with the actual binder ItemEntity mass');
  const delivery = lime.buildPhysicalLimeBinderDeliveryPlan(world);
  verify(delivery.some(request => request.itemId === binderIds[0] && request.sourceContainerId === grinderOutput.id
    && request.destinationContainerId === construction.HEMP_LIME_BINDER_PALLET_ID),
    'the courier planner creates a real same-ItemEntity delivery from grinder output to the existing binder pallet');
  const binderDispatch = scheduler.dispatchPhysicalHaulingRequests(world, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, delivery, context);
  equal(binderDispatch.assigned.length, 1, `a resident courier is assigned the local binder delivery; failures=${JSON.stringify(binderDispatch.failures)}`);
  world = binderDispatch.state;
  for (let index = 0; index < 120 && world.items[binderIds[0]].location.containerId !== construction.HEMP_LIME_BINDER_PALLET_ID; index += 1) {
    world = core.advancePhysicalWorldTick(world, 1);
    world = hauling.advancePhysicalHaulingJobs(world, context).state;
  }
  verify(world.items[binderIds[0]].location.kind === 'container' && world.items[binderIds[0]].location.containerId === construction.HEMP_LIME_BINDER_PALLET_ID,
    'the same locally manufactured binder ItemEntity reaches the existing hemp-lime pallet through A* hauling');

  // Migration is additive on an in-flight state and never replenishes missing community tools.
  const pick = world.items['basse-rive-lime-quarry-starter-pick'];
  const rack = world.containers[lime.PHYSICAL_LIME_QUARRY_TOOLS_ID];
  const withoutPick = { ...world, items: { ...world.items, [pick.id]: { ...pick, location: { kind: 'destroyed' } } },
    containers: { ...world.containers, [rack.id]: { ...rack, itemIds: rack.itemIds.filter(id => id !== pick.id) } } };
  const migratedWithoutPick = lime.ensurePhysicalLimeIndustryInfrastructure(withoutPick);
  verify(!migratedWithoutPick.containers[rack.id].itemIds.includes(pick.id), 'migration does not silently replenish a lost or broken quarry tool');
  verify(core.validatePhysicalWorldInvariants(world).length === 0, 'all quarry, crushing, firing, slaking and grinding transactions preserve world invariants');
  const roundTrip = JSON.parse(JSON.stringify(world));
  verify(factory.isValidPhysicalWorldState(roundTrip) && core.validatePhysicalWorldInvariants(roundTrip).length === 0,
    'JSON round-trip preserves the quarry, profiles, process emissions, binder items and delivery plan');

  // Autonomous lime-yard water supply: real residents and empty household bags are created
  // through the same additive infrastructure used by the live world; no water stack is inserted.
  let waterWorld = factory.createBasseRivePhysicalWorld().state;
  waterWorld = food.ensurePhysicalHouseholdFoodInfrastructure(waterWorld, [
    { id: 'lime-water-worker-a', village: 'basse_rive', home: 'Maison du Moulin' },
    { id: 'lime-water-worker-b', village: 'basse_rive', home: 'Maison du Moulin' },
  ]);
  waterWorld = goods.ensurePhysicalHouseholdGoodsInfrastructure(waterWorld);
  const initialSpring = waterWorld.organicCompost.waterSource.availableMillilitres;
  let completedWaterJob;
  let waterWorkerSaveRoundTrip = false;
  for (let tick = 0; tick < 24; tick += 1) {
    waterWorld = automation.advancePhysicalWorldWithAutomation(waterWorld, context).state;
    const activeWaterJob = Object.values(waterWorld.limeIndustry.waterWorkerJobs ?? {}).find(job => job.phase !== 'completed');
    if (!waterWorkerSaveRoundTrip && activeWaterJob && activeWaterJob.phase !== 'blocked') {
      const savedWorkerWorld = JSON.parse(JSON.stringify(waterWorld));
      verify(factory.isValidPhysicalWorldState(savedWorkerWorld) && core.validatePhysicalWorldInvariants(savedWorkerWorld).length === 0,
        'an in-flight water-courier route, vessel and worker phase survive a JSON save/load round-trip');
      waterWorld = savedWorkerWorld;
      waterWorkerSaveRoundTrip = true;
    }
    completedWaterJob = Object.values(waterWorld.limeIndustry.waterWorkerJobs ?? {}).find(job => job.phase === 'completed');
    if (completedWaterJob) break;
  }
  verify(waterWorkerSaveRoundTrip, 'the autonomous water run crossed a persisted in-flight worker checkpoint before completion');
  verify(!!completedWaterJob, 'a resident autonomously retrieves a bucket, draws spring water, stocks the lime reservoir and returns the vessel');
  const storedWater = Object.values(waterWorld.items).find(item => item.definitionId === waterDefinition
    && item.location.kind === 'container' && item.location.containerId === construction.HEMP_LIME_WATER_RESERVOIR_ID);
  verify(!!storedWater && storedWater.quantity === lime.PHYSICAL_LIME_WATER_REPLENISH_TARGET_ML,
    'the lime-yard reservoir receives one real 1,000 ml water ItemEntity from the natural spring');
  equal(storedWater?.ownerId, 'community:basse-rive-lime-yard', 'the delivered water lot becomes community-owned only after the physical transfer commits');
  verify(storedWater?.provenance.includes(`world-node:${compost.PHYSICAL_COMPOST_WATER_SOURCE_ID}`),
    'the reservoir water retains natural-spring provenance');
  verify(waterWorld.items[lime.PHYSICAL_LIME_WATER_VESSEL_ITEM_ID]?.location.kind === 'container'
    && waterWorld.items[lime.PHYSICAL_LIME_WATER_VESSEL_ITEM_ID]?.location.containerId === lime.PHYSICAL_LIME_QUARRY_TOOLS_ID,
    'the exact water vessel ItemEntity returns to the communal tool rack after delivery');
  verify(waterWorld.organicCompost.waterSource.availableMillilitres >= lime.PHYSICAL_LIME_WATER_SOURCE_RESERVE_ML,
    'autonomous lime replenishment leaves the shared natural-water reserve intact');
  verify(waterWorld.events.some(event => event.type === 'HempLimeWaterStocked' && event.itemId === storedWater?.id)
    && waterWorld.events.some(event => event.type === 'LimeWaterWorkerJobCompleted' && event.jobId === completedWaterJob?.id),
    'water stocking and the completed worker trip are persisted as domain events');
  verify(core.validatePhysicalWorldInvariants(waterWorld).length === 0,
    `autonomous lime-water supply preserves world invariants: ${core.validatePhysicalWorldInvariants(waterWorld).join('; ')}`);

  console.log(`Physical lime industry: ${assertions} assertions passed.`);
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
