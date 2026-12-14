import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-industrial-preventive-'));
try {
  const listed = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' });
  if (listed.status !== 0) throw new Error(`simulation module enumeration failed: ${listed.stderr}`);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node',
    '--skipLibCheck', '--outDir', buildDir, ...listed.stdout.trim().split('\n').filter(Boolean)], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`preventive maintenance compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const sim = join(buildDir, 'simulation/');
  const factory = require(join(sim, 'physicalWorldFactory.js'));
  const core = require(join(sim, 'physicalWorldCore.js'));
  const commands = require(join(sim, 'physicalWorldCommands.js'));
  const lime = require(join(sim, 'physicalLimeIndustry.js'));
  const maintenance = require(join(sim, 'physicalIndustrialMaintenance.js'));
  const diagnostics = require(join(sim, 'physicalLimeDiagnostics.js'));
  const hauling = require(join(sim, 'physicalWorldHauling.js'));
  const scheduler = require(join(sim, 'physicalHaulingScheduler.js'));
  const spatial = require(join(sim, 'physicalWorldSpatial.js'));
  const automation = require(join(sim, 'physicalWorldAutomation.js'));

  let assertions = 0;
  const verify = (value, message) => { assert.ok(value, message); assertions += 1; };
  const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };
  const valid = state => {
    const errors = core.validatePhysicalWorldInvariants(state);
    assert.equal(errors.length, 0, `world invariants: ${errors.join('; ')}`);
    assertions += 1;
    verify(factory.isValidPhysicalWorldState(JSON.parse(JSON.stringify(state))), 'factory accepts saved preventive-maintenance state');
  };
  const context = spatial.createBasseRivePhysicalCommandContext();
  const machines = [
    lime.PHYSICAL_LIME_KILN_ID,
    lime.PHYSICAL_LIME_SLACKER_ID,
    lime.PHYSICAL_LIME_CRUSHER_ID,
    lime.PHYSICAL_LIME_GRINDER_ID,
  ];
  const policies = maintenance.PHYSICAL_INDUSTRIAL_PREVENTIVE_MAINTENANCE_POLICIES;
  equal(Object.keys(policies).length, 4, 'all four limestone machines have explicit preventive-service policies');
  for (const workstationId of machines) {
    verify(policies[workstationId].conditionThresholdPercent > 55 && policies[workstationId].conditionThresholdPercent < 100,
      `${workstationId} is inspected before the degraded-condition band`);
    verify(policies[workstationId].criticality >= 1 && policies[workstationId].criticality <= 5,
      `${workstationId} has bounded production criticality`);
  }

  // Every machine already below its preventive threshold is caught after loading an older save.
  let world = factory.createBasseRivePhysicalWorld().state;
  const workstations = { ...world.workstations };
  for (const workstationId of machines) {
    const station = workstations[workstationId];
    workstations[workstationId] = { ...station,
      condition: policies[workstationId].conditionThresholdPercent - 0.5,
      operationalStatus: 'ready', version: station.version + 1 };
  }
  world = { ...world, worldVersion: world.worldVersion + 1, workstations };
  world = core.advancePhysicalWorldTick(world, 1);
  world = maintenance.advancePhysicalIndustrialEquipment(world);
  for (const workstationId of machines) {
    const incident = Object.values(world.limeIndustry.equipmentIncidents).find(entry => entry.workstationId === workstationId && entry.status === 'active');
    equal(incident?.reason, 'preventive-maintenance', `${workstationId} gets a persistent preventive incident on first inspection`);
    verify(world.events.some(event => event.type === 'IndustrialMaintenanceRecommended' && event.workstationId === workstationId),
      `${workstationId} writes a durable maintenance recommendation event`);
    const readiness = maintenance.getPhysicalIndustrialMaintenanceReadiness(world, workstationId);
    verify(readiness?.due, `${workstationId} readiness projection recognizes the service window`);
    equal(readiness?.status, 'awaiting-delivery', `${workstationId} parts are reported as waiting for physical delivery to the bench`);
    verify(readiness.parts.every(part => part.availableAtBench === 0 && part.availableInStore + part.quantityInTransit >= part.requiredQuantity),
      `${workstationId} readiness is based on finite spare parts in actual source locations`);
  }
  // Component wear may request service before the grinder's aggregate condition threshold.
  let componentWorld = factory.createBasseRivePhysicalWorld().state;
  const grinderId = lime.PHYSICAL_LIME_GRINDER_ID;
  const grinderStation = componentWorld.workstations[grinderId];
  componentWorld = { ...componentWorld, worldVersion: componentWorld.worldVersion + 1,
    workstations: { ...componentWorld.workstations, [grinderId]: { ...grinderStation, condition: 92, version: grinderStation.version + 1 } },
    limeIndustry: { ...componentWorld.limeIndustry, instrumentation: {
      trackingStartedTick: componentWorld.worldTick, lastProcessedTick: componentWorld.worldTick,
      machines: { [grinderId]: { totalOperatingTicks: 48, currentCycleElapsedTicks: 0,
        grinder: { bearingConditionPercent: 77, beltTensionPercent: 94,
          vibrationRmsMmPerSecond: 2.235, alignmentOffsetMm: 0.21 } } },
    } } };
  const grinderTriggers = maintenance.getPhysicalIndustrialPreventiveMaintenanceTriggers(componentWorld, grinderId);
  verify(grinderTriggers.includes('bearing-condition'), 'bearing wear can trigger service before aggregate machine condition threshold');
  verify(!grinderTriggers.includes('belt-tension'), 'healthy belt tension does not create a false maintenance trigger');
  componentWorld = core.advancePhysicalWorldTick(componentWorld, 1);
  componentWorld = maintenance.advancePhysicalIndustrialEquipment(componentWorld);
  const grinderIncident = Object.values(componentWorld.limeIndustry.equipmentIncidents).find(entry => entry.workstationId === grinderId && entry.status === 'active');
  equal(grinderIncident?.reason, 'preventive-maintenance', 'a component-level bearing threshold opens a preventive service incident');
  const grinderReadiness = maintenance.getPhysicalIndustrialMaintenanceReadiness(componentWorld, grinderId);
  verify(grinderReadiness?.maintenanceTriggers.includes('bearing-condition'), 'readiness identifies the component responsible for service');
  verify(diagnostics.getPhysicalLimeMachineDiagnostics(componentWorld).find(row => row.workstationId === grinderId)
    ?.findings.some(finding => finding.code === 'preventive-maintenance-due' && finding.message.includes('bearing-condition')),
    'the machine diagnostics explain the bearing-based maintenance trigger');
  valid(componentWorld);

  verify(maintenance.advancePhysicalIndustrialEquipment(world) === world,
    'replaying preventive inspection during the same logical tick is idempotent');
  const diagnosticRows = diagnostics.getPhysicalLimeMachineDiagnostics(world);
  for (const row of diagnosticRows) {
    verify(row.maintenanceReadiness?.due, `${row.name} diagnostics include preventive readiness`);
    verify(row.findings.some(finding => finding.code === 'preventive-maintenance-due'), `${row.name} surfaces a preventive maintenance finding`);
    verify(row.findings.some(finding => finding.code === 'preventive-maintenance-blocked'), `${row.name} explains why its service kit is not yet on the bench`);
  }
  valid(world);

  // Multiple due machines share one finite spare store. The supply queue must
  // fan out real ItemEntities to several residents without creating duplicate requests.
  let queuedWorld = factory.createBasseRivePhysicalWorld().state;
  const queuedWorkstations = { ...queuedWorld.workstations };
  for (const workstationId of machines) {
    const station = queuedWorkstations[workstationId];
    queuedWorkstations[workstationId] = {
      ...station,
      condition: policies[workstationId].conditionThresholdPercent - 0.5,
      operationalStatus: 'ready',
      version: station.version + 1,
    };
  }
  queuedWorld = { ...queuedWorld, worldVersion: queuedWorld.worldVersion + 1, workstations: queuedWorkstations };
  queuedWorld = core.advancePhysicalWorldTick(queuedWorld, 1);
  queuedWorld = maintenance.advancePhysicalIndustrialEquipment(queuedWorld);
  equal(Object.values(queuedWorld.limeIndustry.equipmentIncidents).filter(incident => incident.status === 'active').length,
    4, 'the maintenance queue opens one active service incident for every due machine');

  const maintenanceStores = queuedWorld.containers[lime.PHYSICAL_LIME_MAINTENANCE_STORES_ID];
  const workerIds = ['resident:test-maintenance-hauler-01', 'resident:test-maintenance-hauler-02', 'resident:test-maintenance-hauler-03'];
  const workerActors = { ...queuedWorld.actors };
  const workerContainers = { ...queuedWorld.containers };
  for (let index = 0; index < workerIds.length; index += 1) {
    const actorId = workerIds[index];
    const bagId = `maintenance-test-basket-${index + 1}`;
    const position = { ...(maintenanceStores.interactionPosition ?? maintenanceStores.position) };
    workerActors[actorId] = { id: actorId, position, interactionRangeMetres: 1.8 };
    workerContainers[bagId] = {
      id: bagId, kind: 'basket', itemIds: [], capacityMassKg: 24, capacityVolumeLitres: 32,
      maxSlots: 8, access: { policy: 'owner', ownerId: actorId },
      position: { ...position }, interactionPosition: { ...position }, version: 0,
    };
  }
  queuedWorld = { ...queuedWorld, worldVersion: queuedWorld.worldVersion + 1, actors: workerActors, containers: workerContainers };
  const unavailableMechanic = [factory.BASSE_RIVE_COURIER_ACTOR_ID];
  const initialQueue = maintenance.buildIndustrialMaintenanceSupplyPlan(queuedWorld);
  equal(initialQueue.length, 7, 'the four incidents request all seven distinct real spare items in one queue');
  equal(new Set(initialQueue.map(request => request.itemId)).size, 7, 'no spare ItemEntity is requested for two machines');
  equal(new Set(initialQueue.map(request => request.jobId)).size, 7, 'every maintenance delivery receives a stable job identity');
  verify(initialQueue.every(request => request.destinationContainerId === factory.REPAIR_BENCH_INPUT_ID),
    'all queue requests target the physical repair-bench input container');
  const firstQueueDispatch = scheduler.dispatchPhysicalHaulingRequests(
    queuedWorld, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, initialQueue, context,
    Number.MAX_SAFE_INTEGER, unavailableMechanic,
  );
  equal(firstQueueDispatch.assigned.length, 3, 'three available residents receive concurrent physical maintenance deliveries');
  equal(new Set(firstQueueDispatch.assigned.map(job => job.workerActorId)).size, 3,
    'the queue never double-books a resident across maintenance deliveries');
  queuedWorld = firstQueueDispatch.state;
  const inFlightDefinitions = new Set(Object.values(queuedWorld.haulingJobs)
    .filter(job => job.id.startsWith('industrial-maintenance-supply-haul:')
      && ['to-source', 'to-destination', 'blocked'].includes(job.phase))
    .map(job => queuedWorld.items[job.itemId]?.definitionId).filter(Boolean));
  const afterDispatchQueue = maintenance.buildIndustrialMaintenanceSupplyPlan(queuedWorld);
  verify(afterDispatchQueue.every(request => !inFlightDefinitions.has(queuedWorld.items[request.itemId]?.definitionId)),
    'a split source stack already in transit is not requested again for the same definition');
  valid(queuedWorld);

  // Continue dispatching whenever a resident becomes free; the same source item
  // must be visible in the repair-bench container before a mechanic can reserve it.
  for (let tick = 0; tick < 240; tick += 1) {
    queuedWorld = core.advancePhysicalWorldTick(queuedWorld, 1);
    queuedWorld = hauling.advancePhysicalHaulingJobs(queuedWorld, context).state;
    const pending = maintenance.buildIndustrialMaintenanceSupplyPlan(queuedWorld);
    if (pending.length) {
      const dispatched = scheduler.dispatchPhysicalHaulingRequests(
        queuedWorld, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, pending, context,
        Number.MAX_SAFE_INTEGER, unavailableMechanic,
      );
      queuedWorld = dispatched.state;
    }
    const bench = queuedWorld.containers[factory.REPAIR_BENCH_INPUT_ID];
    const deliveredDefinitions = bench.itemIds.map(id => queuedWorld.items[id]?.definitionId).filter(Boolean);
    if (['ferraille', ...Object.values(lime.PHYSICAL_LIME_MAINTENANCE_PARTS).map(part => part.definitionId)]
      .every(definitionId => deliveredDefinitions.includes(definitionId))) break;
  }
  const queuedBench = queuedWorld.containers[factory.REPAIR_BENCH_INPUT_ID];
  const queuedBenchItems = queuedBench.itemIds.map(id => queuedWorld.items[id]).filter(Boolean);
  const requiredDefinitions = ['ferraille', ...Object.values(lime.PHYSICAL_LIME_MAINTENANCE_PARTS).map(part => part.definitionId)];
  for (const definitionId of requiredDefinitions) {
    equal(queuedBenchItems.filter(item => item.definitionId === definitionId && item.location.kind === 'container'
      && item.location.containerId === factory.REPAIR_BENCH_INPUT_ID).length, 1,
      `${definitionId} is physically delivered exactly once to the repair bench`);
  }
  equal(maintenance.buildIndustrialMaintenanceSupplyPlan(queuedWorld).length, 0,
    'fully delivered maintenance queue creates no additional spare requests');
  const savedQueue = JSON.parse(JSON.stringify(queuedWorld));
  verify(factory.isValidPhysicalWorldState(savedQueue), 'multi-worker queue and in-flight/completed delivery state round-trip through JSON');
  valid(queuedWorld);

  // Delivery is concurrent, but the one authored specialist and shared PPE kit
  // serialize the actual repair procedures. All four machines must recover in
  // deterministic priority order with the exact same tools and stock.
  queuedWorld = maintenance.startPhysicalIndustrialMaintenance(queuedWorld);
  let maximumConcurrentRepairs = 0;
  let completedMachineIds = new Set();
  for (let tick = 0; tick < 1_200; tick += 1) {
    queuedWorld = core.advancePhysicalWorldTick(queuedWorld, 1);
    queuedWorld = maintenance.advancePhysicalIndustrialMaintenance(queuedWorld, context);
    queuedWorld = maintenance.startPhysicalIndustrialMaintenance(queuedWorld);
    const activeJobs = Object.values(queuedWorld.limeIndustry.maintenanceJobs ?? {})
      .filter(job => ['to-supplies', 'acquiring-kit', 'to-machine', 'repairing', 'returning-tools', 'blocked'].includes(job.phase));
    maximumConcurrentRepairs = Math.max(maximumConcurrentRepairs, activeJobs.length);
    for (const job of Object.values(queuedWorld.limeIndustry.maintenanceJobs ?? {})) {
      if (job.phase === 'completed') completedMachineIds.add(job.workstationId);
    }
    if (completedMachineIds.size === 4) break;
  }
  equal(maximumConcurrentRepairs, 1, 'one mechanic and one shared lockout kit serialize repair work without overlap');
  equal(completedMachineIds.size, 4, 'the queued mechanic completes all four machine procedures sequentially');
  for (const workstationId of machines) {
    const incident = Object.values(queuedWorld.limeIndustry.equipmentIncidents)
      .find(entry => entry.workstationId === workstationId);
    equal(incident?.status, 'resolved', `${workstationId} incident resolves after its queued physical repair`);
    verify(queuedWorld.workstations[workstationId].condition >= 85
      && queuedWorld.workstations[workstationId].operationalStatus === 'ready',
      `${workstationId} returns to a safe operational condition`);
  }
  verify(Object.values(queuedWorld.limeIndustry.maintenanceJobs ?? {}).every(job => job.phase === 'completed'),
    'all queued maintenance jobs reach a terminal completed state');
  valid(queuedWorld);

  // The real automation loop must not restart a due machine after its current order is absent.
  let autoWorld = factory.createBasseRivePhysicalWorld().state;
  const autoKiln = autoWorld.workstations[lime.PHYSICAL_LIME_KILN_ID];
  autoWorld = { ...autoWorld, worldVersion: autoWorld.worldVersion + 1,
    workstations: { ...autoWorld.workstations, [lime.PHYSICAL_LIME_KILN_ID]: {
      ...autoKiln, condition: policies[lime.PHYSICAL_LIME_KILN_ID].conditionThresholdPercent - 1,
      version: autoKiln.version + 1,
    } } };
  const autoTick = automation.advancePhysicalWorldWithAutomation(autoWorld, context);
  verify(!autoTick.startedWorkOrderIds.some(id => autoTick.state.workOrders[id]?.workstationId === lime.PHYSICAL_LIME_KILN_ID),
    'the authoritative automation loop does not auto-start production while preventive maintenance is due');
  verify(!Object.values(autoTick.state.workOrders).some(order => order.workstationId === lime.PHYSICAL_LIME_KILN_ID && order.status === 'running'),
    'an idle due kiln remains stopped until its preventive incident is resolved');
  const autoReadiness = maintenance.getPhysicalIndustrialMaintenanceReadiness(autoTick.state, lime.PHYSICAL_LIME_KILN_ID);
  verify(autoReadiness?.parts.some(part => part.quantityInTransit > 0), 'readiness detects real parts reserved on an inbound delivery');
  valid(autoTick.state);

  // The kiln is the highest-priority preventive recommendation; true failure outranks all preventive work.
  let requests = maintenance.buildIndustrialMaintenanceSupplyPlan(world);
  verify(requests.length > 0 && requests[0].id.includes(`industrial-preventive:${lime.PHYSICAL_LIME_KILN_ID}`),
    'supply scheduler serves the highest-priority preventive machine first');
  const failureId = 'preview45:crusher:hard-failure';
  const failureIncident = { id: failureId, workstationId: lime.PHYSICAL_LIME_CRUSHER_ID,
    reason: 'wear-threshold', occurredTick: world.worldTick, status: 'active', version: 0 };
  world = { ...world, worldVersion: world.worldVersion + 1,
    limeIndustry: { ...world.limeIndustry, equipmentIncidents: { ...world.limeIndustry.equipmentIncidents, [failureId]: failureIncident } } };
  requests = maintenance.buildIndustrialMaintenanceSupplyPlan(world);
  verify(requests.length > 0 && requests[0].id.includes(failureId), 'a hard equipment failure outranks a preventive recommendation');

  // A due incident blocks a new manual work order, without invalidating a work order already in progress.
  const kilnId = lime.PHYSICAL_LIME_KILN_ID;
  const crusherId = lime.PHYSICAL_LIME_CRUSHER_ID;
  const crusherPolicy = policies[crusherId];
  let single = factory.createBasseRivePhysicalWorld().state;
  const originalCrusher = single.workstations[crusherId];
  const targetCondition = crusherPolicy.conditionThresholdPercent - 0.5;
  const crusherInputId = lime.PHYSICAL_LIME_CRUSHER_INPUT_ID;
  const rawProfile = { stage: 'quarry', grade: 'A', carbonatePercent: 80, silicaAluminaPercent: 16, magnesiumPercent: 4,
    contaminationPpm: 1_200, moisturePercent: 5, particleSizeMm: 140, kilnTemperatureC: 0, kilnResidenceTicks: 0,
    calcinationConversionPercent: 0, co2ReleasedGrams: 0, hydraulicPhaseIndex: 0, freeLimePercent: 0, slakedFractionPercent: 0 };
  const stoneIds = ['preview45:crusher:stone-a', 'preview45:crusher:stone-b'];
  const stoneItems = Object.fromEntries(stoneIds.map(id => [id, { id, definitionId: lime.PHYSICAL_LIMESTONE_RAW_ID, quantity: 1,
    location: { kind: 'container', containerId: crusherInputId }, condition: 100, ownerId: lime.PHYSICAL_LIME_QUARRY_OWNER,
    limeMineralProfile: rawProfile, provenance: [`quarry:test-deposit:${id}`], version: 0 }]));
  const inputContainer = single.containers[crusherInputId];
  single = { ...single, worldVersion: single.worldVersion + 1, items: { ...single.items, ...stoneItems },
    containers: { ...single.containers, [crusherInputId]: { ...inputContainer, itemIds: [...inputContainer.itemIds, ...stoneIds], version: inputContainer.version + 1 } },
    workstations: { ...single.workstations, [crusherId]: { ...originalCrusher, condition: targetCondition, version: originalCrusher.version + 1 } } };
  const startActorId = `automation:${crusherId}`;
  const workOrderId = 'preview45:crusher:current-order';
  const recipeId = lime.PHYSICAL_LIME_CRUSHING_RECIPE_ID;
  const start = commands.executePhysicalWorldDomainCommand(single, {
    type: 'start-work-order', commandId: 'preview45:kiln:current-order:start', actorId: startActorId,
    workstationId: crusherId, recipeId, jobId: workOrderId, batchCount: 1, expectedWorldVersion: single.worldVersion,
  }, context);
  verify(start.ok, `order already committed inside the service window may finish (${start.ok ? '' : start.error.message})`);
  if (!start.ok) throw new Error(start.error.message);
  single = core.advancePhysicalWorldTick(start.state, 1);
  single = maintenance.advancePhysicalIndustrialEquipment(single);
  const currentIncident = Object.values(single.limeIndustry.equipmentIncidents).find(entry => entry.workstationId === crusherId && entry.status === 'active');
  equal(currentIncident?.reason, 'preventive-maintenance', 'live production opens a preventive window');
  equal(currentIncident?.workOrderId, workOrderId, 'the recommendation links the current work order');
  equal(single.workOrders[workOrderId].status, 'running', 'the existing order is not interrupted');
  const secondStart = commands.executePhysicalWorldDomainCommand(single, {
    type: 'start-work-order', commandId: 'preview45:kiln:blocked-second-order', actorId: startActorId,
    workstationId: crusherId, recipeId, jobId: 'preview45:crusher:second-order', batchCount: 1, expectedWorldVersion: single.worldVersion,
  }, context);
  verify(!secondStart.ok && secondStart.error.code === 'MAINTENANCE_REQUIRED', 'new manual production is blocked until preventive service resolves');
  const current = single.workOrders[workOrderId];
  single = core.advancePhysicalWorldTick(single, Math.max(1, current.dueTick - single.worldTick));
  const completed = commands.executePhysicalWorldDomainCommand(single, {
    type: 'complete-recipe', commandId: 'preview45:kiln:finish-current-order', actorId: startActorId,
    workstationId: crusherId, recipeId, jobId: workOrderId, batchCount: 1, expectedWorldVersion: single.worldVersion,
  }, context);
  verify(completed.ok, `current production order can complete during a preventive window (${completed.ok ? '' : completed.error.message})`);
  if (!completed.ok) throw new Error(completed.error.message);
  equal(completed.state.workOrders[workOrderId].status, 'completed', 'current production completes before the mechanic locks out the machine');
  valid(completed.state);

  // A real preventive job must consume the same physical spares, lockout kit and tool as corrective maintenance.
  let repairWorld = factory.createBasseRivePhysicalWorld().state;
  const repairStation = repairWorld.workstations[kilnId];
  repairWorld = { ...repairWorld, worldVersion: repairWorld.worldVersion + 1,
    workstations: { ...repairWorld.workstations, [kilnId]: { ...repairStation, condition: targetCondition, version: repairStation.version + 1 } } };
  repairWorld = core.advancePhysicalWorldTick(repairWorld, 1);
  repairWorld = maintenance.advancePhysicalIndustrialEquipment(repairWorld);
  const repairIncident = Object.values(repairWorld.limeIndustry.equipmentIncidents).find(entry => entry.workstationId === kilnId && entry.status === 'active');
  verify(!!repairIncident && repairIncident.reason === 'preventive-maintenance', 'the kiln preventive incident persists before physical dispatch');
  let assignedPartCount = 0;
  let completedJob;
  let observedInProgressReadiness = false;
  for (let tick = 0; tick < 220; tick += 1) {
    repairWorld = core.advancePhysicalWorldTick(repairWorld, 1);
    repairWorld = hauling.advancePhysicalHaulingJobs(repairWorld, context).state;
    repairWorld = maintenance.advancePhysicalIndustrialMaintenance(repairWorld, context);
    const supply = maintenance.buildIndustrialMaintenanceSupplyPlan(repairWorld);
    if (supply.length) {
      const dispatch = scheduler.dispatchPhysicalHaulingRequests(repairWorld, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, supply, context, 1);
      assignedPartCount += dispatch.assigned.length;
      repairWorld = dispatch.state;
    }
    repairWorld = maintenance.startPhysicalIndustrialMaintenance(repairWorld);
    repairWorld = maintenance.advancePhysicalIndustrialMaintenance(repairWorld, context);
    const activeReadiness = maintenance.getPhysicalIndustrialMaintenanceReadiness(repairWorld, kilnId);
    if (activeReadiness?.status === 'in-progress' && activeReadiness.maintenanceJobId) observedInProgressReadiness = true;
    completedJob = Object.values(repairWorld.limeIndustry.maintenanceJobs ?? {}).find(job => job.workstationId === kilnId && job.phase === 'completed');
    if (completedJob) break;
  }
  verify(assignedPartCount >= 2, 'both kiln spare parts are physically dispatched from the finite store');
  verify(!!completedJob, 'preventive kiln repair completes through physical haul, skill, tool and lockout procedures');
  verify(observedInProgressReadiness, 'read-only readiness identifies the mechanic assignment while a preventive repair is active');
  equal(repairWorld.limeIndustry.equipmentIncidents[repairIncident.id].status, 'resolved', 'completed preventive work resolves the original incident');
  verify(repairWorld.workstations[kilnId].condition >= 85 && repairWorld.workstations[kilnId].operationalStatus === 'ready',
    'completed preventive repair restores operational condition');
  verify(repairWorld.events.some(event => event.type === 'IndustrialMaintenanceCompleted' && event.incidentId === repairIncident.id),
    'completed preventive maintenance is represented in the event history');
  valid(repairWorld);

  console.log(`Physical industrial preventive maintenance: ${assertions} assertions passed (four policies, readiness, priority, safe window, physical kiln repair, save validation).`);
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
