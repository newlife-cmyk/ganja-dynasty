import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-lime-fuel-quarantine-'));
try {
  const glob = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' });
  if (glob.status !== 0) throw new Error(`could not enumerate simulation modules: ${glob.stderr}`);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir,
    ...glob.stdout.trim().split('\n').filter(Boolean)], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`lime fuel quarantine TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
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

  let assertions = 0;
  const verify = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };

  let world = factory.createBasseRivePhysicalWorld().state;
  world = food.ensurePhysicalHouseholdFoodInfrastructure(world, [
    { id: 'lime-q-hauler-a', village: 'basse_rive', home: 'Maison du Moulin' },
    { id: 'lime-q-hauler-b', village: 'basse_rive', home: 'Maison du Moulin' },
    { id: 'lime-q-hauler-c', village: 'basse_rive', home: 'Maison du Moulin' },
    { id: 'lime-q-hauler-d', village: 'basse_rive', home: 'Maison du Moulin' },
    { id: 'lime-q-hauler-e', village: 'basse_rive', home: 'Maison du Moulin' },
    { id: 'lime-q-hauler-f', village: 'basse_rive', home: 'Maison du Moulin' },
  ]);
  world = goods.ensurePhysicalHouseholdGoodsInfrastructure(world);
  world = lime.ensurePhysicalLimeIndustryInfrastructure(world);
  const context = spatial.createBasseRivePhysicalCommandContext();
  const sourceId = hemp.HEMP_STALK_DECORTICATOR_OUTPUT_ID;
  const kilnInputId = lime.PHYSICAL_LIME_KILN_INPUT_ID;
  const quarantineId = lime.PHYSICAL_LIME_FUEL_QUARANTINE_ID;
  const source = world.containers[sourceId];
  const quarantine = world.containers[quarantineId];
  verify(!!quarantine && quarantine.itemIds.length === 0, 'the additive quarantine bay exists empty on a new world');
  equal(quarantine.capacityMassKg, 24, 'the quarantine bay has a finite physical mass capacity');
  verify(quarantine.allowedTags.includes('byproduct') && quarantine.allowedTags.includes('hemp'), 'the quarantine bay accepts only the intended physical hemp byproduct tags');
  verify(core.validatePhysicalWorldInvariants(world).length === 0, 'empty quarantine infrastructure preserves world invariants');

  // Simulate a preview.38 snapshot that predates the quarantine container/record map.
  let legacyWorld = lime.ensurePhysicalLimeIndustryInfrastructure(factory.createBasseRivePhysicalWorld().state);
  const legacyContainers = { ...legacyWorld.containers };
  delete legacyContainers[quarantineId];
  const legacyLime = { ...legacyWorld.limeIndustry };
  delete legacyLime.fuelQuarantineRecords;
  legacyWorld = { ...legacyWorld, containers: legacyContainers, limeIndustry: legacyLime };
  const migratedLegacy = lime.ensurePhysicalLimeIndustryInfrastructure(legacyWorld);
  verify(!!migratedLegacy.containers[quarantineId], 'preview.38 snapshots receive the quarantine buffer through additive migration');
  equal(migratedLegacy.containers[quarantineId].itemIds.length, 0, 'migration never injects fuel or other stock into the quarantine bay');
  equal(Object.keys(migratedLegacy.limeIndustry.fuelQuarantineRecords).length, 0, 'migration initializes an empty quarantine audit map');
  verify(lime.ensurePhysicalLimeIndustryInfrastructure(migratedLegacy) === migratedLegacy, 'the quarantine infrastructure migration is idempotent');

  const layout = require(join(sim, 'physicalLimeIndustryLayout.js')).PHYSICAL_LIME_INDUSTRY_LAYOUT;
  const decortLayout = require(join(sim, 'physicalHempIndustryLayout.js')).getHempSeedStationLayout(hemp.HEMP_STALK_DECORTICATOR_ID);
  const route = navigation.findPedestrianPath(decortLayout.output.interactionPosition, layout.fuelQuarantine.interactionPosition, { clearance: .34 });
  verify(!!route && route.points.length >= 2, 'A* route connects the physical decorticator output to the quarantine bay');

  const baseProfile = { fuelType: 'hemp-decortication-dust', dryMatterGrams: 26.4, moisturePercent: 12,
    contaminationPpm: 3_000, lowerHeatingValueMjPerKg: 15 };
  const cases = [
    { id: 'q-fuel-missing-profile', containerId: sourceId, profile: undefined, reason: 'missing-profile', action: 'reject' },
    { id: 'q-fuel-wet', containerId: sourceId, profile: { ...baseProfile, moisturePercent: 20 }, reason: 'excess-moisture', action: 'dry' },
    { id: 'q-fuel-contaminated', containerId: sourceId, profile: { ...baseProfile, contaminationPpm: 8_000 }, reason: 'excess-contamination', action: 'reject' },
    { id: 'q-fuel-low-dry-matter', containerId: sourceId, profile: { ...baseProfile, dryMatterGrams: 18 }, reason: 'insufficient-dry-matter', action: 'compost' },
    { id: 'q-fuel-low-lhv', containerId: sourceId, profile: { ...baseProfile, lowerHeatingValueMjPerKg: 9 }, reason: 'low-heating-value', action: 'compost' },
    { id: 'q-fuel-kiln-input-unprofiled', containerId: kilnInputId, profile: undefined, reason: 'missing-profile', action: 'reject' },
  ];
  const validId = 'q-fuel-valid-profile';
  const items = { ...world.items };
  const containers = { ...world.containers };
  for (const entry of cases) {
    const item = { id: entry.id, definitionId: hemp.HEMP_DECORTICATION_DUST_ID, quantity: 1,
      location: { kind: 'container', containerId: entry.containerId }, condition: 100,
      provenance: [`test:quarantine:${entry.id}`], version: 0, ...(entry.profile ? { biogenicFuelProfile: entry.profile, massKgPerUnit: entry.profile.dryMatterGrams / (1 - entry.profile.moisturePercent / 100) / 1000 } : {}) };
    items[item.id] = item;
    const container = containers[entry.containerId];
    containers[entry.containerId] = { ...container, itemIds: [...container.itemIds, item.id], version: container.version + 1 };
  }
  const validItem = { id: validId, definitionId: hemp.HEMP_DECORTICATION_DUST_ID, quantity: 1,
    location: { kind: 'container', containerId: sourceId }, condition: 100, biogenicFuelProfile: baseProfile,
    provenance: ['test:quarantine:accepted'], version: 0 };
  items[validId] = validItem;
  containers[sourceId] = { ...containers[sourceId], itemIds: [...containers[sourceId].itemIds, validId], version: containers[sourceId].version + 1 };
  world = { ...world, worldVersion: world.worldVersion + 1, items, containers };
  verify(core.validatePhysicalWorldInvariants(world).length === 0, `off-spec and valid lots are legitimate physical items: ${core.validatePhysicalWorldInvariants(world).join('; ')}`);

  const decisions = cases.map(entry => lime.classifyPhysicalLimeFuelForKiln(world.items[entry.id]));
  cases.forEach((entry, index) => {
    equal(decisions[index]?.reason, entry.reason, `${entry.id} is classified against the kiln fuel limits`);
    equal(decisions[index]?.recommendedAction, entry.action, `${entry.id} receives a deterministic handling recommendation`);
  });
  equal(lime.classifyPhysicalLimeFuelForKiln(validItem), null, 'a conforming measured fuel lot is not quarantined');
  equal(lime.classifyPhysicalLimeFuelForKiln({ biogenicFuelProfile: { ...baseProfile, fuelType: 'wood-chip' } })?.reason,
    'wrong-fuel-type', 'a foreign fuel profile is rejected without rewriting it');
  equal(lime.classifyPhysicalLimeFuelForKiln({ biogenicFuelProfile: { ...baseProfile, dryMatterGrams: 0 } })?.reason,
    'invalid-profile', 'an impossible measurement is classified as an invalid profile');

  // Keep the residents at their authored homes; A* must route them into the industrial yard.
  const plan = lime.buildPhysicalLimeFuelQuarantinePlan(world);
  equal(plan.length, cases.length, 'only off-spec lots from the decorticator/kiln fuel stores enter the quarantine plan');
  verify(!plan.some(request => request.itemId === validId), 'a conforming fuel item remains available to the kiln');
  verify(plan.every(request => request.destinationContainerId === quarantineId), 'every quarantine request targets the isolated bay');
  verify(plan.every(request => request.jobId.length < 96 && request.reservationId.length < 96), 'generated quarantine job/reservation IDs remain bounded and deterministic');

  const dispatched = scheduler.dispatchPhysicalHaulingRequests(world, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, plan, context);
  equal(dispatched.assigned.length, cases.length, `each off-spec lot receives a real physical A* courier: ${JSON.stringify(dispatched.failures)}`);
  world = lime.syncPhysicalLimeFuelQuarantineRecords(dispatched.state);
  equal(Object.keys(world.limeIndustry.fuelQuarantineRecords ?? {}).length, cases.length, 'dispatch creates one persistent quarantine record per real haul');
  verify(Object.values(world.limeIndustry.fuelQuarantineRecords).every(record => record.status === 'reserved'), 'new quarantine records begin reserved while the courier is approaching the source');

  let observedInTransit = false;
  for (let tick = 0; tick < 80; tick += 1) {
    world = core.advancePhysicalWorldTick(world, 1);
    world = hauling.advancePhysicalHaulingJobs(world, context).state;
    world = lime.syncPhysicalLimeFuelQuarantineRecords(world);
    observedInTransit ||= Object.values(world.limeIndustry.fuelQuarantineRecords).some(record => record.status === 'in-transit');
    const completed = Object.values(world.haulingJobs ?? {}).filter(job => job.destinationContainerId === quarantineId && job.phase === 'completed').length;
    if (completed === cases.length) break;
  }
  verify(observedInTransit, 'quality records expose the in-transit phase while a courier is carrying a rejected lot');
  equal(quarantineId, world.containers[quarantineId].id, 'the destination remains the same persistent quarantine container');
  const quarantineItems = world.containers[quarantineId].itemIds;
  equal(quarantineItems.length, cases.length, 'all rejected lots arrive physically in the quarantine bay');
  for (const entry of cases) {
    const item = world.items[entry.id];
    verify(item.location.kind === 'container' && item.location.containerId === quarantineId, `${entry.id} is physically quarantined`);
    verify(item.provenance.includes(`test:quarantine:${entry.id}`), `${entry.id} keeps its original provenance`);
    const record = Object.values(world.limeIndustry.fuelQuarantineRecords).find(candidate => candidate.itemId === entry.id);
    verify(!!record, `${entry.id} retains a persisted quality record after the same ItemEntity arrives`);
    equal(record.reason, entry.reason, `${entry.id} keeps its rejection reason in the saved audit record`);
    equal(record.recommendedAction, entry.action, `${entry.id} keeps its recommended disposition`);
    equal(record.status, 'quarantined', `${entry.id} advances to the quarantined state after delivery`);
    verify(record.version > 0, `${entry.id} increments its audit version as the physical haul changes state`);
  }
  equal(world.containers[sourceId].itemIds.includes(validId), true, 'the conforming fuel lot remains in its original decorticator stockpile');
  equal(quarantineItems.includes(validId), false, 'the accepted lot is never mixed into the quarantine bay');
  equal(world.events.filter(event => event.type === 'BiogenicFuelQuarantineRegistered').length, cases.length,
    'each haul writes one registration event');
  equal(world.events.filter(event => event.type === 'BiogenicFuelQuarantined').length, cases.length,
    'each completed delivery writes one quarantine event');

  const registeredBranch = lime.syncPhysicalLimeFuelQuarantineRecords(dispatched.state);
  const blockedJob = Object.values(registeredBranch.haulingJobs ?? {}).find(job => job.destinationContainerId === quarantineId);
  verify(!!blockedJob, 'a real assigned quarantine haul exists for the blocked-transition branch');
  const blockedReason = 'route unavailable '.repeat(50);
  const blockedBranch = { ...registeredBranch, haulingJobs: {
    ...registeredBranch.haulingJobs,
    [blockedJob.id]: { ...blockedJob, phase: 'blocked', blockedReason, updatedTick: dispatched.state.worldTick + 1 },
  } };
  const blockedSynced = lime.syncPhysicalLimeFuelQuarantineRecords(blockedBranch);
  const blockedRecord = blockedSynced.limeIndustry.fuelQuarantineRecords[blockedJob.id];
  equal(blockedRecord.status, 'blocked', 'a blocked assigned courier is persisted as blocked');
  equal(blockedRecord.blockedReason.length, 512, 'blocked reasons are bounded to 512 characters in persisted audit records');
  equal(blockedSynced.events.filter(event => event.type === 'BiogenicFuelQuarantineBlocked').length, 1,
    'a blocked transition writes one idempotent domain event');

  const stableWorld = lime.syncPhysicalLimeFuelQuarantineRecords(world);
  verify(stableWorld === world, 'replaying the quarantine synchronizer is referentially idempotent');
  equal(lime.buildPhysicalLimeFuelQuarantinePlan(world).length, 0, 'quarantined items are not scheduled for duplicate delivery');
  const roundTrip = JSON.parse(JSON.stringify(world));
  verify(factory.isValidPhysicalWorldState(roundTrip), 'the world factory accepts the additive quarantine state after JSON load');
  verify(core.validatePhysicalWorldInvariants(roundTrip).length === 0, `quarantine records, events and item locations survive JSON load: ${core.validatePhysicalWorldInvariants(roundTrip).join('; ')}`);
  equal(lime.syncPhysicalLimeFuelQuarantineRecords(roundTrip).events.length, roundTrip.events.length, 'replaying after load does not append duplicate quarantine events');

  // A full destination is a hard refusal: source item and reservation state are unchanged.
  let blockedWorld = factory.createBasseRivePhysicalWorld().state;
  blockedWorld = food.ensurePhysicalHouseholdFoodInfrastructure(blockedWorld, [{ id: 'lime-q-blocked-hauler', village: 'basse_rive', home: 'Maison du Moulin' }]);
  blockedWorld = goods.ensurePhysicalHouseholdGoodsInfrastructure(blockedWorld);
  blockedWorld = lime.ensurePhysicalLimeIndustryInfrastructure(blockedWorld);
  const blockedSource = blockedWorld.containers[sourceId];
  const blockedItem = { id: 'lime-q-full-bay-item', definitionId: hemp.HEMP_DECORTICATION_DUST_ID, quantity: 1,
    location: { kind: 'container', containerId: sourceId }, condition: 100, biogenicFuelProfile: { ...baseProfile, moisturePercent: 20 }, massKgPerUnit: baseProfile.dryMatterGrams / .8 / 1000,
    provenance: ['test:full-bay'], version: 0 };
  const filler20 = { id: 'lime-q-bay-filler-20', definitionId: 'ferraille', quantity: 20,
    location: { kind: 'container', containerId: quarantineId }, condition: 100, provenance: ['test:full-quarantine-bay'], version: 0 };
  const filler4 = { id: 'lime-q-bay-filler-4', definitionId: 'ferraille', quantity: 4,
    location: { kind: 'container', containerId: quarantineId }, condition: 100, provenance: ['test:full-quarantine-bay'], version: 0 };
  blockedWorld = { ...blockedWorld, items: { ...blockedWorld.items, [blockedItem.id]: blockedItem, [filler20.id]: filler20, [filler4.id]: filler4 }, containers: {
    ...blockedWorld.containers,
    [sourceId]: { ...blockedSource, itemIds: [...blockedSource.itemIds, blockedItem.id] },
    [quarantineId]: { ...blockedWorld.containers[quarantineId], itemIds: [filler20.id, filler4.id] },
  } };
  const blockedPlan = lime.buildPhysicalLimeFuelQuarantinePlan(blockedWorld);
  const blockedDispatch = scheduler.dispatchPhysicalHaulingRequests(blockedWorld, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID, blockedPlan, context);
  equal(blockedDispatch.assigned.length, 0, 'a full quarantine destination refuses new haul reservations');
  equal(blockedDispatch.state.items[blockedItem.id].location.containerId, sourceId, 'a failed quarantine reservation never removes or duplicates the source lot');
  equal(blockedDispatch.state.items[blockedItem.id].quantity, 1, 'a failed quarantine reservation never partially consumes the source quantity');
  equal(Object.keys(blockedDispatch.state.reservations ?? {}).length, Object.keys(blockedWorld.reservations ?? {}).length, 'a failed quarantine reservation leaves the reservation ledger unchanged');
  verify(core.validatePhysicalWorldInvariants(blockedDispatch.state).length === 0, `a full quarantine bay failure leaves the world valid: ${core.validatePhysicalWorldInvariants(blockedDispatch.state).join('; ')}`);

  console.log(`Physical lime fuel quarantine: ${assertions} assertions passed.`);
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
