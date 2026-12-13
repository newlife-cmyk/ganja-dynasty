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
  const errors = (output.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `${filename} must transpile without syntax errors`);
  module._compile(output.outputText, filename);
};
const { createMaterialLedger, reserveMaterial, releaseMaterialReservation } = require(path.join(root, 'src/simulation/materialLedger.ts'));
const { getWorkshopPhysicalStock } = require(path.join(root, 'src/simulation/economy.ts'));
const { initialVillageWorld } = require(path.join(root, 'src/simulation/villages.ts'));
const { syncWorkshopLedgerTransitions } = require(path.join(root, 'src/simulation/workshopLedgerBridge.ts'));

let ledger = createMaterialLedger([
  { id: 'vm-warehouse', village: 'val_morne', kind: 'warehouse', capacity: 100, stock: { ble: 20 } },
  { id: 'vm-loading', village: 'val_morne', kind: 'loading_bay', capacity: 100, stock: { ble: 4 } },
  { id: 'br-warehouse', village: 'basse_rive', kind: 'warehouse', capacity: 100, stock: { pain: 9 } },
  { id: 'vm-workshop', village: 'val_morne', kind: 'workshop', capacity: 100, stock: { ble: 50 } },
]);
const first = reserveMaterial(ledger, {
  reservationId: 'reserve-vm-grain', locationId: 'vm-warehouse', material: 'ble', amount: 5, purpose: 'Semences réservées',
});
assert.equal(first.success, true);
ledger = first.state;
const second = reserveMaterial(ledger, {
  reservationId: 'reserve-vm-loading', locationId: 'vm-loading', material: 'ble', amount: 2, purpose: 'Chargement réservé',
});
assert.equal(second.success, true);
ledger = second.state;
const third = reserveMaterial(ledger, {
  reservationId: 'reserve-br-bread', locationId: 'br-warehouse', material: 'pain', amount: 3, purpose: 'Réserve de distribution',
});
assert.equal(third.success, true);
ledger = third.state;
const released = releaseMaterialReservation(ledger, 'reserve-vm-loading');
assert.equal(released.success, true);
ledger = released.state;
// A consumed reservation remains in durable history but must not reduce free stock.
ledger.reservations['reserve-vm-consumed'] = {
  id: 'reserve-vm-consumed', locationId: 'vm-warehouse', material: 'ble', amount: 2,
  purpose: 'Déjà consommé', status: 'consumed',
};

const indexed = getWorkshopPhysicalStock(ledger);
assert.equal(indexed.val_morne.ble.total, 19, '20 grains moins 5 réservés; le dépôt de chargement libéré reste disponible.');
assert.deepEqual(indexed.val_morne.ble.sources, [
  { locationId: 'vm-loading', amount: 4 },
  { locationId: 'vm-warehouse', amount: 15 },
]);
assert.equal(indexed.basse_rive.pain.total, 6, 'Les réservations actives doivent rester soustraites.');
assert.equal(indexed.val_morne.ble.sources.some(source => source.locationId === 'vm-workshop'), false,
  'Les stocks des ateliers ne doivent pas apparaître comme stock de dépôt sélectionnable.');
assert.equal(indexed.hautes_tiges && Object.keys(indexed.hautes_tiges).length, 0);

const idleWorld = initialVillageWorld();
for (const resident of idleWorld.residents) resident.workTask = null;
const idleLedger = createMaterialLedger();
const idleSync = syncWorkshopLedgerTransitions(idleWorld, idleWorld, idleLedger);
assert.equal(idleSync.success, true);
assert.strictEqual(idleSync.world, idleWorld, 'Un tick sans mouvement de cargaison ne doit pas cloner le monde.');
assert.strictEqual(idleSync.ledger, idleLedger, 'Un tick sans mouvement de cargaison ne doit pas cloner le ledger.');
console.log('Workshop stock/sync optimization: 12 assertions, active reservations excluded, released/consumed reservations ignored, deterministic source order and no-op references preserved.');
