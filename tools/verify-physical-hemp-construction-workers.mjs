import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-hemp-builder-'));
try {
  const glob = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' });
  if (glob.status !== 0) throw new Error(`could not enumerate simulation modules: ${glob.stderr}`);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir,
    ...glob.stdout.trim().split('\n').filter(Boolean)], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`builder worker TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
  const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
  const construction = require(join(buildDir, 'simulation/physicalHempConstruction.js'));
  const workers = require(join(buildDir, 'simulation/physicalHempConstructionWorkers.js'));
  const food = require(join(buildDir, 'simulation/physicalHouseholdFood.js'));
  const goods = require(join(buildDir, 'simulation/physicalHouseholdGoods.js'));
  const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
  const automation = require(join(buildDir, 'simulation/physicalWorldAutomation.js'));
  const commands = require(join(buildDir, 'simulation/physicalWorldCommands.js'));

  let assertions = 0;
  const verify = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  let world = factory.createBasseRivePhysicalWorld().state;
  const residents = [
    { id: 'builder-alice', village: 'basse_rive', home: 'Maison du Moulin' },
    { id: 'builder-benoit', village: 'basse_rive', home: 'Maison du Moulin' },
    { id: 'builder-claire', village: 'basse_rive', home: 'Maison du Moulin' },
  ];
  world = food.ensurePhysicalHouseholdFoodInfrastructure(world, residents);
  world = goods.ensurePhysicalHouseholdGoodsInfrastructure(world);
  const site = world.constructionSites[construction.HEMP_LIME_WALL_SITE_ID];
  const stagingId = site.stagingContainerId;
  const staging = world.containers[stagingId];
  const profile = world.recipes[construction.HEMP_LIME_BLOCK_CURING_RECIPE_ID].outputs[0].hempLimeProductProfile;
  const itemIds = ['builder-cured-block-001', 'builder-cured-block-002'];
  const items = { ...world.items };
  for (const itemId of itemIds) items[itemId] = {
    id: itemId, definitionId: construction.HEMP_LIME_CURED_BLOCK_ID, quantity: 1,
    location: { kind: 'container', containerId: stagingId }, condition: 100,
    ownerId: 'community:basse-rive-hemp-lime-yard', hempLimeProductProfile: profile,
    provenance: ['fixture:physical-cured-block'], version: 0,
  };
  world = { ...world, items, containers: { ...world.containers,
    [stagingId]: { ...staging, itemIds: [...staging.itemIds, ...itemIds], version: staging.version + 1 },
  } };

  // Keep worker baskets synchronized with each resident's real home position;
  // routes still begin at the authoritative resident actor location.
  const stagingPoint = staging.interactionPosition ?? staging.position;
  const actors = { ...world.actors };
  const containers = { ...world.containers };
  for (const residentId of ['builder-alice', 'builder-benoit', 'builder-claire']) {
    const actorId = `resident:${residentId}`;
    actors[actorId] = { ...actors[actorId], interactionRangeMetres: 2.2 };
    const bagId = goods.physicalResidentGoodsBagId(residentId);
    containers[bagId] = { ...containers[bagId], position: { ...actors[actorId].position }, interactionPosition: { ...actors[actorId].position } };
  }
  world = { ...world, actors, containers };

  verify(core.validatePhysicalWorldInvariants(world).length === 0,
    'resident builders, real baskets and cured blocks start in a valid physical world');
  const context = spatial.createBasseRivePhysicalCommandContext();
  const tick1 = workers.advancePhysicalHempConstructionWorkers(world, context, ['builder-claire']);
  world = tick1.state;
  verify(tick1.assignedJobIds.length === 2,
    'two available residents are assigned concurrently while the explicitly unavailable resident is excluded');
  const activeJobs = Object.values(world.constructionWorkerJobs).filter(job => ['to-staging', 'to-site'].includes(job.phase));
  verify(activeJobs.length === 2 && new Set(activeJobs.map(job => job.residentId)).size === 2,
    'each builder owns one persisted job and no resident is double-booked');
  verify(new Set(activeJobs.map(job => job.itemId)).size === 2
    && new Set(activeJobs.map(job => job.placementSlotId)).size === 2,
    'two builders reserve distinct physical blocks and distinct wall sockets');
  verify(activeJobs.every(job => world.reservations[job.reservationId]?.jobId === job.id
    && world.reservations[job.reservationId]?.quantity === 1),
    'each persisted builder order reserves exactly one ItemEntity and one socket');
  const assignmentErrors = core.validatePhysicalWorldInvariants(world);
  verify(assignmentErrors.length === 0,
    'the reservation and worker assignment transaction preserves all world invariants');

  // Save/load in the middle of the job before pickup.
  world = JSON.parse(JSON.stringify(world));
  verify(factory.isValidPhysicalWorldState(world) && core.validatePhysicalWorldInvariants(world).length === 0,
    'JSON save/load preserves worker phases, paths, reservations and sockets');

  // Persist after several travel ticks, while both builders are still moving
  // from their home to the staging stockpile.
  for (let tick = 0; tick < 5; tick += 1) {
    world = workers.advancePhysicalHempConstructionWorkers(world, context, ['builder-claire']).state;
  }
  verify(Object.values(world.constructionWorkerJobs).every(job => job.phase === 'to-staging' && job.pathIndex > 1),
    'builders make measurable A* route progress before collecting their blocks');
  world = JSON.parse(JSON.stringify(world));
  verify(factory.isValidPhysicalWorldState(world) && core.validatePhysicalWorldInvariants(world).length === 0,
    'save/load during an active walking leg preserves path index, reservations and exact item location');
  // Continue after reload until both blocks have been carried and installed.
  for (let tick = 0; tick < 20; tick += 1) {
    const result = workers.advancePhysicalHempConstructionWorkers(world, context, ['builder-claire']);
    world = result.state;
    if (Object.values(world.constructionWorkerJobs).filter(job => job.phase === 'completed').length >= 2) break;
  }
  const completedJobs = Object.values(world.constructionWorkerJobs).filter(job => job.phase === 'completed');
  verify(completedJobs.length === 2, 'both autonomous builders reach the wall and complete their placement orders');
  verify(completedJobs.every(job => world.items[job.itemId].location.kind === 'installed'
    && world.items[job.itemId].location.targetEntityId === site.id
    && world.installSockets[job.placementSlotId].installedItemId === job.itemId),
    'the exact same ItemEntity IDs move from staging through each real resident basket into their reserved wall sockets');
  verify(completedJobs.every(job => !world.reservations[job.reservationId]),
    'the block reservation is released atomically after physical installation');
  const placementReplayJob = completedJobs[0];
  const placementCommandId = `construction-builder:place:${placementReplayJob.id}`;
  const placementReceipt = world.receipts[placementCommandId];
  const placementReplay = commands.executePlaceConstructionBlock(world, {
    type: 'place-construction-block', commandId: placementCommandId, actorId: placementReplayJob.actorId,
    itemId: placementReplayJob.itemId, sourceContainerId: placementReplayJob.workerContainerId,
    constructionSiteId: placementReplayJob.siteId, placementSlotId: placementReplayJob.placementSlotId,
    workerJobId: placementReplayJob.id, reservationId: placementReplayJob.reservationId,
    expectedWorldVersion: placementReceipt.resultingWorldVersion - 1,
  }, context);
  verify(placementReplay.ok && placementReplay.receipt.replayed === true
    && placementReplay.state.worldVersion === world.worldVersion,
    'replaying the worker placement command returns its prior receipt without installing a duplicate block');
  verify(itemIds.every(id => world.containers[stagingId].itemIds.includes(id) === false),
    'installed builder blocks no longer remain in the construction stockpile');
  verify(world.constructionSites[site.id].installedBlockCount === 2
    && world.constructionSites[site.id].status === 'in-progress',
    'construction progress is derived from two occupied physical sockets');
  verify(core.validatePhysicalWorldInvariants(world).length === 0,
    'the completed builder trips satisfy every physical-world invariant');

  const pickupEvent = world.events.find(event => event.type === 'ItemTransferred'
    && event.jobId && event.jobId.startsWith('construction-builder:'));
  verify(!!pickupEvent && pickupEvent.entityIds?.some(id => id === pickupEvent.jobId),
    'the pickup event records the persisted builder job and physical entities');
  const completedSave = JSON.parse(JSON.stringify(world));
  verify(factory.isValidPhysicalWorldState(completedSave)
    && completedSave.constructionWorkerJobs && core.validatePhysicalWorldInvariants(completedSave).length === 0,
    'JSON round-trip preserves completed workers, installed blocks and reservation release');

  // Contention case: three residents compete for a single cured block and a
  // single free socket; only one assignment may exist.
  let contentionWorld = factory.createBasseRivePhysicalWorld().state;
  contentionWorld = food.ensurePhysicalHouseholdFoodInfrastructure(contentionWorld, residents);
  contentionWorld = goods.ensurePhysicalHouseholdGoodsInfrastructure(contentionWorld);
  const contentionSite = contentionWorld.constructionSites[construction.HEMP_LIME_WALL_SITE_ID];
  const contentionStaging = contentionWorld.containers[contentionSite.stagingContainerId];
  const contentionBlockId = 'builder-contention-single-block';
  contentionWorld = { ...contentionWorld,
    items: { ...contentionWorld.items, [contentionBlockId]: { id: contentionBlockId,
      definitionId: construction.HEMP_LIME_CURED_BLOCK_ID, quantity: 1,
      location: { kind: 'container', containerId: contentionStaging.id }, condition: 100,
      ownerId: 'community:basse-rive-hemp-lime-yard', hempLimeProductProfile: profile,
      provenance: ['fixture:contention-block'], version: 0 } },
    containers: { ...contentionWorld.containers,
      [contentionStaging.id]: { ...contentionStaging, itemIds: [...contentionStaging.itemIds, contentionBlockId] } } };
  const contention = workers.advancePhysicalHempConstructionWorkers(contentionWorld, context);
  const contentionActive = Object.values(contention.state.constructionWorkerJobs).filter(job => ['to-staging', 'to-site'].includes(job.phase));
  verify(contention.assignedJobIds.length === 1 && contentionActive.length === 1
    && contentionActive[0].itemId === contentionBlockId,
    'two or more available residents contending for one block/socket create exactly one reservation and one builder job');
  verify(core.validatePhysicalWorldInvariants(contention.state).length === 0,
    'single-block contention remains invariant-safe');
  const strandedJob = contentionActive[0];
  const strandedActor = contention.state.actors[strandedJob.actorId];
  const strandedBag = contention.state.containers[strandedJob.workerContainerId];
  const blockedWorld = { ...contention.state, worldVersion: contention.state.worldVersion + 1,
    actors: { ...contention.state.actors, [strandedActor.id]: { ...strandedActor, position: { ...contentionSite.position } } },
    containers: { ...contention.state.containers, [strandedBag.id]: { ...strandedBag,
      position: { ...contentionSite.position }, interactionPosition: { ...contentionSite.position } } },
    constructionWorkerJobs: { ...contention.state.constructionWorkerJobs,
      [strandedJob.id]: { ...strandedJob, path: [], pathIndex: 0, version: strandedJob.version + 1 } } };
  const blockedTick = workers.advancePhysicalHempConstructionWorkers(blockedWorld, context);
  const blockedJob = blockedTick.state.constructionWorkerJobs[strandedJob.id];
  verify(!!blockedJob.blockedReason && blockedJob.phase === 'to-staging'
    && blockedTick.state.reservations[blockedJob.reservationId]
    && blockedTick.state.items[blockedJob.itemId].location.kind === 'container'
    && blockedTick.state.items[blockedJob.itemId].location.containerId === stagingId,
    'a blocked A* start pauses the job without dropping its reservation or teleporting its block');
  verify(core.validatePhysicalWorldInvariants(blockedTick.state).length === 0,
    'a blocked builder retains a valid persisted world state');

  // Exercise the same worker tick from the production automation orchestrator.
  let integratedWorld = factory.createBasseRivePhysicalWorld().state;
  integratedWorld = food.ensurePhysicalHouseholdFoodInfrastructure(integratedWorld, residents);
  integratedWorld = goods.ensurePhysicalHouseholdGoodsInfrastructure(integratedWorld);
  const integratedStaging = integratedWorld.containers[stagingId];
  integratedWorld = { ...integratedWorld, items: { ...integratedWorld.items, [itemIds[0]]: { ...world.items[itemIds[0]], location: { kind: 'container', containerId: stagingId } } },
    containers: { ...integratedWorld.containers, [stagingId]: { ...integratedStaging, itemIds: [...integratedStaging.itemIds, itemIds[0]] } } };
  const integratedTick = automation.advancePhysicalWorldWithAutomation(integratedWorld, context, { unavailableResidentIds: ['builder-claire'] });
  const integratedActive = Object.values(integratedTick.state.constructionWorkerJobs ?? {}).filter(job => ['to-staging', 'to-site'].includes(job.phase));
  verify(integratedTick.assignedConstructionWorkerJobIds.length === 1 && integratedActive.length === 1
    && integratedActive[0].residentId !== 'builder-claire',
    'the main automation tick assigns builders while respecting pre-existing resident unavailability');
  verify(!Object.values(integratedTick.state.haulingJobs ?? {}).some(job => integratedActive.some(worker => job.workerActorId === worker.actorId)),
    'a builder assigned on the same tick is excluded from the hauling dispatcher');

  console.log(JSON.stringify({ assertions, assigned: tick1.assignedJobIds, completed: completedJobs.map(job => job.id),
    installedBlocks: completedSave.constructionSites[site.id].installedBlockCount,
    itemIds: completedJobs.map(job => job.itemId), excludedResident: 'builder-claire', contentionAssignments: contention.assignedJobIds.length, integratedAssignments: integratedTick.assignedConstructionWorkerJobIds.length }));
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
