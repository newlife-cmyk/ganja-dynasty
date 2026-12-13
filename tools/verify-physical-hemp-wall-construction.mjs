import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-hemp-wall-'));
try {
  const glob = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' });
  if (glob.status !== 0) throw new Error(`could not enumerate simulation modules: ${glob.stderr}`);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir,
    ...glob.stdout.trim().split('\n').filter(Boolean)], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`hemp wall TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
  const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
  const commands = require(join(buildDir, 'simulation/physicalWorldCommands.js'));
  const construction = require(join(buildDir, 'simulation/physicalHempConstruction.js'));
  const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
  const nav = require(join(buildDir, 'simulation/localPedestrianNavigation.js'));

  const check = (condition, message) => assert.ok(condition, message);
  let assertions = 0;
  const verify = (condition, message) => { check(condition, message); assertions += 1; };
  let world = factory.createBasseRivePhysicalWorld().state;
  const site = world.constructionSites?.[construction.HEMP_LIME_WALL_SITE_ID];
  const stagingId = construction.HEMP_LIME_SITE_STAGING_ID;
  const staging = world.containers[stagingId];
  verify(!!site && site.requiredBlockCount === 8 && site.placementSocketIds.length === 8,
    'new world contains the persisted 4×2 wall module with exactly eight placement sockets');
  verify(site.status === 'planned' && site.installedBlockCount === 0
    && site.placementSocketIds.every(id => !world.installSockets?.[id]?.installedItemId),
    'wall starts planned with no installed blocks and no pre-populated construction material');
  const preWallSave = { ...world, constructionSites: undefined, installSockets: Object.fromEntries(Object.entries(world.installSockets ?? {}).filter(([id]) => !id.startsWith(`${site.id}:`))) };
  const migratedPreWallSave = construction.ensurePhysicalHempConstructionInfrastructure(preWallSave);
  verify(factory.isValidPhysicalWorldState(migratedPreWallSave)
    && migratedPreWallSave.constructionSites?.[site.id]?.installedBlockCount === 0
    && migratedPreWallSave.constructionSites?.[site.id]?.status === 'planned',
    'an existing save without wall-site fields migrates additively to an empty planned module');
  verify(construction.ensurePhysicalHempConstructionInfrastructure(migratedPreWallSave) === migratedPreWallSave,
    'wall-site migration remains idempotent on a pre-wall save');

  const stageCuredBlock = (state, itemId) => {
    const currentStaging = state.containers[stagingId];
    const item = {
      id: itemId,
      definitionId: construction.HEMP_LIME_CURED_BLOCK_ID,
      quantity: 1,
      location: { kind: 'container', containerId: stagingId },
      condition: 100,
      ownerId: 'community:basse-rive-hemp-lime-yard',
      hempLimeProductProfile: state.recipes[construction.HEMP_LIME_BLOCK_CURING_RECIPE_ID].outputs[0].hempLimeProductProfile,
      provenance: ['fixture:real-hemp-lime-curing-output'],
      version: 0,
    };
    return {
      ...state,
      items: { ...state.items, [itemId]: item },
      containers: { ...state.containers, [stagingId]: { ...currentStaging, itemIds: [...currentStaging.itemIds, itemId], version: currentStaging.version + 1 } },
    };
  };

  const actor = world.actors.bud;
  world = { ...world, actors: { ...world.actors, bud: { ...actor, position: { ...site.accessPosition } } } };
  const accessRoute = nav.findPedestrianPath([staging.interactionPosition.x, staging.interactionPosition.z], [site.accessPosition.x, site.accessPosition.z]);
  verify(!!accessRoute && accessRoute.points.length >= 2,
    'pedestrian A* has a navigable route from the physical staging stockpile to the wall access point');
  const blockedWallRoute = nav.findPedestrianPath([site.accessPosition.x, site.accessPosition.z], [site.position.x, site.position.z]);
  verify(blockedWallRoute === null,
    'the planned wall footprint is reserved as an obstacle and cannot be traversed as a pedestrian shortcut');

  const context = spatial.createBasseRivePhysicalCommandContext();
  const blockIds = Array.from({ length: construction.HEMP_LIME_WALL_BLOCK_COUNT }, (_, index) => `test-cured-wall-block-${String(index + 1).padStart(2, '0')}`);
  for (const blockId of blockIds) world = stageCuredBlock(world, blockId);
  verify(core.validatePhysicalWorldInvariants(world).length === 0,
    'eight genuine individual cured ItemEntities can be staged without violating world invariants');

  const wrongSourceAttempt = commands.executePlaceConstructionBlock(world, {
    type: 'place-construction-block', commandId: 'test:wrong-wall-source', actorId: 'bud', itemId: blockIds[0],
    sourceContainerId: construction.HEMP_LIME_BINDER_PALLET_ID, constructionSiteId: site.id,
    placementSlotId: site.placementSocketIds[0], expectedWorldVersion: world.worldVersion,
  }, context);
  verify(wrongSourceAttempt.ok === false && wrongSourceAttempt.error.code === 'CONSTRUCTION_STAGING_REQUIRED'
    && wrongSourceAttempt.state === world,
    'blocks cannot be installed directly from a production or unrelated stock container');

  const firstSocketId = site.placementSocketIds[0];
  const firstCommand = {
    type: 'place-construction-block',
    commandId: 'test:place-hemp-lime-wall-block-01',
    actorId: 'bud',
    itemId: blockIds[0],
    sourceContainerId: stagingId,
    constructionSiteId: site.id,
    placementSlotId: firstSocketId,
    expectedWorldVersion: world.worldVersion,
  };
  const firstPlacement = commands.executePlaceConstructionBlock(world, firstCommand, context);
  verify(firstPlacement.ok === true, `first cured block placement commits: ${firstPlacement.error?.code ?? 'ok'}`);
  world = firstPlacement.state;
  verify(world.items[blockIds[0]].id === blockIds[0]
    && world.items[blockIds[0]].location.kind === 'installed'
    && world.items[blockIds[0]].location.targetEntityId === site.id,
    'placement preserves the exact ItemEntity ID and moves it from staging into the wall');
  verify(!world.containers[stagingId].itemIds.includes(blockIds[0])
    && world.installSockets[firstSocketId].installedItemId === blockIds[0],
    'one atomic transaction removes the same block from staging and occupies its matching socket');
  verify(world.constructionSites[site.id].installedBlockCount === 1
    && world.constructionSites[site.id].status === 'in-progress',
    'wall progress is derived from the committed installed block count');
  verify(world.events.at(-1)?.type === 'ConstructionBlockPlaced'
    && world.events.at(-1)?.constructionSiteId === site.id
    && world.events.at(-1)?.placementSlotId === firstSocketId,
    'domain event records the exact construction site and placement socket');

  const versionAfterCommit = world.worldVersion;
  const replay = commands.executePlaceConstructionBlock(world, firstCommand, context);
  verify(replay.ok === true && replay.receipt.replayed === true && replay.state.worldVersion === versionAfterCommit,
    'replaying the exact command is idempotent and cannot install or consume the block twice');
  const conflictingReplay = commands.executePlaceConstructionBlock(world, { ...firstCommand, itemId: blockIds[1] }, context);
  verify(conflictingReplay.ok === false && conflictingReplay.error.code === 'COMMAND_ID_REUSED'
    && conflictingReplay.state === world,
    'reusing an idempotency key with a different block is rejected without mutation');

  const wetBlockId = 'test-invalid-wet-wall-block';
  const wetBlock = {
    ...world.items[blockIds[1]],
    id: wetBlockId,
    definitionId: construction.HEMP_LIME_WET_BLOCK_ID,
    hempLimeProductProfile: world.recipes[construction.HEMP_LIME_BLOCK_PRESS_RECIPE_ID].outputs[0].hempLimeProductProfile,
    provenance: ['fixture:wet-pressed-block'],
  };
  const wetState = {
    ...world,
    items: { ...world.items, [wetBlockId]: wetBlock },
    containers: { ...world.containers, [stagingId]: { ...world.containers[stagingId], itemIds: [...world.containers[stagingId].itemIds, wetBlockId] } },
  };
  const wetAttempt = commands.executePlaceConstructionBlock(wetState, {
    ...firstCommand,
    commandId: 'test:reject-wet-wall-block',
    itemId: wetBlockId,
    placementSlotId: site.placementSocketIds[1],
    expectedWorldVersion: wetState.worldVersion,
  }, context);
  verify(wetAttempt.ok === false && wetAttempt.error.code === 'CONSTRUCTION_ITEM_NOT_ACCEPTED'
    && wetAttempt.state === wetState,
    'wet/uncured blocks are refused and remain untouched in physical staging');

  const blockedAttempt = commands.executePlaceConstructionBlock(world, {
    ...firstCommand,
    commandId: 'test:blocked-hemp-lime-placement',
    itemId: blockIds[1],
    placementSlotId: site.placementSocketIds[1],
    expectedWorldVersion: world.worldVersion,
  }, { ...context, hasLineOfSightToPosition: () => false });
  verify(blockedAttempt.ok === false && blockedAttempt.error.code === 'CONSTRUCTION_ACCESS_BLOCKED'
    && blockedAttempt.state === world,
    'a blocked site-access line rejects placement without debiting the staged block');

  for (let index = 1; index < blockIds.length; index += 1) {
    const currentSite = world.constructionSites[site.id];
    const command = {
      type: 'place-construction-block',
      commandId: `test:place-hemp-lime-wall-block-${String(index + 1).padStart(2, '0')}`,
      actorId: 'bud',
      itemId: blockIds[index],
      sourceContainerId: stagingId,
      constructionSiteId: site.id,
      placementSlotId: currentSite.placementSocketIds[index],
      expectedWorldVersion: world.worldVersion,
    };
    const result = commands.executePlaceConstructionBlock(world, command, context);
    verify(result.ok === true, `wall block ${index + 1}/8 commits: ${result.error?.code ?? 'ok'}`);
    world = result.state;
  }
  const completedSite = world.constructionSites[site.id];
  verify(completedSite.installedBlockCount === 8 && completedSite.status === 'complete',
    'eight successful placement transactions complete the wall module');
  verify(completedSite.placementSocketIds.every(id => !!world.installSockets[id].installedItemId),
    'all eight physical placement sockets reference one installed block each');
  verify(blockIds.every(id => world.items[id].location.kind === 'installed'
    && world.items[id].location.targetEntityId === site.id)
    && world.containers[stagingId].itemIds.every(id => !blockIds.includes(id)),
    'all eight original ItemEntities are installed and no longer remain in the staging stockpile');
  verify(core.validatePhysicalWorldInvariants(world).length === 0,
    'completed wall state satisfies every physical-world invariant');

  const saved = JSON.parse(JSON.stringify(world));
  const loaded = factory.isValidPhysicalWorldState(saved) ? saved : null;
  verify(!!loaded && core.validatePhysicalWorldInvariants(loaded).length === 0
    && loaded.constructionSites[site.id].status === 'complete'
    && loaded.constructionSites[site.id].installedBlockCount === 8,
    'JSON save/load preserves wall completion, installed blocks and socket identity');
  const migrationAgain = construction.ensurePhysicalHempConstructionInfrastructure(loaded);
  verify(migrationAgain === loaded,
    'running the additive construction migration on a completed saved wall is idempotent and does not reset progress');

  console.log(JSON.stringify({ assertions, wallSiteId: site.id, requiredBlocks: 8,
    installedBlocks: completedSite.installedBlockCount, status: completedSite.status,
    retainedItemIds: blockIds, stagingRemaining: world.containers[stagingId].itemIds.length }));
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
