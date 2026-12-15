#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
let ts;
try { ts = require('typescript'); }
catch { ts = require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); }
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    fileName: filename,
    reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const errors = (output.diagnostics || []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `${filename} must transpile without syntax errors`);
  module._compile(output.outputText, filename);
};
const ledgerApi = require(path.join(root, 'src/simulation/materialLedger.ts'));
const { getWorkshopPhysicalStock } = require(path.join(root, 'src/simulation/economy.ts'));
const { advanceVillageWorld, initialVillageWorld } = require(path.join(root, 'src/simulation/villages.ts'));
const {
  createMaterialLedger, reserveMaterial, releaseMaterialReservation, transferMaterial,
  getReservedMaterialAmount, cloneMaterialLedgerState, sealMaterialLedgerState, isMaterialLedgerState,
} = ledgerApi;
let assertions = 0;
function check(condition, message) { assert.ok(condition, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }
const initial = createMaterialLedger([
  { id: 'vm-warehouse', village: 'val_morne', kind: 'warehouse', capacity: 100, stock: { ble: 30, fibre: 8 } },
  { id: 'vm-workshop', village: 'val_morne', kind: 'workshop', capacity: 100, stock: {} },
  { id: 'vm-loading', village: 'val_morne', kind: 'loading_bay', capacity: 100, stock: {} },
]);

// Standalone public operations remain immutable and update the derived index.
const first = reserveMaterial(initial, {
  reservationId: 'cow-reserve-first', locationId: 'vm-warehouse', material: 'ble', amount: 5, purpose: 'Semences',
});
check(first.success, 'the first standalone reservation succeeds');
equal(initial.reservations['cow-reserve-first'], undefined, 'the source snapshot is not mutated');
equal(getReservedMaterialAmount(first.state, 'vm-warehouse', 'ble'), 5, 'active reservation totals are indexed');
const released = releaseMaterialReservation(first.state, 'cow-reserve-first');
check(released.success, 'a reservation can be released');
equal(getReservedMaterialAmount(released.state, 'vm-warehouse', 'ble'), 0, 'released reservations leave the active index');
equal(first.state.reservations['cow-reserve-first'].status, 'reserved', 'the previous snapshot retains its reservation status');

// The cached recipe stock is reused for the same immutable ledger snapshot and invalidated by a new one.
const stockView1 = getWorkshopPhysicalStock(first.state);
const stockView2 = getWorkshopPhysicalStock(first.state);
check(stockView1 === stockView2, 'the physical stock projection is cached per immutable ledger snapshot');
const second = reserveMaterial(first.state, {
  reservationId: 'cow-reserve-second', locationId: 'vm-warehouse', material: 'ble', amount: 7, purpose: 'Commande moulin',
});
check(second.success, 'a second snapshot reservation succeeds');
check(getWorkshopPhysicalStock(second.state) !== stockView1, 'a new ledger snapshot receives a refreshed stock projection');
equal(getWorkshopPhysicalStock(second.state).val_morne.ble.total, 18, 'the refreshed projection subtracts both active claims correctly');
const cachedProjection = getWorkshopPhysicalStock(second.state);
const cachedProjectionBeforeTick = JSON.stringify(cachedProjection);
advanceVillageWorld(initialVillageWorld(), 1, 21, cachedProjection);
equal(JSON.stringify(cachedProjection), cachedProjectionBeforeTick, 'village freight routing never mutates the immutable cached physical-stock projection');

// A tick-scoped draft batches multiple transactions without mutating its base snapshot.
const draft = cloneMaterialLedgerState(second.state);
const third = reserveMaterial(draft, {
  reservationId: 'cow-reserve-third', locationId: 'vm-warehouse', material: 'fibre', amount: 3, purpose: 'Tissage',
});
check(third.success, 'a reservation can be committed inside a private draft');
equal(third.state, draft, 'mutations inside the private draft reuse the same working snapshot');
equal(getReservedMaterialAmount(draft, 'vm-warehouse', 'fibre'), 3, 'the draft reservation index is updated incrementally');
equal(second.state.reservations['cow-reserve-third'], undefined, 'the private draft does not mutate its base snapshot');
const moved = transferMaterial(draft, {
  transactionId: 'cow-transfer-fibre-001', fromLocationId: 'vm-warehouse', toLocationId: 'vm-workshop',
  material: 'fibre', amount: 3, reservationId: 'cow-reserve-third',
});
check(moved.success, 'a reserved transfer succeeds inside the draft');
equal(moved.state.locations['vm-warehouse'].stock.fibre, 5, 'the draft source location is debited');
equal(moved.state.locations['vm-workshop'].stock.fibre, 3, 'the draft destination location is credited');
equal(getReservedMaterialAmount(moved.state, 'vm-warehouse', 'fibre'), 0, 'consumed reservations leave the active index');
equal(initial.locations['vm-warehouse'].stock.ble, 30, 'the oldest snapshot retains its original stock');
equal(second.state.locations['vm-warehouse'].stock.fibre, 8, 'the base snapshot retains its original physical lot');
const sealed = sealMaterialLedgerState(moved.state);
check(isMaterialLedgerState(sealed), 'the sealed draft is a normal serializable valid ledger');
const afterSeal = reserveMaterial(sealed, {
  reservationId: 'cow-reserve-after-seal', locationId: 'vm-warehouse', material: 'ble', amount: 1, purpose: 'Après commit',
});
check(afterSeal.success, 'a sealed ledger resumes immutable standalone operations');
equal(sealed.reservations['cow-reserve-after-seal'], undefined, 'post-commit writes cannot mutate the committed snapshot');
check(isMaterialLedgerState(afterSeal.state), 'the post-commit snapshot remains valid');

console.log(`Ledger copy-on-write: ${assertions} assertions passed; immutable snapshots, tick-scoped drafts, reservation cache and physical-stock projection verified.`);
