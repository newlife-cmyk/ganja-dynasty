import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-lime-diagnostics-'));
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
  const diagnostics = require(join(sim, 'physicalLimeDiagnostics.js'));
  const lime = require(join(sim, 'physicalLimeIndustry.js'));
  const construction = require(join(sim, 'physicalHempConstruction.js'));
  const compost = require(join(sim, 'physicalOrganicCompost.js'));
  const core = require(join(sim, 'physicalWorldCore.js'));
  const kilnThermal = require(join(sim, 'physicalLimeKilnThermalProcess.js'));

  let assertions = 0;
  const verify = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };
  const close = (actual, expected, epsilon, message) => { assert.ok(Math.abs(actual - expected) <= epsilon, `${message}: actual=${actual}, expected=${expected}`); assertions += 1; };
  const find = (world, workstationId) => diagnostics.getPhysicalLimeMachineDiagnostics(world).find(entry => entry.workstationId === workstationId);
  const item = (id, definitionId, quantity, containerId, extra = {}) => ({
    id, definitionId, quantity, location: { kind: 'container', containerId }, condition: 100,
    provenance: ['test:physical-lime-diagnostics'], version: 0, ...extra,
  });

  const base = factory.createBasseRivePhysicalWorld().state;
  const baseSnapshot = JSON.stringify(base);
  const fresh = diagnostics.getPhysicalLimeMachineDiagnostics(base);
  equal(fresh.length, 4, 'the diagnostic projection covers all four physical lime machines');
  equal(fresh.map(entry => entry.name).join('|'), 'Concasseur|Four à chaux|Extincteur|Broyeur', 'machine ordering and French labels are stable');
  for (const entry of fresh) {
    equal(entry.condition, 100, `${entry.name} reads its real fresh condition`);
    equal(entry.input.status, 'normal', `${entry.name} input buffer starts below warning threshold`);
    equal(entry.output.status, 'normal', `${entry.name} output buffer starts below warning threshold`);
    equal(entry.activeWorkOrderCount, 0, `${entry.name} has no invented active work order`);
    verify(!entry.findings.some(finding => ['machine-failed', 'machine-degraded', 'buffer-at-capacity', 'buffer-near-capacity'].includes(finding.code)),
      `${entry.name} has no false initial machine/buffer warning`);
  }
  verify(find(base, lime.PHYSICAL_LIME_SLACKER_ID).waterSupply.shortageMl > 0,
    'the empty slaker water supply is reported from the real recipe requirement');
  equal(find(base, lime.PHYSICAL_LIME_SLACKER_ID).waterSupply.requiredPerBatchMl, 78,
    'slaker water demand comes from the persisted recipe, not a duplicated display constant');
  verify(find(base, lime.PHYSICAL_LIME_SLACKER_ID).uninstrumentedSubsystems.includes('débit de fuite hydraulique'),
    'the UI explicitly distinguishes an uninstrumented leak sensor from a measured leak');
  verify(find(base, lime.PHYSICAL_LIME_KILN_ID).findings.some(finding => finding.code === 'kiln-thermal-history-unavailable'),
    'the kiln does not fabricate a live temperature reading when there is no measured output lot');
  equal(JSON.stringify(base), baseSnapshot, 'diagnostics are a pure read-only projection and do not mutate the world');

  const crusher = base.workstations[lime.PHYSICAL_LIME_CRUSHER_ID];
  const degraded = { ...base, workstations: { ...base.workstations, [crusher.id]: { ...crusher, condition: 43, operationalStatus: 'degraded' } } };
  verify(find(degraded, crusher.id).findings.some(finding => finding.code === 'machine-degraded' && finding.message.includes('43.0')),
    'degraded condition uses the persisted workstation measurement');
  const failed = { ...degraded, workstations: { ...degraded.workstations, [crusher.id]: { ...degraded.workstations[crusher.id], condition: 9, operationalStatus: 'failed' } } };
  verify(find(failed, crusher.id).findings.some(finding => finding.code === 'machine-failed'),
    'failed condition produces a critical diagnostic');

  const outputId = lime.PHYSICAL_LIME_CRUSHER_OUTPUT_ID;
  const productId = 'diagnostic-preview43-crusher-output';
  const product = item(productId, lime.PHYSICAL_LIMESTONE_KILN_FEED_ID, 1, outputId);
  const outputContainer = base.containers[outputId];
  const measuredOutput = { ...base, items: { ...base.items, [productId]: product }, containers: {
    ...base.containers, [outputId]: { ...outputContainer, itemIds: [...outputContainer.itemIds, productId],
      capacityMassKg: 0.45, capacityVolumeLitres: 0.6, maxSlots: 3 },
  } };
  const near = find(measuredOutput, lime.PHYSICAL_LIME_CRUSHER_ID).output;
  close(near.fillPercent, 100 * (0.4 / 0.45), 0.01, 'buffer utilization uses real item mass and finite capacity');
  equal(near.status, 'near-capacity', 'an output buffer near its mass limit raises a measured warning band');

  const reservedWorkOrder = { id: 'diagnostic-reserved-work-order', status: 'running', outputContainerId: outputId,
    reservedOutputMassKg: 0.1, reservedOutputVolumeLitres: 0.1, reservedOutputSlots: 1 };
  const reservedHaul = { id: 'diagnostic-reserved-haul', destinationContainerId: outputId, phase: 'to-destination',
    reservedDestinationMassKg: 0.1, reservedDestinationVolumeLitres: 0.1, reservedDestinationSlots: 1 };
  const capacityReserved = { ...measuredOutput,
    workOrders: { [reservedWorkOrder.id]: reservedWorkOrder }, haulingJobs: { [reservedHaul.id]: reservedHaul },
    containers: { ...measuredOutput.containers, [outputId]: { ...measuredOutput.containers[outputId], capacityMassKg: 0.6, capacityVolumeLitres: 0.6, maxSlots: 3 } },
  };
  const saturated = find(capacityReserved, lime.PHYSICAL_LIME_CRUSHER_ID).output;
  equal(saturated.status, 'at-capacity', 'production and hauling reservations count toward output saturation');
  close(saturated.usedIncludingReservations.massKg, 0.6, 0.00001, 'real plus reserved output mass is reported');
  close(saturated.usedIncludingReservations.slots, 3, 0.00001, 'real plus reserved output slots are reported');

  const waterId = 'diagnostic-preview43-water-lot';
  const reservoirId = construction.HEMP_LIME_WATER_RESERVOIR_ID;
  const reservoir = base.containers[reservoirId];
  const stockedWater = item(waterId, compost.PHYSICAL_COMPOST_WATER_ITEM_ID, 578, reservoirId);
  const enoughWater = { ...base, items: { ...base.items, [waterId]: stockedWater }, containers: {
    ...base.containers, [reservoirId]: { ...reservoir, itemIds: [...reservoir.itemIds, waterId] },
  } };
  const enough = find(enoughWater, lime.PHYSICAL_LIME_SLACKER_ID).waterSupply;
  equal(enough.availableForNextBatchMl, 78, '500 ml shared-process reserve is protected before the slaker consumes the recipe quantity');
  equal(enough.shortageMl, 0, 'exactly one recipe batch of free water is sufficient');
  const waterReserved = { ...enoughWater, reservations: { 'diagnostic-water-reservation': {
    id: 'diagnostic-water-reservation', itemId: waterId, quantity: 1, actorId: 'test:water-worker',
    purpose: 'competing physical water delivery', createdTick: 0,
  } } };
  const oneMlShort = find(waterReserved, lime.PHYSICAL_LIME_SLACKER_ID).waterSupply;
  equal(oneMlShort.availableForNextBatchMl, 77, 'reserved water is not double-counted as free stock');
  equal(oneMlShort.shortageMl, 1, 'slaker shortage is computed after reservations and protected shared reserve');
  verify(find(waterReserved, lime.PHYSICAL_LIME_SLACKER_ID).findings.some(finding => finding.code === 'slaker-water-shortage'),
    'a real one-millilitre deficit raises the water shortage finding');
  const inputWaterId = 'diagnostic-preview43-slaker-input-water';
  const slakerInputId = lime.PHYSICAL_LIME_SLACKER_INPUT_ID;
  const slakerInputContainer = base.containers[slakerInputId];
  const inputWaterLot = item(inputWaterId, compost.PHYSICAL_COMPOST_WATER_ITEM_ID, 78, slakerInputId);
  const reservedInputWater = { ...base, items: { ...base.items, [inputWaterId]: inputWaterLot }, containers: {
    ...base.containers, [slakerInputId]: { ...slakerInputContainer, itemIds: [...slakerInputContainer.itemIds, inputWaterId] },
  }, reservations: { 'diagnostic-input-water-reservation': {
    id: 'diagnostic-input-water-reservation', itemId: inputWaterId, quantity: 1, actorId: 'test:running-slaker-order',
    purpose: 'reserved for an existing batch', createdTick: 0,
  } } };
  const inputWaterMeasurement = find(reservedInputWater, lime.PHYSICAL_LIME_SLACKER_ID).waterSupply;
  equal(inputWaterMeasurement.slakerInputMl, 77, 'water already in the slaker input is reduced by its active item reservations');
  equal(inputWaterMeasurement.slakerInputReservedMl, 1, 'slaker input reservations are reported separately');
  equal(inputWaterMeasurement.shortageMl, 1, 'reserved slaker input water is not double-counted for the next batch');

  const kilnOutputId = 'diagnostic-preview43-kiln-lot';
  const thermalProfile = { stage: 'quicklime', grade: 'A', carbonatePercent: 80, silicaAluminaPercent: 16, magnesiumPercent: 4,
    contaminationPpm: 100, moisturePercent: 0, particleSizeMm: 1.4, kilnTemperatureC: 900, kilnResidenceTicks: 18,
    calcinationConversionPercent: 90, co2ReleasedGrams: 253.44, hydraulicPhaseIndex: 0.68, freeLimePercent: 40, slakedFractionPercent: 0 };
  const kilnItem = item(kilnOutputId, lime.PHYSICAL_QUICKLIME_ID, 1, lime.PHYSICAL_LIME_KILN_OUTPUT_ID, { limeMineralProfile: thermalProfile });
  const kilnEvent = { schemaVersion: 1, eventId: 'diagnostic-preview43-kiln-event', commandId: 'diagnostic-preview43-kiln-command',
    sequence: 7, worldTick: 12, type: 'RecipeCompleted', actorId: `automation:${lime.PHYSICAL_LIME_KILN_ID}`,
    recipeId: lime.PHYSICAL_LIME_KILN_RECIPE_ID, jobId: 'diagnostic-preview43-kiln-work-order',
    entityIds: [lime.PHYSICAL_LIME_KILN_ID, kilnOutputId] };
  const thermalWorld = { ...base, items: { ...base.items, [kilnOutputId]: kilnItem }, events: [...base.events, kilnEvent] };
  const thermal = find(thermalWorld, lime.PHYSICAL_LIME_KILN_ID).thermalSample;
  equal(thermal.temperatureC, 900, 'kiln thermal sample is read from the real profile attached to the completed output item');
  equal(thermal.tick, 12, 'kiln sample preserves the business event tick');
  equal(thermal.withinRecipeRange, false, 'kiln output is compared with the next recipe’s thermal acceptance contract');
  verify(find(thermalWorld, lime.PHYSICAL_LIME_KILN_ID).findings.some(finding => finding.code === 'kiln-thermal-out-of-range'),
    'measured out-of-range calcination is surfaced');
  const activeCycle = { workOrderId: 'diagnostic-live-kiln-order', recipeId: lime.PHYSICAL_LIME_KILN_RECIPE_ID,
    workstationId: lime.PHYSICAL_LIME_KILN_ID, startedTick: 12, lastProcessedTick: 13, batchCount: 1,
    activeElapsedTicks: 1, currentBatchIndex: 0, currentBatchElapsedTicks: 1, currentTemperatureC: 240,
    targetTemperatureC: 1_040, peakTemperatureC: 240, grossFuelEnergyMj: 1.5, usefulFuelEnergyMj: 1.2,
    requiredProcessEnergyMj: 1.1, energyRatio: 1.09, feedMassGrams: 800, fuelWetMassGrams: 120,
    fuelDryMatterGrams: 105.6, fuelItemIds: [], feedItemIds: [], residenceAbove900Ticks: 0,
    residenceAbove1000Ticks: 0, totalResidenceAbove900Ticks: 0, totalResidenceAbove1000Ticks: 0,
    completedBatches: 0, samples: [{ worldTick: 13, elapsedBatchTicks: 1, temperatureC: 240, phase: 'heating' }], phase: 'heating' };
  const coolingLot = { itemId: kilnOutputId, startedTick: 12, lastProcessedTick: 13, currentTemperatureC: 940,
    peakTemperatureC: 1_040, safeTransferTemperatureC: 80 };
  const liveThermalWorld = { ...thermalWorld, worldTick: 13, limeIndustry: { ...base.limeIndustry,
    kilnThermal: { activeCycle, coolingLots: [coolingLot], lastProcessedTick: 13 } } };
  const liveKilnDiagnostic = find(liveThermalWorld, lime.PHYSICAL_LIME_KILN_ID);
  equal(liveKilnDiagnostic.kilnThermal.activeCycle.currentTemperatureC, 240,
    'diagnostics expose current tick thermal telemetry instead of only the last completed lot');
  equal(liveKilnDiagnostic.kilnThermal.coolingLots[0].currentTemperatureC, 940,
    'diagnostics expose the real cooling-lot temperature and transfer interlock');
  verify(liveKilnDiagnostic.findings.some(finding => finding.code === 'kiln-thermal-cycle-active'),
    'the active kiln phase and energy requirement are surfaced as a read-only finding');
  verify(liveKilnDiagnostic.findings.some(finding => finding.code === 'kiln-product-cooling'),
    'hot output lots are surfaced until they fall below the safe transfer threshold');
  verify(kilnThermal.getPhysicalLimeKilnCoolingBlock(liveThermalWorld, [kilnOutputId]) === kilnOutputId,
    'the same thermal cooling data powers the gameplay transfer interlock and diagnostics');

  const pausedOrder = { id: 'diagnostic-preview43-paused-order', status: 'paused', workstationId: lime.PHYSICAL_LIME_GRINDER_ID, pauseReason: 'buffer unavailable' };
  const pausedWorld = { ...base, workOrders: { [pausedOrder.id]: pausedOrder } };
  verify(find(pausedWorld, lime.PHYSICAL_LIME_GRINDER_ID).findings.some(finding => finding.code === 'work-order-paused'),
    'paused machine work orders are included in diagnostics');

  const reloaded = JSON.parse(JSON.stringify(thermalWorld));
  assert.deepEqual(diagnostics.getPhysicalLimeMachineDiagnostics(reloaded), diagnostics.getPhysicalLimeMachineDiagnostics(thermalWorld));
  assertions += 1;
  verify(core.validatePhysicalWorldInvariants(base).length === 0, 'diagnostics leave the authored physical world invariant-safe');

  console.log(`Physical lime diagnostics: ${assertions} assertions passed (read-only projection, four machines, buffers/reservations, water, thermal sample, save/reload).`);
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
