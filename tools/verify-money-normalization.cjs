#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
let ts;
try { ts = require('typescript'); }
catch { ts = require(process.env.TYPESCRIPT_PATH || '/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); }
require.extensions['.ts'] = (module, filename) => {
  const fs = require('node:fs');
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(output.outputText, filename);
};
const { initialVillageWorld, normalizeVillageWorld, isVillageWorld } = require(path.join(root, 'src/simulation/villages.ts'));
let assertions = 0;
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions++; }
function close(actual, expected, message) { assert.ok(Math.abs(actual - expected) < 0.00001, `${message}: ${actual} !== ${expected}`); assertions++; }
function money(world) {
  return world.regionalTreasury
    + Object.values(world.settlements).reduce((sum, settlement) => sum + settlement.treasury, 0)
    + world.residents.reduce((sum, resident) => sum + resident.wallet, 0);
}

const legacy = initialVillageWorld();
legacy.settlements.val_morne.treasury = 80.37;
legacy.settlements.basse_rive.treasury = 120.19;
legacy.regionalTreasury = 249999.91;
legacy.totalExportRevenue = 12.97;
legacy.totalWagesPaid = 3.45;
legacy.totalInterVillageTradeValue = 5.67;
legacy.totalCreditRepaid = 1.23;
legacy.tradeCredits = [{ id: 1, creditor: 'val_morne', debtor: 'basse_rive', amount: 0.37, createdDay: 12 }];
legacy.totalCreditIssued = 1.60;
const resident = legacy.residents.find(item => item.id === 'mara');
resident.wallet = 1.29;
resident.unpaidWages = 0.41;
const openingMoney = money(legacy);
const normalized = normalizeVillageWorld(JSON.parse(JSON.stringify(legacy)));
close(money(normalized), openingMoney, 'save normalization must preserve every cent of spendable money');
equal(normalized.settlements.val_morne.treasury, 80.37, 'village treasury preserves cents');
equal(normalized.settlements.basse_rive.treasury, 120.19, 'second village treasury preserves cents');
equal(normalized.regionalTreasury, 249999.91, 'regional reserve preserves cents');
equal(normalized.residents.find(item => item.id === 'mara').wallet, 1.29, 'resident wallet preserves cents');
equal(normalized.residents.find(item => item.id === 'mara').unpaidWages, 0.41, 'wage liability preserves cents');
equal(normalized.totalExportRevenue, 12.97, 'export revenue metric preserves cents');
equal(normalized.totalWagesPaid, 3.45, 'wage metric preserves cents');
equal(normalized.totalInterVillageTradeValue, 5.67, 'trade value metric preserves cents');
equal(normalized.totalCreditRepaid, 1.23, 'credit repayment metric preserves cents');
equal(normalized.totalCreditIssued, 1.60, 'issued credit reconciles to open invoice plus repayment');
checkWorld(normalized);

function checkWorld(world) { assert.ok(isVillageWorld(world), 'normalized village world passes schema validation'); assertions++; }

// Old v12 saves have no market telemetry; migration is additive and non-destructive.
const oldSave = JSON.parse(JSON.stringify(initialVillageWorld()));
for (const settlement of Object.values(oldSave.settlements)) {
  delete settlement.marketSales; delete settlement.marketRevenue; delete settlement.marketUnmetDemand;
  delete settlement.marketStockouts; delete settlement.marketUnaffordable;
}
for (const person of oldSave.residents) {
  delete person.marketPurchases; delete person.marketSpent; delete person.marketUnmetDemand;
  delete person.lastMarketAttemptDay; delete person.lastMarketPurchaseDay; delete person.lastMarketGood; delete person.lastMarketStatus;
}
const migrated = normalizeVillageWorld(oldSave);
equal(migrated.settlements.val_morne.marketSales, 0, 'legacy settlement receives zero sales counter');
equal(migrated.residents.find(item => item.id === 'mara').marketPurchases, 0, 'legacy resident receives zero purchase counter');
checkWorld(migrated);
console.log(`Money normalization: ${assertions} assertions passed; cents, treasury/wallet balances, liabilities, credit identity and additive v12 compatibility verified.`);
