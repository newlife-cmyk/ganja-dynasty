import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-maintenance-procedures-'));
try {
  const listed = spawnSync('bash', ['-lc', "printf '%s\\n' src/simulation/*.ts"], { cwd: project, encoding: 'utf8' });
  if (listed.status !== 0) throw new Error(`simulation module enumeration failed: ${listed.stderr}`);
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node',
    '--skipLibCheck', '--outDir', buildDir, ...listed.stdout.trim().split('\n').filter(Boolean)], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`industrial maintenance compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const sim = join(buildDir, 'simulation/');
  const factory = require(join(sim, 'physicalWorldFactory.js'));
  const core = require(join(sim, 'physicalWorldCore.js'));
  const lime = require(join(sim, 'physicalLimeIndustry.js'));
  const maintenance = require(join(sim, 'physicalIndustrialMaintenance.js'));
  const hauling = require(join(sim, 'physicalWorldHauling.js'));
  const scheduler = require(join(sim, 'physicalHaulingScheduler.js'));
  const spatial = require(join(sim, 'physicalWorldSpatial.js'));

  let assertions = 0;
  const verify = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };
  const validWorld = (state, message) => {
    const errors = core.validatePhysicalWorldInvariants(state);
    assert.equal(errors.length, 0, `${message}: ${errors.join('; ')}`);
    assertions += 1;
    verify(factory.isValidPhysicalWorldState(JSON.parse(JSON.stringify(state))), `${message}: factory accepts JSON save/load`);
  };
  const context = spatial.createBasseRivePhysicalCommandContext();
  const cases = [
    { key: 'kiln', stationId: lime.PHYSICAL_LIME_KILN_ID, procedure: 'kiln-refractory-and-door-seal',
      skill: 'refractory', skillLevel: 2, duration: 5, safety: 3, wear: 4,
      partKeys: ['kilnRefractoryBrick', 'kilnDoorGasket'], definitions: ['brique_refractaire_four', 'joint_porte_four_chaux'] },
    { key: 'slaker', stationId: lime.PHYSICAL_LIME_SLACKER_ID, procedure: 'slaker-seal-and-agitator',
      skill: 'hydraulic', skillLevel: 2, duration: 4, safety: 2, wear: 4,
      partKeys: ['slakerSeal', 'slakerPaddle'], definitions: ['joint_etancheite_slaker', 'pale_agitateur_slaker'] },
    { key: 'grinder', stationId: lime.PHYSICAL_LIME_GRINDER_ID, procedure: 'grinder-spindle-and-drive-belt',
      skill: 'precision', skillLevel: 2, duration: 4, safety: 1, wear: 4,
      partKeys: ['grinderSpindle', 'grinderBelt'], definitions: ['axe_broyeur_chaux', 'courroie_broyeur_chaux'] },
  ];

  const first = factory.createBasseRivePhysicalWorld().state;
  verify(first.limeIndustry.maintenancePartsSeeded === true, 'the additive inventory migration records its one-time seed marker');
  const storesId = lime.PHYSICAL_LIME_MAINTENANCE_STORES_ID;
  const rackId = factory.REPAIR_BENCH_TOOLS_ID;
  equal(first.containers[storesId].itemIds.length, 6, 'the maintenance store begins with six finite specialist spares');
  for (const entry of Object.values(lime.PHYSICAL_LIME_MAINTENANCE_PARTS)) {
    const item = first.items[entry.itemId];
    verify(!!item && item.definitionId === entry.definitionId, `${entry.key} exists as a real ItemEntity with its own definition`);
    equal(item.location.containerId, storesId, `${entry.key} is held in the physical maintenance store`);
  }
  for (const entry of Object.values(lime.PHYSICAL_LIME_MAINTENANCE_TOOLS)) {
    const item = first.items[entry.itemId];
    verify(!!item && item.location.kind === 'container' && item.location.containerId === rackId,
      `${entry.key} is a reusable physical tool/safety item in the repair rack`);
  }
  verify(first.actors['resident:mireille-mendiante'].skills.refractory >= 2
    && first.actors['resident:mireille-mendiante'].skills.hydraulic >= 2
    && first.actors['resident:mireille-mendiante'].skills.precision >= 2,
  'Mireille has explicit refractory, hydraulic and precision maintenance proficiencies');
  validWorld(first, 'authored specialist parts and tool stock are invariant-safe');

  for (const scenario of cases) {
    let world = factory.createBasseRivePhysicalWorld().state;
    const incidentId = `preview42:${scenario.key}:incident`;
    const workstation = world.workstations[scenario.stationId];
    const incident = { id: incidentId, workstationId: scenario.stationId, reason: 'manual-diagnostic',
      occurredTick: world.worldTick, status: 'active', version: 0 };
    world = { ...world, worldVersion: world.worldVersion + 1,
      workstations: { ...world.workstations, [scenario.stationId]: { ...workstation, condition: 10,
        operationalStatus: 'failed', version: workstation.version + 1 } },
      limeIndustry: { ...world.limeIndustry,
        equipmentIncidents: { ...world.limeIndustry.equipmentIncidents, [incidentId]: incident } } };
    validWorld(world, `${scenario.key} is prepared as a failed machine with a persistent incident`);

    let dispatchedPartIds = new Set();
    let supplyAssignments = 0;
    let savedDuringSafety = false;
    let savedDuringRepair = false;
    const observedSafetyTicks = new Set();
    const observedRepairTicks = new Set();
    let completed = false;
    for (let tick = 0; tick < 240; tick += 1) {
      world = core.advancePhysicalWorldTick(world, 1);
      world = hauling.advancePhysicalHaulingJobs(world, context).state;
      world = maintenance.advancePhysicalIndustrialMaintenance(world, context);
      const requests = maintenance.buildIndustrialMaintenanceSupplyPlan(world);
      if (requests.length) {
        for (const request of requests) dispatchedPartIds.add(request.itemId);
        const dispatch = scheduler.dispatchPhysicalHaulingRequests(world, factory.BASSE_RIVE_LOGISTICS_DISPATCHER_ID,
          requests, context, 1);
        if (dispatch.assigned.length) supplyAssignments += dispatch.assigned.length;
        world = dispatch.state;
      }
      world = maintenance.startPhysicalIndustrialMaintenance(world);
      world = maintenance.advancePhysicalIndustrialMaintenance(world, context);

      const job = Object.values(world.limeIndustry.maintenanceJobs ?? {}).find(candidate => candidate.workstationId === scenario.stationId);
      if (job?.phase === 'repairing') observedSafetyTicks.add(job.safetyTicksRemaining ?? 0);
      if (job && ['repairing', 'returning-tools', 'completed'].includes(job.phase)) observedRepairTicks.add(job.repairTicksRemaining);
      if (job?.phase === 'repairing' && !savedDuringSafety && (job.safetyTicksRemaining ?? 0) > 0) {
        equal(job.procedureId, scenario.procedure, `${scenario.key} stores its dedicated procedure ID in the live job`);
        equal(job.requiredSkill, scenario.skill, `${scenario.key} persists the actual required skill`);
        equal(job.requiredSkillLevel, scenario.skillLevel, `${scenario.key} persists the required proficiency level`);
        equal(job.repairDurationTicks, scenario.duration, `${scenario.key} persists the correct machine-specific repair duration`);
        equal(job.repairTicksRemaining, scenario.duration, `${scenario.key} begins with the full repair countdown`);
        equal(job.safetyTicksRemaining, scenario.safety, `${scenario.key} enters its configured lockout/PPE delay`);
        verify(!!job.safetyEquipmentItemId && !!world.reservations[job.safetyReservationId],
          `${scenario.key} carries and reserves the real lockout/PPE kit`);
        verify(job.sparePartItemIds.length === 2 && job.sparePartReservationIds.length === 2,
          `${scenario.key} reserves each required specialist part independently`);
        const save = JSON.parse(JSON.stringify(world));
        validWorld(save, `${scenario.key} safety phase survives JSON save/load`);
        world = save;
        verify(maintenance.advancePhysicalIndustrialMaintenance(world, context) === world,
          `${scenario.key} safety countdown is idempotent within one logical tick`);
        savedDuringSafety = true;
      }
      if (job?.phase === 'repairing' && (job.safetyTicksRemaining ?? 0) === 0 && !savedDuringRepair) {
        verify(job.kitAcquired === true, `${scenario.key} acquires the entire physical repair kit before work`);
        for (const partId of job.sparePartItemIds) {
          verify(world.items[partId].location.kind === 'container'
            && world.items[partId].location.containerId === job.workerContainerId,
          `${scenario.key} transports the same specialist spare ItemEntity in the mechanic basket`);
        }
        const save = JSON.parse(JSON.stringify(world));
        validWorld(save, `${scenario.key} repair phase survives JSON save/load`);
        world = save;
        verify(maintenance.advancePhysicalIndustrialMaintenance(world, context) === world,
          `${scenario.key} repair progress cannot be replayed twice in one tick`);
        savedDuringRepair = true;
      }
      const finished = Object.values(world.limeIndustry.maintenanceJobs ?? {})
        .find(candidate => candidate.workstationId === scenario.stationId && candidate.phase === 'completed');
      if (finished) { completed = true; break; }
    }

    const job = Object.values(world.limeIndustry.maintenanceJobs ?? {}).find(candidate => candidate.workstationId === scenario.stationId);
    verify(supplyAssignments >= 2, `${scenario.key} spares were delivered by the real hauling dispatcher (${supplyAssignments} assignments)`);
    for (const key of scenario.partKeys) verify(dispatchedPartIds.has(lime.PHYSICAL_LIME_MAINTENANCE_PARTS[key].itemId),
      `${scenario.key} explicitly requested ${key} from the finite store`);
    verify(savedDuringSafety, `${scenario.key} persisted during its safety lockout`);
    verify(savedDuringRepair, `${scenario.key} persisted during the actual repair work`);
    for (let count = scenario.safety; count >= 0; count -= 1) verify(observedSafetyTicks.has(count),
      `${scenario.key} advances each lockout tick deterministically (${count} remaining)`);
    for (let count = scenario.duration; count >= 0; count -= 1) verify(observedRepairTicks.has(count),
      `${scenario.key} advances each repair tick deterministically (${count} remaining)`);
    verify(completed, `${scenario.key} completes a real delivery, reservation, lockout, repair and return cycle`);
    equal(job.procedureId, scenario.procedure, `${scenario.key} completes under the correct procedure`);
    equal(job.sparePartItemIds.length, 2, `${scenario.key} consumes both distinct specialist parts`);
    equal(job.safetyTicksRemaining, 0, `${scenario.key} completes its full safety delay`);
    const partIds = job.sparePartItemIds;
    for (let index = 0; index < partIds.length; index += 1) {
      const part = world.items[partIds[index]];
      equal(part.definitionId, scenario.definitions[index], `${scenario.key} consumes the right part in slot ${index + 1}`);
      equal(part.location.kind, 'consumed', `${scenario.key} permanently consumes each physical part`);
      equal(part.location.reason, `industrial-maintenance:${scenario.stationId}`, `${scenario.key} records the machine-specific part consumption`);
      verify(!world.reservations[job.sparePartReservationIds[index]], `${scenario.key} clears part reservation ${index + 1}`);
    }
    const tool = world.items[job.toolItemId];
    equal(tool.location.containerId, rackId, `${scenario.key} returns its exact specialist tool to the rack`);
    equal(tool.condition, 100 - scenario.wear, `${scenario.key} applies the configured tool wear`);
    const safety = world.items[job.safetyEquipmentItemId];
    equal(safety.location.containerId, rackId, `${scenario.key} returns the reusable lockout/PPE kit`);
    verify(!world.reservations[job.toolReservationId] && !world.reservations[job.safetyReservationId],
      `${scenario.key} releases tool and safety reservations after return`);
    equal(world.workstations[scenario.stationId].operationalStatus, 'ready', `${scenario.key} returns the machine to ready only after tool return`);
    verify(world.workstations[scenario.stationId].condition >= 85, `${scenario.key} restores machine condition to the repair target`);
    equal(world.limeIndustry.equipmentIncidents[incidentId].status, 'resolved', `${scenario.key} resolves its incident after the full procedure`);
    verify(!world.containers[storesId].itemIds.some(id => partIds.includes(id)), `${scenario.key} does not magically restock consumed parts`);
    validWorld(world, `${scenario.key} completed maintenance graph is invariant-safe`);
  }

  // A technician without the matching proficiency must not reserve or move a repair kit.
  let underqualified = factory.createBasseRivePhysicalWorld().state;
  const grinder = underqualified.workstations[lime.PHYSICAL_LIME_GRINDER_ID];
  underqualified = { ...underqualified, worldVersion: underqualified.worldVersion + 1,
    actors: { ...underqualified.actors, 'resident:mireille-mendiante': { ...underqualified.actors['resident:mireille-mendiante'],
      skills: { ...underqualified.actors['resident:mireille-mendiante'].skills, precision: 0 } } },
    workstations: { ...underqualified.workstations, [grinder.id]: { ...grinder, condition: 10, operationalStatus: 'failed' } },
    limeIndustry: { ...underqualified.limeIndustry, equipmentIncidents: { ...underqualified.limeIndustry.equipmentIncidents,
      'preview42:underqualified:incident': { id: 'preview42:underqualified:incident', workstationId: grinder.id,
        reason: 'manual-diagnostic', occurredTick: 0, status: 'active', version: 0 } } } };
  const blockedStart = maintenance.startPhysicalIndustrialMaintenance(underqualified);
  verify(blockedStart === underqualified, 'a worker below the grinder precision level cannot start maintenance');
  equal(Object.keys(blockedStart.limeIndustry.maintenanceJobs ?? {}).length, 0,
    'underqualified maintenance creates no job and reserves no physical stock');

  // The one-time stock migration must not refill any part after it has been consumed/lost.
  let depleted = factory.createBasseRivePhysicalWorld().state;
  const lostEntry = lime.PHYSICAL_LIME_MAINTENANCE_PARTS.kilnRefractoryBrick;
  const stores = depleted.containers[storesId];
  const { [lostEntry.itemId]: _lostItem, ...remainingItems } = depleted.items;
  depleted = { ...depleted, worldVersion: depleted.worldVersion + 1, items: remainingItems,
    containers: { ...depleted.containers, [storesId]: { ...stores,
      itemIds: stores.itemIds.filter(id => id !== lostEntry.itemId), version: stores.version + 1 } } };
  const afterReload = lime.ensurePhysicalLimeIndustryInfrastructure(depleted);
  verify(!afterReload.items[lostEntry.itemId], 'reloading infrastructure does not respawn a lost starter spare');
  equal(afterReload.containers[storesId].itemIds.filter(id => id === lostEntry.itemId).length, 0,
    'the finite maintenance store remains depleted after the one-time seed marker is set');
  validWorld(afterReload, 'depleted maintenance inventory is a valid persistent state');

  console.log(`Physical industrial maintenance procedures: ${assertions} assertions passed (kiln, slaker, grinder, skills, safety lockout, finite stock).`);
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
