import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-industrial-maintenance-'));
try {
  const listed = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' });
  if (listed.status !== 0) throw new Error(`simulation module enumeration failed: ${listed.stderr}`);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node',
    '--skipLibCheck', '--outDir', buildDir, ...listed.stdout.trim().split('\n').filter(Boolean)], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`industrial maintenance compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const sim = join(buildDir, 'simulation/');
  const factory = require(join(sim, 'physicalWorldFactory.js'));
  const core = require(join(sim, 'physicalWorldCore.js'));
  const commands = require(join(sim, 'physicalWorldCommands.js'));
  const spatial = require(join(sim, 'physicalWorldSpatial.js'));
  const lime = require(join(sim, 'physicalLimeIndustry.js'));
  const maintenance = require(join(sim, 'physicalIndustrialMaintenance.js'));
  const hauling = require(join(sim, 'physicalWorldHauling.js'));
  const scheduler = require(join(sim, 'physicalHaulingScheduler.js'));
  const navigation = require(join(sim, 'localPedestrianNavigation.js'));

  let assertions = 0;
  const verify = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };
  const near = (actual, expected, tolerance, message) => { assert.ok(Math.abs(actual - expected) <= tolerance, `${message} (actual=${actual}, expected=${expected})`); assertions += 1; };
  const validWorld = (state, message) => {
    const errors = core.validatePhysicalWorldInvariants(state);
    assert.equal(errors.length, 0, `${message}: ${errors.join('; ')}`);
    assertions += 1;
  };

  const context = spatial.createBasseRivePhysicalCommandContext();
  let world = factory.createBasseRivePhysicalWorld().state;
  const stationId = lime.PHYSICAL_LIME_CRUSHER_ID;
  const inputId = lime.PHYSICAL_LIME_CRUSHER_INPUT_ID;
  const outputId = lime.PHYSICAL_LIME_CRUSHER_OUTPUT_ID;
  const station = world.workstations[stationId];
  verify(!!world.actors[factory.BASSE_RIVE_COURIER_ACTOR_ID] && !!world.containers[factory.BASSE_RIVE_COURIER_BASKET_ID],
    'the authored Basse-Rive maintenance courier and its real basket exist');
  verify(world.items[factory.SCRAP_WORLD_ITEM_ID]?.location.kind === 'world', 'the repair spare starts as a real salvage pile in the world');
  verify(world.items[factory.REPAIR_WRENCH_ITEM_ID]?.location.kind === 'container'
    && world.items[factory.REPAIR_WRENCH_ITEM_ID].location.containerId === factory.REPAIR_BENCH_TOOLS_ID,
  'the reusable mechanical wrench is an existing physical bench tool');
  const wearProfile = maintenance.PHYSICAL_INDUSTRIAL_WEAR_PER_RUNNING_TICK;
  equal(Object.keys(wearProfile).length, 4, 'wear is configured independently for all four lime-industry machines');
  for (const id of [lime.PHYSICAL_LIME_CRUSHER_ID, lime.PHYSICAL_LIME_KILN_ID, lime.PHYSICAL_LIME_SLACKER_ID, lime.PHYSICAL_LIME_GRINDER_ID]) {
    verify(Number.isFinite(wearProfile[id]) && wearProfile[id] > 0, `${id} has a deterministic positive wear rate`);
  }

  // The crusher order consumes two authored-quality quarry stones; this scenario
  // isolates failure/maintenance rather than seeding the preceding quarry vertical.
  const rawProfile = { stage: 'quarry', grade: 'A', carbonatePercent: 80, silicaAluminaPercent: 16, magnesiumPercent: 4,
    contaminationPpm: 1_200, moisturePercent: 5, particleSizeMm: 140, kilnTemperatureC: 0, kilnResidenceTicks: 0,
    calcinationConversionPercent: 0, co2ReleasedGrams: 0, hydraulicPhaseIndex: 0, freeLimePercent: 0, slakedFractionPercent: 0 };
  const stoneIds = ['v41-crusher-stone-a', 'v41-crusher-stone-b'];
  const stones = Object.fromEntries(stoneIds.map(id => [id, { id, definitionId: lime.PHYSICAL_LIMESTONE_RAW_ID, quantity: 1,
    location: { kind: 'container', containerId: inputId }, condition: 100, ownerId: lime.PHYSICAL_LIME_QUARRY_OWNER,
    limeMineralProfile: rawProfile, provenance: [`quarry:test-deposit:${id}`], version: 0 }]));
  const input = world.containers[inputId];
  const crusherOutput = world.containers[outputId];
  world = { ...world, worldVersion: world.worldVersion + 1, items: { ...world.items, ...stones },
    containers: { ...world.containers,
      [inputId]: { ...input, itemIds: [...input.itemIds, ...stoneIds], version: input.version + 1 },
      [outputId]: { ...crusherOutput, capacityMassKg: 80, capacityVolumeLitres: 80, maxSlots: 20 },
    }, workstations: { ...world.workstations,
      [stationId]: { ...station, condition: 12, operationalStatus: 'degraded', version: station.version + 1 },
    } };
  validWorld(world, 'crusher is prepared with two real-profile physical stone items and low equipment condition');

  // Preventive service opens above the degraded band and waits for the current order.
  let degradedProbe = { ...world, workstations: { ...world.workstations,
    [stationId]: { ...world.workstations[stationId], condition: 56, operationalStatus: 'ready' },
  } };
  const preventiveStart = commands.executePhysicalWorldDomainCommand(degradedProbe, {
    type: 'start-work-order', commandId: 'v45-maintenance:preventive-probe:start', actorId: `automation:${stationId}`,
    workstationId: stationId, recipeId: lime.PHYSICAL_LIME_CRUSHING_RECIPE_ID, jobId: 'v45-maintenance:preventive-probe',
    batchCount: 1, expectedWorldVersion: degradedProbe.worldVersion,
  }, context);
  verify(preventiveStart.ok, 'a machine may finish the order already committed when its preventive threshold is crossed');
  if (!preventiveStart.ok) throw new Error(preventiveStart.error.message);
  degradedProbe = core.advancePhysicalWorldTick(preventiveStart.state, 1);
  degradedProbe = maintenance.advancePhysicalIndustrialEquipment(degradedProbe);
  equal(degradedProbe.workstations[stationId].operationalStatus, 'ready', 'preventive inspection occurs before the degraded condition band');
  near(degradedProbe.workstations[stationId].condition, 56, .0001, 'preventive recommendation does not add artificial wear while waiting for a safe service window');
  equal(degradedProbe.workOrders['v45-maintenance:preventive-probe'].status, 'running', 'a current order is allowed to finish during the preventive window');
  const preventiveIncident = Object.values(degradedProbe.limeIndustry.equipmentIncidents).find(incident => incident.workstationId === stationId && incident.status === 'active');
  equal(preventiveIncident?.reason, 'preventive-maintenance', 'condition below the station policy creates a preventive incident');
  equal(preventiveIncident?.workOrderId, 'v45-maintenance:preventive-probe', 'the preventive incident remembers the work order that must finish');
  verify(degradedProbe.events.some(event => event.type === 'IndustrialMaintenanceRecommended' && event.workstationId === stationId), 'preventive recommendation emits a persistent event');
  const blockedStart = commands.executePhysicalWorldDomainCommand(degradedProbe, {
    type: 'start-work-order', commandId: 'v45-maintenance:preventive-probe:blocked-start', actorId: `automation:${stationId}`,
    workstationId: stationId, recipeId: lime.PHYSICAL_LIME_CRUSHING_RECIPE_ID, jobId: 'v45-maintenance:preventive-probe:second',
    batchCount: 1, expectedWorldVersion: degradedProbe.worldVersion,
  }, context);
  verify(!blockedStart.ok && blockedStart.error.code === 'MAINTENANCE_REQUIRED', 'a preventive incident blocks additional work orders');
  verify(maintenance.advancePhysicalIndustrialEquipment(degradedProbe) === degradedProbe, 'a preventive inspection cannot be duplicated in the same logical tick');
  const currentOrder = degradedProbe.workOrders['v45-maintenance:preventive-probe'];
  degradedProbe = core.advancePhysicalWorldTick(degradedProbe, Math.max(1, currentOrder.dueTick - degradedProbe.worldTick));
  const finishedCurrentOrder = commands.executePhysicalWorldDomainCommand(degradedProbe, {
    type: 'complete-recipe', commandId: 'v45-maintenance:preventive-probe:complete', actorId: `automation:${stationId}`,
    workstationId: stationId, recipeId: lime.PHYSICAL_LIME_CRUSHING_RECIPE_ID,
    jobId: 'v45-maintenance:preventive-probe', batchCount: 1, expectedWorldVersion: degradedProbe.worldVersion,
  }, context);
  verify(finishedCurrentOrder.ok, 'an active preventive recommendation never prevents the current work order from completing');
  if (!finishedCurrentOrder.ok) throw new Error(finishedCurrentOrder.error.message);
  degradedProbe = finishedCurrentOrder.state;
  equal(degradedProbe.workOrders['v45-maintenance:preventive-probe'].status, 'completed', 'the current order completes cleanly before the mechanic begins maintenance');
  validWorld(degradedProbe, 'preventive service window preserves the current order and invariant-safe reservations');

  const startCommand = { type: 'start-work-order', commandId: 'v41-maintenance:crusher-order:start',
    actorId: `automation:${stationId}`, workstationId: stationId, recipeId: lime.PHYSICAL_LIME_CRUSHING_RECIPE_ID,
    jobId: 'v41-maintenance:crusher-order', batchCount: 1, expectedWorldVersion: world.worldVersion };
  const started = commands.executePhysicalWorldDomainCommand(world, startCommand, context);
  verify(started.ok, `the crusher work order starts before failure: ${started.ok ? '' : started.error.message}`);
  if (!started.ok) throw new Error(started.error.message);
  world = started.state;
  const initialOrder = world.workOrders[startCommand.jobId];
  equal(initialOrder.status, 'running', 'crusher production starts in running state');
  equal(initialOrder.inputReservationIds.length, 2, 'each stone ItemEntity receives its own physical input reservation');
  const reservationIds = [...initialOrder.inputReservationIds];
  const originalReservations = reservationIds.map(id => world.reservations[id]);
  equal(originalReservations.reduce((sum, reservation) => sum + reservation.quantity, 0), 2, 'the work order reserves both stone units before any failure');
  const originalDueTick = initialOrder.dueTick;

  // Failure is deterministic: the first running tick crosses the threshold and pauses the recipe.
  world = core.advancePhysicalWorldTick(world, 1);
  world = maintenance.advancePhysicalIndustrialEquipment(world);
  const failedWorkOrder = world.workOrders[startCommand.jobId];
  equal(world.workstations[stationId].operationalStatus, 'failed', 'crusher enters failed state when condition crosses the failure threshold');
  verify(world.workstations[stationId].condition <= 12, 'crusher condition is at or below the failure threshold');
  equal(failedWorkOrder.status, 'paused', 'the running recipe is paused automatically on equipment failure');
  equal(failedWorkOrder.remainingTicks, world.recipes[lime.PHYSICAL_LIME_CRUSHING_RECIPE_ID].durationTicks - 1,
    'paused order stores the exact remaining production ticks');
  equal(JSON.stringify(failedWorkOrder.inputReservationIds), JSON.stringify(reservationIds), 'paused order retains both original reservation IDs');
  equal(JSON.stringify(reservationIds.map(id => world.reservations[id])), JSON.stringify(originalReservations), 'both input reservations remain byte-for-byte unchanged during the outage');
  verify(world.events.some(event => event.type === 'IndustrialEquipmentFailed' && event.workstationId === stationId), 'failure is written to the event journal');
  verify(world.events.some(event => event.type === 'IndustrialWorkOrderPaused' && event.jobId === startCommand.jobId), 'pause is written to the event journal');
  const sameTickWearReplay = maintenance.advancePhysicalIndustrialEquipment(world);
  verify(sameTickWearReplay === world, 'replaying equipment wear in the same logical tick cannot degrade the machine twice');
  near(world.workstations[stationId].condition, 10.95, .0001, 'same-tick replay preserves the exact one-tick wear amount');
  validWorld(world, 'failed crusher keeps its paused work order and intact reservations');

  // A JSON save while production is paused must preserve the order and the reservation ledger.
  world = JSON.parse(JSON.stringify(world));
  verify(factory.isValidPhysicalWorldState(world), 'factory accepts a paused industrial work order after JSON save/load');
  validWorld(world, 'JSON save/load preserves incident, failure state and paused reservations');

  const layout = require(join(sim, 'physicalLimeIndustryLayout.js')).PHYSICAL_LIME_INDUSTRY_LAYOUT;
  const crusherLayout = layout.stations.find(entry => entry.id === stationId);
  const routeToMachine = navigation.findPedestrianPath(
    [world.containers[factory.REPAIR_BENCH_INPUT_ID].interactionPosition.x, world.containers[factory.REPAIR_BENCH_INPUT_ID].interactionPosition.z],
    [world.containers[inputId].interactionPosition.x, world.containers[inputId].interactionPosition.z], { clearance: .34 });
  verify(!!routeToMachine && routeToMachine.points.length >= 2, 'the mechanic has an authored navigation corridor from the repair bench to the crusher');
  verify(!!crusherLayout, 'the crusher is part of the authored industrial layout');

  let supplyAssigned = false;
  let savedDuringRepair = false;
  let maintenanceCompleted = false;
  for (let tick = 0; tick < 180; tick += 1) {
    world = core.advancePhysicalWorldTick(world, 1);
    world = maintenance.advancePhysicalIndustrialEquipment(world);
    world = hauling.advancePhysicalHaulingJobs(world, context).state;
    world = maintenance.advancePhysicalIndustrialMaintenance(world, context);

    const requests = maintenance.buildIndustrialMaintenanceSupplyPlan(world);
    if (requests.length) {
      const dispatch = scheduler.dispatchPhysicalHaulingRequests(world, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, requests, context);
      if (dispatch.assigned.length) supplyAssigned = true;
      world = dispatch.state;
    }
    world = maintenance.startPhysicalIndustrialMaintenance(world);
    world = maintenance.advancePhysicalIndustrialMaintenance(world, context);

    const jobs = Object.values(world.limeIndustry.maintenanceJobs ?? {});
    const maintenanceJob = jobs.find(job => job.workstationId === stationId);
    if (maintenanceJob?.phase === 'repairing' && !savedDuringRepair) {
      verify(maintenanceJob.kitAcquired === true, 'the mechanic has acquired and reserved the real repair kit before the repair phase');
      const part = world.items[maintenanceJob.sparePartItemId];
      const wrench = world.items[maintenanceJob.toolItemId];
      verify(part.location.kind === 'container' && part.location.containerId === maintenanceJob.workerContainerId,
        'the physical spare part is carried in Mireille’s basket');
      verify(wrench.location.kind === 'container' && wrench.location.containerId === maintenanceJob.workerContainerId,
        'the same physical wrench is carried to the failed machine');
      verify(!!world.reservations[maintenanceJob.sparePartReservationId] && !!world.reservations[maintenanceJob.toolReservationId],
        'maintenance reserves the spare and reusable wrench with two separate reservations');
      const save = JSON.parse(JSON.stringify(world));
      verify(factory.isValidPhysicalWorldState(save), 'factory accepts an in-progress repair job after JSON save/load');
      validWorld(save, 'save/load preserves mechanic, spare, wrench and both maintenance reservations');
      world = save;
      const replay = maintenance.advancePhysicalIndustrialMaintenance(world, context);
      verify(replay === world, 'replaying maintenance in the same world tick cannot consume the spare or advance repair twice');
      equal(replay.limeIndustry.maintenanceJobs[maintenanceJob.id].repairTicksRemaining, maintenanceJob.repairTicksRemaining,
        'same-tick replay leaves repair ticks unchanged');
      savedDuringRepair = true;
    }

    const completed = Object.values(world.limeIndustry.maintenanceJobs ?? {}).find(job => job.workstationId === stationId && job.phase === 'completed');
    if (completed) { maintenanceCompleted = true; break; }
  }

  verify(supplyAssigned, 'the existing logistics dispatcher physically delivered the world salvage to the repair bench');
  verify(savedDuringRepair, 'the scenario saved and restored while the mechanic was actively repairing the crusher');
  verify(maintenanceCompleted, 'the maintenance work order completed through courier movement, repair and tool return');
  const maintenanceJob = Object.values(world.limeIndustry.maintenanceJobs).find(job => job.workstationId === stationId && job.phase === 'completed');
  const incident = world.limeIndustry.equipmentIncidents[maintenanceJob.incidentId];
  const repairedStation = world.workstations[stationId];
  equal(incident.status, 'resolved', 'the original equipment incident is resolved only after the tool is returned');
  equal(repairedStation.operationalStatus, 'ready', 'crusher returns to the ready state after maintenance');
  verify(repairedStation.condition >= 85, 'maintenance restores the station condition above the repair target');
  const returnedWrench = world.items[maintenanceJob.toolItemId];
  equal(returnedWrench.location.containerId, factory.REPAIR_BENCH_TOOLS_ID, 'the exact mechanical wrench is returned to the repair rack');
  equal(returnedWrench.condition, 95, 'repair consumes five durability points from the reusable physical wrench');
  const consumedPart = world.items[maintenanceJob.sparePartItemId];
  equal(consumedPart.location.kind, 'consumed', 'one real ferraille spare is consumed by the repair');
  equal(consumedPart.location.reason, `industrial-maintenance:${stationId}`, 'the spare consumption is explicitly linked to the machine repaired');
  const completedOrder = world.workOrders[startCommand.jobId];
  equal(completedOrder.status, 'running', 'original crusher order automatically resumes after the repair');
  equal(JSON.stringify(completedOrder.inputReservationIds), JSON.stringify(reservationIds), 'resumed order retains the same two reservation IDs');
  equal(JSON.stringify(reservationIds.map(id => world.reservations[id])), JSON.stringify(originalReservations), 'resumed order still holds the same two stone reservations');
  equal(completedOrder.pausedTicks, world.worldTick - failedWorkOrder.pausedAtTick, 'total paused ticks match the actual outage duration');
  equal(completedOrder.dueTick, originalDueTick + completedOrder.pausedTicks, 'production due tick is shifted by exactly the downtime');
  verify(world.events.some(event => event.type === 'IndustrialMaintenanceStarted' && event.workstationId === stationId), 'repair start is journaled once');
  equal(world.events.filter(event => event.type === 'IndustrialMaintenanceCompleted' && event.workstationId === stationId).length, 1,
    'repair completion is journaled exactly once');
  equal(world.events.filter(event => event.type === 'IndustrialWorkOrderResumed' && event.jobId === startCommand.jobId).length, 1,
    'the original work order has one resume event');
  validWorld(world, 'maintenance completion leaves the repaired machine, tool rack, consumed spare and running recipe valid');

  // Restore production with the retained reservation; no input is re-created or debited a second time.
  while (world.worldTick < completedOrder.dueTick) {
    world = core.advancePhysicalWorldTick(world, 1);
    world = maintenance.advancePhysicalIndustrialEquipment(world);
  }
  const completeCommand = { type: 'complete-recipe', commandId: 'v41-maintenance:crusher-order:complete',
    actorId: `automation:${stationId}`, workstationId: stationId, recipeId: lime.PHYSICAL_LIME_CRUSHING_RECIPE_ID,
    jobId: startCommand.jobId, batchCount: 1, expectedWorldVersion: world.worldVersion };
  const complete = commands.executePhysicalWorldDomainCommand(world, completeCommand, context);
  verify(complete.ok, `resumed crusher order completes: ${complete.ok ? '' : complete.error.message}`);
  if (!complete.ok) throw new Error(complete.error.message);
  world = complete.state;
  equal(world.workOrders[startCommand.jobId].status, 'completed', 'resumed production reaches completed exactly once');
  equal(world.events.filter(event => event.type === 'RecipeCompleted' && event.jobId === startCommand.jobId).length, 1,
    'resumed production creates one recipe completion event');
  const afterCompletionEventCount = world.events.length;
  const replayCompletion = commands.executePhysicalWorldDomainCommand(world, completeCommand, context);
  verify(replayCompletion.ok && replayCompletion.receipt.replayed, 'replaying the same completion command returns its idempotent receipt');
  equal(replayCompletion.state.events.length, afterCompletionEventCount, 'replayed completion cannot create duplicate output or events');
  equal(world.containers[outputId].itemIds.map(id => world.items[id]).filter(item => item.definitionId === lime.PHYSICAL_LIMESTONE_KILN_FEED_ID).length,
    2, 'the paused-and-resumed crusher order produces exactly two calibrated stone units');
  verify(world.items[stoneIds[0]].location.kind === 'consumed' && world.items[stoneIds[1]].location.kind === 'consumed',
    'the original two stone ItemEntities are consumed once, after the machine resumes');
  validWorld(world, 'completed crusher order passes all physical world invariants');

  // No real spare means no maintenance assignment and no release of paused production.
  let noSpareWorld = factory.createBasseRivePhysicalWorld({ districtScrapCollected: true }).state;
  const noSpareStation = noSpareWorld.workstations[stationId];
  const noSpareInput = noSpareWorld.containers[inputId];
  const noSpareItems = { ...noSpareWorld.items, ...Object.fromEntries(stoneIds.map(id => [id, { ...stones[id],
    location: { kind: 'container', containerId: inputId } }])) };
  noSpareWorld = { ...noSpareWorld, worldVersion: noSpareWorld.worldVersion + 1, items: noSpareItems,
    containers: { ...noSpareWorld.containers, [inputId]: { ...noSpareInput, itemIds: [...noSpareInput.itemIds, ...stoneIds] } },
    workstations: { ...noSpareWorld.workstations, [stationId]: { ...noSpareStation, condition: 12, operationalStatus: 'degraded' } } };
  const noSpareStart = commands.executePhysicalWorldDomainCommand(noSpareWorld, { ...startCommand,
    commandId: 'v41-maintenance:no-spare:start', jobId: 'v41-maintenance:no-spare:order', expectedWorldVersion: noSpareWorld.worldVersion }, context);
  verify(noSpareStart.ok, 'the spare-shortage branch starts a real recipe before testing failure recovery');
  if (!noSpareStart.ok) throw new Error(noSpareStart.error.message);
  noSpareWorld = core.advancePhysicalWorldTick(noSpareStart.state, 1);
  noSpareWorld = maintenance.advancePhysicalIndustrialEquipment(noSpareWorld);
  noSpareWorld = maintenance.startPhysicalIndustrialMaintenance(noSpareWorld);
  equal(Object.keys(noSpareWorld.limeIndustry.maintenanceJobs ?? {}).length, 0,
    'maintenance cannot start without a physical spare at the repair bench or salvage pallet');
  equal(noSpareWorld.workOrders['v41-maintenance:no-spare:order'].status, 'paused', 'missing spare leaves production safely paused');
  validWorld(noSpareWorld, 'missing-spare branch preserves the paused work order and its inputs');

  console.log(`Physical industrial machine maintenance: ${assertions} assertions passed (crusher order paused at tick ${failedWorkOrder.pausedAtTick}, repaired by ${maintenanceJob.residentId}).`);
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
