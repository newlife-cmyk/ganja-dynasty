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

const { advanceEconomyHour, initialEconomy, isEconomyState } = require(path.join(root, 'src/simulation/economy.ts'));
const { availableMaterial, depositSettlementMaterial, exportPhysicalMaterial, reserveMaterial } = require(path.join(root, 'src/simulation/materialLedger.ts'));
const { exportRegionalPhysicalSurplus } = require(path.join(root, 'src/simulation/regionalExports.ts'));
const { advanceVillageWorld, initialVillageWorld } = require(path.join(root, 'src/simulation/villages.ts'));
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }
function same(actual, expected, message) { assert.deepEqual(actual, expected, message); assertions += 1; }
function deposit(economy, locationId, amount, transactionId) {
  const result = depositSettlementMaterial(economy.logistics, { transactionId, locationId, material: 'toile', amount });
  check(result.success, `${transactionId} deposits physical cloth`);
  economy.logistics = result.state;
}
function disableWorkforce(economy) { for (const resident of economy.community.residents) resident.profession = 'habitant'; }

// No surplus above the four-unit operating buffer.
{
  const economy = initialEconomy();
  deposit(economy, 'basse_rive-warehouse', 4, 'verify-export-reserve');
  const before = JSON.stringify({ world: economy.community, ledger: economy.logistics });
  const result = exportRegionalPhysicalSurplus(economy.community, economy.logistics, [], 1, 18);
  equal(result.sold, false, 'four free units are kept as the reserve');
  equal(JSON.stringify({ world: result.world, ledger: result.ledger }), before, 'zero surplus has no side effects');
}

// Fully reserved physical stock cannot be exported.
{
  const economy = initialEconomy();
  deposit(economy, 'basse_rive-warehouse', 8, 'verify-export-held');
  const held = reserveMaterial(economy.logistics, { reservationId: 'verify-export-held-reserve', locationId: 'basse_rive-warehouse', material: 'toile', amount: 8, purpose: 'atelier aval' });
  check(held.success, 'the workshop reservation is established');
  const result = exportRegionalPhysicalSurplus(economy.community, held.state, [], 1, 18);
  equal(result.sold, false, 'fully reserved stock is not exported');
  equal(availableMaterial(result.ledger, 'basse_rive-warehouse', 'toile'), 0, 'all workshop-reserved stock remains unavailable');
  equal(result.ledger.reservations['verify-export-held-reserve'].status, 'reserved', 'the workshop reservation remains active');
}

// Partial export is allocated across loading bay and warehouse; existing workshop claims remain untouched.
{
  const economy = initialEconomy();
  deposit(economy, 'basse_rive-loading-bay', 1, 'verify-export-loading-bay');
  deposit(economy, 'basse_rive-warehouse', 7, 'verify-export-warehouse');
  const held = reserveMaterial(economy.logistics, { reservationId: 'verify-export-workshop-claim', locationId: 'basse_rive-warehouse', material: 'toile', amount: 1, purpose: 'commande réservée' });
  check(held.success, 'a one-unit workshop claim is reserved');
  const moneyBefore = economy.community.regionalTreasury + Object.values(economy.community.settlements).reduce((sum, item) => sum + item.treasury, 0) + economy.community.residents.reduce((sum, item) => sum + item.wallet, 0);
  const cashBefore = economy.community.regionalTreasury;
  const sellerBefore = economy.community.settlements.basse_rive.treasury;
  const result = exportRegionalPhysicalSurplus(economy.community, held.state, [], 1, 18);
  check(result.sold, 'the regional buyer purchases a physical surplus');
  equal(result.exports[0].amount, 3, 'only three surplus cloth units are sold');
  equal(result.exports[0].revenue, 33, 'the regional sale uses 90 percent of the 12-token listed price');
  same(result.exports[0].allocations, [
    { locationId: 'basse_rive-loading-bay', amount: 1 },
    { locationId: 'basse_rive-warehouse', amount: 2 },
  ], 'source allocation is deterministic and spans both deposits');
  equal(result.ledger.locations['basse_rive-loading-bay'].stock.toile, 0, 'loading-bay stock is debited');
  equal(result.ledger.locations['basse_rive-warehouse'].stock.toile, 5, 'warehouse stock is debited exactly by its allocation');
  equal(availableMaterial(result.ledger, 'basse_rive-warehouse', 'toile'), 4, 'one workshop reservation remains protected');
  equal(result.ledger.reservations['verify-export-workshop-claim'].status, 'reserved', 'workshop claim is not consumed by export');
  equal(result.world.regionalTreasury, cashBefore - 33, 'regional cash is debited');
  equal(result.world.settlements.basse_rive.treasury, sellerBefore + 33, 'seller treasury is credited');
  equal(result.world.totalExports, 3, 'export quantity metric increases once');
  equal(result.world.totalExportRevenue, 33, 'export revenue metric increases once');
  const moneyAfter = result.world.regionalTreasury + Object.values(result.world.settlements).reduce((sum, item) => sum + item.treasury, 0) + result.world.residents.reduce((sum, item) => sum + item.wallet, 0);
  equal(moneyAfter, moneyBefore, 'the regional purchase transfers rather than creates currency');
  check(isEconomyState({ ...economy, community: result.world, logistics: result.ledger, physicalExports: result.exports }), 'the new ledger receipt, export record and world remain schema-valid');
}

// The regional treasury cannot create money or accept an unpaid delivery.
{
  const economy = initialEconomy();
  deposit(economy, 'basse_rive-warehouse', 7, 'verify-export-cash-stock');
  economy.community.regionalTreasury = 10;
  const before = JSON.stringify({ world: economy.community, ledger: economy.logistics });
  const result = exportRegionalPhysicalSurplus(economy.community, economy.logistics, [], 1, 18);
  equal(result.sold, false, 'less than the unit price means no sale');
  equal(JSON.stringify({ world: result.world, ledger: result.ledger }), before, 'insufficient funds leave both sides unchanged');
}

// Invalid source types and insufficient available stock are rejected atomically.
{
  const economy = initialEconomy();
  deposit(economy, 'basse_rive-warehouse', 8, 'verify-export-invalid-source');
  const before = JSON.stringify(economy.logistics);
  const result = exportPhysicalMaterial(economy.logistics, {
    transactionId: 'verify-export-invalid-command', village: 'basse_rive', material: 'toile', amount: 3,
    allocations: [{ locationId: 'br-weaving', amount: 3 }],
  });
  equal(result.success, false, 'workshop locations cannot be export sources');
  equal(JSON.stringify(result.state), before, 'rejected command has no partial mutation');
  const malformed = exportPhysicalMaterial(economy.logistics, { transactionId: 'verify-export-null-allocation', village: 'basse_rive', material: 'toile', amount: 1, allocations: [null] });
  equal(malformed.success, false, 'malformed allocation payload is rejected without throwing');
  equal(JSON.stringify(malformed.state), before, 'malformed allocation rejection has no side effects');
}

// The durable receipt prevents replay and transaction-ID collision.
{
  const economy = initialEconomy();
  deposit(economy, 'basse_rive-warehouse', 8, 'verify-export-replay-stock');
  const command = { transactionId: 'verify-export-replay-sale', village: 'basse_rive', material: 'toile', amount: 2, allocations: [{ locationId: 'basse_rive-warehouse', amount: 2 }] };
  const first = exportPhysicalMaterial(economy.logistics, command);
  check(first.success, 'first physical export commits');
  const afterFirst = JSON.stringify(first.state);
  const replay = exportPhysicalMaterial(first.state, command);
  check(replay.success && replay.duplicate, 'identical sale receipt is replay-safe');
  equal(JSON.stringify(replay.state), afterFirst, 'replay cannot debit stock again');
  const collision = exportPhysicalMaterial(first.state, { ...command, amount: 1, allocations: [{ locationId: 'basse_rive-warehouse', amount: 1 }] });
  equal(collision.success, false, 'same ID with different amount is rejected');
  equal(JSON.stringify(collision.state), afterFirst, 'collision cannot change stock or receipt');
}

// Real hourly tick, JSON save/recovery, and no second payment after recovery.
{
  const economy = initialEconomy();
  disableWorkforce(economy);
  economy.hour = 17;
  deposit(economy, 'basse_rive-loading-bay', 1, 'verify-export-save-loading');
  deposit(economy, 'basse_rive-warehouse', 6, 'verify-export-save-warehouse');
  const exported = advanceEconomyHour(economy);
  equal(exported.hour, 18, 'the actual simulation clock enters market close');
  equal(exported.physicalExports?.length, 1, 'the completed physical sale is persisted in the economy');
  check(isEconomyState(exported), 'post-export economy passes the full save-state validator');
  const restored = JSON.parse(JSON.stringify(exported));
  check(isEconomyState(restored), 'JSON save/recovery preserves the ledger and export history');
  const record = restored.physicalExports[0];
  const sellerCash = restored.community.settlements.basse_rive.treasury;
  const warehouseStock = restored.logistics.locations['basse_rive-warehouse'].stock.toile;
  const repeat = exportRegionalPhysicalSurplus(restored.community, restored.logistics, restored.physicalExports, 1, 18);
  equal(repeat.sold, false, 'a restored same-day export is not sold a second time');
  equal(repeat.world.settlements.basse_rive.treasury, sellerCash, 'replay after save does not credit the seller twice');
  equal(repeat.ledger.locations['basse_rive-warehouse'].stock.toile, warehouseStock, 'replay after save does not debit stock twice');
  same(repeat.exports, [record], 'the durable sale record is preserved');
  const next = advanceEconomyHour(restored);
  equal(next.hour, 19, 'simulation resumes after the completed market hour');
  equal(next.physicalExports?.length, 1, 'history remains single after resumption');
  equal(next.community.settlements.basse_rive.treasury, sellerCash, 'the next tick cannot repeat settlement');
}

// Historical v12 state is accepted without the optional export-history field.
{
  const legacy = initialEconomy();
  delete legacy.physicalExports;
  check(isEconomyState(legacy), 'old v12 economy snapshots remain valid without physical export history');
  const resumed = advanceEconomyHour(legacy);
  same(resumed.physicalExports, [], 'history is initialized safely on first post-update tick');
}

// The migrated good is excluded from legacy aggregate sales to prevent parallel source paths.
{
  const world = initialVillageWorld();
  world.settlements.basse_rive.stock.toile = 12;
  for (const resident of world.residents) resident.profession = 'habitant';
  const after = advanceVillageWorld(world, 2, 18);
  equal(after.settlements.basse_rive.stock.toile, 12, 'aggregate cloth stock is not debited by the legacy exporter');
  check(!after.events.some(event => event.text.includes('exporte') && event.text.includes('toile')), 'legacy event log does not report an aggregate cloth sale');
}

console.log(`Regional physical export check: ${assertions} assertions passed; reserved cloth, multi-depot allocation, atomic payment, receipts, save/recovery and legacy isolation verified.`);
