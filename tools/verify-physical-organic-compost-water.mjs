import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-compost-water-'));
try {
  const files = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir, ...files], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`compost water TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
  const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
  const compost = require(join(buildDir, 'simulation/physicalOrganicCompost.js'));
  const commands = require(join(buildDir, 'simulation/physicalWorldCommands.js'));
  const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
  const ctx = spatial.createBasseRivePhysicalCommandContext();
  let assertions = 0;
  const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const moveActor = (state, position) => ({ ...state, worldVersion: state.worldVersion + 1,
    actors: { ...state.actors, [factory.BUD_ACTOR_ID]: { ...state.actors[factory.BUD_ACTOR_ID], position: { ...position } } } });
  const addCompost = (state, id, moisture = 55) => {
    const output = state.containers[compost.PHYSICAL_COMPOST_OUTPUT_ID];
    const item = { id, definitionId: compost.PHYSICAL_COMPOST_ITEM_ID, quantity: 1,
      location: { kind: 'container', containerId: output.id }, condition: 100, moisturePercent: moisture,
      quality: 70, provenance: ['fixture:hemp-hulls:clean'], version: 0 };
    return { ...state, worldVersion: state.worldVersion + 1,
      items: { ...state.items, [id]: item },
      containers: { ...state.containers, [output.id]: { ...output, itemIds: [...output.itemIds, id], version: output.version + 1 } } };
  };
  const recipeEvent = itemId => ({ schemaVersion: 1, eventId: `fixture:compost-register:${itemId}`,
    commandId: `fixture:compost-register:${itemId}`, sequence: 1, worldTick: 0, type: 'RecipeCompleted',
    actorId: compost.PHYSICAL_COMPOST_ACTOR_ID, itemId,
    entityIds: [itemId, compost.PHYSICAL_COMPOST_STATION_ID], recipeId: compost.PHYSICAL_COMPOST_RECIPE_HULLS });

  let world = factory.createBasseRivePhysicalWorld().state;
  const source = world.organicCompost.waterSource;
  check(source.availableMillilitres === 4000 && source.capacityMillilitres === 12000,
    'fresh world receives a finite 4 L natural spring reserve, not a filled water inventory');
  check(!Object.values(world.items).some(item => item.definitionId === compost.PHYSICAL_COMPOST_WATER_ITEM_ID),
    'fresh world does not fabricate a water ItemEntity before the player draws it');
  check(core.validatePhysicalWorldInvariants(world).length === 0,
    'fresh spring node and compost state pass physical invariants');

  const outOfRange = compost.drawPhysicalCompostWater(world, {
    type: 'draw-physical-compost-water', commandId: 'compost-water:out-of-range', actorId: factory.BUD_ACTOR_ID,
    destinationContainerId: factory.BUD_BACKPACK_ID, quantityMillilitres: 1000, expectedWorldVersion: world.worldVersion,
  }, ctx);
  check(!outOfRange.ok && outOfRange.error.code === 'OUT_OF_RANGE' && outOfRange.state === world,
    'water cannot be pumped from outside the physical well interaction radius');

  world = moveActor(world, source.interactionPosition);
  check(compost.PHYSICAL_COMPOST_WATER_SOURCE_RESERVE_ML === 1500,
    'the natural spring exposes the same 1.5 L source-wide reserve used by industrial lime');

  const makeSpringState = availableMillilitres => ({
    ...world, worldVersion: world.worldVersion + 1,
    organicCompost: { ...world.organicCompost, waterSource: {
      ...world.organicCompost.waterSource, availableMillilitres,
      version: world.organicCompost.waterSource.version + 1,
    } },
  });
  const protectedWorld = makeSpringState(2499);
  const protectedItemsBefore = Object.keys(protectedWorld.items).length;
  const protectedEventsBefore = protectedWorld.events.length;
  const protectedReceiptsBefore = Object.keys(protectedWorld.receipts).length;
  const belowReserveAttempt = compost.drawPhysicalCompostWater(protectedWorld, {
    type: 'draw-physical-compost-water', commandId: 'compost-water:source-floor-default', actorId: factory.BUD_ACTOR_ID,
    destinationContainerId: factory.BUD_BACKPACK_ID, quantityMillilitres: 1000, expectedWorldVersion: protectedWorld.worldVersion,
  }, ctx);
  check(!belowReserveAttempt.ok && belowReserveAttempt.error.code === 'WORKSTATION_UNAVAILABLE'
    && belowReserveAttempt.state === protectedWorld
    && protectedWorld.organicCompost.waterSource.availableMillilitres === 2499,
    'a manual draw without an explicit floor cannot consume the water protected for industrial refill');
  check(Object.keys(protectedWorld.items).length === protectedItemsBefore
    && protectedWorld.events.length === protectedEventsBefore
    && Object.keys(protectedWorld.receipts).length === protectedReceiptsBefore,
    'a draw refused by the source-wide reserve is fully atomic and creates no ItemEntity, event or receipt');

  const loweredFloorAttempt = compost.drawPhysicalCompostWater(protectedWorld, {
    type: 'draw-physical-compost-water', commandId: 'compost-water:source-floor-lowered', actorId: factory.BUD_ACTOR_ID,
    destinationContainerId: factory.BUD_BACKPACK_ID, quantityMillilitres: 1000, minimumRemainingMillilitres: 0,
    expectedWorldVersion: protectedWorld.worldVersion,
  }, ctx);
  check(!loweredFloorAttempt.ok && loweredFloorAttempt.state === protectedWorld,
    'a caller cannot bypass the source-wide reserve by explicitly requesting a zero-millilitre floor');

  const exactReserveWorld = makeSpringState(2500);
  const exactReserveDraw = compost.drawPhysicalCompostWater(exactReserveWorld, {
    type: 'draw-physical-compost-water', commandId: 'compost-water:source-floor-exact', actorId: factory.BUD_ACTOR_ID,
    destinationContainerId: factory.BUD_BACKPACK_ID, quantityMillilitres: 1000,
    expectedWorldVersion: exactReserveWorld.worldVersion,
  }, ctx);
  check(exactReserveDraw.ok && exactReserveDraw.state.organicCompost.waterSource.availableMillilitres === 1500,
    'a real draw may proceed when it leaves exactly the protected 1.5 L source reserve');
  const exactWaterId = exactReserveDraw.ok
    ? exactReserveDraw.receipt.affectedEntityIds.find(id => id.startsWith('compost-water-'))
    : undefined;
  check(!!exactWaterId && exactReserveDraw.state.items[exactWaterId].quantity === 1000
    && exactReserveDraw.state.items[exactWaterId].provenance.includes(`world-node:${source.id}`),
    'a boundary draw creates one real source-provenanced water ItemEntity');
  const exactReplay = compost.drawPhysicalCompostWater(exactReserveDraw.state, {
    type: 'draw-physical-compost-water', commandId: 'compost-water:source-floor-exact', actorId: factory.BUD_ACTOR_ID,
    destinationContainerId: factory.BUD_BACKPACK_ID, quantityMillilitres: 1000,
    expectedWorldVersion: exactReserveWorld.worldVersion,
  }, ctx);
  check(exactReplay.ok && exactReplay.receipt.replayed && exactReplay.state === exactReserveDraw.state,
    'the exact-boundary source draw retains its idempotent receipt on retry');

  const stricterFloorWorld = makeSpringState(4000);
  const stricterFloorAttempt = compost.drawPhysicalCompostWater(stricterFloorWorld, {
    type: 'draw-physical-compost-water', commandId: 'compost-water:caller-stricter-floor', actorId: factory.BUD_ACTOR_ID,
    destinationContainerId: factory.BUD_BACKPACK_ID, quantityMillilitres: 1000, minimumRemainingMillilitres: 3500,
    expectedWorldVersion: stricterFloorWorld.worldVersion,
  }, ctx);
  check(!stricterFloorAttempt.ok && stricterFloorAttempt.state === stricterFloorWorld,
    'a domain caller may request a stricter floor than the global source reserve');

  const drawCommand = { type: 'draw-physical-compost-water', commandId: 'compost-water:first-draw', actorId: factory.BUD_ACTOR_ID,
    destinationContainerId: factory.BUD_BACKPACK_ID, quantityMillilitres: 1000, expectedWorldVersion: world.worldVersion };
  const drawn = compost.drawPhysicalCompostWater(world, drawCommand, ctx);
  check(drawn.ok, 'player can draw one litre from the accessible spring');
  world = drawn.state;
  const waterItemId = drawn.receipt.affectedEntityIds.find(id => id.startsWith('compost-water-'));
  const water = world.items[waterItemId];
  check(water.definitionId === compost.PHYSICAL_COMPOST_WATER_ITEM_ID && water.quantity === 1000
    && water.location.kind === 'container' && water.location.containerId === factory.BUD_BACKPACK_ID,
    'draw creates one real water ItemEntity in the player backpack');
  check(world.organicCompost.waterSource.availableMillilitres === 3000
    && water.provenance.includes(`world-node:${source.id}`),
    'drawing debits the finite spring reserve and preserves source provenance');
  const replay = compost.drawPhysicalCompostWater(world, drawCommand, ctx);
  check(replay.ok && replay.receipt.replayed && replay.state === world
    && Object.values(world.items).filter(item => item.definitionId === compost.PHYSICAL_COMPOST_WATER_ITEM_ID).length === 1,
    'replaying a draw returns the same receipt and never duplicates water');

  const ticked = compost.advancePhysicalOrganicCompostBatches(core.advancePhysicalWorldTick(world));
  check(ticked.organicCompost.waterSource.availableMillilitres === 3125
    && ticked.events.some(event => event.type === 'CompostWaterSourceRecharged' && event.quantity === 125),
    'spring seep replenishes only the configured amount on a logical tick and records it');
  world = ticked;

  const lotId = 'compost-water-test-lot';
  world = addCompost(world, lotId, 55);
  world = compost.registerPhysicalCompostBatchesFromEvents(world, [recipeEvent(lotId)]);
  world = moveActor(world, world.workstations[compost.PHYSICAL_COMPOST_STATION_ID].position);
  const beforeWater = world.items[waterItemId].quantity;
  const beforeTotalMass = core.getContainerLoad(world, factory.BUD_BACKPACK_ID).massKg
    + core.getContainerLoad(world, compost.PHYSICAL_COMPOST_OUTPUT_ID).massKg;
  const hydrateCommand = { type: 'hydrate-physical-compost-batch', commandId: 'compost-water:first-hydration',
    actorId: factory.BUD_ACTOR_ID, itemId: lotId, waterItemId, waterContainerId: factory.BUD_BACKPACK_ID,
    targetMoisturePercent: 58, expectedWorldVersion: world.worldVersion };
  const hydrated = compost.hydratePhysicalCompostBatch(world, hydrateCommand, ctx);
  check(hydrated.ok, 'a real water stack can hydrate the exact active compost ItemEntity');
  world = hydrated.state;
  const batch = world.organicCompost.batches[lotId];
  const hydratedItem = world.items[lotId];
  const usedMillilitres = beforeWater - world.items[waterItemId].quantity;
  check(batch.moisturePercent >= 58 && batch.moisturePercent < 59
    && Math.abs(hydratedItem.moisturePercent - batch.moisturePercent) < 0.001,
    'batch and item moisture agree at the requested moisture target');
  check(usedMillilitres > 0 && world.items[waterItemId].quantity === 1000 - usedMillilitres,
    'only the calculated millilitres are removed from the physical water stack');
  const afterTotalMass = core.getContainerLoad(world, factory.BUD_BACKPACK_ID).massKg
    + core.getContainerLoad(world, compost.PHYSICAL_COMPOST_OUTPUT_ID).massKg;
  check(Math.abs(afterTotalMass - beforeTotalMass) < 1e-9
    && Math.abs(hydratedItem.massKgPerUnit - (0.045 + usedMillilitres / 1000)) < 1e-9,
    'water mass moves from the water ItemEntity into the same compost bag with no mass creation');
  check(world.events.at(-1).type === 'CompostBatchHydrated'
    && world.events.at(-1).massBalance.mode === 'conserved' && world.events.at(-1).massBalance.deltaKg === 0,
    'hydration writes an auditable mass-conserved event');
  const hydrateReplay = compost.hydratePhysicalCompostBatch(world, hydrateCommand, ctx);
  check(hydrateReplay.ok && hydrateReplay.receipt.replayed && hydrateReplay.state === world,
    'replayed hydration cannot consume additional water or increase compost mass twice');

  // A downstream conserved recipe must weigh the hydrated ItemEntity mass,
  // not the dry catalogue unit mass. This protects future processing routes.
  const downstreamStationId = compost.PHYSICAL_COMPOST_STATION_ID;
  const downstreamRecipeId = `${downstreamStationId}-recipe`;
  const downstreamOutputId = 'compost-water-downstream-product';
  const downstreamWorld = { ...world, worldVersion: world.worldVersion + 1,
    definitions: { ...world.definitions, [downstreamOutputId]: { id: downstreamOutputId, maxStack: 1,
      unitMassKg: hydratedItem.massKgPerUnit, unitVolumeLitres: 0.04, tags: ['compost-input'] } },
    recipes: { ...world.recipes, [downstreamRecipeId]: { id: downstreamRecipeId, stationTags: ['organic-composting'],
      inputs: [{ definitionId: compost.PHYSICAL_COMPOST_ITEM_ID, quantity: 1 }], outputs: [{ definitionId: downstreamOutputId, quantity: 1 }],
      durationTicks: 1, massBalance: { mode: 'conserved' } } },
    workstations: { ...world.workstations, [downstreamStationId]: { id: downstreamStationId,
      tags: ['organic-composting'], position: { ...world.workstations[compost.PHYSICAL_COMPOST_STATION_ID].position },
      inputContainerId: compost.PHYSICAL_COMPOST_OUTPUT_ID, outputContainerId: compost.PHYSICAL_COMPOST_INPUT_ID,
      access: { policy: 'open' }, active: true, condition: 100, version: 0 } },
  };
  const downstreamActorPosition = downstreamWorld.workstations[downstreamStationId].position;
  const downstreamReady = moveActor(downstreamWorld, downstreamActorPosition);
  // Geometry is covered by the spatial tests; this isolated recipe probe keeps
  // its focus on how the backend weighs the persisted hydrated ItemEntity.
  const downstreamContext = { ...ctx, hasLineOfSightToWorkstation: () => true, hasLineOfSightToContainer: () => true };
  const startDownstream = commands.executeStartWorkOrder(downstreamReady, { type: 'start-work-order',
    commandId: 'compost-water:downstream-start', actorId: factory.BUD_ACTOR_ID, workstationId: downstreamStationId,
    recipeId: downstreamRecipeId, jobId: 'compost-water:downstream-job', batchCount: 1,
    expectedWorldVersion: downstreamReady.worldVersion }, downstreamContext);
  check(startDownstream.ok, `a downstream workstation can reserve the exact hydrated compost lot (${startDownstream.ok ? 'ok' : `${startDownstream.error.code}: ${startDownstream.error.message}`})`);
  const downstreamTick = core.advancePhysicalWorldTick(startDownstream.state);
  const downstreamComplete = commands.executeCompleteRecipe(downstreamTick, { type: 'complete-recipe',
    commandId: 'compost-water:downstream-complete', actorId: factory.BUD_ACTOR_ID, workstationId: downstreamStationId,
    recipeId: downstreamRecipeId, jobId: 'compost-water:downstream-job', batchCount: 1,
    expectedWorldVersion: downstreamTick.worldVersion }, downstreamContext);
  check(downstreamComplete.ok && Math.abs(downstreamComplete.state.events.at(-1).massBalance.inputMassKg - hydratedItem.massKgPerUnit) < 1e-9
    && Math.abs(downstreamComplete.state.events.at(-1).massBalance.deltaKg) < 1e-9,
    'downstream recipe mass balance uses the hydrated compost ItemEntity mass including transferred water');

  check(core.validatePhysicalWorldInvariants(world).length === 0,
    'draw, recharge and hydration result passes all physical-world invariants');
  check(factory.isValidPhysicalWorldState(JSON.parse(JSON.stringify(world))),
    'spring reserve, water ItemEntity, water ledger and hydrated mass survive a SAVE_VERSION=14 JSON round-trip');

  // Preview.25 migration gets a source node with no free starter reserve.
  const preview25Save = { ...factory.createBasseRivePhysicalWorld().state,
    organicCompost: { batches: {}, waterSource: undefined } };
  const legacy = compost.ensurePhysicalOrganicCompostInfrastructure(preview25Save);
  check(legacy.organicCompost.waterSource.availableMillilitres === 0,
    'a pre-water organic-compost save receives no free starting water during migration');
  const legacyAfterTick = compost.advancePhysicalOrganicCompostBatches(core.advancePhysicalWorldTick(legacy));
  check(legacyAfterTick.organicCompost.waterSource.availableMillilitres === 125,
    'legacy worlds can use only water that later seeps into the newly installed source node');

  // An undersized carried stack fails atomically instead of partly wetting the lot.
  const shortWaterId = 'compost-water-short-stack';
  let shortWorld = { ...world, worldVersion: world.worldVersion + 1,
    items: { ...world.items, [shortWaterId]: { ...world.items[waterItemId], id: shortWaterId, quantity: 1,
      provenance: ['fixture:short-water'], version: 0 } },
    containers: { ...world.containers, [factory.BUD_BACKPACK_ID]: { ...world.containers[factory.BUD_BACKPACK_ID],
      itemIds: [...world.containers[factory.BUD_BACKPACK_ID].itemIds, shortWaterId] } } };
  shortWorld = moveActor(shortWorld, shortWorld.workstations[compost.PHYSICAL_COMPOST_STATION_ID].position);
  const shortAttempt = compost.hydratePhysicalCompostBatch(shortWorld, {
    type: 'hydrate-physical-compost-batch', commandId: 'compost-water:short-stack', actorId: factory.BUD_ACTOR_ID,
    itemId: lotId, waterItemId: shortWaterId, waterContainerId: factory.BUD_BACKPACK_ID,
    targetMoisturePercent: 65, expectedWorldVersion: shortWorld.worldVersion,
  }, ctx);
  check(!shortAttempt.ok && shortAttempt.state === shortWorld && shortAttempt.error.code === 'CAPACITY_MASS_EXCEEDED',
    'insufficient carried water refuses hydration atomically without partially wetting the batch');

  console.log(JSON.stringify({ assertions, waterItemId, usedMillilitres, finalMoisturePercent: batch.moisturePercent,
    remainingSpringMillilitres: world.organicCompost.waterSource.availableMillilitres,
    saveVersion: 14, worldSchemaVersion: world.schemaVersion }, null, 2));
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
