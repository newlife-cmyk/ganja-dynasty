import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-organic-compost-'));
try {
  const files = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir, ...files], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`organic compost TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const factory = require(join(buildDir, 'simulation/physicalWorldFactory.js'));
  const core = require(join(buildDir, 'simulation/physicalWorldCore.js'));
  const commands = require(join(buildDir, 'simulation/physicalWorldCommands.js'));
  const industry = require(join(buildDir, 'simulation/physicalHempIndustry.js'));
  const food = require(join(buildDir, 'simulation/physicalHouseholdFood.js'));
  const agriculture = require(join(buildDir, 'simulation/physicalAgriculture.js'));
  const compost = require(join(buildDir, 'simulation/physicalOrganicCompost.js'));
  const automation = require(join(buildDir, 'simulation/physicalWorldAutomation.js'));
  const nav = require(join(buildDir, 'simulation/localPedestrianNavigation.js'));
  const spatial = require(join(buildDir, 'simulation/physicalWorldSpatial.js'));
  const villages = require(join(buildDir, 'simulation/villages.js'));
  const ctx = spatial.createBasseRivePhysicalCommandContext();
  let assertions = 0;
  const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };

  let world = factory.createBasseRivePhysicalWorld().state;
  world = food.ensurePhysicalHouseholdFoodInfrastructure(world, villages.initialVillageWorld().residents);
  const workstation = world.workstations[compost.PHYSICAL_COMPOST_STATION_ID];
  check(!!workstation, 'Basse-Rive has one persisted physical composter workstation');
  check(workstation.autoSupply.recipeIds.length === compost.PHYSICAL_COMPOST_RECIPE_IDS.length,
    'the composter accepts multiple deterministic feedstock recipes on the same buffers');
  check(compost.PHYSICAL_COMPOST_RECIPE_IDS.every(id => !!world.recipes[id]), 'all organic waste recipes are registered');
  check(core.validatePhysicalWorldInvariants(world).length === 0,
    `initial compost infrastructure respects physical invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);
  check(compost.ensurePhysicalOrganicCompostInfrastructure(world) === world, 'compost infrastructure migration is idempotent');
  check(!Object.values(world.items).some(item => item.definitionId === compost.PHYSICAL_COMPOST_ITEM_ID), 'infrastructure never creates free compost stock');
  const legacyPlot = world.agriculture.plots[agriculture.HEMP_PLOT_ID];
  const legacySoilState = { ...world, agriculture: { ...world.agriculture, plots: { ...world.agriculture.plots,
    [legacyPlot.id]: { ...legacyPlot, organicMatterPercent: undefined } } } };
  const migratedSoilState = agriculture.ensurePhysicalAgricultureInfrastructure(legacySoilState);
  check(migratedSoilState.agriculture.plots[legacyPlot.id].organicMatterPercent === 24,
    'legacy SAVE_VERSION=14 crop plot receives additive default organic matter without new stock');
  check(core.validatePhysicalWorldInvariants(migratedSoilState).length === 0,
    'organic-matter migration leaves the physical world valid');

  // Add genuine waste to two existing physical source stores: expired food at the market and cooking scraps at the kitchen output.
  const marketId = 'basse-rive-hemp-market-stock';
  const kitchenOutputId = industry.HEMP_SEED_KITCHEN_OUTPUT_ID;
  const expiredId = 'compost-fixture-expired-galette';
  const scrapsId = 'compost-fixture-kitchen-scraps';
  const chaffId = 'compost-fixture-seed-chaff';
  const finesId = 'compost-fixture-processing-fines';
  const hullsId = 'compost-fixture-seed-hulls';
  const addToContainer = (containerId, item) => {
    const container = world.containers[containerId];
    world = { ...world, worldVersion: world.worldVersion + 1,
      items: { ...world.items, [item.id]: item },
      containers: { ...world.containers, [containerId]: { ...container, itemIds: [...container.itemIds, item.id], version: container.version + 1 } } };
  };
  addToContainer(marketId, { id: expiredId, definitionId: compost.PHYSICAL_COMPOST_SPOILED_GALETTE_ID, quantity: 1,
    location: { kind: 'container', containerId: marketId }, condition: 30, quality: 62, lotId: 'lot:expired-galette-01',
    provenance: ['kitchen:hemp-galette', 'spoilage:food-expired'], version: 0 });
  addToContainer(kitchenOutputId, { id: scrapsId, definitionId: industry.HEMP_SEED_KITCHEN_SCRAPS_ID, quantity: 5,
    location: { kind: 'container', containerId: kitchenOutputId }, condition: 100, quality: 70, lotId: 'lot:hemp-kitchen-scraps-01',
    provenance: ['recipe:hemp-seed-galette-cooking'], version: 0 });
  addToContainer(kitchenOutputId, { id: chaffId, definitionId: agriculture.HEMP_SEED_CHAFF_DEFINITION_ID, quantity: 3,
    location: { kind: 'container', containerId: kitchenOutputId }, condition: 100, quality: 72, lotId: 'lot:hemp-seed-chaff-01',
    provenance: ['recipe:hemp-seed-cleaning'], version: 0 });
  addToContainer(kitchenOutputId, { id: finesId, definitionId: industry.HEMP_SEED_PROCESSING_FINES_ID, quantity: 9,
    location: { kind: 'container', containerId: kitchenOutputId }, condition: 100, quality: 66, lotId: 'lot:hemp-seed-fines-01',
    provenance: ['recipe:hemp-seed-oil-pressing'], version: 0 });
  addToContainer(kitchenOutputId, { id: hullsId, definitionId: industry.HEMP_SEED_HULLS_ID, quantity: 2,
    location: { kind: 'container', containerId: kitchenOutputId }, condition: 100, quality: 76, lotId: 'lot:hemp-seed-hulls-01',
    provenance: ['recipe:hemp-seed-dehulling'], version: 0 });
  const outputBefore = world.containers[compost.PHYSICAL_COMPOST_OUTPUT_ID].itemIds.length;
  const gardenToolId = 'compost-test-garden-fork';
  const backpackAtStart = world.containers[factory.BUD_BACKPACK_ID];
  world = { ...world, worldVersion: world.worldVersion + 1,
    items: { ...world.items, [gardenToolId]: { id: gardenToolId, definitionId: compost.PHYSICAL_COMPOST_GARDEN_TOOL_ID, quantity: 1,
      location: { kind: 'container', containerId: factory.BUD_BACKPACK_ID }, condition: 100,
      provenance: ['test-fixture:physical-garden-fork'], version: 0 } },
    containers: { ...world.containers, [factory.BUD_BACKPACK_ID]: { ...backpackAtStart, itemIds: [...backpackAtStart.itemIds, gardenToolId], version: backpackAtStart.version + 1 } } };
  let courierAssignments = 0;
  let startedRecipes = [];
  let manualTurnCommands = 0;
  const automationFailures = [];
  for (let tick = 0; tick < 360; tick += 1) {
    const result = automation.advancePhysicalWorldWithAutomation(world, ctx, { worldHourOfDay: 3 });
    world = result.state;
    const activeBatches = Object.values(world.organicCompost?.batches ?? {}).filter(batch =>
      (batch.stage === 'active' || batch.stage === 'curing') && batch.aerationDebt >= 5);
    if (activeBatches.length) {
      const actor = world.actors[factory.BUD_ACTOR_ID];
      if (Math.hypot(actor.position.x - workstation.position.x, actor.position.y - workstation.position.y, actor.position.z - workstation.position.z) > 0.01) {
        world = { ...world, worldVersion: world.worldVersion + 1,
          actors: { ...world.actors, [factory.BUD_ACTOR_ID]: { ...actor, position: { ...workstation.position } } } };
      }
      for (const batch of activeBatches) {
        const turn = compost.turnPhysicalCompostBatch(world, {
          type: 'turn-physical-compost', commandId: `compost-test:automatic-worker-turn:${batch.itemId}:${world.worldTick}`,
          actorId: factory.BUD_ACTOR_ID, itemId: batch.itemId, toolItemId: gardenToolId,
          toolContainerId: factory.BUD_BACKPACK_ID, expectedWorldVersion: world.worldVersion,
        }, ctx);
        if (turn.ok) { world = turn.state; manualTurnCommands += 1; }
        else automationFailures.push({ jobId: batch.itemId, code: turn.error.code, message: turn.error.message });
      }
    }
    courierAssignments += result.assignedHaulJobIds.length;
    startedRecipes.push(...result.startedWorkOrderIds.map(id => world.workOrders[id]?.recipeId).filter(Boolean));
    automationFailures.push(...result.failures);
    const output = world.containers[compost.PHYSICAL_COMPOST_OUTPUT_ID];
    if (compost.PHYSICAL_COMPOST_RECIPE_IDS.every(recipeId => startedRecipes.includes(recipeId))
      && output.itemIds.reduce((sum, id) => sum + (world.items[id]?.definitionId === compost.PHYSICAL_COMPOST_ITEM_ID ? world.items[id].quantity : 0), 0) >= 6) break;
  }
  const output = world.containers[compost.PHYSICAL_COMPOST_OUTPUT_ID];
  const compostItems = output.itemIds.map(id => world.items[id]).filter(item => item?.definitionId === compost.PHYSICAL_COMPOST_ITEM_ID);
  const compostQuantity = compostItems.reduce((sum, item) => sum + item.quantity, 0);
  check(courierAssignments >= 2, `courier physically delivers both waste lots to compost yard; assignments=${courierAssignments}`);
  check(startedRecipes.includes(compost.PHYSICAL_COMPOST_RECIPE_SPOILED_FOOD), 'spoiled food recipe starts automatically');
  check(startedRecipes.includes(compost.PHYSICAL_COMPOST_RECIPE_KITCHEN_SCRAPS), 'kitchen-scrap recipe starts automatically after the first batch');
  check(startedRecipes.includes(compost.PHYSICAL_COMPOST_RECIPE_SEED_CHAFF), 'seed-chaff recipe starts automatically');
  check(startedRecipes.includes(compost.PHYSICAL_COMPOST_RECIPE_PROCESSING_FINES), 'processing-fines recipe starts automatically');
  check(startedRecipes.includes(compost.PHYSICAL_COMPOST_RECIPE_HULLS), 'seed-hull recipe starts automatically');
  check(compostQuantity >= 6, `composter produces multiple real compost portions including the two-bag stale-food batch; got=${compostQuantity}`);
  check([expiredId, scrapsId, chaffId, hullsId].every(id => world.items[id]?.location.kind === 'consumed')
    && Object.values(world.items).some(item => item.parentStackId === finesId && item.location.kind === 'consumed'
      && item.location.reason === `recipe:${compost.PHYSICAL_COMPOST_RECIPE_PROCESSING_FINES}`),
    'consumed input stacks retain parent identity; the reserved ninth fines unit remains physical stock for a future batch');
  check(world.items[finesId].location.kind === 'container'
    && world.items[finesId].location.containerId === compost.PHYSICAL_COMPOST_INPUT_ID
    && world.items[finesId].quantity === 1,
    'unconsumed surplus fines remain in the real compost input buffer for a later batch');
  check(compostItems.every(item => item.provenance.some(entry => entry.includes('recipe:organic-composting'))
    && item.provenance.some(entry => [expiredId, scrapsId, chaffId, finesId, hullsId].some(id => entry.includes(id)))),
    'each compost output retains its own feedstock traceability and recipe identity');
  check(automationFailures.length === 0, `organic collection and composting produce no hidden automation failures: ${JSON.stringify(automationFailures.slice(0, 4))}`);
  check(core.validatePhysicalWorldInvariants(world).length === 0,
    `physical logistics and compost recipes preserve invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);

  const compostItem = compostItems.find(item => item.quantity === 1) ?? compostItems[0];
  const batch = world.organicCompost?.batches[compostItem.id];
  check(!!batch && batch.stage === 'mature' && batch.maturityPercent === 100,
    `compost lots mature only after simulation ticks and manual turning; stage=${batch?.stage}, progress=${batch?.maturityPercent}`);
  check(batch.moisturePercent >= 45 && batch.moisturePercent <= 65,
    'feedstock recipes register a controlled moisture range for aerobic maturation');
  check(manualTurnCommands >= 2 && world.items[gardenToolId].condition === 100 - manualTurnCommands,
    `worker turning actions use and wear a real garden tool; turns=${manualTurnCommands}, condition=${world.items[gardenToolId].condition}`);
  check(world.events.some(event => event.type === 'CompostBatchMatured' && event.itemId === compostItem.id),
    'maturation emits a persisted event linked to the compost ItemEntity');
  const outputAfterMaturation = world.containers[compost.PHYSICAL_COMPOST_OUTPUT_ID];
  world = { ...world, worldVersion: world.worldVersion + 1,
    actors: { ...world.actors, [factory.BUD_ACTOR_ID]: { ...world.actors[factory.BUD_ACTOR_ID], position: { ...(outputAfterMaturation.interactionPosition ?? outputAfterMaturation.position) } } } };
  const picked = core.executeTransferItem(world, { type: 'transfer-item', commandId: 'compost-test:collect', actorId: factory.BUD_ACTOR_ID,
    itemId: compostItem.id, quantity: 1, destinationContainerId: factory.BUD_BACKPACK_ID, expectedWorldVersion: world.worldVersion }, ctx);
  check(picked.ok, picked.ok ? 'BUD collects the compost bag' : picked.error.message);
  world = picked.state;
  const plot = world.agriculture.plots[agriculture.HEMP_PLOT_ID];
  const oldSoil = plot.soilQuality;
  const oldOrganicMatter = plot.organicMatterPercent ?? 24;
  world = { ...world, worldVersion: world.worldVersion + 1,
    actors: { ...world.actors, [factory.BUD_ACTOR_ID]: { ...world.actors[factory.BUD_ACTOR_ID], position: { ...plot.interactionPosition } } } };
  const applyCommand = { type: 'apply-physical-compost', commandId: 'compost-test:apply',
    actorId: factory.BUD_ACTOR_ID, plotId: plot.id, itemId: compostItem.id, sourceContainerId: factory.BUD_BACKPACK_ID,
    expectedWorldVersion: world.worldVersion };
  const applied = agriculture.applyPhysicalCompostToPlot(world, applyCommand, ctx);
  check(applied.ok, applied.ok ? 'BUD applies the real compost item to the plot' : applied.error.message);
  if (!applied.ok) throw new Error(applied.error.message);
  world = applied.state;
  check(world.items[compostItem.id].location.kind === 'consumed' || world.items[world.items[compostItem.id].parentStackId ?? '']?.location.kind === 'consumed', 'applied compost unit receives a terminal consumed location');
  check(world.agriculture.plots[plot.id].soilQuality > oldSoil, 'compost increases physical plot fertility');
  check((world.agriculture.plots[plot.id].organicMatterPercent ?? 0) > oldOrganicMatter, 'compost increases persistent soil organic matter');
  check(world.events.some(event => event.type === 'CompostApplied' && event.itemId === compostItem.id), 'CompostApplied event links the used bag and plot');
  const replay = agriculture.applyPhysicalCompostToPlot(world, applyCommand, ctx);
  check(replay.ok && replay.receipt.replayed && replay.state.agriculture.plots[plot.id].soilQuality === world.agriculture.plots[plot.id].soilQuality,
    'replayed fertilizer command is idempotent and cannot double-apply soil bonuses');
  check(core.validatePhysicalWorldInvariants(world).length === 0,
    `complete waste-to-soil loop preserves world invariants: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);
  const roundTrip = JSON.parse(JSON.stringify(world));
  check(core.validatePhysicalWorldInvariants(roundTrip).length === 0, 'compost items, recipes, soil state and events survive save serialization');

  console.log(JSON.stringify({ assertions, worldTick: world.worldTick, courierAssignments, startedRecipes,
    compostItemIds: compostItems.map(item => item.id), compostQuantity, finalSoilQuality: world.agriculture.plots[plot.id].soilQuality,
    organicMatterPercent: world.agriculture.plots[plot.id].organicMatterPercent, failures: automationFailures.slice(0, 4) }, null, 2));
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
