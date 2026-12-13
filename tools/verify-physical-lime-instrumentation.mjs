import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-lime-instrumentation-'));
try {
  const glob = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' });
  if (glob.status !== 0) throw new Error(`could not enumerate simulation modules: ${glob.stderr}`);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir,
    ...glob.stdout.trim().split('\n').filter(Boolean)], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`simulation TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const sim = join(buildDir, 'simulation/');
  const factory = require(join(sim, 'physicalWorldFactory.js'));
  const core = require(join(sim, 'physicalWorldCore.js'));
  const instrumentation = require(join(sim, 'physicalLimeInstrumentation.js'));
  const lime = require(join(sim, 'physicalLimeIndustry.js'));
  const compost = require(join(sim, 'physicalOrganicCompost.js'));

  let assertions = 0;
  const verify = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };
  const close = (actual, expected, epsilon, message) => { assert.ok(Math.abs(actual - expected) <= epsilon, `${message}: actual=${actual}, expected=${expected}`); assertions += 1; };
  const base = factory.createBasseRivePhysicalWorld().state;
  const grinderStation = base.workstations[lime.PHYSICAL_LIME_GRINDER_ID];
  const grinderOrder = {
    id: 'instrumentation-grinder-running', status: 'running', actorId: `automation:${lime.PHYSICAL_LIME_GRINDER_ID}`, 
    workstationId: lime.PHYSICAL_LIME_GRINDER_ID, recipeId: lime.PHYSICAL_LIME_GRINDING_RECIPE_ID,
    batchCount: 1, startedTick: base.worldTick, dueTick: base.worldTick + 5, pausedTicks: 0,
    inputReservationIds: [], toolReservationIds: [], outputContainerId: lime.PHYSICAL_LIME_GRINDER_OUTPUT_ID,
    reservedOutputMassKg: 0, reservedOutputVolumeLitres: 0, reservedOutputSlots: 1, version: 0,
  };
  const runningWorld = { ...base, worldTick: base.worldTick + 1,
    workOrders: { [grinderOrder.id]: grinderOrder } };
  const runningTelemetry = instrumentation.advancePhysicalLimeInstrumentation(runningWorld);
  const grinder = runningTelemetry.limeIndustry.instrumentation.machines[lime.PHYSICAL_LIME_GRINDER_ID];
  equal(grinder.totalOperatingTicks, 1, 'one running logical tick increments the grinder operating counter exactly once');
  equal(grinder.currentCycleElapsedTicks, 1, 'the current cycle tracks elapsed active ticks');
  close(grinder.grinder.bearingConditionPercent, 99.3, 0.001, 'bearing model loses its deterministic per-tick condition');
  close(grinder.grinder.beltTensionPercent, 99.65, 0.001, 'belt model loses deterministic tension per operating tick');
  verify(grinder.grinder.vibrationRmsMmPerSecond > 1.2, 'vibration is exposed as a transparent wear-model estimate');
  verify(grinder.grinder.alignmentOffsetMm > 0.15, 'alignment is exposed as a transparent wear-model estimate');
  equal(instrumentation.advancePhysicalLimeInstrumentation(runningTelemetry), runningTelemetry,
    'replaying instrumentation in the same logical tick is idempotent');

  const pausedOrder = { ...grinderOrder, id: 'instrumentation-grinder-paused', status: 'paused', remainingTicks: 2, pausedAtTick: runningWorld.worldTick };
  const pausedWorld = { ...runningWorld, worldTick: runningWorld.worldTick + 1,
    workOrders: { [pausedOrder.id]: pausedOrder }, limeIndustry: { ...runningWorld.limeIndustry,
      instrumentation: runningTelemetry.limeIndustry.instrumentation } };
  const pausedTelemetry = instrumentation.advancePhysicalLimeInstrumentation(pausedWorld);
  const pausedGrinder = pausedTelemetry.limeIndustry.instrumentation.machines[lime.PHYSICAL_LIME_GRINDER_ID];
  equal(pausedGrinder.totalOperatingTicks, 1, 'a paused work order does not add operating time');
  equal(pausedGrinder.currentCycleElapsedTicks, 3, 'paused cycle elapsed time is derived from the saved remaining duration');

  const repaired = instrumentation.resetPhysicalLimeMachineInstrumentationAfterMaintenance(
    runningTelemetry, lime.PHYSICAL_LIME_GRINDER_ID, 86,
  );
  const repairedGrinder = repaired.limeIndustry.instrumentation.machines[lime.PHYSICAL_LIME_GRINDER_ID].grinder;
  equal(repairedGrinder.bearingConditionPercent, 86, 'maintenance restores bearing condition from the real repaired workstation condition');
  equal(repairedGrinder.beltTensionPercent, 100, 'the specialised repair procedure restores belt tension');
  verify(core.validatePhysicalWorldInvariants(repaired).length === 0, `repaired telemetry remains invariant-safe: ${core.validatePhysicalWorldInvariants(repaired).join('; ')}`);
const repairedLegacy = instrumentation.resetPhysicalLimeMachineInstrumentationAfterMaintenance(
    base, lime.PHYSICAL_LIME_GRINDER_ID, 85,
  );
  equal(repairedLegacy.limeIndustry.instrumentation.machines[lime.PHYSICAL_LIME_GRINDER_ID].grinder.bearingConditionPercent, 85,
    'maintenance initialises component telemetry for an older v14 save without inventing pre-maintenance history');
  equal(repairedLegacy.limeIndustry.instrumentation.machines[lime.PHYSICAL_LIME_GRINDER_ID].totalOperatingTicks, 0,
    'an older save starts a fresh usage counter at the maintenance event');

  const quicklimeId = 'instrumentation-real-quicklime-output';
  const kilnOrderId = 'instrumentation-kiln-completed-order';
  const kilnOrder = {
    ...grinderOrder, id: kilnOrderId, status: 'completed', workstationId: lime.PHYSICAL_LIME_KILN_ID,
    recipeId: lime.PHYSICAL_LIME_KILN_RECIPE_ID, startedTick: 2, dueTick: 24, pausedTicks: 4,
    outputContainerId: lime.PHYSICAL_LIME_KILN_OUTPUT_ID, inputReservationIds: [], toolReservationIds: [],
    reservedOutputMassKg: 0, reservedOutputVolumeLitres: 0, reservedOutputSlots: 0,
  };
  const quicklimeProfile = {
    stage: 'quicklime', grade: 'A', carbonatePercent: 80, silicaAluminaPercent: 16, magnesiumPercent: 4,
    contaminationPpm: 100, moisturePercent: 0, particleSizeMm: 1.4, kilnTemperatureC: 1050,
    kilnResidenceTicks: 18, calcinationConversionPercent: 90, co2ReleasedGrams: 253.44,
    hydraulicPhaseIndex: 0.68, freeLimePercent: 40, slakedFractionPercent: 0,
  };
  const quicklime = { id: quicklimeId, definitionId: lime.PHYSICAL_QUICKLIME_ID, quantity: 1,
    location: { kind: 'container', containerId: lime.PHYSICAL_LIME_KILN_OUTPUT_ID }, condition: 100,
    provenance: ['test:physical-lime-instrumentation'], version: 0, limeMineralProfile: quicklimeProfile };
  const kilnEvent = { schemaVersion: 1, eventId: 'instrumentation-kiln-completed-event',
    commandId: 'instrumentation-kiln-command', sequence: 100, worldTick: 30, type: 'RecipeCompleted',
    actorId: `automation:${lime.PHYSICAL_LIME_KILN_ID}`, recipeId: lime.PHYSICAL_LIME_KILN_RECIPE_ID,
    jobId: kilnOrderId, batchCount: 1,
    entityIds: [quicklimeId, lime.PHYSICAL_LIME_KILN_ID, lime.PHYSICAL_LIME_KILN_INPUT_ID,
      lime.PHYSICAL_LIME_KILN_OUTPUT_ID, kilnOrderId] };
  const kilnOutputContainer = base.containers[lime.PHYSICAL_LIME_KILN_OUTPUT_ID];
  const kilnWorld = { ...base, worldTick: 30, items: { ...base.items, [quicklimeId]: quicklime },
    containers: { ...base.containers, [lime.PHYSICAL_LIME_KILN_OUTPUT_ID]: { ...kilnOutputContainer, itemIds: [...kilnOutputContainer.itemIds, quicklimeId] } },
    workOrders: { [kilnOrderId]: kilnOrder }, events: [...base.events, kilnEvent] };
  const kilnMeasured = instrumentation.recordPhysicalLimeWorkOrderCompletion(kilnWorld, kilnOrder, kilnEvent);
  const kilnTelemetry = kilnMeasured.limeIndustry.instrumentation.machines[lime.PHYSICAL_LIME_KILN_ID].kiln;
  equal(kilnTelemetry.lastQuicklimeItemId, quicklimeId, 'kiln telemetry binds to the actual produced quicklime ItemEntity');
  equal(kilnTelemetry.profileTemperatureC, 1050, 'kiln temperature comes from the output lot thermal profile');
  equal(kilnTelemetry.residenceTicks, 18, 'kiln residence time comes from the output lot thermal profile');
  equal(kilnTelemetry.activeCycleDurationTicks, 24, 'heating duration subtracts persisted paused ticks from the actual cycle span');
  equal(kilnTelemetry.conversionPercent, 90, 'calcination conversion is persisted from the actual output lot');
  const kilnReloaded = JSON.parse(JSON.stringify(kilnMeasured));
  equal(kilnReloaded.limeIndustry.instrumentation.machines[lime.PHYSICAL_LIME_KILN_ID].kiln.activeCycleDurationTicks, 24,
    'kiln telemetry survives v14 save/reload as additive limeIndustry data');
  verify(core.validatePhysicalWorldInvariants(kilnReloaded).length === 0, `kiln telemetry validates after save/reload: ${core.validatePhysicalWorldInvariants(kilnReloaded).join('; ')}`);

  const slakerOrderId = 'instrumentation-slaker-completed-order';
  const slakerOrder = { ...grinderOrder, id: slakerOrderId, status: 'completed',
    workstationId: lime.PHYSICAL_LIME_SLACKER_ID, recipeId: lime.PHYSICAL_LIME_SLAKING_RECIPE_ID,
    startedTick: 37, dueTick: 40, pausedTicks: 0, outputContainerId: lime.PHYSICAL_LIME_SLACKER_OUTPUT_ID,
    inputReservationIds: [], toolReservationIds: [], reservedOutputMassKg: 0, reservedOutputVolumeLitres: 0, reservedOutputSlots: 0 };
  const waterId = 'instrumentation-consumed-water';
  const water = { id: waterId, definitionId: compost.PHYSICAL_COMPOST_WATER_ITEM_ID, quantity: 78,
    location: { kind: 'consumed', reason: 'recipe:lime-slaking' }, condition: 100,
    provenance: ['test:physical-lime-instrumentation'], version: 0 };
  const slakerEvent = { schemaVersion: 1, eventId: 'instrumentation-slaker-completed-event',
    commandId: 'instrumentation-slaker-command', sequence: 101, worldTick: 40, type: 'RecipeCompleted',
    actorId: `automation:${lime.PHYSICAL_LIME_SLACKER_ID}`, recipeId: lime.PHYSICAL_LIME_SLAKING_RECIPE_ID,
    jobId: slakerOrderId, batchCount: 1,
    entityIds: [waterId, lime.PHYSICAL_LIME_SLACKER_ID, lime.PHYSICAL_LIME_SLACKER_INPUT_ID,
      lime.PHYSICAL_LIME_SLACKER_OUTPUT_ID, slakerOrderId] };
  const slakerWorld = { ...base, worldTick: 40, items: { ...base.items, [waterId]: water },
    workOrders: { [slakerOrderId]: slakerOrder }, events: [...base.events, slakerEvent] };
  const slakerMeasured = instrumentation.recordPhysicalLimeWorkOrderCompletion(slakerWorld, slakerOrder, slakerEvent);
  const slakerTelemetry = slakerMeasured.limeIndustry.instrumentation.machines[lime.PHYSICAL_LIME_SLACKER_ID].slaker;
  equal(slakerTelemetry.lastBatchWaterMl, 78, 'slaker flow uses actual consumed water ItemEntity quantity');
  equal(slakerTelemetry.lastBatchDurationTicks, 3, 'slaker batch duration comes from its real work order');
  equal(slakerTelemetry.lastBatchFlowMlPerTick, 26, 'slaker flow rate is calculated from real batch water and duration');
  equal(slakerTelemetry.averageFlowMlPerTick, 26, 'cumulative slaker flow starts at the measured batch rate');
  equal(slakerTelemetry.completedBatches, 1, 'only successful completion events increment the slaker batch count');
  verify(core.validatePhysicalWorldInvariants(JSON.parse(JSON.stringify(slakerMeasured))).length === 0,
    'slaker telemetry validates after save/reload');

  const legacy = { ...base, limeIndustry: { ...base.limeIndustry } };
  delete legacy.limeIndustry.instrumentation;
  verify(core.validatePhysicalWorldInvariants(legacy).length === 0, 'pre-instrumentation v14 saves remain valid without a migration or save-version bump');
  equal(legacy.limeIndustry.instrumentation, undefined, 'legacy save data is not backfilled with fabricated historical measurements');
  equal(instrumentation.recordPhysicalLimeWorkOrderCompletion(slakerMeasured, slakerOrder, slakerEvent), slakerMeasured,
    'duplicate completion event is ignored by the existing completed-cycle idempotence guard');

  console.log(`Physical lime instrumentation: ${assertions} assertions passed (tick idempotence, work-order timing, kiln lot telemetry, measured slaker flow, grinder wear model, maintenance reset, v14 save compatibility).`);
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
