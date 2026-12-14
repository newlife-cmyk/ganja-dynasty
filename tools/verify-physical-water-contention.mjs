import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-water-contention-'));

try {
  const glob = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], {
    cwd: project, encoding: 'utf8',
  });
  if (glob.status !== 0) throw new Error(`could not enumerate simulation modules: ${glob.stderr}`);
  const compile = spawnSync('tsc', [
    '--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node',
    '--skipLibCheck', '--outDir', buildDir, ...glob.stdout.trim().split('\n').filter(Boolean),
  ], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`water contention TypeScript compile failed:\\n${compile.stdout}\\n${compile.stderr}`);

  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const sim = join(buildDir, 'simulation/');
  const factory = require(join(sim, 'physicalWorldFactory.js'));
  const core = require(join(sim, 'physicalWorldCore.js'));
  const food = require(join(sim, 'physicalHouseholdFood.js'));
  const goods = require(join(sim, 'physicalHouseholdGoods.js'));
  const spatial = require(join(sim, 'physicalWorldSpatial.js'));
  const lime = require(join(sim, 'physicalLimeIndustry.js'));
  const automation = require(join(sim, 'physicalWorldAutomation.js'));
  const compost = require(join(sim, 'physicalOrganicCompost.js'));
  const construction = require(join(sim, 'physicalHempConstruction.js'));

  let assertions = 0;
  const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };

  const setSpringQuantity = (state, availableMillilitres) => {
    const spring = state.organicCompost.waterSource;
    return {
      ...state,
      worldVersion: state.worldVersion + 1,
      organicCompost: {
        ...state.organicCompost,
        waterSource: { ...spring, availableMillilitres, version: spring.version + 1 },
      },
    };
  };
  const moveActorAndBag = (state, actorId, bagId, position) => ({
    ...state,
    worldVersion: state.worldVersion + 1,
    actors: { ...state.actors, [actorId]: { ...state.actors[actorId], position: { ...position } } },
    containers: { ...state.containers, [bagId]: {
      ...state.containers[bagId], position: { ...position }, interactionPosition: { ...position },
      version: state.containers[bagId].version + 1,
    } },
  });

  const context = spatial.createBasseRivePhysicalCommandContext();
  let world = factory.createBasseRivePhysicalWorld().state;
  world = food.ensurePhysicalHouseholdFoodInfrastructure(world, [
    { id: 'lime-water-worker-a', village: 'basse_rive', home: 'Maison du Moulin' },
    { id: 'lime-water-worker-b', village: 'basse_rive', home: 'Maison du Moulin' },
  ]);
  world = goods.ensurePhysicalHouseholdGoodsInfrastructure(world);
  equal(world.organicCompost.waterSource.availableMillilitres, 4000, 'fresh spring starts with its finite authored volume');
  equal(world.items[lime.PHYSICAL_LIME_WATER_VESSEL_ITEM_ID]?.location.containerId, lime.PHYSICAL_LIME_QUARRY_TOOLS_ID,
    'the autonomous water vessel begins in its physical tool rack');

  // Assign through the authoritative water-worker scheduler, then use complete
  // automation ticks for travel, source recharge and every subsequent retry.
  const unavailableSecondWorker = ['lime-water-worker-b'];
  const assigned = lime.advancePhysicalLimeWaterWorkers(world, context, unavailableSecondWorker);
  world = assigned.state;
  equal(assigned.assignedJobIds.length, 1, 'the water-worker scheduler assigns one real resident courier job');
  const jobId = assigned.assignedJobIds[0];
  let job = world.limeIndustry.waterWorkerJobs[jobId];
  for (let tick = 0; tick < 20 && job.phase !== 'to-well'; tick += 1) {
    world = automation.advancePhysicalWorldWithAutomation(world, context, {
      unavailableResidentIds: unavailableSecondWorker,
    }).state;
    job = world.limeIndustry.waterWorkerJobs[jobId];
  }
  equal(job.phase, 'to-well', 'the resident has collected the same bucket and started travelling to the natural well');
  const workerBagId = job.workerContainerId;
  equal(world.items[job.vesselItemId]?.location.containerId, workerBagId,
    'the exact physical bucket is in the courier bag before the player draws water');
  equal(world.organicCompost.waterSource.lastRechargeTick, world.worldTick,
    'the natural spring is synchronized to the current logical tick before contention');

  // Prepare the instant of arrival as a deterministic interaction precondition.
  // Route traversal is covered by the normal autonomous-worker integration test;
  // this verifier isolates the shared-source transaction ordering at the well.
  world = setSpringQuantity(world, 2500);
  const sourceAtCompetition = world.organicCompost.waterSource;
  const workerPosition = { ...sourceAtCompetition.interactionPosition, z: sourceAtCompetition.interactionPosition.z + 0.5 };
  world = moveActorAndBag(world, job.actorId, workerBagId, workerPosition);
  job = world.limeIndustry.waterWorkerJobs[jobId];
  const arrivedJob = { ...job, path: [], pathIndex: 0, updatedTick: world.worldTick, version: job.version + 1 };
  world = {
    ...world,
    worldVersion: world.worldVersion + 1,
    limeIndustry: { ...world.limeIndustry, waterWorkerJobs: { ...world.limeIndustry.waterWorkerJobs, [jobId]: arrivedJob } },
  };
  world = moveActorAndBag(world, factory.BUD_ACTOR_ID, factory.BUD_BACKPACK_ID, sourceAtCompetition.interactionPosition);
  const staleExpectedWorldVersion = world.worldVersion;
  const manualCommand = {
    type: 'draw-physical-compost-water',
    commandId: 'water-contention:bud-manual-draw',
    actorId: factory.BUD_ACTOR_ID,
    destinationContainerId: factory.BUD_BACKPACK_ID,
    quantityMillilitres: 1000,
    expectedWorldVersion: world.worldVersion,
  };
  const manualDraw = compost.drawPhysicalCompostWater(world, manualCommand, context);
  check(manualDraw.ok, 'BUD can commit the last 1,000 ml above the shared 1,500 ml source floor');
  world = manualDraw.state;
  equal(world.organicCompost.waterSource.availableMillilitres, 1500,
    'the winning manual transaction leaves exactly the global spring reserve');
  const manualWaterId = manualDraw.receipt.affectedEntityIds.find(id => id.startsWith('compost-water-'));
  check(!!manualWaterId, 'the winning player draw creates one identifiable physical water ItemEntity');
  equal(world.items[manualWaterId].quantity, 1000, 'the manual ItemEntity carries exactly the committed millilitres');
  check(world.items[manualWaterId].provenance.includes(`world-node:${sourceAtCompetition.id}`),
    'the manual lot retains its original well provenance');

  // A worker intent carrying the version from before BUD's commit must not overwrite the newer snapshot.
  const staleAttempt = compost.drawPhysicalCompostWater(world, {
    type: 'draw-physical-compost-water',
    commandId: 'water-contention:stale-worker-intent',
    actorId: factory.BUD_ACTOR_ID,
    destinationContainerId: factory.BUD_BACKPACK_ID,
    quantityMillilitres: 1000,
    expectedWorldVersion: staleExpectedWorldVersion,
    minimumRemainingMillilitres: lime.PHYSICAL_LIME_WATER_SOURCE_RESERVE_ML,
  }, context);
  check(!staleAttempt.ok && staleAttempt.error.code === 'STALE_WORLD_VERSION',
    'a second command based on the pre-commit snapshot is rejected as stale');
  check(staleAttempt.state === world && staleAttempt.state.worldVersion === world.worldVersion,
    'the stale command cannot overwrite or partially mutate the latest physical snapshot');

  // Even a freshly revalidated second draw cannot consume the protected source floor.
  const latestItemsBefore = Object.keys(world.items).length;
  const latestEventsBefore = world.events.length;
  const latestReceiptsBefore = Object.keys(world.receipts).length;
  const revalidatedAttempt = compost.drawPhysicalCompostWater(world, {
    type: 'draw-physical-compost-water',
    commandId: 'water-contention:worker-revalidated-intent',
    actorId: factory.BUD_ACTOR_ID,
    destinationContainerId: factory.BUD_BACKPACK_ID,
    quantityMillilitres: 1000,
    expectedWorldVersion: world.worldVersion,
    minimumRemainingMillilitres: lime.PHYSICAL_LIME_WATER_SOURCE_RESERVE_ML,
  }, context);
  check(!revalidatedAttempt.ok && revalidatedAttempt.error.code === 'WORKSTATION_UNAVAILABLE',
    'a revalidated competing draw is refused when only the 1,500 ml reserve remains');
  check(revalidatedAttempt.state === world
    && Object.keys(world.items).length === latestItemsBefore
    && world.events.length === latestEventsBefore
    && Object.keys(world.receipts).length === latestReceiptsBefore,
    'reserve refusal is atomic: no item, receipt, event or world version is added');

  // The courier is at the well in this same logical tick; its draw must see BUD's committed reserve.
  const sameTickWorkerAttempt = lime.advancePhysicalLimeWaterWorkers(world, context);
  world = sameTickWorkerAttempt.state;
  const blockedJobIds = sameTickWorkerAttempt.blockedJobIds;
  job = world.limeIndustry.waterWorkerJobs[jobId];
  equal(job.phase, 'blocked', 'the real water worker blocks when it reaches a spring at the protected floor');
  equal(job.blockedReason, 'shared-natural-water-reserve-low',
    'the blocked job exposes the source-reserve reason instead of silently completing');
  check(blockedJobIds.includes(jobId), 'the worker tick reports its blocked job ID');
  equal(job.id, jobId, 'blocking preserves the same persistent worker job identity');
  equal(job.vesselItemId, lime.PHYSICAL_LIME_WATER_VESSEL_ITEM_ID,
    'the worker job retains its original bucket identity');
  equal(world.items[job.vesselItemId]?.location.containerId, workerBagId,
    'the same bucket remains physically carried by the worker while blocked');
  check(!job.waterItemId, 'no water lot is attached to the job when the source-floor draw fails');
  equal(world.organicCompost.waterSource.availableMillilitres, 1500,
    'the blocked water job leaves the spring exactly at its protected floor');
  check(!world.events.some(event => event.commandId === `lime-water-draw:${jobId}`),
    'a failed worker draw writes no successful domain event');
  check(!world.receipts[`lime-water-draw:${jobId}`],
    'a failed worker draw creates no successful receipt');
  check(!Object.values(world.items).some(item => item.definitionId === compost.PHYSICAL_COMPOST_WATER_ITEM_ID
    && item.location.kind === 'container' && item.location.containerId === workerBagId),
  'no phantom water ItemEntity is placed in the blocked worker bag');

  // A blocked job, its vessel parent and all event/receipt state survive a real JSON save/load boundary.
  const blockedSave = JSON.parse(JSON.stringify(world));
  check(factory.isValidPhysicalWorldState(blockedSave) && core.validatePhysicalWorldInvariants(blockedSave).length === 0,
    'the blocked worker and exact bucket survive a valid physical-world JSON round-trip');
  equal(blockedSave.limeIndustry.waterWorkerJobs[jobId].blockedReason, 'shared-natural-water-reserve-low',
    'the saved worker retains its explicit water-reserve block reason');
  equal(blockedSave.items[job.vesselItemId].location.containerId, workerBagId,
    'the saved bucket remains in its unique worker-bag parent');

  // The next complete automation tick recharges the spring before retrying the saved blocked worker.
  const rechargeEventsBeforeRetry = blockedSave.events.filter(event => event.type === 'CompostWaterSourceRecharged').length;
  world = automation.advancePhysicalWorldWithAutomation(blockedSave, context, {
    unavailableResidentIds: ['lime-water-worker-a', 'lime-water-worker-b'],
  }).state;
  equal(world.events.filter(event => event.type === 'CompostWaterSourceRecharged').length, rechargeEventsBeforeRetry + 1,
    'one natural automation tick appends exactly one source-recharge event');
  job = world.limeIndustry.waterWorkerJobs[jobId];
  equal(job.id, jobId, 'the original blocked worker job is reused after seepage, not replaced');
  check(job.phase === 'to-reservoir' && !!job.waterItemId,
    'the resident retries from the saved blocked phase and physically draws the newly available water');
  const workerWaterId = job.waterItemId;
  equal(world.items[workerWaterId]?.quantity, 125,
    'the worker draws only the new 125 ml surplus, not the reserved spring floor');
  equal(world.organicCompost.waterSource.availableMillilitres, 1500,
    'the worker consumes only the newly seeped 125 ml and restores the spring to its 1,500 ml floor');
  equal(world.items[workerWaterId]?.location.containerId, workerBagId,
    'the 125 ml draw is carried in the same resident bag before delivery');
  check(world.items[workerWaterId]?.provenance.includes(`world-node:${sourceAtCompetition.id}`),
    'the resumed worker water lot preserves the same natural-well provenance');
  const workerDrawCommandId = `lime-water-draw:${jobId}`;
  check(world.receipts[workerDrawCommandId]?.affectedEntityIds.includes(workerWaterId),
    'the successful autonomous worker transfer is protected by its own persistent command receipt');
  equal(world.events.filter(event => event.commandId === workerDrawCommandId).length, 1,
    'the successful worker draw emits exactly one command event');

  // The courier delivers the exact carried ItemEntity and returns the exact bucket.
  for (let tick = 0; tick < 20 && job.phase !== 'completed'; tick += 1) {
    world = automation.advancePhysicalWorldWithAutomation(world, context, {
      unavailableResidentIds: ['lime-water-worker-a', 'lime-water-worker-b'],
    }).state;
    job = world.limeIndustry.waterWorkerJobs[jobId];
  }
  equal(job.phase, 'completed', 'the resident finishes delivery and returns the bucket after the reserve recovers');
  equal(world.items[workerWaterId]?.location.containerId, construction.HEMP_LIME_WATER_RESERVOIR_ID,
    'the exact worker water ItemEntity reaches the real lime-yard reservoir');
  equal(world.items[workerWaterId]?.quantity, 125,
    'delivery preserves the exact quantity drawn after the reserve recovery');
  equal(world.items[workerWaterId]?.ownerId, lime.PHYSICAL_LIME_YARD_OWNER,
    'the water lot changes to community ownership only after delivery commits');
  equal(world.items[job.vesselItemId]?.location.containerId, lime.PHYSICAL_LIME_QUARRY_TOOLS_ID,
    'the exact bucket is returned to the communal rack after the successful trip');
  check(world.organicCompost.waterSource.availableMillilitres >= 1500,
    'the natural spring never falls below the protected floor during the delivery route');
  equal(world.events.filter(event => event.type === 'HempLimeWaterStocked' && event.itemId === workerWaterId).length, 1,
    'the same delivered ItemEntity emits one stocking event');
  equal(world.events.filter(event => event.type === 'LimeWaterWorkerJobCompleted' && event.jobId === jobId).length, 1,
    'the persistent courier job completes once');
  equal(world.items[manualWaterId]?.location.containerId, factory.BUD_BACKPACK_ID,
    'BUD keeps the original manual draw in the backpack while the worker delivery remains distinct');
  check(core.validatePhysicalWorldInvariants(world).length === 0,
    'the complete competing-player/worker sequence preserves every physical-world invariant');

  console.log(JSON.stringify({
    assertions,
    jobId,
    manualWaterId,
    workerWaterId,
    manualQuantityMillilitres: world.items[manualWaterId].quantity,
    workerQuantityMillilitres: world.items[workerWaterId].quantity,
    finalSpringMillilitres: world.organicCompost.waterSource.availableMillilitres,
    worldTick: world.worldTick,
    saveVersion: 14,
    physicalWorldSchemaVersion: world.schemaVersion,
  }, null, 2));
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
