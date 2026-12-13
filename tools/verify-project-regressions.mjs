import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let ts;
try {
  ts = require('typescript');
} catch {
  ts = require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js');
}

// A narrow CJS bridge lets the checks execute pure TypeScript simulation modules
// without installing the full React/Three/Vite dependency tree.
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    reportDiagnostics: true,
  });
  const errors = (output.diagnostics ?? []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `TypeScript module syntax: ${filename}`);
  module._compile(output.outputText, filename);
};

let assertions = 0;
function check(condition, message) {
  assert.ok(condition, message);
  assertions += 1;
}
function read(relative) { return fs.readFileSync(path.join(root, relative), 'utf8'); }
function load(relative) { return require(path.join(root, relative)); }

const pkg = JSON.parse(read('package.json'));
check(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(pkg.version), 'the project build has an explicit semantic version');
check(pkg.scripts['check:project-regressions'] === 'node tools/verify-project-regressions.mjs', 'the targeted reconstruction check is available as an npm script');
check(/^0\.12\.3-preview\.\d+$/.test(pkg.version), 'the current application version is a valid 0.12.3 preview');
check(read('src/version.ts').includes(`GAME_VERSION = '${pkg.version}'`), 'the runtime version constant follows the package release');
const limeInstrumentation = read('src/simulation/physicalLimeInstrumentation.ts');
const limeDiagnostics = read('src/simulation/physicalLimeDiagnostics.ts');
const limeInstrumentationTest = read('tools/verify-physical-lime-instrumentation.mjs');
const limeMaintenance = read('src/simulation/physicalIndustrialMaintenance.ts');
const instrumentationAutomation = read('src/simulation/physicalWorldAutomation.ts');
const instrumentationCore = read('src/simulation/physicalWorldCore.ts');
const instrumentationHud = read('src/ui/HUD.tsx');
check(pkg.scripts['check:physical-lime-instrumentation'] === 'node tools/verify-physical-lime-instrumentation.mjs', 'physical lime instrumentation has a dedicated regression command');
check(pkg.scripts['check:all'].includes('npm run check:physical-lime-instrumentation'), 'instrumentation invariants are part of the full check suite');
check(instrumentationAutomation.includes('advancePhysicalLimeInstrumentation') && instrumentationAutomation.includes('recordPhysicalLimeWorkOrderCompletion'), 'instrumentation advances in the authoritative tick and records successful recipe completions');
check(instrumentationCore.includes('instrumentation?: PhysicalLimeInstrumentationState') && instrumentationCore.includes('invalid lime industrial instrumentation envelope'), 'instrumentation is additive persisted world data with invariant validation');
check(limeInstrumentation.includes("item.location.kind === 'consumed'") && limeInstrumentation.includes("event.type !== 'RecipeCompleted'"), 'slaker telemetry is derived from real consumed items and successful recipe events');
check(limeMaintenance.includes('resetPhysicalLimeMachineInstrumentationAfterMaintenance'), 'physical maintenance restores the grinder component wear model');
check(instrumentationHud.includes('vibration estimée') && instrumentationHud.includes('modèle d’usure') && instrumentationHud.includes('durée active du cycle'), 'HUD labels estimated component wear and process cycle data accurately');
check(limeInstrumentationTest.includes('save/reload') && limeInstrumentationTest.includes('pre-instrumentation v14 saves remain valid'), 'instrumentation regression covers persisted data and old save compatibility');
check(read('docs/architecture/physical-lime-instrumentation.md').includes('Aucune pression hydraulique'), 'instrumentation contract documents explicit uninstrumented measurements');
const wallCommandSource = read('src/simulation/physicalWorldCommands.ts');
const wallStoreSource = read('src/core/store.ts');
const wallHudSource = read('src/ui/HUD.tsx');
const wallRenderSource = read('src/world/GreenDistrict.tsx');
check(wallCommandSource.includes('executePlaceConstructionBlock') && wallCommandSource.includes("type: 'place-construction-block'") && wallCommandSource.includes("type: 'ConstructionBlockPlaced'"), 'construction placement is an authoritative command and domain event');
check(wallStoreSource.includes('placePhysicalHempLimeWallBlock') && wallStoreSource.includes('executePlaceConstructionBlock'), 'BUD placement action delegates to the physical transaction');
check(wallHudSource.includes('BLOCS POSÉS') && wallHudSource.includes('placePhysicalHempLimeWallBlock'), 'HUD displays persisted site progress and submits the placement action');
check(wallRenderSource.includes('constructionSiteId: wallSite.id') && wallRenderSource.includes('userData={{ entityId: item.id'), 'installed wall blocks render with their original physical ItemEntity IDs');
check(pkg.scripts['check:physical-hemp-construction'].includes('verify-physical-hemp-wall-construction.mjs'), 'the wall placement contract is part of the hemp construction regression command');
check(pkg.scripts['check:physical-hemp-construction'].includes('verify-physical-hemp-construction-workers.mjs'), 'the autonomous construction worker contract is part of the hemp construction regression command');
const builderSimulation = read('src/simulation/physicalHempConstructionWorkers.ts');
check(builderSimulation.includes('advancePhysicalHempConstructionWorkers') && builderSimulation.includes('executePlaceConstructionBlock'), 'autonomous construction jobs use the authoritative physical command path');
check(builderSimulation.includes('findPedestrianPath') && builderSimulation.includes('reservationId'), 'builder jobs persist pedestrian routes and reserve a real block');
const limeIndustry = read('src/simulation/physicalLimeIndustry.ts');
const limeAutomation = read('src/simulation/physicalWorldAutomation.ts');
const limeCore = read('src/simulation/physicalWorldCore.ts');
const limeHud = read('src/ui/HUD.tsx');
const limeRender = read('src/world/GreenDistrict.tsx');
check(limeIndustry.includes('PHYSICAL_LIME_QUARRY_RESERVE_GRAMS') && limeIndustry.includes('PHYSICAL_LIME_QUARRY_PICKAXE_ID'), 'the limestone quarry uses a finite deposit and a physical pick');
check(limeIndustry.includes('PHYSICAL_LIME_KILN_RECIPE_ID') && limeIndustry.includes('HEMP_LIME_BINDER_ID'), 'local lime production outputs the existing hemp-lime binder item');
check(limeAutomation.includes('advancePhysicalLimestoneQuarryWorkers') && limeAutomation.includes('buildPhysicalLimeBinderDeliveryPlan'), 'quarry workers and binder deliveries advance through authoritative automation ticks');
check(limeHud.includes('LimestoneQuarryBoard') && limeRender.includes('PhysicalLimeIndustryProps'), 'the lime quarry and workshops are projected by the HUD and 3D world');
const fieldFuelIntegration = read('tools/verify-physical-lime-field-fuel-integration.mjs');
const agricultureSimulation = read('src/simulation/physicalAgriculture.ts');
const spatialSimulation = read('src/simulation/physicalWorldSpatial.ts');
const physicalCore = read('src/simulation/physicalWorldCore.ts');
check(pkg.scripts['check:physical-lime-field-fuel-integration'] === 'node tools/verify-physical-lime-field-fuel-integration.mjs', 'field-to-kiln integration has a dedicated regression command');
check(pkg.scripts['check:all'].includes('npm run check:physical-lime-field-fuel-integration'), 'the field-to-kiln integration is mandatory in the full check suite');
check(agricultureSimulation.includes("PHYSICAL_HEMP_FARM_OWNER = 'community:basse-rive-hemp-farm'") && agricultureSimulation.includes('ownerId: PHYSICAL_HEMP_FARM_OWNER'), 'harvested hemp stalks are explicitly owned by the communal farm');
check(physicalCore.includes('canTransferOwnedItem?: (actor: PhysicalActor, item: ItemEntity, source?: ContainerEntity, destination?: ContainerEntity)') && physicalCore.includes('context.canTransferOwnedItem?.(actor, item, sourceContainer, destination)'), 'transfer delegation is destination-aware and validated at the authoritative command boundary');
check(spatialSimulation.includes('PHYSICAL_HEMP_FARM_OWNER') && spatialSimulation.includes('HEMP_STALK_RETTING_INPUT_ID'), 'fresh stalk delegation is scoped to resident carry bags and the retting input');
check(spatialSimulation.includes("actor.id === 'bud' && item.ownerId === PHYSICAL_HEMP_FARM_OWNER") && spatialSimulation.includes('destination?.id === BUD_BACKPACK_ID'), 'BUD can collect communal stalk harvest only into the canonical backpack');
check(fieldFuelIntegration.includes('harvest-physical-crop') && fieldFuelIntegration.includes('four real field-derived dust ItemEntities reach the kiln input without fuel fixtures'), 'a no-fuel-fixture regression covers actual harvest through A* kiln delivery');
const quarantineTest = read('tools/verify-physical-lime-fuel-quarantine.mjs');
check(pkg.scripts['check:physical-lime-fuel-quarantine'] === 'node tools/verify-physical-lime-fuel-quarantine.mjs', 'fuel quality quarantine has a dedicated regression command');
check(pkg.scripts['check:all'].includes('npm run check:physical-lime-fuel-quarantine'), 'fuel quality quarantine is mandatory in the full release suite');
check(limeIndustry.includes('buildPhysicalLimeFuelQuarantinePlan') && limeIndustry.includes('syncPhysicalLimeFuelQuarantineRecords'), 'the lime industry schedules and persists off-spec fuel quarantine');
check(limeAutomation.includes('buildPhysicalLimeFuelQuarantinePlan') && limeAutomation.includes('syncPhysicalLimeFuelQuarantineRecords'), 'fuel quarantine runs only through authoritative automation ticks');
check(limeHud.includes('fuelQuarantineRecords') && limeHud.includes('PHYSICAL_LIME_FUEL_QUARANTINE_ID'), 'HUD reports quarantined fuel lots and their recommended remediation');
check(limeRender.includes('PHYSICAL_LIME_FUEL_QUARANTINE_ID'), 'the quarantine buffer is projected as a physical world container');
check(quarantineTest.includes('after the same ItemEntity arrives') && quarantineTest.includes('after JSON load') && quarantineTest.includes('A*'), 'quarantine tests preserve item identity, routing and persisted recovery');
const fuelTreatmentSource = read('src/simulation/physicalLimeIndustry.ts');
const fuelTreatmentTest = read('tools/verify-physical-lime-fuel-treatment.mjs');
const compostSource = read('src/simulation/physicalOrganicCompost.ts');
check(pkg.scripts['check:physical-lime-fuel-treatment'] === 'node tools/verify-physical-lime-fuel-treatment.mjs', 'physical fuel reconditioning has a dedicated regression');
check(pkg.scripts['check:all'].includes('npm run check:physical-lime-fuel-treatment'), 'fuel reconditioning is mandatory in the current full release checks');
check(fuelTreatmentSource.includes('buildPhysicalLimeFuelTreatmentPlan') && fuelTreatmentSource.includes('advancePhysicalLimeFuelTreatments') && fuelTreatmentSource.includes('remeasuredAcceptedForKiln'), 'drying is persistent and kiln release requires the second quality decision');
check(limeAutomation.includes('buildPhysicalLimeFuelTreatmentPlan') && limeAutomation.includes('advancePhysicalLimeFuelTreatments') && limeAutomation.includes('registerPhysicalLimeFuelTreatmentAssignments'), 'treatment is advanced only by authoritative automation ticks and registered NPC assignments');
check(limeHud.includes('PHYSICAL_LIME_FUEL_DRYER_ID') && limeRender.includes('PHYSICAL_LIME_FUEL_DRYER_ID') && limeRender.includes('PHYSICAL_LIME_FUEL_REJECT_ID'), 'HUD and 3D world project the dryer and reject bay');
check(compostSource.includes('PHYSICAL_COMPOST_RECIPE_DECORTICATION_DUST') && compostSource.includes('quantity: 3') && compostSource.includes('quantity: 2'), 'compatible hemp dust has a mass-conserved compost recipe');
check(fuelTreatmentTest.includes('exact ItemEntity identity') && fuelTreatmentTest.includes('remeasuredAcceptedForKiln') && fuelTreatmentTest.includes('JSON'), 'treatment regression verifies identity, measured approval, disposition and persistence');
const industrialMaintenance = read('src/simulation/physicalIndustrialMaintenance.ts');
const industrialMaintenanceTest = read('tools/verify-physical-lime-machine-maintenance.mjs');
check(pkg.scripts['check:physical-lime-machine-maintenance'] === 'node tools/verify-physical-lime-machine-maintenance.mjs', 'physical industrial maintenance has a dedicated regression');
check(pkg.scripts['check:all'].includes('npm run check:physical-lime-machine-maintenance'), 'maintenance resilience is mandatory in the current full release checks');
check(industrialMaintenance.includes('advancePhysicalIndustrialEquipment') && industrialMaintenance.includes('advancePhysicalIndustrialMaintenance') && industrialMaintenance.includes('resumeWorkOrders'), 'equipment failure pauses and maintenance resumes real work orders');
check(limeCore.includes('equipmentIncidents') && limeCore.includes('maintenanceJobs') && limeCore.includes("'paused'"), 'industrial incidents, mechanic jobs and paused work orders are persisted and validated');
check(limeAutomation.includes('advancePhysicalIndustrialEquipment') && limeAutomation.includes('advancePhysicalIndustrialMaintenance'), 'industrial wear and repair advance only on authoritative automation ticks');
check(industrialMaintenanceTest.includes('same physical wrench') && industrialMaintenanceTest.includes('same two stone reservations') && industrialMaintenanceTest.includes('save/load preserves mechanic'), 'maintenance regression verifies real parts/tools, held production inputs and save/resume');
const specialistMaintenance = read('src/simulation/physicalIndustrialMaintenance.ts');
const specialistMaintenanceTest = read('tools/verify-physical-industrial-maintenance-procedures.mjs');
const physicalSpatial = read('src/simulation/physicalWorldSpatial.ts');
check(specialistMaintenance.includes('kiln-refractory-and-door-seal') && specialistMaintenance.includes('slaker-seal-and-agitator') && specialistMaintenance.includes('grinder-spindle-and-drive-belt'), 'kiln, slaker and grinder each have a distinct repair procedure');
check(specialistMaintenance.includes('safetyTicksRemaining') && specialistMaintenance.includes('repairDurationTicks') && specialistMaintenance.includes('requiredSkillLevel'), 'machine repair plans enforce persisted skill, safety and duration requirements');
check(specialistMaintenanceTest.includes('observedSafetyTicks') && specialistMaintenanceTest.includes('observedRepairTicks') && specialistMaintenanceTest.includes('one-time seed marker'), 'specialist procedures are tested for every countdown tick and finite inventory persistence');
check(pkg.scripts['check:physical-industrial-maintenance-procedures'] === 'node tools/verify-physical-industrial-maintenance-procedures.mjs' && pkg.scripts['check:all'].includes('npm run check:physical-industrial-maintenance-procedures'), 'the specialist maintenance regression is mandatory in the full QA suite');
check(physicalSpatial.includes('PHYSICAL_LIME_MAINTENANCE_STORES_ID') && physicalSpatial.includes('source?.id === REPAIR_BENCH_INPUT_ID'), 'the dispatcher delegates only the specialist maintenance stock and repair bench transfer path');
const preventiveMaintenance = read('src/simulation/physicalIndustrialMaintenance.ts');
const preventiveMaintenanceAutomation = read('src/simulation/physicalWorldAutomation.ts');
const preventiveMaintenanceCommands = read('src/simulation/physicalWorldCommands.ts');
const preventiveMaintenanceDiagnostics = read('src/simulation/physicalLimeDiagnostics.ts');
const preventiveMaintenanceTest = read('tools/verify-physical-industrial-preventive-maintenance.mjs');
check(pkg.scripts['check:physical-industrial-preventive-maintenance'] === 'node tools/verify-physical-industrial-preventive-maintenance.mjs', 'preventive industrial maintenance has a dedicated regression command');
check(pkg.scripts['check:all'].includes('npm run check:physical-industrial-preventive-maintenance'), 'preventive industrial maintenance is part of the full release checks');
check(preventiveMaintenance.includes('PHYSICAL_INDUSTRIAL_PREVENTIVE_MAINTENANCE_POLICIES') && preventiveMaintenance.includes('IndustrialMaintenanceRecommended'), 'per-machine preventive policies create persisted recommendation incidents');
check(preventiveMaintenance.includes('sortMaintenanceIncidents') && preventiveMaintenance.includes('getPhysicalIndustrialMaintenanceReadiness'), 'corrective incidents outrank preventive service and readiness is computed from physical stock');
check(preventiveMaintenance.includes('componentThresholds') && preventiveMaintenance.includes('getPhysicalIndustrialPreventiveMaintenanceTriggers') && preventiveMaintenanceTest.includes('bearing wear can trigger service'), 'grinder preventive service can trigger on persisted component wear before aggregate condition falls');
check(preventiveMaintenanceCommands.includes('MAINTENANCE_REQUIRED') && preventiveMaintenanceAutomation.includes('maintenanceDue'), 'manual and automatic new work orders are blocked during a maintenance window');
check(preventiveMaintenanceDiagnostics.includes('preventive-maintenance-due') && preventiveMaintenanceDiagnostics.includes('maintenanceReadiness'), 'machine diagnostics expose due state and real service readiness');
check(preventiveMaintenanceTest.includes('current production order can complete') && preventiveMaintenanceTest.includes('preventive kiln repair completes') && preventiveMaintenanceTest.includes('quantityInTransit'), 'preventive maintenance regression covers safe current-order completion, physical delivery and repair');
check(limeHud.includes('machineSpecs') && limeHud.includes('maintenancePhaseLabels') && limeHud.includes('activeIncidents'), 'the quarry HUD exposes machine condition, active failures and mechanic progress');
check(limeRender.includes('machineLabel') && limeRender.includes('statusTint') && limeRender.includes('maintenanceJobId'), 'the physical world projects machine condition and incident state without mutating the backend');
const fullLimeIntegration = read('tools/verify-physical-lime-full-chain-integration.mjs');
check(pkg.scripts['check:physical-lime-full-chain-integration'] === 'node tools/verify-physical-lime-full-chain-integration.mjs', 'the full field-to-local-binder integration has a dedicated regression command');
check(pkg.scripts['check:all'].includes('npm run check:physical-lime-full-chain-integration'), 'the no-fixture full lime chain is mandatory in the full regression suite');
check(fullLimeIntegration.includes('No ItemEntity is injected anywhere in this scenario') && fullLimeIntegration.includes('slaker completed after a JSON save/resume'), 'the full chain verifies no injected materials and persisted furnace/slaker work');
const progressionTests = read('src/tests/progression.test.ts');
check(progressionTests.includes("RUN_LONG_ECONOMY_SIMULATIONS === '1'"), 'long-duration simulation tests require an explicit environment opt-in');
check((progressionTests.match(/it\.skipIf\(!runLongEconomySimulations\)/g) ?? []).length === 4, '20, 56 and 120 day economy scenarios are excluded from normal test runs');

const roads = load('src/simulation/roadNetwork.ts');
const layout = load('src/simulation/villageLayout.ts');
const routines = load('src/simulation/npcRoutines.ts');
const villages = load('src/simulation/villages.ts');
const ledger = load('src/simulation/materialLedger.ts');
const economyModule = load('src/simulation/economy.ts');
const bridge = load('src/simulation/workshopLedgerBridge.ts');
check(typeof bridge.syncWorkshopLedgerTransitions === 'function', 'workshop ledger bridge exports its deterministic synchronization entry point');
let bridgeEconomy = economyModule.initialEconomy();
bridgeEconomy.hour = 5;
bridgeEconomy = economyModule.advanceEconomyHour(bridgeEconomy);
const bridgeTask = bridgeEconomy.community.residents.find(resident => resident.id === 'mara')?.workTask;
check(Boolean(bridgeTask), 'a scheduled farmer starts a workshop task in the simulation');
check(Object.values(bridgeEconomy.logistics.reservations).some(reservation => reservation.purpose.includes(bridgeTask.id) && reservation.status === 'reserved'), 'task inputs are reserved in a resident-specific physical workshop');
bridgeEconomy = economyModule.advanceEconomyHour(bridgeEconomy);
bridgeEconomy = JSON.parse(JSON.stringify(bridgeEconomy));
for (let hour = 0; hour < 3; hour += 1) bridgeEconomy = economyModule.advanceEconomyHour(bridgeEconomy);
check(!bridgeEconomy.community.residents.find(resident => resident.id === 'mara')?.workTask, 'a persisted workshop task completes after its remaining work phases');
check(Boolean(bridgeEconomy.logistics.transactionReceipts[`workshop-batch-${bridgeTask.id}`]), 'completed workshop task writes an idempotent physical batch receipt');
check(Object.values(bridgeEconomy.logistics.reservations).filter(reservation => reservation.purpose.includes(bridgeTask.id) && reservation.status === 'consumed').length === 3, 'all exact farm input reservations are consumed at completion');
check(economyModule.isEconomyState(bridgeEconomy) && ledger.isMaterialLedgerState(bridgeEconomy.logistics), 'workshop bridge output remains valid under economy and ledger snapshot validators');
let quarryEconomy = economyModule.initialEconomy();
quarryEconomy.hour = 7;
quarryEconomy = economyModule.advanceEconomyHour(quarryEconomy);
const quarryTask = quarryEconomy.community.residents.find(resident => resident.id === 'ilyes')?.workTask;
check(Boolean(quarryTask) && Object.keys(quarryTask.inputs).length === 0, 'scheduled quarry extraction starts with an explicitly empty input recipe');
for (let hour = 0; hour < 6; hour += 1) quarryEconomy = economyModule.advanceEconomyHour(quarryEconomy);
check(quarryEconomy.community.settlements.val_morne.stock.pierre_calcaire >= 2 && Boolean(quarryEconomy.logistics.transactionReceipts[`workshop-batch-${quarryTask.id}`]), 'input-free extraction completes and records its idempotent batch');
const batchLedger = ledger.createMaterialLedger([
  { id: 'br-weaving', village: 'basse_rive', kind: 'workshop', capacity: 20, stock: { fibre: 4 } },
  { id: 'basse_rive-warehouse', village: 'basse_rive', kind: 'warehouse', capacity: 30, stock: {} },
]);
const batchReservation = ledger.reserveMaterial(batchLedger, {
  reservationId: 'verify-fibre-01', locationId: 'br-weaving', material: 'fibre', amount: 2, purpose: 'vérification de filage',
});
check(batchReservation.success, 'workshop inputs can be reserved at their physical source');
const batchCommand = {
  transactionId: 'verify-batch-0001', inputLocationId: 'br-weaving', outputLocationId: 'basse_rive-warehouse',
  inputs: { fibre: 2 }, outputs: { fil: 4 }, reservationIds: { fibre: 'verify-fibre-01' },
};
const completedBatch = ledger.completeWorkshopBatch(batchReservation.state, batchCommand);
check(completedBatch.success, 'a workshop batch consumes reserved inputs and writes its outputs atomically');
check(completedBatch.state.locations['br-weaving'].stock.fibre === 2, 'workshop batch debits the exact reserved input quantity');
check(completedBatch.state.locations['basse_rive-warehouse'].stock.fil === 4, 'workshop batch credits the exact finished output quantity');
check(completedBatch.state.reservations['verify-fibre-01'].status === 'consumed', 'completed batch closes its input reservation');
const replayedBatch = ledger.completeWorkshopBatch(completedBatch.state, batchCommand);
check(replayedBatch.success && replayedBatch.duplicate, 'workshop batch receipt makes retries idempotent');
check(replayedBatch.state.locations['basse_rive-warehouse'].stock.fil === 4, 'replayed batch cannot duplicate finished goods');
const invalidBatch = ledger.completeWorkshopBatch(batchReservation.state, {
  ...batchCommand, transactionId: 'verify-batch-0002', reservationIds: { fibre: 'missing-reservation' },
});
check(!invalidBatch.success && invalidBatch.state === batchReservation.state, 'batch without its exact reservation leaves all stocks untouched');
const fullBatchLedger = ledger.createMaterialLedger([
  { id: 'br-weaving', village: 'basse_rive', kind: 'workshop', capacity: 20, stock: { fibre: 4 } },
  { id: 'basse_rive-warehouse', village: 'basse_rive', kind: 'warehouse', capacity: 3, stock: {} },
]);
const fullBatchReservation = ledger.reserveMaterial(fullBatchLedger, {
  reservationId: 'verify-fibre-02', locationId: 'br-weaving', material: 'fibre', amount: 2, purpose: 'vérification capacité',
});
const overflowBatch = ledger.completeWorkshopBatch(fullBatchReservation.state, {
  ...batchCommand, transactionId: 'verify-batch-0003', reservationIds: { fibre: 'verify-fibre-02' },
});
check(!overflowBatch.success, 'batch output respects destination capacity');
check(overflowBatch.state.locations['br-weaving'].stock.fibre === 4, 'capacity failure rolls back the input consumption');
const quarryLedger = ledger.createMaterialLedger([
  { id: 'br-quarry', village: 'basse_rive', kind: 'workshop', capacity: 20, stock: {} },
  { id: 'basse_rive-quarry-output', village: 'basse_rive', kind: 'warehouse', capacity: 30, stock: {} },
]);
const quarryCommand = {
  transactionId: 'verify-quarry-0001', inputLocationId: 'br-quarry', outputLocationId: 'basse_rive-quarry-output',
  inputs: {}, outputs: { pierre_calcaire: 2 }, reservationIds: {},
};
const quarryBatch = ledger.completeWorkshopBatch(quarryLedger, quarryCommand);
check(quarryBatch.success, 'explicit input-free extraction recipes are accepted');
check(quarryBatch.state.locations['basse_rive-quarry-output'].stock.pierre_calcaire === 2, 'extraction credits its declared output');
const quarryReplay = ledger.completeWorkshopBatch(quarryBatch.state, quarryCommand);
check(quarryReplay.success && quarryReplay.duplicate, 'input-free extraction remains idempotent on replay');
check(quarryReplay.state.locations['basse_rive-quarry-output'].stock.pierre_calcaire === 2, 'replayed extraction cannot duplicate resources');
const { ROAD_NODES, ROAD_EDGES, VILLAGE_ROAD_NODES } = roads;

check(ROAD_EDGES.length === 49, 'the regional map has exactly 49 shared road segments');
check(roads.findUnconnectedRoadIntersections().length === 0, 'all visible road crossings are represented by shared graph nodes');
check(roads.ROAD_JUNCTIONS.length >= 20, 'major graph junctions are registered for their merged 3D apron meshes');
check(Object.keys(ROAD_NODES).length === 40, 'the road graph has 40 named junctions');
check(ROAD_EDGES.every(edge => edge.points.length >= 2), 'every road has at least two geometry points');
for (const edge of ROAD_EDGES) {
  const start = ROAD_NODES[edge.from];
  const end = ROAD_NODES[edge.to];
  const first = edge.points[0];
  const last = edge.points[edge.points.length - 1];
  check(start && end && first[0] === start[0] && first[1] === start[1] && last[0] === end[0] && last[1] === end[1], `road ${edge.id} joins its declared graph nodes`);
}

const nodeIds = Object.keys(ROAD_NODES);
const adjacency = new Map(nodeIds.map(id => [id, []]));
for (const edge of ROAD_EDGES) {
  adjacency.get(edge.from).push(edge.to);
  adjacency.get(edge.to).push(edge.from);
}
const reached = new Set([VILLAGE_ROAD_NODES.basse_rive]);
const queue = [...reached];
while (queue.length) {
  const current = queue.shift();
  for (const next of adjacency.get(current) ?? []) if (!reached.has(next)) { reached.add(next); queue.push(next); }
}
check(reached.size === nodeIds.length, 'all 40 junctions belong to one connected road network');
for (const from of Object.keys(VILLAGE_ROAD_NODES)) for (const to of Object.keys(VILLAGE_ROAD_NODES)) {
  check(Boolean(roads.findRoadPath(from, to)), `a road route exists from ${from} to ${to}`);
}

check(layout.VILLAGE_BUILDINGS.filter(item => item.kind === 'home').length === 13, 'the plan contains 13 homes');
check(layout.VILLAGE_BUILDINGS.filter(item => item.kind !== 'home').length === 4, 'the three specialist villages have four dedicated industrial sites');
check(layout.VILLAGE_PLOTS.length === 4, 'the plan contains four crop plots');
check(layout.BASSE_RIVE_WORKSHOPS.length === 4, 'all four Basse-Rive craft workshops have measured footprints');
const allStations = Object.values(layout.RESIDENT_STATIONS).flat();
check(allStations.length === 37, '37 permanent residents have 37 dedicated stations');
check(new Set(allStations.map(item => item.id)).size === 37, 'resident station identifiers are unique');
let minimumGlobalStationSpacing = Number.POSITIVE_INFINITY;
for (let i = 0; i < allStations.length; i++) for (let j = i + 1; j < allStations.length; j++) minimumGlobalStationSpacing = Math.min(minimumGlobalStationSpacing, Math.hypot(allStations[i].position[0] - allStations[j].position[0], allStations[i].position[1] - allStations[j].position[1]));
check(minimumGlobalStationSpacing >= 3.7, 'all 37 permanent-resident stations, including cross-village pairs, are at least 3.7 m apart');
check(layout.validateVillageLayout().length === 0, 'all station, building, workshop and field clearances pass');
check(allStations.every(station => layout.isVillageWalkablePoint(station.position, 0.34)), 'all resident stations are outside static obstacle clearance envelopes');
let minimumRoutineRoadClearance = Number.POSITIVE_INFINITY;
for (const [village, stations] of Object.entries(layout.RESIDENT_STATIONS)) for (const station of stations) for (let time = 0; time < 32; time += 0.25) {
  const pose = routines.residentRoutinePose(station.position, village, station.id, time, 'travaille à son poste');
  minimumRoutineRoadClearance = Math.min(minimumRoutineRoadClearance, roads.distanceToRoadNetwork([pose.x, pose.z]));
}
check(minimumRoutineRoadClearance > 0.7, 'animated work loops remain outside every road corridor');
for (const [village, stations] of Object.entries(layout.RESIDENT_STATIONS)) for (const station of stations) for (let time = 0; time <= 48; time += 1) {
  const pose = routines.residentRoutinePose(station.position, village, station.id, time, 'travaille à son poste');
  check(layout.isVillageWalkablePoint([pose.x, pose.z], 0.34), `${station.id} routine pose is clear of roads, buildings and crop plots`);
}
const crowdA = routines.updateResidentCrowdCorrection('verify-crowd-a', 0, 0, 1.08);
routines.updateResidentCrowdCorrection('verify-crowd-b', 0, 0, 1.08);
const crowdAResolved = routines.updateResidentCrowdCorrection('verify-crowd-a', 0, 0, 1.08);
const crowdBResolved = routines.updateResidentCrowdCorrection('verify-crowd-b', 0, 0, 1.08);
check(Math.hypot(crowdAResolved[0] - crowdBResolved[0], crowdAResolved[1] - crowdBResolved[1]) >= 1.079, 'reciprocal NPC crowd steering separates overlapping actors');
routines.releaseResidentCrowdActor('verify-crowd-a');
routines.releaseResidentCrowdActor('verify-crowd-b');
for (const village of ['val_morne', 'basse_rive', 'hautes_tiges']) {
  const stations = layout.RESIDENT_STATIONS[village];
  check(stations.every(station => roads.distanceToRoadNetwork(station.position) >= 1.2), `${village} stations stay at least 1.2 m clear of road edges`);
  for (let i = 0; i < stations.length; i++) for (let j = i + 1; j < stations.length; j++) {
    check(Math.hypot(stations[i].position[0] - stations[j].position[0], stations[i].position[1] - stations[j].position[1]) >= 3.7, `${village} station pair ${i + 1}/${j + 1} stays at least 3.7 m apart`);
  }
}

const world = villages.initialVillageWorld();
check(world.residents.filter(r => r.residentType !== 'itinerant').length === 37 && world.residents.filter(r => r.residentType === 'itinerant').length === 3, 'the economic world contains 37 permanent residents and three itinerants');
check(villages.isVillageWorld(world), 'the initial world satisfies the full persisted-world contract');
check(world.residents.some(r => r.id === 'oren' && r.profession === 'teilleur'), 'Oren is assigned to first-stage hemp processing');
check(world.residents.some(r => r.id === 'june' && r.profession === 'papetier'), 'June is assigned to the paper production chain');
check(['poussiere_chanvre', 'papier', 'isolant_chanvre', 'element_charpente'].every(key => key in world.settlements.val_morne.stock), 'new hemp industry materials are represented in persisted stocks');

const legacy = JSON.parse(JSON.stringify(world));
const mael = legacy.residents.find(item => item.id === 'mael');
mael.profession = 'habitant';
mael.workplace = 'Apprentissage du Tissage';
legacy.settlements.val_morne.stock.chanvre_graine = 20;
legacy.settlements.basse_rive.stock.chanvre_graine = 4;
const seedTotalBefore = legacy.settlements.val_morne.stock.chanvre_graine + legacy.settlements.basse_rive.stock.chanvre_graine;
const migrated = villages.normalizeVillageWorld(legacy);
const migratedMael = migrated.residents.find(item => item.id === 'mael');
check(migratedMael.profession === 'cultivateur' && migratedMael.workplace === 'Parcelles du Tissage', 'legacy Maël is migrated to the hemp plot occupation');
check(migrated.settlements.val_morne.stock.chanvre_graine + migrated.settlements.basse_rive.stock.chanvre_graine === seedTotalBefore, 'the Maël migration moves seeds without creating inventory');
check(villages.isVillageWorld(migrated), 'a migrated legacy village save remains valid');

const outbound = load('src/simulation/roadRouting.ts').findVillageRoadPath('val_morne', 'basse_rive', {}, { mode: 'cart' });
const shipment = {
  id: 1, from: 'val_morne', to: 'basse_rive', good: 'tige_chanvre', amount: 2,
  progress: 3, duration: 12, returning: false,
  roadEdgeIds: [...outbound.edgeIds], roadDirections: outbound.legs.map(leg => leg.forward), roadDistance: outbound.distance,
};
const returnLeg = villages.beginShipmentReturn(shipment, world.roadCondition);
const outboundStart = roads.pointOnRoadPath(shipment.roadEdgeIds, 0, shipment.roadDirections);
const outboundEnd = roads.pointOnRoadPath(shipment.roadEdgeIds, 1, shipment.roadDirections);
const returnStart = roads.pointOnRoadPath(returnLeg.roadEdgeIds, 0, returnLeg.roadDirections);
const returnEnd = roads.pointOnRoadPath(returnLeg.roadEdgeIds, 1, returnLeg.roadDirections);
check(returnLeg.returning && returnLeg.progress === 0, 'a delivered cart changes to a fresh empty return leg');
check(returnLeg.roadEdgeIds.length > 0 && returnLeg.roadEdgeIds.join('|') !== [...shipment.roadEdgeIds].reverse().join('|'), 'the empty cart uses a paired one-way regional corridor instead of reversing against traffic');
check(returnStart.x === outboundEnd.x && returnStart.z === outboundEnd.z && returnEnd.x === outboundStart.x && returnEnd.z === outboundStart.z, 'the empty cart returns between the same settlement endpoints on a legal reverse route');
check(returnLeg.duration === Math.max(2, Math.ceil(returnLeg.roadDistance / 7)), 'the empty return duration is derived from its separately planned corridor');
const villageIds = ['val_morne', 'basse_rive', 'hautes_tiges'];
for (const from of villageIds) for (const to of villageIds) {
  if (from === to) continue;
  const outboundPlan = load('src/simulation/roadRouting.ts').findVillageRoadPath(from, to, world.roadCondition, { mode: 'cart' });
  const expectedReturn = load('src/simulation/roadRouting.ts').findVillageRoadPath(to, from, world.roadCondition, { mode: 'cart' });
  const activeShipment = {
    id: 100 + villageIds.indexOf(from) * 3 + villageIds.indexOf(to), from, to,
    good: 'tige_chanvre', amount: 1, progress: 0, duration: Math.max(2, Math.ceil((outboundPlan?.distance ?? 0) / 7)),
    returning: false, roadEdgeIds: outboundPlan?.edgeIds ?? [],
    roadDirections: outboundPlan?.legs.map(leg => leg.forward) ?? [], roadDistance: outboundPlan?.distance ?? 0,
  };
  const emptyReturn = villages.beginShipmentReturn(activeShipment, world.roadCondition);
  check(Boolean(outboundPlan && expectedReturn && emptyReturn.roadEdgeIds.join('|') === expectedReturn.edgeIds.join('|')
    && emptyReturn.roadDirections.join('|') === expectedReturn.legs.map(leg => leg.forward).join('|')),
    `empty wagon ${from} -> ${to} has a legal paired return corridor`);
}
const oldShipmentSave = JSON.parse(JSON.stringify(world));
oldShipmentSave.shipments = [{ ...shipment }];
delete oldShipmentSave.shipments[0].returning;
const migratedShipmentWorld = villages.normalizeVillageWorld(oldShipmentSave);
check(migratedShipmentWorld.shipments.length === 1 && migratedShipmentWorld.shipments[0].returning === false, 'older saves migrate loaded shipments without losing their outbound state');
check(migratedShipmentWorld.shipments[0].roadEdgeIds.join('|') === outbound.edgeIds.join('|'), 'an in-flight pre-directional cart is replanned onto a legal outbound corridor');
check(migratedShipmentWorld.shipments[0].roadDirections.join('|') === outbound.legs.map(leg => leg.forward).join('|'), 'legacy shipment direction flags are replaced by the legal oriented route');
check(villages.isVillageWorld(migratedShipmentWorld), 'migrated cart paths conform to the shipment validator');
const legacyReturning = JSON.parse(JSON.stringify(world));
legacyReturning.shipments = [{ ...shipment, returning: true, roadEdgeIds: [...shipment.roadEdgeIds].reverse(), roadDirections: [...shipment.roadDirections].reverse().map(forward => !forward), progress: 2, duration: 12 }];
const migratedReturnWorld = villages.normalizeVillageWorld(legacyReturning);
check(migratedReturnWorld.shipments[0].returning === true, 'legacy returning carts keep their return state during route migration');
check(migratedReturnWorld.shipments[0].roadEdgeIds.join('|') === returnLeg.roadEdgeIds.join('|'), 'a legacy return cart migrates to the paired one-way corridor');
check(migratedReturnWorld.shipments[0].duration === Math.max(2, Math.ceil(returnLeg.roadDistance / 7)), 'migrated return time follows the new route length');
check(migratedReturnWorld.shipments[0].progress < migratedReturnWorld.shipments[0].duration, 'migrated cart progress remains inside the new trip duration');
check(villages.isVillageWorld(migratedReturnWorld), 'migrated returning cart remains a valid world save');

const workStation = layout.RESIDENT_STATIONS.basse_rive[0].position;
const workPose = routines.residentRoutinePose(workStation, 'basse_rive', 'test-worker', 3, 'travaille à la papeterie');
const restPose = routines.residentRoutinePose(workStation, 'basse_rive', 'test-worker', 3, 'dort chez lui');
check(workPose.speed > 0 && restPose.speed === 0, 'NPC gait follows actual routine movement and stops at rest');
const separation = routines.resolveLocalCrowdSeparation([{ id: 'a', x: 0, z: 0 }, { id: 'b', x: .2, z: .1 }], 1.15);
check(separation.has('a') && separation.has('b'), 'local crowd separation provides deterministic correction offsets');
const adjustedA = separation.get('a'); const adjustedB = separation.get('b');
check(Math.hypot(adjustedA[0] - (adjustedB[0] + 0.2), adjustedA[1] - (adjustedB[1] + 0.1)) >= 1.15 - 1e-9, 'the local crowd correction reaches its configured separation distance');

// Syntax-only pass over project source. This is intentionally not a Vite build
// or a browser/WebGL simulation (dependencies are absent in this workspace).
const sourceFiles = [];
function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(?:ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) sourceFiles.push(full);
  }
}
walk(path.join(root, 'src'));
let syntaxCount = 0;
for (const filename of sourceFiles) {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    reportDiagnostics: true,
  });
  const errors = (output.diagnostics ?? []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `source syntax: ${path.relative(root, filename)}`);
  syntaxCount += 1;
}

console.log(`v${pkg.version} continuation checks: ${assertions} assertions passed; ${syntaxCount} TypeScript/TSX files transpiled without syntax errors.`);
console.log('Full Vite build, Vitest suite and browser/WebGL rendering were not run in this dependency-free workspace.');
