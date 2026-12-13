import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let ts;
try { ts = require('typescript'); }
catch { ts = require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); }
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    reportDiagnostics: true,
  });
  const errors = (output.diagnostics ?? []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `TypeScript syntax: ${filename}`);
  module._compile(output.outputText, filename);
};

const { advanceEconomyHour, initialEconomy } = require(path.join(root, 'src/simulation/economy.ts'));
const { availableMaterial, depositSettlementMaterial, reserveMaterial } = require(path.join(root, 'src/simulation/materialLedger.ts'));
let assertions = 0;
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }
function check(value, message) { assert.ok(value, message); assertions += 1; }
function deepEqual(actual, expected, message) { assert.deepEqual(actual, expected, message); assertions += 1; }
function startAtNine(economy) { economy.hour = 8; return advanceEconomyHour(economy); }
function moveAggregateFibreToWarehouse(economy, amount, transactionId) {
  const settlement = economy.community.settlements.basse_rive;
  check(Number.isSafeInteger(amount) && amount > 0 && settlement.stock.fibre >= amount, 'the fixture has enough aggregate fibre to move');
  const result = depositSettlementMaterial(economy.logistics, {
    transactionId,
    locationId: 'basse_rive-warehouse',
    material: 'fibre',
    amount,
  });
  check(result.success, `physical deposit succeeds: ${result.message}`);
  economy.logistics = result.state;
  settlement.stock.fibre -= amount;
}
function ownedFibre(economy) {
  const physical = Object.values(economy.logistics.locations)
    .filter(location => location.village === 'basse_rive')
    .reduce((sum, location) => sum + (location.stock.fibre ?? 0), 0);
  return economy.community.settlements.basse_rive.stock.fibre + physical;
}

// Recipe selection can consume a physical-only lot without crediting its units to the legacy aggregate.
{
  const initial = initialEconomy();
  initial.community.settlements.basse_rive.stock.fil = 0;
  const moved = initial.community.settlements.basse_rive.stock.fibre;
  moveAggregateFibreToWarehouse(initial, moved, 'verify-physical-only-fibre');
  const before = ownedFibre(initial);
  const started = startAtNine(initial);
  const yuna = started.community.residents.find(resident => resident.id === 'yuna');
  const task = yuna.workTask;
  check(Boolean(task), 'Yuna starts spinning from physical-only fibre');
  equal(task.recipeId, 'spinning', 'the selected work order is spinning');
  deepEqual(task.inputAllocations.fibre, {
    aggregate: 0,
    physical: [{ locationId: 'basse_rive-warehouse', amount: 2 }],
  }, 'the complete input allocation points to the warehouse');
  equal(availableMaterial(started.logistics, 'basse_rive-warehouse', 'fibre'), moved - 2,
    'only the two claimed units leave the warehouse availability');
  equal(started.logistics.locations['workshop-basse_rive-yuna'].stock.fibre, 2,
    'the claimed physical input is present in the resident workshop');
  equal(availableMaterial(started.logistics, 'workshop-basse_rive-yuna', 'fibre'), 0,
    'the workshop input is reserved while the task is active');
  equal(ownedFibre(started), before, 'aggregate plus all physical locations conserve fibre at task start');
  let completed = started;
  for (let tick = 0; tick < 10 && completed.community.residents.find(resident => resident.id === 'yuna').workTask; tick += 1) {
    completed = advanceEconomyHour(completed);
  }
  equal(completed.community.residents.find(resident => resident.id === 'yuna').workTask ?? null, null,
    'the physically sourced spinning order completes across scheduled work hours');
  check(completed.community.events.some(event => event.text.includes('Yuna termine filage des fibres : 4 fil livrés')),
    'the completed task records its four-unit production event');
  equal(completed.logistics.locations['basse_rive-warehouse'].stock.fil ?? 0, 4,
    'the completed spinning output remains in the physical warehouse');
  equal(completed.community.settlements.basse_rive.stock.fil ?? 0, 0,
    'the same spinning output is not duplicated in the legacy aggregate');
  equal(completed.logistics.transactionReceipts[`workshop-batch-${task.id}`] !== undefined, true,
    'the completed batch has one idempotent physical production receipt');
  equal(completed.logistics.locations['workshop-basse_rive-yuna'].stock.fibre ?? 0, 0,
    'the workshop no longer holds consumed input after batch completion');
  equal(completed.logistics.reservations[`reserve-${task.id}-fibre`].status, 'consumed',
    'the physical task reservation is consumed exactly when the batch completes');
}

// A recipe can combine aggregate and physical stock, while transferring exactly the physical share.
{
  const initial = initialEconomy();
  initial.community.settlements.basse_rive.stock.fibre = 2;
  moveAggregateFibreToWarehouse(initial, 1, 'verify-mixed-fibre');
  const before = ownedFibre(initial);
  const started = startAtNine(initial);
  const yuna = started.community.residents.find(resident => resident.id === 'yuna');
  deepEqual(yuna.workTask.inputAllocations.fibre, {
    aggregate: 1,
    physical: [{ locationId: 'basse_rive-warehouse', amount: 1 }],
  }, 'the recipe allocates one aggregate unit and one physical unit');
  equal(started.community.settlements.basse_rive.stock.fibre, 0, 'the aggregate share is debited once');
  equal(started.logistics.locations['basse_rive-warehouse'].stock.fibre, 0, 'the physical share leaves its source once');
  equal(started.logistics.locations['workshop-basse_rive-yuna'].stock.fibre, 2, 'both shares arrive in the workshop');
  equal(ownedFibre(started), before, 'mixed-source task start conserves owned fibre');
}

// A recipe can draw a single input from multiple physical locations in stable order.
{
  const initial = initialEconomy();
  initial.community.settlements.basse_rive.stock.fibre = 2;
  let deposit = depositSettlementMaterial(initial.logistics, {
    transactionId: 'verify-multi-warehouse-fibre', locationId: 'basse_rive-warehouse', material: 'fibre', amount: 1,
  });
  check(deposit.success, 'the warehouse deposit succeeds');
  deposit = depositSettlementMaterial(deposit.state, {
    transactionId: 'verify-multi-loading-fibre', locationId: 'basse_rive-loading-bay', material: 'fibre', amount: 1,
  });
  check(deposit.success, 'the loading-bay deposit succeeds');
  initial.logistics = deposit.state;
  initial.community.settlements.basse_rive.stock.fibre = 0;
  const started = startAtNine(initial);
  const yuna = started.community.residents.find(resident => resident.id === 'yuna');
  deepEqual(yuna.workTask.inputAllocations.fibre, {
    aggregate: 0,
    physical: [
      { locationId: 'basse_rive-loading-bay', amount: 1 },
      { locationId: 'basse_rive-warehouse', amount: 1 },
    ],
  }, 'the physical allocation is split deterministically across both locations');
  equal(started.logistics.locations['basse_rive-loading-bay'].stock.fibre, 0, 'the loading bay is debited once');
  equal(started.logistics.locations['basse_rive-warehouse'].stock.fibre, 0, 'the warehouse is debited once');
  equal(started.logistics.locations['workshop-basse_rive-yuna'].stock.fibre, 2, 'both physical shares arrive at the workshop');
  equal(Object.keys(started.logistics.transactionReceipts).filter(id => id.startsWith('source-transfer-')).length, 2,
    'each source transfer has its own idempotency receipt');
}

// Reserved lots are removed from the recipe-facing physical availability.
{
  const initial = initialEconomy();
  initial.community.settlements.basse_rive.stock.fibre = 2;
  moveAggregateFibreToWarehouse(initial, 1, 'verify-reserved-source-fibre');
  const reserved = reserveMaterial(initial.logistics, {
    reservationId: 'verify-competing-fibre-reservation',
    locationId: 'basse_rive-warehouse', material: 'fibre', amount: 1,
    purpose: 'Independent reservation for selection verification',
  });
  check(reserved.success, 'the competing physical reservation succeeds');
  initial.logistics = reserved.state;
  const next = startAtNine(initial);
  const yuna = next.community.residents.find(resident => resident.id === 'yuna');
  equal(yuna.workTask ?? null, null, 'Yuna cannot start with only one available fibre');
  check(yuna.activity.includes('fibre'), 'the blocked activity identifies the missing fibre');
  equal(availableMaterial(next.logistics, 'basse_rive-warehouse', 'fibre'), 0,
    'the previously reserved physical unit remains unavailable');
  equal(next.logistics.reservations['verify-competing-fibre-reservation'].status, 'reserved',
    'the other order keeps its reservation');
}

// The per-tick planning index is consumed after each resident claims a lot.
{
  const initial = initialEconomy();
  const moved = initial.community.settlements.basse_rive.stock.fibre;
  moveAggregateFibreToWarehouse(initial, moved, 'verify-concurrent-fibre');
  const protectedAmount = moved - 2;
  const protectedReservation = reserveMaterial(initial.logistics, {
    reservationId: 'verify-protected-fibre-reservation',
    locationId: 'basse_rive-warehouse', material: 'fibre', amount: protectedAmount,
    purpose: 'Leave exactly one spinning batch available',
  });
  check(protectedReservation.success, 'the fixture reserves all but one batch');
  initial.logistics = protectedReservation.state;
  initial.community.residents.find(resident => resident.id === 'abel').profession = 'fileuse';
  const started = startAtNine(initial);
  const spinning = started.community.residents.filter(resident => resident.village === 'basse_rive' && resident.workTask?.recipeId === 'spinning');
  equal(spinning.length, 1, 'only one of two fileuses claims the physical batch');
  equal(spinning[0].id, 'abel', 'the first eligible resident receives the available batch');
  equal(started.community.residents.find(resident => resident.id === 'yuna').workTask ?? null, null,
    'the second resident cannot overbook the same source units');
  equal(started.logistics.locations['workshop-basse_rive-abel'].stock.fibre, 2,
    'the selected workshop owns the claimed batch');
}

// A JSON snapshot round-trip replays the receipt, not the physical transfer or reservation creation.
{
  const initial = initialEconomy();
  const moved = initial.community.settlements.basse_rive.stock.fibre;
  moveAggregateFibreToWarehouse(initial, moved, 'verify-resume-fibre');
  const started = startAtNine(initial);
  const task = started.community.residents.find(resident => resident.id === 'yuna').workTask;
  check(Boolean(task?.inputAllocations), 'the active task persists its source allocation');
  const resumed = advanceEconomyHour(JSON.parse(JSON.stringify(started)));
  equal(resumed.community.residents.find(resident => resident.id === 'yuna').workTask.id, task.id,
    'the work order survives one resumed simulation tick');
  equal(resumed.logistics.locations['basse_rive-warehouse'].stock.fibre, moved - 2,
    'the source lot is not transferred a second time');
  equal(resumed.logistics.locations['workshop-basse_rive-yuna'].stock.fibre, 2,
    'the workshop still holds exactly one batch');
  equal(Object.values(resumed.logistics.reservations).filter(reservation => reservation.purpose.includes(task.id)).length, 2,
    'the source transfer receipt and workshop reservation remain unique');
  equal(Object.keys(resumed.logistics.transactionReceipts).filter(id => id.startsWith('source-transfer-')).length, 1,
    'only one source transfer receipt exists for the task');
}

console.log(`Workshop ledger selection check: ${assertions} assertions passed; aggregate/physical allocation, reservation filtering, same-tick concurrency, conservation and JSON snapshot replay verified.`);
