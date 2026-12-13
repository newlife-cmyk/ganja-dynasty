import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-lime-fuel-treatment-'));
try {
  const glob = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' });
  if (glob.status !== 0) throw new Error(`could not enumerate simulation modules: ${glob.stderr}`);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir,
    ...glob.stdout.trim().split('\n').filter(Boolean)], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`lime fuel treatment TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const sim = join(buildDir, 'simulation/');
  const factory = require(join(sim, 'physicalWorldFactory.js'));
  const core = require(join(sim, 'physicalWorldCore.js'));
  const food = require(join(sim, 'physicalHouseholdFood.js'));
  const goods = require(join(sim, 'physicalHouseholdGoods.js'));
  const spatial = require(join(sim, 'physicalWorldSpatial.js'));
  const lime = require(join(sim, 'physicalLimeIndustry.js'));
  const hemp = require(join(sim, 'physicalHempIndustry.js'));
  const compost = require(join(sim, 'physicalOrganicCompost.js'));
  const hauling = require(join(sim, 'physicalWorldHauling.js'));
  const scheduler = require(join(sim, 'physicalHaulingScheduler.js'));
  const navigation = require(join(sim, 'localPedestrianNavigation.js'));
  const layout = require(join(sim, 'physicalLimeIndustryLayout.js')).PHYSICAL_LIME_INDUSTRY_LAYOUT;
  const hempLayout = require(join(sim, 'physicalHempIndustryLayout.js')).getHempSeedStationLayout(hemp.HEMP_STALK_DECORTICATOR_ID);
  const automation = require(join(sim, 'physicalWorldAutomation.js'));

  let assertions = 0;
  const verify = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };
  const near = (actual, expected, tolerance, message) => { assert.ok(Math.abs(actual - expected) <= tolerance, `${message} (actual=${actual}, expected=${expected})`); assertions += 1; };

  let world = factory.createBasseRivePhysicalWorld().state;
  world = food.ensurePhysicalHouseholdFoodInfrastructure(world, Array.from({ length: 8 }, (_, index) => ({
    id: `lime-fuel-treatment-hauler-${index + 1}`, village: 'basse_rive', home: 'Maison du Moulin',
  })));
  world = goods.ensurePhysicalHouseholdGoodsInfrastructure(world);
  // The fixture tests industrial transport only; keep its courier pool free of unrelated meal/shopping journeys.
  world = { ...world, householdFood: world.householdFood ? {
    ...world.householdFood,
    residents: Object.fromEntries(Object.entries(world.householdFood.residents).map(([id, need]) => [id, { ...need, mealJourney: undefined }])),
    households: Object.fromEntries(Object.entries(world.householdFood.households).map(([id, household]) => [id, { ...household, shoppingTrip: undefined }])),
  } : undefined };
  world = lime.ensurePhysicalLimeIndustryInfrastructure(world);
  const context = spatial.createBasseRivePhysicalCommandContext();
  const sourceId = hemp.HEMP_STALK_DECORTICATOR_OUTPUT_ID;
  const quarantineId = lime.PHYSICAL_LIME_FUEL_QUARANTINE_ID;
  const dryerId = lime.PHYSICAL_LIME_FUEL_DRYER_ID;
  const rejectId = lime.PHYSICAL_LIME_FUEL_REJECT_ID;
  const compostInputId = compost.PHYSICAL_COMPOST_INPUT_ID;
  const kilnInputId = lime.PHYSICAL_LIME_KILN_INPUT_ID;

  for (const [name, from, to] of [
    ['decorticator to quarantine', hempLayout.output.interactionPosition, layout.fuelQuarantine.interactionPosition],
    ['quarantine to dryer', layout.fuelQuarantine.interactionPosition, layout.fuelDryer.interactionPosition],
    ['dryer to kiln', layout.fuelDryer.interactionPosition, layout.stations.find(entry => entry.id === lime.PHYSICAL_LIME_KILN_ID).input.interactionPosition],
    ['quarantine to rejection bay', layout.fuelQuarantine.interactionPosition, layout.fuelReject.interactionPosition],
  ]) {
    const route = navigation.findPedestrianPath(from, to, { clearance: .34 });
    verify(!!route && route.points.length >= 2, `A* path is available: ${name}`);
  }
  verify(!!world.containers[dryerId] && world.containers[dryerId].itemIds.length === 0, 'migration adds an empty physical dryer');
  verify(!!world.containers[rejectId] && world.containers[rejectId].itemIds.length === 0, 'migration adds an empty physical rejection bay');
  equal(Object.keys(world.limeIndustry.fuelTreatmentJobs ?? {}).length, 0, 'new world starts with an empty treatment ledger');
  equal(world.schemaVersion, 1, 'physical-world sub-schema remains v1');
  verify(core.validatePhysicalWorldInvariants(world).length === 0, 'new treatment infrastructure preserves world invariants');

  // Migration from an actual preview.39-shaped state creates empty buffers only.
  let legacy = { ...world, limeIndustry: { ...world.limeIndustry } };
  delete legacy.limeIndustry.fuelTreatmentJobs;
  const legacyContainers = { ...legacy.containers };
  delete legacyContainers[dryerId]; delete legacyContainers[rejectId];
  legacy = { ...legacy, containers: legacyContainers };
  const migrated = lime.ensurePhysicalLimeIndustryInfrastructure(legacy);
  equal(migrated.containers[dryerId].itemIds.length, 0, 'v39 migration does not seed drying stock');
  equal(migrated.containers[rejectId].itemIds.length, 0, 'v39 migration does not seed rejected stock');
  equal(Object.keys(migrated.limeIndustry.fuelTreatmentJobs).length, 0, 'v39 migration creates an empty treatment ledger');
  verify(lime.ensurePhysicalLimeIndustryInfrastructure(migrated) === migrated, 'v40 infrastructure migration is idempotent');

  const base = { fuelType: 'hemp-decortication-dust', dryMatterGrams: 26.4, moisturePercent: 20, contaminationPpm: 3_000, lowerHeatingValueMjPerKg: 15 };
  const entries = [
    { id: 'v40-wet-released', profile: base, expected: 'released' },
    { id: 'v40-wet-low-energy', profile: { ...base, lowerHeatingValueMjPerKg: 8 }, expected: 'composted' },
    { id: 'v40-low-energy-a', profile: { ...base, moisturePercent: 12, lowerHeatingValueMjPerKg: 8 }, expected: 'composted' },
    { id: 'v40-low-energy-b', profile: { ...base, moisturePercent: 12, lowerHeatingValueMjPerKg: 8 }, expected: 'composted' },
    { id: 'v40-unprofiled-reject', profile: undefined, expected: 'rejected' },
    { id: 'v40-contaminated-reject', profile: { ...base, moisturePercent: 12, contaminationPpm: 6_000 }, expected: 'rejected' },
  ];
  const items = { ...world.items };
  const containers = { ...world.containers };
  for (const entry of entries) {
    const profile = entry.profile;
    const item = { id: entry.id, definitionId: hemp.HEMP_DECORTICATION_DUST_ID, quantity: 1,
      location: { kind: 'container', containerId: sourceId }, condition: 100, provenance: [`test:v40:${entry.id}`], version: 0,
      ...(profile ? { biogenicFuelProfile: profile, massKgPerUnit: profile.dryMatterGrams / (1 - profile.moisturePercent / 100) / 1000 } : {}) };
    items[item.id] = item;
    containers[sourceId] = { ...containers[sourceId], itemIds: [...containers[sourceId].itemIds, item.id], version: containers[sourceId].version + 1 };
  }
  world = { ...world, worldVersion: world.worldVersion + 1, items, containers };
  verify(core.validatePhysicalWorldInvariants(world).length === 0, 'test lots have valid physical identities and measured mass');

  // Capacity refusal before assignment: the item remains at its original quarantine position.
  const capId = 'v40-dryer-capacity-probe';
  const capProfile = { ...base };
  const capItem = { id: capId, definitionId: hemp.HEMP_DECORTICATION_DUST_ID, quantity: 1, condition: 100,
    location: { kind: 'container', containerId: quarantineId }, massKgPerUnit: .033, biogenicFuelProfile: capProfile,
    provenance: ['test:v40:capacity-probe'], version: 0 };
  const capRecord = { id: 'v40-dryer-capacity-record', haulingJobId: 'v40-dryer-capacity-quarantine-haul', itemId: capId,
    sourceItemId: capId, sourceContainerId: quarantineId, quarantineContainerId: quarantineId, reason: 'excess-moisture',
    recommendedAction: 'dry', status: 'quarantined', detectedTick: 0, updatedTick: 0, version: 0 };
  let capState = { ...world, items: { ...world.items, [capId]: capItem }, containers: {
    ...world.containers,
    [quarantineId]: { ...world.containers[quarantineId], itemIds: [...world.containers[quarantineId].itemIds, capId] },
    [dryerId]: { ...world.containers[dryerId], capacityMassKg: 0, capacityVolumeLitres: 0 },
  }, limeIndustry: { ...world.limeIndustry, fuelQuarantineRecords: { ...world.limeIndustry.fuelQuarantineRecords, [capRecord.id]: capRecord } } };
  const capPlan = lime.buildPhysicalLimeFuelTreatmentPlan(capState);
  equal(capPlan.length, 1, 'wet quarantined lot requests a dryer haul');
  const capDispatch = scheduler.dispatchPhysicalHaulingRequests(capState, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, capPlan, context);
  equal(capDispatch.assigned.length, 0, 'a full dryer rejects its delivery reservation');
  equal(capDispatch.state.items[capId].location.containerId, quarantineId, 'full dryer leaves the lot in quarantine');
  equal(Object.keys(capDispatch.state.limeIndustry.fuelTreatmentJobs ?? {}).length, 0, 'full dryer creates no phantom treatment job');

  const dispatchDiagnostics = [];
  function dispatchFuelPlans(state) {
    const requests = [...lime.buildPhysicalLimeFuelQuarantinePlan(state), ...lime.buildPhysicalLimeFuelTreatmentPlan(state)];
    if (!requests.length) return state;
    const result = scheduler.dispatchPhysicalHaulingRequests(state, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, requests, context);
    if (result.failures.length) dispatchDiagnostics.push({tick:state.worldTick, failures:result.failures.map(f=>({code:f.code,message:f.message,request:f.requestId}))});
    return lime.registerPhysicalLimeFuelTreatmentAssignments(result.state, requests, result.assigned);
  }
  world = dispatchFuelPlans(world);
  equal(Object.values(world.haulingJobs ?? {}).filter(job => job.destinationContainerId === quarantineId).length, entries.length,
    'each off-spec lot receives a distinct real first haul to the quarantine bay');
  let sawDrying = false; let sawReadyForReview = false;
  for (let tick = 0; tick < 240; tick += 1) {
    world = core.advancePhysicalWorldTick(world, 1);
    world = hauling.advancePhysicalHaulingJobs(world, context).state;
    world = lime.syncPhysicalLimeFuelQuarantineRecords(world);
    world = lime.advancePhysicalLimeFuelTreatments(world);
    sawDrying ||= Object.values(world.limeIndustry.fuelQuarantineRecords).some(record => record.status === 'drying');
    sawReadyForReview ||= Object.values(world.limeIndustry.fuelQuarantineRecords).some(record => record.status === 'ready-for-review');
    world = dispatchFuelPlans(world);
    const status = id => Object.values(world.limeIndustry.fuelQuarantineRecords).find(record => record.itemId === id)?.status;
    if (status(entries[0].id) === 'released' && entries.slice(1,4).every(e => status(e.id) === 'composting' || status(e.id) === 'composted')
        && status(entries[4].id) === 'rejected' && status(entries[5].id) === 'rejected') break;
  }
  if (!sawDrying) console.error('DISPATCH_FAILURES', JSON.stringify(dispatchDiagnostics.slice(-10)));
  verify(sawDrying, 'audit shows the drying phase after physical dryer delivery');
  verify(sawReadyForReview, 'audit shows a fresh measured lot waiting for a second disposition');
  const recordFor = id => Object.values(world.limeIndustry.fuelQuarantineRecords).find(record => record.itemId === id);
  const treatmentFor = id => Object.values(world.limeIndustry.fuelTreatmentJobs).find(job => job.itemId === id);
  const wet = world.items['v40-wet-released'];
  equal(recordFor(wet.id).status, 'released', 'wet lot is released only after its second measured profile passes');
  verify(wet.location.kind === 'container' && wet.location.containerId === kilnInputId, 'released lot is physically placed in kiln input');
  equal(wet.id, 'v40-wet-released', 'drying and two courier deliveries preserve the exact ItemEntity identity');
  verify(wet.provenance.includes('test:v40:v40-wet-released'), 'drying preserves original item provenance');
  near(wet.biogenicFuelProfile.moisturePercent, 12, .0001, 'drying reaches the measured moisture target');
  near(wet.massKgPerUnit, .03, .000001, 'wet mass is recalculated after evaporation');
  near(wet.biogenicFuelProfile.dryMatterGrams, 26.4, .0001, 'dry matter is conserved');
  verify(wet.biogenicFuelProfile.lowerHeatingValueMjPerKg > 15, 'wet-basis heating value is recalculated with dry energy conserved');
  verify(treatmentFor(wet.id).evaporatedWaterGrams > 2.9 && treatmentFor(wet.id).evaporatedWaterGrams < 3.4, 'evaporated water is recorded');
  equal(treatmentFor(wet.id).remeasuredAcceptedForKiln, true, 'remeasurement explicitly approves kiln usage');
  equal(world.events.filter(event => event.type === 'BiogenicFuelDryingStarted' && event.itemId === wet.id).length, 1, 'drying start is emitted once');
  equal(world.events.filter(event => event.type === 'BiogenicFuelRemeasured' && event.itemId === wet.id).length, 1, 'remeasurement is emitted once');
  equal(world.events.find(event => event.type === 'BiogenicFuelRemeasured' && event.itemId === wet.id).fuelAcceptedForKiln, true, 'remeasurement event persists the positive kiln acceptance decision');
  equal(world.events.filter(event => event.type === 'BiogenicFuelReleased' && event.itemId === wet.id).length, 1, 'kiln release is emitted once');
  const lowEnergy = treatmentFor('v40-wet-low-energy');
  equal(lowEnergy.remeasuredAcceptedForKiln, false, 'a second test that still fails heating value does not release fuel');
  equal(lowEnergy.remeasuredReason, 'low-heating-value', 'second test stores the remaining quality failure');
  near(lowEnergy.finalMoisturePercent, 12, .0001, 'low-energy lot is fully dried before its second decision');
  verify(Object.values(world.haulingJobs).filter(job => job.itemId === 'v40-wet-low-energy'
    && [dryerId, compostInputId].includes(job.destinationContainerId)).length >= 2, 'failed remeasurement creates a second courier job to compost');
  equal(recordFor(entries[4].id).status, 'rejected', 'unprofiled material is rejected');
  equal(recordFor(entries[5].id).status, 'rejected', 'contaminated material is rejected');
  verify(world.items[entries[4].id].location.containerId === rejectId && world.items[entries[5].id].location.containerId === rejectId,
    'rejected lots remain physical in the isolated reject container');
  equal(world.events.filter(event => event.type === 'BiogenicFuelRejected').length, 2, 'reject events are written once per unsafe lot');
  for (const entry of entries.slice(1,4)) {
    equal(recordFor(entry.id).status, 'composting', `${entry.id} reaches the physical compost input`);
    equal(world.items[entry.id].location.containerId, compostInputId, `${entry.id} remains a physical input lot`);
  }
  equal(world.containers[compostInputId].itemIds.length, 3, 'three compatible lots are staged for the compost recipe');

  for (let tick = 0; tick < 40; tick += 1) world = automation.advancePhysicalWorldWithAutomation(world, context).state;
  for (const entry of entries.slice(1,4)) equal(recordFor(entry.id).status, 'composted', `${entry.id} is marked composted only after recipe completion`);
  const compostOutputs = Object.values(world.items).filter(item => item?.definitionId === compost.PHYSICAL_COMPOST_ITEM_ID);
  equal(compostOutputs.reduce((sum, item) => sum + item.quantity, 0), 2, 'three fuel lots produce two real compost units');
  verify(world.events.some(event => event.type === 'RecipeCompleted' && event.recipeId === compost.PHYSICAL_COMPOST_RECIPE_DECORTICATION_DUST),
    'compost completion event uses the dedicated recipe');
  equal(world.events.filter(event => event.type === 'BiogenicFuelComposted').length, 3, 'three fuel lots receive one composted disposition event each');

  const roundTrip = JSON.parse(JSON.stringify(world));
  verify(factory.isValidPhysicalWorldState(roundTrip), 'factory accepts saved treatment jobs and records after JSON round-trip');
  verify(core.validatePhysicalWorldInvariants(roundTrip).length === 0, 'saved treatment jobs and items preserve physical world invariants');
  const eventsBeforeReplay = roundTrip.events.length;
  const replayed = lime.advancePhysicalLimeFuelTreatments(roundTrip);
  equal(replayed.events.length, eventsBeforeReplay, 'replay after save/load does not duplicate treatment events');
  verify(core.validatePhysicalWorldInvariants(replayed).length === 0, 'replayed save remains invariant-valid');

  console.log(`Physical lime fuel treatment: ${assertions} assertions passed.`);
} finally { await rm(buildDir, { recursive: true, force: true }); }
