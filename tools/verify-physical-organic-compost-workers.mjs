import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-compost-workers-'));
try {
  const files = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir, ...files], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`compost worker TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
  const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
  const villages = require(join(buildDir, 'simulation/villages.js'));
  const food = require(join(buildDir, 'simulation/physicalHouseholdFood.js'));
  const goods = require(join(buildDir, 'simulation/physicalHouseholdGoods.js'));
  const compost = require(join(buildDir, 'simulation/physicalOrganicCompost.js'));
  const workers = require(join(buildDir, 'simulation/physicalOrganicCompostWorkers.js'));
  const automation = require(join(buildDir, 'simulation/physicalWorldAutomation.js'));
  const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
  const ctx = spatial.createBasseRivePhysicalCommandContext();
  let assertions = 0;
  const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };

  const community = villages.initialVillageWorld();
  const fixture = () => {
    let state = factory.createBasseRivePhysicalWorld().state;
    state = food.ensurePhysicalHouseholdFoodInfrastructure(state, community.residents);
    state = goods.ensurePhysicalHouseholdGoodsInfrastructure(state);
    return state;
  };
  const addItem = (state, containerId, item) => {
    const container = state.containers[containerId];
    return { ...state, worldVersion: state.worldVersion + 1,
      items: { ...state.items, [item.id]: item },
      containers: { ...state.containers, [containerId]: { ...container, itemIds: [...container.itemIds, item.id], version: container.version + 1 } } };
  };
  const addBatch = (state, id, moisture = 40, aerationDebt = 0) => {
    const output = state.containers[compost.PHYSICAL_COMPOST_OUTPUT_ID];
    const definition = state.definitions[compost.PHYSICAL_COMPOST_ITEM_ID];
    const item = { id, definitionId: compost.PHYSICAL_COMPOST_ITEM_ID, quantity: 1,
      location: { kind: 'container', containerId: output.id }, condition: 100, moisturePercent: moisture,
      massKgPerUnit: definition.unitMassKg, quality: 72, provenance: ['fixture:clean-hemp-compost'], version: 0 };
    state = addItem(state, output.id, item);
    const total = definition.unitMassKg * 1000;
    const water = total * moisture / 100;
    const batch = { itemId: id, stationId: compost.PHYSICAL_COMPOST_STATION_ID,
      recipeId: compost.PHYSICAL_COMPOST_RECIPE_HULLS, stage: 'active', moisturePercent: moisture,
      temperatureC: 42, maturityPercent: 0, contaminationGrade: 'clean', contaminationReasons: [],
      turnCount: 0, aerationDebt, startedTick: state.worldTick, lastUpdatedTick: state.worldTick,
      dryMassGramsPerUnit: total - water, waterMassGramsPerUnit: water, version: 0 };
    return { ...state, worldVersion: state.worldVersion + 1,
      organicCompost: { ...state.organicCompost, batches: { ...state.organicCompost.batches, [id]: batch } } };
  };
  const rackId = compost.PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID;
  const addEquipment = (state, ids = ['test-garden-tool', 'test-water-vessel']) => {
    const rack = state.containers[rackId];
    const items = {};
    const itemIds = [];
    for (const [id, definitionId] of [[ids[0], compost.PHYSICAL_COMPOST_GARDEN_TOOL_ID], [ids[1], compost.PHYSICAL_COMPOST_WATER_VESSEL_ID]]) {
      items[id] = { id, definitionId, quantity: 1, location: { kind: 'container', containerId: rack.id },
        condition: 100, ownerId: 'community:compost-yard', provenance: ['test:real-equipment-fixture'], version: 0 };
      itemIds.push(id);
    }
    return { ...state, worldVersion: state.worldVersion + 1, items: { ...state.items, ...items },
      containers: { ...state.containers, [rack.id]: { ...rack, itemIds: [...rack.itemIds, ...itemIds], version: rack.version + 1 } } };
  };

  let world = fixture();
  check(world.containers[rackId]?.itemIds.length === 0,
    'the new maintenance equipment rack starts physically empty; migration creates no tools or vessels');
  check(world.definitions[compost.PHYSICAL_COMPOST_WATER_VESSEL_ID]?.tags.includes('tool:water-container'),
    'watering vessel is a catalogue definition and not automatically instantiated stock');
  check(core.validatePhysicalWorldInvariants(world).length === 0,
    `empty equipment rack and saved worker registries preserve invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);

  // Without a tool, a low-moisture compost lot is observed but no resident or stock is invented.
  const noStockLot = 'compost-worker-no-stock-lot';
  world = addBatch(world, noStockLot, 40);
  const noStock = workers.advancePhysicalOrganicCompostWorkers(world, ctx);
  world = noStock.state;
  check(noStock.assignedJobIds.length === 0 && world.organicCompost.workerNotices[noStockLot]?.reason === 'missing-tool',
    'worker scheduler records missing tool instead of fabricating equipment or assigning an impossible order');
  check(!Object.values(world.items).some(item => item.definitionId === compost.PHYSICAL_COMPOST_WATER_ITEM_ID),
    'inspection without equipment does not create a water ItemEntity');

  // A quarantined compost lot is never assigned even when tools and a worker exist.
  let quarantineWorld = fixture();
  quarantineWorld = addEquipment(quarantineWorld, ['quarantine-tool', 'quarantine-vessel']);
  const dirtyId = 'compost-worker-quarantined-lot';
  quarantineWorld = addBatch(quarantineWorld, dirtyId, 40);
  const dirtyBatch = { ...quarantineWorld.organicCompost.batches[dirtyId], stage: 'quarantined', contaminationGrade: 'rejected', contaminationReasons: ['fixture:plastic'] };
  quarantineWorld = { ...quarantineWorld, worldVersion: quarantineWorld.worldVersion + 1,
    organicCompost: { ...quarantineWorld.organicCompost, batches: { ...quarantineWorld.organicCompost.batches, [dirtyId]: dirtyBatch } } };
  const quarantineTick = workers.advancePhysicalOrganicCompostWorkers(quarantineWorld, ctx);
  quarantineWorld = quarantineTick.state;
  check(quarantineTick.assignedJobIds.length === 0 && quarantineWorld.organicCompost.workerNotices[dirtyId]?.reason === 'quarantined',
    'quarantined compost remains isolated and is never assigned to a maintenance worker');

  const cleanId = 'compost-worker-clean-hydration-lot';
  world = fixture();
  world = addEquipment(world);
  world = addBatch(world, cleanId, 40);
  const beforeSource = world.organicCompost.waterSource.availableMillilitres;
  const beforeWaterTick = world.worldTick;
  const beforeBagItemCount = Object.values(world.items).length;
  const firstTick = automation.advancePhysicalWorldWithAutomation(world, ctx);
  world = firstTick.state;
  check(firstTick.assignedCompostWorkerJobIds.length === 1,
    'one free resident receives a persistent compost hydration order when exact physical prerequisites are stocked');
  const jobId = firstTick.assignedCompostWorkerJobIds[0];
  let job = world.organicCompost.workerJobs[jobId];
  check(job.phase === 'to-equipment' && world.organicCompost.batches[cleanId].maintenanceJobId === jobId,
    'assignment locks the exact compost ItemEntity and begins an A* route to the equipment rack');
  check(world.events.some(event => event.type === 'CompostWorkerJobAssigned' && event.jobId === jobId),
    'worker assignment is recorded as an auditable physical-world event');
  const workerId = job.residentId;
  const workerActorId = job.actorId;
  const bagId = job.workerContainerId;
  check(world.containers[bagId]?.access.ownerId === workerActorId,
    'the assigned resident uses their own real physical carry bag');
  check(world.containers[bagId].itemIds.length === 0,
    'the scheduler never takes over a resident bag that already contains goods');
  const attemptedManualTurnState = { ...world, actors: { ...world.actors,
    bud: { ...world.actors.bud, position: { ...compost.PHYSICAL_COMPOST_LAYOUT.output.interactionPosition } } } };
  const competingManualTurn = compost.turnPhysicalCompostBatch(attemptedManualTurnState, {
    type: 'turn-physical-compost', commandId: 'manual-turn-during-autonomous-maintenance', actorId: 'bud',
    itemId: cleanId, toolItemId: 'test-garden-tool', toolContainerId: rackId,
    expectedWorldVersion: attemptedManualTurnState.worldVersion,
  }, ctx);
  check(!competingManualTurn.ok && competingManualTurn.error.code === 'ITEM_RESERVED',
    'a manual player command cannot turn or mutate a lot already reserved by the autonomous resident');

  // Another tick must not dispatch the same actor as a second compost or household trip.
  const busyTick = automation.advancePhysicalWorldWithAutomation(world, ctx);
  world = busyTick.state;
  job = world.organicCompost.workerJobs[jobId];
  check(job.phase === 'to-well' && world.items['test-garden-tool'].location.containerId === bagId
    && world.items['test-water-vessel'].location.containerId === bagId,
    'resident physically borrows the same communal tool and vessel from the rack before going to the well');
  const movingActorPosition = world.actors[workerActorId].position;
  const movingBagPosition = world.containers[bagId].position;
  check(Math.hypot(movingActorPosition.x - movingBagPosition.x, movingActorPosition.z - movingBagPosition.z) < 0.001,
    'the resident carry bag follows the authoritative actor transform during the physical route');
  check(!busyTick.assignedCompostWorkerJobIds.includes(jobId)
    && !busyTick.assignedHaulJobIds.some(id => world.haulingJobs[id]?.workerActorId === workerActorId),
    'an active compost worker is excluded from duplicate haul and compost assignments');

  let guard = 0;
  const seenPhases = new Set(['to-equipment', job.phase]);
  let completed = false;
  while (guard < 10 && !completed) {
    const tick = automation.advancePhysicalWorldWithAutomation(world, ctx);
    world = tick.state;
    job = world.organicCompost.workerJobs[jobId];
    seenPhases.add(job.phase);
    completed = job.phase === 'completed';
    guard += 1;
  }
  check(completed, `resident completes the physical hydration task and returns equipment (phase=${job.phase}, reason=${job.blockedReason ?? 'none'})`);
  check(['to-equipment', 'to-well', 'to-compost', 'return-equipment', 'completed'].every(phase => seenPhases.has(phase)),
    `worker follows every required stage: ${[...seenPhases].join(' -> ')}`);
  const hydrated = world.organicCompost.batches[cleanId];
  check(hydrated.moisturePercent >= 58 && hydrated.moisturePercent < 59,
    'resident hydrates the same persisted compost lot to the target moisture range');
  check(world.items[cleanId].location.kind === 'container' && world.items[cleanId].location.containerId === compost.PHYSICAL_COMPOST_OUTPUT_ID,
    'worker never picks up or replaces the compost lot; the same ItemEntity stays in the maturation yard');
  check(world.items['test-garden-tool'].location.kind === 'container' && world.items['test-garden-tool'].location.containerId === rackId
    && world.items['test-water-vessel'].location.kind === 'container' && world.items['test-water-vessel'].location.containerId === rackId,
    'exact borrowed tool and water-vessel ItemEntities are returned to the shared rack');
  const drawnEvent = world.events.find(event => event.type === 'CompostWaterDrawn' && event.actorId === workerActorId);
  const rechargedSinceStart = world.events.filter(event => event.type === 'CompostWaterSourceRecharged' && event.worldTick > beforeWaterTick)
    .reduce((total, event) => total + (event.quantity ?? 0), 0);
  const allDrawsSinceStart = world.events.filter(event => event.type === 'CompostWaterDrawn' && event.worldTick > beforeWaterTick);
  const totalPhysicalDrawn = allDrawsSinceStart.reduce((total, event) => total + (event.quantity ?? 0), 0);
  check(!!drawnEvent && world.organicCompost.waterSource.availableMillilitres === beforeSource + rechargedSinceStart - totalPhysicalDrawn,
    'the natural spring reconciles every real compost and lime-yard draw against recharge; no consumer receives virtual water');
  const waterItems = Object.values(world.items).filter(item => item.definitionId === compost.PHYSICAL_COMPOST_WATER_ITEM_ID);
  check(waterItems.some(item => item.location.kind === 'consumed')
    && waterItems.some(item => item.location.kind === 'container' && item.location.containerId === 'basse-rive-hemp-lime-water-reservoir'),
    'compost consumes its own drawn water ItemEntity while the lime-yard worker stores a distinct real water ItemEntity in the shared industrial reservoir');
  check(Object.values(world.limeIndustry?.waterWorkerJobs ?? {}).some(job => job.phase === 'completed'),
    'the autonomous lime-water worker completes its own persisted supply trip without taking the compost worker or its tools');
  check(world.items['test-garden-tool'].condition === 100,
    'watering does not wear the garden tool when no turning action occurred');
  check(world.events.some(event => event.type === 'CompostBatchHydrated' && event.actorId === workerActorId)
    && world.events.some(event => event.type === 'CompostWorkerJobCompleted' && event.jobId === jobId),
    'watering and worker completion are committed by the resident actor and audited');
  check(core.validatePhysicalWorldInvariants(world).length === 0,
    `completed autonomous hydration preserves world invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);
  check(world.items['test-garden-tool'].location.kind === 'container' && world.items['test-water-vessel'].location.kind === 'container'
    && Object.values(world.containers).some(container => container.itemIds.includes('test-garden-tool'))
    && Object.values(world.containers).some(container => container.itemIds.includes('test-water-vessel')),
    'both equipment item IDs remain unique and stored in one real container each');
  check(Object.values(world.items).length > beforeBagItemCount,
    'only the well-draw transaction adds a physical water ItemEntity; no duplicate equipment is minted');

  // A turn-only maintenance order uses the real garden tool and wears it once.
  let turnWorld = fixture();
  const turnRack = turnWorld.containers[rackId];
  const turnTool = { id: 'turn-garden-tool', definitionId: compost.PHYSICAL_COMPOST_GARDEN_TOOL_ID, quantity: 1,
    location: { kind: 'container', containerId: rackId }, condition: 100, ownerId: 'community:compost-yard',
    provenance: ['test:real-turn-tool'], version: 0 };
  turnWorld = { ...turnWorld, worldVersion: turnWorld.worldVersion + 1,
    items: { ...turnWorld.items, [turnTool.id]: turnTool },
    containers: { ...turnWorld.containers, [rackId]: { ...turnRack, itemIds: [...turnRack.itemIds, turnTool.id], version: turnRack.version + 1 } } };
  const turnLotId = 'compost-worker-turn-lot';
  turnWorld = addBatch(turnWorld, turnLotId, 55, 5);
  const turnAssignment = workers.advancePhysicalOrganicCompostWorkers(turnWorld, ctx);
  turnWorld = turnAssignment.state;
  check(turnAssignment.assignedJobIds.length === 1, 'aeration debt creates a turn order without requiring a water vessel');
  const turnJobId = turnAssignment.assignedJobIds[0];
  let turnJob = turnWorld.organicCompost.workerJobs[turnJobId];
  let turnGuard = 0;
  while (turnGuard < 8 && turnJob.phase !== 'completed' && turnJob.phase !== 'blocked') {
    turnWorld = workers.advancePhysicalOrganicCompostWorkers(turnWorld, ctx).state;
    turnJob = turnWorld.organicCompost.workerJobs[turnJobId];
    turnGuard += 1;
  }
  check(turnJob.phase === 'completed' && turnWorld.organicCompost.batches[turnLotId].turnCount === 1,
    `resident physically turns the exact lot once (phase=${turnJob.phase}, reason=${turnJob.blockedReason ?? 'none'})`);
  check(turnWorld.items[turnTool.id].condition === 99 && turnWorld.items[turnTool.id].location.kind === 'container'
    && turnWorld.items[turnTool.id].location.containerId === rackId,
    'turning wears the real garden tool by one point and returns the same tool to the shared rack');
  check(turnWorld.events.some(event => event.type === 'CompostBatchTurned' && event.actorId === turnJob.actorId)
    && turnWorld.events.some(event => event.type === 'CompostWorkerJobCompleted' && event.jobId === turnJobId),
    'the real turn and completed resident order are persisted as physical-world events');
  check(core.validatePhysicalWorldInvariants(turnWorld).length === 0,
    `completed autonomous turning preserves world invariants: ${core.validatePhysicalWorldInvariants(turnWorld).join('; ')}`);

  // Over-wet batches are flagged for drying/inspection, never flooded by the worker.
  let wetWorld = fixture();
  wetWorld = addEquipment(wetWorld, ['wet-garden-tool', 'wet-water-vessel']);
  wetWorld = addBatch(wetWorld, 'compost-worker-too-wet-lot', 75);
  const wetTick = workers.advancePhysicalOrganicCompostWorkers(wetWorld, ctx);
  check(wetTick.assignedJobIds.length === 0
    && wetTick.state.organicCompost.workerNotices['compost-worker-too-wet-lot']?.reason === 'too-wet',
    'over-wet compost is flagged for attention and never assigned an automatic watering order');

  // Scheduler excludes residents already committed by caller policy (e.g. children, shift workers).
  let excludedWorld = fixture();
  excludedWorld = addEquipment(excludedWorld, ['excluded-tool', 'excluded-vessel']);
  excludedWorld = addBatch(excludedWorld, 'compost-worker-no-free-resident-lot', 40);
  const allResidents = Object.keys(excludedWorld.householdFood.residents);
  const excluded = workers.advancePhysicalOrganicCompostWorkers(excludedWorld, ctx, allResidents);
  check(excluded.assignedJobIds.length === 0 && excluded.state.organicCompost.workerNotices['compost-worker-no-free-resident-lot']?.reason === 'no-worker',
    'no-worker notice is persisted when all residents are excluded or committed to another activity');

  // The stock interface also enforces actual item identity/ownership in store; here we verify worker JSON roundtrip + v14 schema.
  const roundTrip = JSON.parse(JSON.stringify(world));
  check(roundTrip.organicCompost.workerJobs[jobId].phase === 'completed'
    && roundTrip.items['test-garden-tool'].location.containerId === rackId
    && roundTrip.organicCompost.waterSource.availableMillilitres === world.organicCompost.waterSource.availableMillilitres,
    'completed worker jobs, equipment custody and spring reserve survive JSON save/load');
  check(world.schemaVersion === 1 && core.validatePhysicalWorldInvariants(roundTrip).length === 0,
    'autonomous maintenance remains additive on SAVE_VERSION=14 / physicalWorld.schemaVersion=1');

  console.log(JSON.stringify({ assertions, jobId, workerId, phaseHistory: [...seenPhases],
    finalMoisturePercent: hydrated.moisturePercent, netSpringReserveDebitMl: beforeSource - world.organicCompost.waterSource.availableMillilitres,
    toolReturned: world.items['test-garden-tool'].location.containerId, vesselReturned: world.items['test-water-vessel'].location.containerId,
    autonomousTurnCount: turnWorld.organicCompost.batches[turnLotId].turnCount, turnToolCondition: turnWorld.items[turnTool.id].condition,
    saveVersion: core.SAVE_VERSION, worldSchemaVersion: world.schemaVersion }, null, 2));
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
