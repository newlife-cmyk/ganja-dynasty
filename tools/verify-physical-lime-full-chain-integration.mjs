import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const simulationRoot = fileURLToPath(new URL('../src/simulation/', import.meta.url));
const buildDirectory = await mkdtemp(join(tmpdir(), 'ganja-lime-full-chain-'));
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
  const commands = require(join(output, 'physicalWorldCommands.js'));
  const spatial = require(join(output, 'physicalWorldSpatial.js'));
  const agriculture = require(join(output, 'physicalAgriculture.js'));
  const hemp = require(join(output, 'physicalHempIndustry.js'));
  const food = require(join(output, 'physicalHouseholdFood.js'));
  const goods = require(join(output, 'physicalHouseholdGoods.js'));
  const lime = require(join(output, 'physicalLimeIndustry.js'));
  const construction = require(join(output, 'physicalHempConstruction.js'));
  const compost = require(join(output, 'physicalOrganicCompost.js'));
  const automation = require(join(output, 'physicalWorldAutomation.js'));
  const instrumentation = require(join(output, 'physicalLimeInstrumentation.js'));
  const supply = require(join(output, 'physicalWorkstationSupply.js'));

  const context = spatial.createBasseRivePhysicalCommandContext();
  let world = factory.createBasseRivePhysicalWorld().state;
  const budId = factory.BUD_ACTOR_ID;
  const budBackpackId = factory.BUD_BACKPACK_ID;
  const workerIds = Array.from({ length: 12 }, (_, index) => `lime-chain-worker-${String(index + 1).padStart(2, '0')}`);
  world = food.ensurePhysicalHouseholdFoodInfrastructure(world, workerIds.map(id => ({
    id, village: 'basse_rive', home: 'Maison du Moulin',
  })));
  world = goods.ensurePhysicalHouseholdGoodsInfrastructure(world);

  const enabledStations = new Set([
    hemp.HEMP_STALK_RETTING_ID,
    hemp.HEMP_STALK_DRYER_ID,
    hemp.HEMP_STALK_DECORTICATOR_ID,
    hemp.HEMP_STALK_SCUTCHER_ID,
    construction.HEMP_LIME_HURD_CLEANER_ID,
    lime.PHYSICAL_LIME_CRUSHER_ID,
    lime.PHYSICAL_LIME_KILN_ID,
    lime.PHYSICAL_LIME_SLACKER_ID,
    lime.PHYSICAL_LIME_GRINDER_ID,
  ]);
  world = {
    ...world,
    workstations: Object.fromEntries(Object.entries(world.workstations).map(([id, workstation]) => [id, {
      ...workstation,
      ...(workstation.autoSupply ? { autoSupply: {
        ...workstation.autoSupply,
        enabled: enabledStations.has(id),
        // Keep the kiln fed, but hold the final atomic start until the test has
        // exercised the missing-fuel no-debit guard against the real lots.
        ...(id === lime.PHYSICAL_LIME_KILN_ID ? { autoStart: false } : {}),
      } } : {}),
    }])),
  };

  verify(factory.isValidPhysicalWorldState(world), 'fresh integrated world is structurally valid');
  equal(core.validatePhysicalWorldInvariants(world).length, 0, 'fresh integrated world has no physical invariant errors');
  verify(world.limeIndustry.quarry.remainingReserveGrams === lime.PHYSICAL_LIME_QUARRY_RESERVE_GRAMS,
    'the real finite limestone deposit is present and has not been altered or exhausted');
  verify(world.containers[lime.PHYSICAL_LIME_QUARRY_OUTPUT_ID].itemIds.length === 0,
    'quarry output starts empty; no mineral fixture is inserted');
  verify(world.containers[lime.PHYSICAL_LIME_KILN_INPUT_ID].itemIds.length === 0,
    'kiln input starts empty; no feed or fuel fixture is inserted');
  verify(world.containers[construction.HEMP_LIME_BINDER_PALLET_ID].itemIds.length === 0,
    'binder pallet starts empty; no finished binder fixture is inserted');
  verify(world.containers[construction.HEMP_LIME_WATER_RESERVOIR_ID].itemIds.length === 0,
    'lime-water reservoir starts empty; water must be drawn from the real well');
  verify(lime.PHYSICAL_LIME_WATER_SOURCE_RESERVE_ML === compost.PHYSICAL_COMPOST_WATER_SOURCE_RESERVE_ML
    && compost.PHYSICAL_COMPOST_WATER_SOURCE_RESERVE_ML === 1500,
    'lime automation and all manual water draws share one authoritative 1.5 L spring reserve');
  verify(world.organicCompost?.waterSource?.availableMillilitres > lime.PHYSICAL_LIME_WATER_SOURCE_RESERVE_ML,
    'the normal finite spring contains enough water above its protected reserve');
  equal(world.workstations[lime.PHYSICAL_LIME_SLACKER_ID].autoSupply.sourceReserveByDefinitionId?.[compost.PHYSICAL_COMPOST_WATER_ITEM_ID], 500,
    'slaker supply continues to leave the separate 500 ml cistern reserve for the hemp-lime mixer');

  const tickFailures = [];
  const startTick = world.worldTick;
  const tick = () => {
    const result = automation.advancePhysicalWorldWithAutomation(world, context);
    world = result.state;
    for (const failure of result.failures) {
      if (failure.code !== 'NO_WORKER') tickFailures.push(failure);
    }
    return result;
  };
  const itemsIn = containerId => (world.containers[containerId]?.itemIds ?? []).map(id => world.items[id]).filter(Boolean);
  const byDefinition = (containerId, definitionId) => itemsIn(containerId).filter(item => item.definitionId === definitionId);
  const findRunning = recipeId => Object.values(world.workOrders ?? {}).find(job => job.recipeId === recipeId && job.status === 'running');
  const findCompleted = recipeId => Object.values(world.workOrders ?? {}).find(job => job.recipeId === recipeId && job.status === 'completed');

  // Collect the original authored seed sack and grow/harvest actual crop lots.
  const seed = world.items[agriculture.HEMP_SEED_WORLD_ITEM_ID];
  verify(!!seed && seed.location.kind === 'world', 'the crop scenario begins from the authored physical seed sack');
  world = { ...world, actors: { ...world.actors, [budId]: { ...world.actors[budId], position: { ...seed.interactionPosition } } } };
  const collected = core.executeTransferItem(world, {
    type: 'transfer-item', commandId: 'lime-full-chain:collect-seed', actorId: budId,
    itemId: seed.id, quantity: seed.quantity, destinationContainerId: budBackpackId,
    expectedWorldVersion: world.worldVersion,
  }, context);
  verify(collected.ok, 'BUD collects the original seed sack using the authoritative item transfer');
  if (!collected.ok) throw new Error(collected.error.message);
  world = collected.state;

  const cropIds = [];
  const harvestIds = [];
  for (let cropIndex = 0; cropIndex < 3; cropIndex += 1) {
    const plot = world.agriculture.plots[agriculture.HEMP_PLOT_ID];
    world = { ...world, actors: { ...world.actors, [budId]: { ...world.actors[budId], position: { ...plot.interactionPosition } } } };
    const seedItemId = world.containers[budBackpackId].itemIds.find(id => world.items[id]?.definitionId === agriculture.HEMP_SEED_DEFINITION_ID);
    verify(!!seedItemId, `seed item is available for actual crop ${cropIndex + 1}`);
    const planted = agriculture.plantPhysicalCrop(world, {
      type: 'plant-physical-crop', commandId: `lime-full-chain:plant:${cropIndex}`,
      actorId: budId, plotId: plot.id, seedItemId, sourceContainerId: budBackpackId,
      cultivarId: agriculture.HEMP_CULTIVAR_ID, expectedWorldVersion: world.worldVersion,
    }, context);
    verify(planted.ok, `crop ${cropIndex + 1} is planted with a real seed ItemEntity`);
    if (!planted.ok) throw new Error(planted.error.message);
    world = planted.state;
    const cropId = world.agriculture.plots[plot.id].cropId;
    cropIds.push(cropId);
    for (let step = 0; step < agriculture.HEMP_CROP_MATURITY_TICKS; step += 1) tick();
    equal(world.agriculture.crops[cropId].stage, 'mature', `crop ${cropIndex + 1} reaches maturity on authoritative simulation ticks`);
    const harvestPlot = world.agriculture.plots[plot.id];
    world = { ...world, actors: { ...world.actors, [budId]: { ...world.actors[budId], position: { ...harvestPlot.interactionPosition } } } };
    const harvested = agriculture.harvestPhysicalCrop(world, {
      type: 'harvest-physical-crop', commandId: `lime-full-chain:harvest:${cropIndex}`,
      actorId: budId, plotId: plot.id, expectedWorldVersion: world.worldVersion,
    }, context);
    verify(harvested.ok, `crop ${cropIndex + 1} creates the real harvested stalk item`);
    if (!harvested.ok) throw new Error(harvested.error.message);
    world = harvested.state;
    const itemId = world.agriculture.crops[cropId].harvestedItemId;
    harvestIds.push(itemId);
    const stalk = world.items[itemId];
    equal(stalk.ownerId, agriculture.PHYSICAL_HEMP_FARM_OWNER, `harvest ${cropIndex + 1} remains community-owned until authorized hauling`);
    verify(stalk.provenance.includes(`crop:${cropId}`), `harvest ${cropIndex + 1} preserves the crop trace`);
  }

  // Keep ticking the same world until the real end product has arrived at the
  // binder pallet. No ItemEntity is injected anywhere in this scenario.
  let atomicGuardTested = false;
  let kilnStartObserved = false;
  let kilnReservationIds = [];
  let kilnFuelIds = [];
  let kilnFeedIds = [];
  let quarryItemIds = new Set();
  let crusherFeedIds = new Set();
  let kilnJobId;
  let slakerJobId;
  let grinderJobId;
  let kilnSaveResumeChecked = false;
  let slakerSaveResumeChecked = false;
  let binderId;

  const moveExistingItem = (sourceState, itemId, destinationId) => {
    const item = sourceState.items[itemId];
    assert.ok(item && item.location.kind === 'container', `real item ${itemId} is in a container before a test-only clone move`);
    const sourceId = item.location.containerId;
    const source = sourceState.containers[sourceId];
    const destination = sourceState.containers[destinationId];
    assert.ok(source && destination, 'source and destination containers exist');
    const moved = { ...item, location: { kind: 'container', containerId: destinationId }, version: item.version + 1 };
    return { ...sourceState, worldVersion: sourceState.worldVersion + 1,
      items: { ...sourceState.items, [itemId]: moved },
      containers: { ...sourceState.containers,
        [sourceId]: { ...source, itemIds: source.itemIds.filter(id => id !== itemId), version: source.version + 1 },
        [destinationId]: { ...destination, itemIds: [...destination.itemIds, itemId], version: destination.version + 1 },
      } };
  };

  for (let step = 0; step < 2_000 && !binderId; step += 1) {
    tick();

    // Collect the quarry output identity as soon as each mining batch creates it.
    for (const item of itemsIn(lime.PHYSICAL_LIME_QUARRY_OUTPUT_ID)) quarryItemIds.add(item.id);
    for (const item of itemsIn(lime.PHYSICAL_LIME_CRUSHER_OUTPUT_ID)) {
      if (item.definitionId === lime.PHYSICAL_LIMESTONE_KILN_FEED_ID) crusherFeedIds.add(item.id);
    }

    const kilnInputFuel = byDefinition(lime.PHYSICAL_LIME_KILN_INPUT_ID, hemp.HEMP_DECORTICATION_DUST_ID);
    const kilnInputFeed = byDefinition(lime.PHYSICAL_LIME_KILN_INPUT_ID, lime.PHYSICAL_LIMESTONE_KILN_FEED_ID);

    // A shortage attempt is made only against a valid clone of real physical
    // items: one delivered fuel lot is moved back to the real decorticator
    // output. The production world is never altered by this negative test.
    if (!atomicGuardTested && kilnInputFuel.length >= 4 && kilnInputFeed.length >= 2) {
      kilnFuelIds = kilnInputFuel.slice(0, 4).map(item => item.id);
      kilnFeedIds = kilnInputFeed.slice(0, 2).map(item => item.id);
      let shortageClone = moveExistingItem(world, kilnFuelIds[3], hemp.HEMP_STALK_DECORTICATOR_OUTPUT_ID);
      verify(core.validatePhysicalWorldInvariants(shortageClone).length === 0,
        'the missing-fuel negative-test clone remains a valid world using the same real dust ItemEntity');
      const snapshot = JSON.stringify(shortageClone);
      const failedStart = commands.executePhysicalWorldDomainCommand(shortageClone, {
        type: 'start-work-order', commandId: 'lime-full-chain:missing-fourth-fuel',
        actorId: `automation:${lime.PHYSICAL_LIME_KILN_ID}`, workstationId: lime.PHYSICAL_LIME_KILN_ID,
        recipeId: lime.PHYSICAL_LIME_KILN_RECIPE_ID, jobId: 'lime-full-chain-missing-fuel-guard', batchCount: 1,
        expectedWorldVersion: shortageClone.worldVersion,
      }, context);
      verify(!failedStart.ok && failedStart.error.code === 'MISSING_INPUTS', 'the kiln refuses a real batch with only three of four actual fuel lots');
      equal(JSON.stringify(failedStart.state), snapshot, 'failed kiln allocation leaves every item, reservation, receipt and buffer unchanged');
      verify(!shortageClone.workOrders['lime-full-chain-missing-fuel-guard'], 'failed batch has no persisted phantom work order');
      verify(!Object.values(shortageClone.reservations).some(reservation => reservation.jobId === 'lime-full-chain-missing-fuel-guard'),
        'failed batch leaves no partial input or tool reservation');
      atomicGuardTested = true;

      // A second clone keeps all real inputs present but downgrades one real
      // lot's moisture profile: the recipe gate must reject it without debit.
      const wetFuelClone = { ...world, items: { ...world.items,
        [kilnFuelIds[3]]: { ...world.items[kilnFuelIds[3]], biogenicFuelProfile: {
          ...world.items[kilnFuelIds[3]].biogenicFuelProfile, moisturePercent: 28,
        } },
      } };
      const wetSnapshot = JSON.stringify(wetFuelClone);
      const wetStart = commands.executePhysicalWorldDomainCommand(wetFuelClone, {
        type: 'start-work-order', commandId: 'lime-full-chain:wet-fuel-rejected',
        actorId: `automation:${lime.PHYSICAL_LIME_KILN_ID}`, workstationId: lime.PHYSICAL_LIME_KILN_ID,
        recipeId: lime.PHYSICAL_LIME_KILN_RECIPE_ID, jobId: 'lime-full-chain-wet-fuel-guard', batchCount: 1,
        expectedWorldVersion: wetFuelClone.worldVersion,
      }, context);
      verify(!wetStart.ok && wetStart.error.code === 'MISSING_INPUTS', 'a wet real dust lot is rejected by the kiln recipe profile gate');
      equal(JSON.stringify(wetStart.state), wetSnapshot, 'profile rejection also leaves the candidate batch unchanged');

      const kilnOutput = world.containers[lime.PHYSICAL_LIME_KILN_OUTPUT_ID];
      const fullOutputClone = { ...world, containers: { ...world.containers, [kilnOutput.id]: { ...kilnOutput, capacityMassKg: 0 } } };
      const fullOutputSnapshot = JSON.stringify(fullOutputClone);
      const blockedOutputStart = commands.executePhysicalWorldDomainCommand(fullOutputClone, {
        type: 'start-work-order', commandId: 'lime-full-chain:output-capacity-guard',
        actorId: `automation:${lime.PHYSICAL_LIME_KILN_ID}`, workstationId: lime.PHYSICAL_LIME_KILN_ID,
        recipeId: lime.PHYSICAL_LIME_KILN_RECIPE_ID, jobId: 'lime-full-chain-output-capacity-guard', batchCount: 1,
        expectedWorldVersion: fullOutputClone.worldVersion,
      }, context);
      verify(!blockedOutputStart.ok && blockedOutputStart.error.code === 'OUTPUT_CAPACITY_EXCEEDED',
        'a full kiln output rejects the batch before any input is consumed');
      equal(JSON.stringify(blockedOutputStart.state), fullOutputSnapshot,
        'output-capacity rejection leaves all six real inputs and reservations untouched');
    }

    if (atomicGuardTested && !kilnStartObserved && kilnInputFuel.length >= 4 && kilnInputFeed.length >= 2) {
      world = { ...world, worldVersion: world.worldVersion + 1, workstations: { ...world.workstations,
        [lime.PHYSICAL_LIME_KILN_ID]: { ...world.workstations[lime.PHYSICAL_LIME_KILN_ID],
          autoSupply: { ...world.workstations[lime.PHYSICAL_LIME_KILN_ID].autoSupply, autoStart: true }, version: world.workstations[lime.PHYSICAL_LIME_KILN_ID].version + 1,
        },
      } };
      tick();
      const kilnOrder = findRunning(lime.PHYSICAL_LIME_KILN_RECIPE_ID);
      verify(!!kilnOrder, 'the complete batch starts automatically only after all six physical inputs are available');
      if (kilnOrder) {
        kilnJobId = kilnOrder.id;
        kilnReservationIds = [...kilnOrder.inputReservationIds];
        equal(kilnReservationIds.length, 6, 'kiln atomically reserves two calibrated mineral lots and four fuel lots');
        const reservedItemIds = kilnReservationIds.map(id => world.reservations[id]?.itemId).filter(Boolean);
        verify(kilnFeedIds.every(id => reservedItemIds.includes(id)), 'both same calibrated mineral ItemEntities are part of the kiln reservation');
        verify(kilnFuelIds.every(id => reservedItemIds.includes(id)), 'all four same field-derived fuel ItemEntities are part of the kiln reservation');
        const runningSave = JSON.parse(JSON.stringify(world));
        verify(factory.isValidPhysicalWorldState(runningSave) && core.validatePhysicalWorldInvariants(runningSave).length === 0,
          'save/load preserves the running kiln order and its six input reservations');
        world = runningSave;
        kilnStartObserved = true;
        kilnSaveResumeChecked = true;
      }
    }

    if (kilnStartObserved && !findRunning(lime.PHYSICAL_LIME_KILN_RECIPE_ID)) {
      const quicklime = byDefinition(lime.PHYSICAL_LIME_KILN_OUTPUT_ID, lime.PHYSICAL_QUICKLIME_ID);
      if (quicklime.length) {
        verify(quicklime.some(item => kilnFuelIds.every(id => item.provenance.includes(`input:${id}`))
          && kilnFeedIds.every(id => item.provenance.includes(`input:${id}`))),
        'quicklime preserves provenance links to all four real dust and both calibrated limestone lots');
      }
    }

    const runningSlaker = findRunning(lime.PHYSICAL_LIME_SLAKING_RECIPE_ID);
    if (runningSlaker && !slakerSaveResumeChecked) {
      slakerJobId = runningSlaker.id;
      equal(runningSlaker.inputReservationIds.length, 2, 'slaker reserves the real quicklime and a real water ItemEntity together');
      const slakerSave = JSON.parse(JSON.stringify(world));
      verify(factory.isValidPhysicalWorldState(slakerSave) && core.validatePhysicalWorldInvariants(slakerSave).length === 0,
        'save/load preserves slaking work order and both real input reservations');
      world = slakerSave;
      slakerSaveResumeChecked = true;
    }

    binderId = byDefinition(construction.HEMP_LIME_BINDER_PALLET_ID, construction.HEMP_LIME_BINDER_ID)[0]?.id;
  }

  verify(atomicGuardTested, 'atomic missing-input and wet-fuel guards were both exercised against real production lots');
  verify(kilnStartObserved && kilnSaveResumeChecked, 'kiln completed after a JSON save/resume from its running state');
  verify(slakerSaveResumeChecked, 'slaker completed after a JSON save/resume from its running state');
  const kilnInstrumentation = world.limeIndustry.instrumentation?.machines?.[lime.PHYSICAL_LIME_KILN_ID];
  verify(!kilnInstrumentation?.currentWorkOrderId && kilnInstrumentation?.lastCompletedCycle?.workOrderId === kilnJobId,
    'kiln completion clears its active telemetry and commits the completed cycle atomically with the recipe');
  const slakerCompletedOrder = findCompleted(lime.PHYSICAL_LIME_SLAKING_RECIPE_ID);
  const slakerInstrumentation = world.limeIndustry.instrumentation?.machines?.[lime.PHYSICAL_LIME_SLACKER_ID];
  verify(!slakerInstrumentation?.currentWorkOrderId
    && slakerInstrumentation?.lastCompletedCycle?.workOrderId === slakerCompletedOrder?.id,
  'slaker completion clears its active telemetry and commits the completed cycle atomically with the recipe');
  verify(!!binderId, 'a locally-produced hydraulic-lime binder reaches the real binder pallet');
  if (!binderId) {
    const diagnostic = {
      tick: world.worldTick,
      kilnInput: itemsIn(lime.PHYSICAL_LIME_KILN_INPUT_ID).map(item => ({ id: item.id, def: item.definitionId })),
      quarry: world.limeIndustry?.quarry,
      quarryOutput: itemsIn(lime.PHYSICAL_LIME_QUARRY_OUTPUT_ID).length,
      crusherInput: itemsIn(lime.PHYSICAL_LIME_CRUSHER_INPUT_ID).length,
      crusherOutput: itemsIn(lime.PHYSICAL_LIME_CRUSHER_OUTPUT_ID).map(item => item.definitionId),
      kilnOutput: itemsIn(lime.PHYSICAL_LIME_KILN_OUTPUT_ID).map(item => item.definitionId),
      slakerInput: itemsIn(lime.PHYSICAL_LIME_SLACKER_INPUT_ID).map(item => item.definitionId),
      slakerOutput: itemsIn(lime.PHYSICAL_LIME_SLACKER_OUTPUT_ID).map(item => item.definitionId),
      grinderInput: itemsIn(lime.PHYSICAL_LIME_GRINDER_INPUT_ID).map(item => item.definitionId),
      grinderOutput: itemsIn(lime.PHYSICAL_LIME_GRINDER_OUTPUT_ID).map(item => item.definitionId),
      waterJobs: world.limeIndustry?.waterWorkerJobs,
      quarryJobs: world.limeIndustry?.workerJobs,
      tickFailures: tickFailures.slice(-20),
    };
    console.error('FULL CHAIN DIAGNOSTIC', JSON.stringify(diagnostic, null, 2));
  }

  // Stage-level lineage and non-fixture source checks.
  const kilnCompleted = findCompleted(lime.PHYSICAL_LIME_KILN_RECIPE_ID);
  verify(!!kilnCompleted, 'the real limestone/biogenic-fuel kiln recipe completed');
  const quicklime = Object.values(world.items).find(item => item.definitionId === lime.PHYSICAL_QUICKLIME_ID);
  verify(!!quicklime && quicklime.limeMineralProfile?.stage === 'quicklime', 'kiln produces a profiled physical quicklime item');
  verify(quicklime?.provenance.some(value => value.startsWith('quarry:')),
    'quicklime lineage includes limestone from the real finite quarry');
  verify(quicklime?.provenance.some(value => value.startsWith('crop:')),
    'quicklime lineage includes fuel ultimately derived from real crop harvests');

  const crusherCompleted = findCompleted(lime.PHYSICAL_LIME_CRUSHING_RECIPE_ID);
  verify(!!crusherCompleted, 'the quarry-to-crusher sizing recipe completed on real extracted stone');
  verify(crusherFeedIds.size >= 2, 'at least two calibrated mineral lots were observed leaving the real crusher');

  const slakerCompleted = findCompleted(lime.PHYSICAL_LIME_SLAKING_RECIPE_ID);
  verify(!!slakerCompleted, 'the slaking recipe completed with real water from the well');
  const slakedLime = Object.values(world.items).find(item => item.definitionId === lime.PHYSICAL_SLACKED_LIME_ID);
  verify(!!slakedLime && slakedLime.limeMineralProfile?.stage === 'slaked', 'the slaker outputs a profiled physical slaked-lime item');
  verify(slakedLime?.provenance.some(value => value === `world-node:${compost.PHYSICAL_COMPOST_WATER_SOURCE_ID}`),
    'slaked lime provenance points to the same finite natural spring node that supplied the water');
  verify(Object.values(world.limeIndustry.waterWorkerJobs ?? {}).some(job => job.phase === 'completed'),
    'a resident completed a persistent water-worker job and returned the same water vessel');
  verify(Object.values(world.items).some(item => item.definitionId === compost.PHYSICAL_COMPOST_WATER_ITEM_ID
    && item.provenance.includes(`world-node:${compost.PHYSICAL_COMPOST_WATER_SOURCE_ID}`)),
    'the process water used by slaking originates from a real spring-drawn ItemEntity');

  const grinderCompleted = findCompleted(lime.PHYSICAL_LIME_GRINDING_RECIPE_ID);
  verify(!!grinderCompleted, 'the final grinder recipe completed');
  const binderOnPallet = world.items[binderId];
  verify(!!binderOnPallet && binderOnPallet.location.kind === 'container'
    && binderOnPallet.location.containerId === construction.HEMP_LIME_BINDER_PALLET_ID,
  'the exact grinder-produced binder ItemEntity is now physically on the mixer binder pallet');
  verify(binderOnPallet?.hempLimeBinderProfile?.grade === 'A' && binderOnPallet.hempLimeBinderProfile.binderType === 'hydraulic-lime',
    'the locally produced binder has the grade-A hydraulic lime profile required by the hemp-lime mixer');
  verify(binderOnPallet?.provenance.some(value => value.startsWith('quarry:'))
    && binderOnPallet?.provenance.some(value => value.startsWith('crop:')),
  'the finished binder traces back to real quarry stone and real field-derived fuel');

  const waterInReservoir = itemsIn(construction.HEMP_LIME_WATER_RESERVOIR_ID)
    .filter(item => item.definitionId === compost.PHYSICAL_COMPOST_WATER_ITEM_ID)
    .reduce((sum, item) => sum + item.quantity - core.getReservedItemQuantity(world, item.id), 0);
  verify(waterInReservoir >= 500, 'the water reserve for the existing hemp-lime mixer is still physically available after slaking');
  verify(world.organicCompost.waterSource.availableMillilitres >= lime.PHYSICAL_LIME_WATER_SOURCE_RESERVE_ML,
    'the natural water reserve floor remains intact after the full lime route');

  // The mixer is disabled in the scenario to stop at the release target. A
  // pure plan confirms its existing source allowlists can see this exact
  // binder item, two clean hurd lots and 500 ml of real reservoir water.
  const mixerWorkstation = world.workstations[construction.HEMP_LIME_MIXER_ID];
  const mixerPlanningWorld = { ...world, workstations: { ...world.workstations,
    [construction.HEMP_LIME_MIXER_ID]: { ...mixerWorkstation, autoSupply: { ...mixerWorkstation.autoSupply, enabled: true, autoStart: true } },
  } };
  const mixerPlan = supply.buildPhysicalWorkstationSupplyPlan(mixerPlanningWorld);
  const mixerRequests = mixerPlan.requests.filter(request => request.destinationContainerId === construction.HEMP_LIME_MIXER_INPUT_ID);
  verify(mixerRequests.some(request => request.itemId === binderId && request.sourceContainerId === construction.HEMP_LIME_BINDER_PALLET_ID),
    'the existing mixer supply policy plans the exact locally-produced binder from the binder pallet');
  const cleanHurdRequirement = world.recipes[construction.HEMP_LIME_MIXING_RECIPE_ID].inputs.find(input => input.definitionId === construction.HEMP_LIME_CLEAN_HURD_ID);
  const binderRequirement = world.recipes[construction.HEMP_LIME_MIXING_RECIPE_ID].inputs.find(input => input.definitionId === construction.HEMP_LIME_BINDER_ID);
  const mixerWaterRequirement = world.recipes[construction.HEMP_LIME_MIXING_RECIPE_ID].inputs.find(input => input.definitionId === compost.PHYSICAL_COMPOST_WATER_ITEM_ID);
  verify(core.matchesPhysicalRecipeInput(binderOnPallet, binderRequirement), 'the real local binder passes the existing mixer recipe profile gate');
  const cleanHurdLots = Object.values(world.items).filter(item => item.definitionId === construction.HEMP_LIME_CLEAN_HURD_ID
    && item.location.kind === 'container' && core.matchesPhysicalRecipeInput(item, cleanHurdRequirement));
  verify(cleanHurdLots.length >= 2, 'at least two real field-derived clean hurd ItemEntities are available for the mixer');
  const usableWaterItems = itemsIn(construction.HEMP_LIME_WATER_RESERVOIR_ID).filter(item => item.definitionId === compost.PHYSICAL_COMPOST_WATER_ITEM_ID
    && item.quantity - core.getReservedItemQuantity(world, item.id) >= 500
    && core.matchesPhysicalRecipeInput(item, mixerWaterRequirement));
  verify(usableWaterItems.length > 0, 'the real delivered water ItemEntity passes the mixer water requirement');
  verify(mixerRequests.some(request => cleanHurdLots.some(item => item.id === request.itemId))
    && mixerRequests.some(request => usableWaterItems.some(item => item.id === request.itemId)),
  'the mixer supply plan also resolves clean hurd and process water from real physical source containers');

  verify(world.limeIndustry.quarry.extractedMassGrams > 0
    && world.limeIndustry.quarry.remainingReserveGrams < lime.PHYSICAL_LIME_QUARRY_RESERVE_GRAMS,
  'the finite quarry reserve was actually debited by real extraction jobs');
  verify(quarryItemIds.size >= 2 || world.events.some(event => event.type === 'LimestoneExtracted' && event.entityIds.some(id => id.startsWith('limestone-quarry-stone:'))),
    'the scenario recorded real limestone extraction entities');
  verify(cropIds.every(id => world.agriculture.crops[id]?.stage === 'harvested'), 'all planted crops remain recorded as harvested');
  verify(harvestIds.every(id => world.items[id]?.provenance.some(value => value.startsWith('crop:'))),
    'harvest identity and provenance remain in the world history');
  verify(cropIds.some(cropId => binderOnPallet.provenance.some(value => value === `crop:${cropId}`)),
    'finished binder is connected to one of the original crop identities');
  verify(tickFailures.every(failure => !['NO_ACCESS', 'ITEM_NOT_FOUND', 'WORLD_INVARIANT_FAILED'].includes(failure.code)),
    'the integrated route completes without ownership, missing-item or world-invariant logistics failures');

  const saved = JSON.parse(JSON.stringify(world));
  verify(factory.isValidPhysicalWorldState(saved), 'the final full-chain state survives JSON save/load validation');
  equal(core.validatePhysicalWorldInvariants(saved).length, 0, 'the final full-chain state preserves all physical invariants');
  verify(saved.items[binderId].location.containerId === construction.HEMP_LIME_BINDER_PALLET_ID,
    'JSON round-trip preserves the exact binder ItemEntity on the pallet');

  console.log(`Physical lime full-chain integration: ${assertions} assertions passed (tick ${startTick}→${world.worldTick}; ${quarryItemIds.size} observed quarry lots; binder ${binderId}).`);
} finally {
  await rm(buildDirectory, { recursive: true, force: true });
}
