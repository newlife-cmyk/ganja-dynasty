import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-compost-management-'));
try {
  const files = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir, ...files], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`compost management TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
  const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
  const compost = require(join(buildDir, 'simulation/physicalOrganicCompost.js'));
  const agriculture = require(join(buildDir, 'simulation/physicalAgriculture.js'));
  const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
  const ctx = spatial.createBasseRivePhysicalCommandContext();
  let assertions = 0;
  const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const addItem = (state, containerId, item) => {
    const container = state.containers[containerId];
    return { ...state, worldVersion: state.worldVersion + 1,
      items: { ...state.items, [item.id]: item },
      containers: { ...state.containers, [containerId]: { ...container, itemIds: [...container.itemIds, item.id], version: container.version + 1 } } };
  };
  const moveItem = (state, itemId, destinationId) => {
    const item = state.items[itemId];
    assert.equal(item.location.kind, 'container');
    const sourceId = item.location.containerId;
    const source = state.containers[sourceId];
    const destination = state.containers[destinationId];
    return { ...state, worldVersion: state.worldVersion + 1,
      items: { ...state.items, [itemId]: { ...item, location: { kind: 'container', containerId: destinationId }, version: item.version + 1 } },
      containers: { ...state.containers,
        [sourceId]: { ...source, itemIds: source.itemIds.filter(id => id !== itemId), version: source.version + 1 },
        [destinationId]: { ...destination, itemIds: [...destination.itemIds, itemId], version: destination.version + 1 } } };
  };
  const recipeEvent = (itemId, commandId, recipeId = compost.PHYSICAL_COMPOST_RECIPE_HULLS) => ({
    schemaVersion: 1, eventId: `fixture:${commandId}`, commandId, sequence: 999, worldTick: 0,
    type: 'RecipeCompleted', actorId: compost.PHYSICAL_COMPOST_ACTOR_ID,
    itemId, entityIds: [itemId, compost.PHYSICAL_COMPOST_STATION_ID], recipeId,
  });
  const makeCompostItem = (id, provenance = ['fixture:clean-feedstock']) => ({
    id, definitionId: compost.PHYSICAL_COMPOST_ITEM_ID, quantity: 1,
    location: { kind: 'container', containerId: compost.PHYSICAL_COMPOST_OUTPUT_ID },
    condition: 100, quality: 74, moisturePercent: 55, provenance, version: 0,
  });

  let world = factory.createBasseRivePhysicalWorld().state;
  world = compost.ensurePhysicalOrganicCompostInfrastructure(world);
  const workstation = world.workstations[compost.PHYSICAL_COMPOST_STATION_ID];
  check(!!workstation && world.organicCompost && Object.keys(world.organicCompost.batches).length === 0,
    'compost setup creates process metadata and station but no fictional compost stock');
  check(core.validatePhysicalWorldInvariants(world).length === 0, 'new compost state passes all physical invariants');
  const worldTickStart = world.worldTick;

  // Dirty feedstock is traced into the output and permanently quarantined, never silently diluted.
  const dirtyId = 'compost-management-dirty-lot';
  world = addItem(world, compost.PHYSICAL_COMPOST_OUTPUT_ID,
    makeCompostItem(dirtyId, ['input:dirty-plastic-feedstock', 'recipe:hemp-hull-composting']));
  world = { ...world, items: { ...world.items, 'dirty-plastic-feedstock': {
    id: 'dirty-plastic-feedstock', definitionId: 'fixture-plastic-contaminant', quantity: 1,
    location: { kind: 'consumed', reason: 'fixture:recipe-input' }, condition: 100,
    provenance: ['fixture:feedstock', 'contaminant:rejected:plastic'], version: 0,
  } }, definitions: { ...world.definitions, 'fixture-plastic-contaminant': {
    id: 'fixture-plastic-contaminant', maxStack: 10, unitMassKg: 0.01, unitVolumeLitres: 0.01,
    tags: ['material', 'compost-rejected'],
  } } };
  world = compost.registerPhysicalCompostBatchesFromEvents(world, [recipeEvent(dirtyId, 'compost-management:dirty-register')]);
  world = { ...world, worldVersion: world.worldVersion + 1, actors: { ...world.actors,
    [factory.BUD_ACTOR_ID]: { ...world.actors[factory.BUD_ACTOR_ID], position: { ...workstation.position } } } };
  const dirtyBatch = world.organicCompost.batches[dirtyId];
  check(dirtyBatch.stage === 'quarantined' && dirtyBatch.contaminationGrade === 'rejected',
    'rejected feedstock produces a persisted quarantine record');
  check(dirtyBatch.contaminationReasons.length > 0 && world.events.some(event => event.type === 'CompostBatchQuarantined' && event.itemId === dirtyId),
    'quarantine retains traceable contamination reasons and an audit event');
  const dirtyTurn = compost.turnPhysicalCompostBatch(world, {
    type: 'turn-physical-compost', commandId: 'compost-management:dirty-turn', actorId: factory.BUD_ACTOR_ID,
    itemId: dirtyId, toolItemId: 'not-yet-added-tool', toolContainerId: factory.BUD_BACKPACK_ID, expectedWorldVersion: world.worldVersion,
  }, ctx);
  check(!dirtyTurn.ok && dirtyTurn.error.code === 'WORKSTATION_UNAVAILABLE', 'quarantined lots cannot be turned into usable compost');
  world = moveItem(world, dirtyId, factory.BUD_BACKPACK_ID);
  const dirtyApply = agriculture.applyPhysicalCompostToPlot(world, {
    type: 'apply-physical-compost', commandId: 'compost-management:dirty-apply', actorId: factory.BUD_ACTOR_ID,
    plotId: agriculture.HEMP_PLOT_ID, itemId: dirtyId, sourceContainerId: factory.BUD_BACKPACK_ID, expectedWorldVersion: world.worldVersion,
  }, ctx);
  check(!dirtyApply.ok && dirtyApply.error.code === 'WORKSTATION_UNAVAILABLE'
    && dirtyApply.state.items[dirtyId].location.kind === 'container', 'quarantined compost cannot be applied or consumed');

  // A clean lot has to be matured with a physical tool; moisture outside the aerobic window stalls it.
  const cleanId = 'compost-management-clean-lot';
  world = moveItem(world, dirtyId, compost.PHYSICAL_COMPOST_OUTPUT_ID);
  world = addItem(world, compost.PHYSICAL_COMPOST_OUTPUT_ID, makeCompostItem(cleanId));
  world = compost.registerPhysicalCompostBatchesFromEvents(world, [recipeEvent(cleanId, 'compost-management:clean-register')]);
  const initialBatch = world.organicCompost.batches[cleanId];
  check(initialBatch.stage === 'active' && initialBatch.maturityPercent === 0, 'new clean batch starts active at zero maturity');
  const pausedId = 'compost-management-moved-lot';
  world = addItem(world, compost.PHYSICAL_COMPOST_OUTPUT_ID, makeCompostItem(pausedId));
  world = compost.registerPhysicalCompostBatchesFromEvents(world, [recipeEvent(pausedId, 'compost-management:moved-register')]);
  world = moveItem(world, pausedId, factory.BUD_BACKPACK_ID);
  const pausedBefore = world.organicCompost.batches[pausedId];
  world = compost.advancePhysicalOrganicCompostBatches(core.advancePhysicalWorldTick(world));
  check(world.organicCompost.batches[pausedId].maturityPercent === pausedBefore.maturityPercent
    && world.organicCompost.batches[pausedId].lastUpdatedTick === pausedBefore.lastUpdatedTick,
    'a displaced batch pauses maturation until the same physical item returns to the curing yard');

  const tooDry = { ...world, organicCompost: { batches: { ...world.organicCompost.batches,
    [cleanId]: { ...initialBatch, moisturePercent: 34 } } } };
  const tooDryTick = core.advancePhysicalWorldTick(tooDry);
  const tooDryAdvanced = compost.advancePhysicalOrganicCompostBatches(tooDryTick);
  check(tooDryAdvanced.organicCompost.batches[cleanId].maturityPercent === 0,
    'dry batch does not gain maturity without water being fabricated');
  const tooWet = { ...world, organicCompost: { batches: { ...world.organicCompost.batches,
    [cleanId]: { ...initialBatch, moisturePercent: 72 } } } };
  const tooWetAdvanced = compost.advancePhysicalOrganicCompostBatches(core.advancePhysicalWorldTick(tooWet));
  check(tooWetAdvanced.organicCompost.batches[cleanId].maturityPercent === 0,
    'waterlogged batch does not gain maturity until moisture is corrected');

  // Tool access and ownership are enforced against the actual container, not just item identity.
  const restrictedContainerId = 'compost-management-restricted-toolbox';
  world = { ...world, worldVersion: world.worldVersion + 1, containers: { ...world.containers,
    [restrictedContainerId]: { id: restrictedContainerId, kind: 'generic', itemIds: [], capacityMassKg: 6,
      capacityVolumeLitres: 8, maxSlots: 4, access: { policy: 'owner', ownerId: 'other-actor' }, version: 0 } } };
  const toolId = 'compost-management-garden-fork';
  world = addItem(world, restrictedContainerId, { id: toolId, definitionId: compost.PHYSICAL_COMPOST_GARDEN_TOOL_ID,
    quantity: 1, location: { kind: 'container', containerId: restrictedContainerId }, condition: 100,
    provenance: ['fixture:physical-garden-fork'], version: 0 });
  const actorAtStation = world.actors[factory.BUD_ACTOR_ID];
  world = { ...world, worldVersion: world.worldVersion + 1, actors: { ...world.actors,
    [factory.BUD_ACTOR_ID]: { ...actorAtStation, position: { ...workstation.position } } } };
  for (let index = 0; index < 5; index += 1) {
    world = compost.advancePhysicalOrganicCompostBatches(core.advancePhysicalWorldTick(world));
  }
  const inaccessibleTool = compost.turnPhysicalCompostBatch(world, {
    type: 'turn-physical-compost', commandId: 'compost-management:inaccessible-tool', actorId: factory.BUD_ACTOR_ID,
    itemId: cleanId, toolItemId: toolId, toolContainerId: restrictedContainerId, expectedWorldVersion: world.worldVersion,
  }, ctx);
  check(!inaccessibleTool.ok && inaccessibleTool.error.code === 'MISSING_TOOL',
    'a tool in another actor’s private container cannot be used');

  const backpack = world.containers[factory.BUD_BACKPACK_ID];
  world = { ...world, worldVersion: world.worldVersion + 1,
    items: { ...world.items, [toolId]: { ...world.items[toolId], location: { kind: 'container', containerId: factory.BUD_BACKPACK_ID }, version: 1 } },
    containers: { ...world.containers,
      [restrictedContainerId]: { ...world.containers[restrictedContainerId], itemIds: [], version: world.containers[restrictedContainerId].version + 1 },
      [factory.BUD_BACKPACK_ID]: { ...backpack, itemIds: [...backpack.itemIds, toolId], version: backpack.version + 1 } } };
  const beforeWear = world.items[toolId].condition;
  const turnCommand = { type: 'turn-physical-compost', commandId: 'compost-management:first-turn', actorId: factory.BUD_ACTOR_ID,
    itemId: cleanId, toolItemId: toolId, toolContainerId: factory.BUD_BACKPACK_ID, expectedWorldVersion: world.worldVersion };
  const turned = compost.turnPhysicalCompostBatch(world, turnCommand, ctx);
  check(turned.ok && turned.state.organicCompost.batches[cleanId].turnCount === 1
    && turned.state.organicCompost.batches[cleanId].aerationDebt === 0, 'turning resets aeration debt and increments the physical batch count');
  if (!turned.ok) throw new Error(turned.error.message);
  world = turned.state;
  check(world.items[toolId].condition === beforeWear - 1, 'turning physically wears the garden tool by one condition point');
  const turnReplay = compost.turnPhysicalCompostBatch(world, turnCommand, ctx);
  check(turnReplay.ok && turnReplay.receipt.replayed
    && turnReplay.state.items[toolId].condition === beforeWear - 1, 'turn command replay cannot wear the tool twice');
  const reusedCommand = compost.turnPhysicalCompostBatch(world, { ...turnCommand, toolItemId: 'another-tool' }, ctx);
  check(!reusedCommand.ok && reusedCommand.error.code === 'COMMAND_ID_REUSED', 'turn command IDs cannot be reused for a different operation');
  const secondSameTickTurn = compost.turnPhysicalCompostBatch(world, { ...turnCommand, commandId: 'compost-management:second-turn-same-tick', expectedWorldVersion: world.worldVersion }, ctx);
  check(!secondSameTickTurn.ok && secondSameTickTurn.error.code === 'WORKSTATION_UNAVAILABLE', `one lot cannot be turned twice in the same world tick; actual=${secondSameTickTurn.ok ? 'ok' : secondSameTickTurn.error.code + ':' + secondSameTickTurn.error.message}`);

  // The lot matures only while moisture and aeration remain in the configured process window.
  for (let tick = 0; tick < 160 && world.organicCompost.batches[cleanId].stage !== 'mature'; tick += 1) {
    world = compost.advancePhysicalOrganicCompostBatches(core.advancePhysicalWorldTick(world));
    const batch = world.organicCompost.batches[cleanId];
    if ((batch.stage === 'active' || batch.stage === 'curing') && batch.aerationDebt >= 5) {
      const nextTurn = compost.turnPhysicalCompostBatch(world, {
        type: 'turn-physical-compost', commandId: `compost-management:turn:${tick}`,
        actorId: factory.BUD_ACTOR_ID, itemId: cleanId, toolItemId: toolId,
        toolContainerId: factory.BUD_BACKPACK_ID, expectedWorldVersion: world.worldVersion,
      }, ctx);
      if (!nextTurn.ok) throw new Error(`expected compost turn to succeed: ${nextTurn.error.message}`);
      world = nextTurn.state;
    }
  }
  const matured = world.organicCompost.batches[cleanId];
  check(matured.stage === 'mature' && matured.maturityPercent === 100, 'turned aerobic batch eventually reaches full maturity');
  check(matured.turnCount >= 3 && matured.temperatureC <= 40, 'curing phase cools down and records multiple real turning operations');
  check(world.items[toolId].condition === 100 - matured.turnCount, 'tool wear equals the number of successful batch turns');
  check(world.events.filter(event => event.type === 'CompostBatchTurned' && event.itemId === cleanId).length === matured.turnCount,
    'each successful turn is represented by one persisted world event');
  check(world.events.some(event => event.type === 'CompostBatchMatured' && event.itemId === cleanId),
    'completed maturation emits a persisted event');

  // SAVE_VERSION 14 world without the additive compost property receives a safe legacy batch.
  const legacyId = 'compost-management-legacy-sack';
  const legacyWorldBase = { ...world, worldVersion: world.worldVersion + 1,
    items: { ...world.items, [legacyId]: { id: legacyId, definitionId: compost.PHYSICAL_COMPOST_ITEM_ID, quantity: 1,
      location: { kind: 'container', containerId: factory.BUD_BACKPACK_ID }, condition: 100,
      provenance: ['legacy-save:v14', 'old-compost-stock'], version: 0 } },
    containers: { ...world.containers, [factory.BUD_BACKPACK_ID]: {
      ...world.containers[factory.BUD_BACKPACK_ID], itemIds: [...world.containers[factory.BUD_BACKPACK_ID].itemIds, legacyId],
    } } };
  const { organicCompost: _removed, ...legacyWorld } = legacyWorldBase;
  const migrated = compost.ensurePhysicalOrganicCompostInfrastructure(legacyWorld);
  const legacyBatch = migrated.organicCompost.batches[legacyId];
  check(legacyBatch.legacy === true && legacyBatch.stage === 'mature' && legacyBatch.maturityPercent === 100,
    'old v14 compost stock migrates as mature legacy material to avoid deleting prior player progress');
  check(core.validatePhysicalWorldInvariants(migrated).length === 0, 'legacy migration preserves physical-world invariants');
  check(compost.ensurePhysicalOrganicCompostInfrastructure(migrated) === migrated, 'legacy compost migration is idempotent');
  const roundTrip = JSON.parse(JSON.stringify(migrated));
  check(core.validatePhysicalWorldInvariants(roundTrip).length === 0, 'compost process records survive JSON save round-trip');
  check(world.worldTick > worldTickStart, 'maturation advances only through persisted world ticks');

  console.log(JSON.stringify({ assertions, cleanLot: matured, quarantinedLot: dirtyBatch,
    legacyLot: legacyBatch, toolCondition: world.items[toolId].condition,
    schemaVersion: migrated.schemaVersion, worldTick: world.worldTick }, null, 2));
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
