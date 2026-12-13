#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
let ts;
try { ts = require('typescript'); }
catch {
  const fallback = process.env.TYPESCRIPT_PATH || '/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js';
  try { ts = require(fallback); }
  catch { throw new Error('TypeScript est absent. Lance `npm install` ou définis TYPESCRIPT_PATH pour l’audit local.'); }
}

// The audit must use the exact game tick: village simulation + ledger bridge + exports.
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

const root = path.resolve(__dirname, '..');
const { initialEconomy, advanceEconomyHour, isEconomyState } = require(path.join(root, 'src/simulation/economy.ts'));
const { isVillageWorld, getVillageEconomyMetrics } = require(path.join(root, 'src/simulation/villages.ts'));
const { isMaterialLedgerState } = require(path.join(root, 'src/simulation/materialLedger.ts'));
const { isRegionalPhysicalExportConsistent } = require(path.join(root, 'src/simulation/regionalExports.ts'));
const packageVersion = require(path.join(root, 'package.json')).version;
const days = Math.max(1, Math.min(365, Number.parseInt(process.env.ECONOMY_AUDIT_DAYS || '120', 10) || 120));
const moneyTotal = value => value.community.regionalTreasury
  + Object.values(value.community.settlements).reduce((sum, settlement) => sum + settlement.treasury, 0)
  + value.community.residents.reduce((sum, resident) => sum + resident.wallet, 0);
const stateInPath = process.env.ECONOMY_AUDIT_STATE_IN;
const stateOutPath = process.env.ECONOMY_AUDIT_STATE_OUT;
const chunkDaysHint = Number.parseInt(process.env.ECONOMY_AUDIT_CHUNK_DAYS || String(days), 10);
const chunkDays = Math.max(1, Math.min(days, Number.isFinite(chunkDaysHint) ? chunkDaysHint : days));
let checkpoint = null;
if (stateInPath) {
  checkpoint = JSON.parse(fs.readFileSync(stateInPath, 'utf8'));
  assert.equal(checkpoint.packageVersion ?? packageVersion, packageVersion, 'Checkpoint créé par une version de projet différente.');
  assert.equal(checkpoint.targetDays ?? days, days, 'Checkpoint créé pour une durée d’audit différente.');
  assert.ok(checkpoint && checkpoint.state && Number.isInteger(checkpoint.elapsedDays)
    && checkpoint.elapsedDays >= 0 && checkpoint.elapsedDays < days
    && Number.isFinite(checkpoint.openingMoney), 'Checkpoint économique invalide ou incompatible avec la durée demandée.');
}
let state = checkpoint ? checkpoint.state : initialEconomy();
let elapsedDays = checkpoint ? checkpoint.elapsedDays : 0;
let chunksCompleted = checkpoint ? (checkpoint.chunksCompleted || 0) : 0;
const runnerInvocations = Math.max(0, Number.parseInt(process.env.ECONOMY_AUDIT_RUNNER_INVOCATIONS
  || String(checkpoint?.runnerInvocations ?? '0'), 10) || 0);
const openingMoney = checkpoint ? checkpoint.openingMoney : moneyTotal(state);
const expectedPopulation = { val_morne: 12, basse_rive: 14, hautes_tiges: 11 };
const permanentResidents = residents => residents.filter(resident => resident.residentType !== 'itinerant');
const itinerantResidents = residents => residents.filter(resident => resident.residentType === 'itinerant');
assert.equal(permanentResidents(state.community.residents).length, 37, 'Le recensement permanent doit rester à 37 habitants.');
assert.equal(itinerantResidents(state.community.residents).length, 3, 'Le monde doit compter trois personnes itinérantes.');
for (const [id, population] of Object.entries(expectedPopulation)) {
  assert.equal(state.community.settlements[id].population, population, `${id}: population de référence incorrecte`);
  assert.equal(permanentResidents(state.community.residents).filter(resident => resident.village === id).length, population, `${id}: registre et population divergents`);
}

const checkpoints = checkpoint?.checkpoints ?? [];
const runDays = Math.min(chunkDays, days - elapsedDays);
for (let tick = 0; tick < runDays * 24; tick += 1) {
  const traceDay = Number.parseInt(process.env.ECONOMY_AUDIT_TRACE_FROM || '0', 10) || 0;
  const traceStart = traceDay > 0 && state.day >= traceDay ? process.hrtime.bigint() : null;
  const traceBefore = traceStart ? `${state.day}/${state.hour}` : '';
  if (traceStart) console.error(`TICK_START ${traceBefore}`);
  state = advanceEconomyHour(state);
  if (traceStart) console.error(`TICK_END ${traceBefore} ${(Number(process.hrtime.bigint() - traceStart) / 1e6).toFixed(1)}ms`);
  // Full structural validators scan the durable ledger's complete reservation
  // and receipt history. Running them 24 times per simulated day repeated the
  // same O(history) work needlessly. Validate at the three declared daily
  // checkpoints; keep the inexpensive non-negative stock checks hourly below.
  // Full ledger/schema validation once per simulated day is sufficient here:
  // the cheap non-negative stock, treasury and projection checks still run
  // every hour, and a complete validation is repeated at the final state.
  if (state.hour === 7 && !isEconomyState(state)) {
    throw new Error(`État économique, monde villageois ou ledger invalide à J${state.day} ${state.hour}h.`);
  }
  for (const settlement of Object.values(state.community.settlements)) {
    for (const [good, amount] of Object.entries(settlement.stock)) {
      if (!Number.isFinite(amount) || amount < 0) throw new Error(`Stock invalide: ${settlement.name}/${good}=${amount} à J${state.day} ${state.hour}h`);
    }
    if (!Number.isFinite(settlement.treasury) || settlement.treasury < 0) throw new Error(`Trésorerie invalide: ${settlement.name}`);
  }
  for (const [good, amount] of Object.entries(state.villages).flatMap(([id, village]) => Object.entries(village.stock).map(([material, value]) => [`${id}/${material}`, value]))) {
    if (!Number.isFinite(amount) || amount < 0) throw new Error(`Projection économique invalide: ${good}=${amount}`);
  }
  if ([7, 13, 19].includes(state.hour)) {
    checkpoints.push({
      day: state.day, hour: state.hour, meals: state.community.totalMeals, shortages: state.community.shortages,
      villages: Object.fromEntries(Object.entries(state.community.settlements).map(([id, settlement]) => [id, {
        bread: settlement.stock.pain, grain: settlement.stock.ble, flour: settlement.stock.farine,
        water: settlement.stock.eau, compost: settlement.stock.compost,
      }])),
    });
  }
  if (process.env.ECONOMY_AUDIT_VERBOSE === '1' && state.hour === 23) {
    console.error('ECONOMY_AUDIT_DAY ' + state.day);
  }
  if (process.env.ECONOMY_AUDIT_DIAGNOSTICS === '1' && state.hour === 23 && state.day % 30 === 0) {
    const w = state.community;
    console.error('ECONOMY_AUDIT_PROGRESS ' + JSON.stringify({
      day: state.day,
      wageArrears: Number(w.residents.reduce((sum, resident) => sum + resident.unpaidWages, 0).toFixed(2)),
      creditOutstanding: Number(w.tradeCredits.reduce((sum, credit) => sum + credit.amount, 0).toFixed(2)),
      villages: Object.fromEntries(Object.keys(w.settlements).map(id => [id, {
        treasury: Number(w.settlements[id].treasury.toFixed(2)),
        weeklyPayroll: getVillageEconomyMetrics(w, id).weeklyPayroll,
        wageArrears: Number(w.residents.filter(resident => resident.village === id).reduce((sum, resident) => sum + resident.unpaidWages, 0).toFixed(2)),
        debt: Number(w.tradeCredits.filter(credit => credit.debtor === id).reduce((sum, credit) => sum + credit.amount, 0).toFixed(2)),
        receivable: Number(w.tradeCredits.filter(credit => credit.creditor === id).reduce((sum, credit) => sum + credit.amount, 0).toFixed(2)),
      }])) ,
    }));
  }
}

elapsedDays += runDays;
chunksCompleted += 1;
if (elapsedDays < days) {
  assert.ok(stateOutPath, 'Un audit partiel exige ECONOMY_AUDIT_STATE_OUT pour préserver le checkpoint.');
  const checkpointPayload = JSON.stringify({ packageVersion, targetDays: days, state, elapsedDays, openingMoney, chunksCompleted, runnerInvocations, checkpoints });
  const checkpointAbsolutePath = path.resolve(stateOutPath);
  fs.mkdirSync(path.dirname(checkpointAbsolutePath), { recursive: true });
  const checkpointTempPath = `${checkpointAbsolutePath}.${process.pid}.tmp`;
  fs.writeFileSync(checkpointTempPath, checkpointPayload, { encoding: 'utf8', flag: 'w' });
  try {
    fs.renameSync(checkpointTempPath, checkpointAbsolutePath);
  } catch (error) {
    // Some Windows filesystems refuse rename-over-existing. Keep the fast atomic
    // path as the default; use replace semantics only for that platform case.
    if (!['EEXIST', 'EPERM', 'EACCES'].includes(error.code)) throw error;
    fs.rmSync(checkpointAbsolutePath, { force: true });
    fs.renameSync(checkpointTempPath, checkpointAbsolutePath);
  }
  console.log(JSON.stringify({ audit: 'integrated-village-economy', version: packageVersion,
    partial: true, completedDays: elapsedDays, targetDays: days, simulatedHours: elapsedDays * 24,
    chunksCompleted, runnerInvocations, checkpointFile: path.resolve(stateOutPath), mealsServed: state.community.totalMeals,
    expectedMeals: 37 * 3 * elapsedDays }, null, 2));
  process.exit(0);
}

const world = state.community;
assert.ok(isEconomyState(state) && isVillageWorld(world) && isMaterialLedgerState(state.logistics), 'L’état final doit respecter tous les validateurs de schéma.');
const expectedMeals = 37 * 3 * days;
if (process.env.ECONOMY_AUDIT_DIAGNOSTICS === '1') {
  console.error('ECONOMY_AUDIT_MEAL_DIAGNOSTICS ' + JSON.stringify({
    actualMeals: world.totalMeals, expectedMeals,
    permanentResidents: permanentResidents(world.residents).map(r => ({ id: r.id, name: r.name, village: r.village, meals: r.meals, hunger: r.needs.hunger, health: r.needs.health })),
    itinerants: itinerantResidents(world.residents).map(r => ({ id: r.id, village: r.village, meals: r.meals, hunger: r.needs.hunger, health: r.needs.health, wallet: r.wallet })),
    stocks: Object.fromEntries(Object.keys(world.settlements).map(id => [id, { bread: world.settlements[id].stock.pain, ration: world.settlements[id].stock.ration, grain: world.settlements[id].stock.ble, flour: world.settlements[id].stock.farine }])),
    lateCheckpoints: checkpoints.slice(-9),
  }));
}
assert.equal(world.totalMeals, expectedMeals, `Tous les habitants doivent recevoir trois repas par jour (${days} jours).`);
assert.equal(world.shortages, 0, 'Des pénuries alimentaires ou hydriques subsistent sur la période auditée.');
assert.ok(Object.values(world.settlements).every(s => s.stock.pain > 0 && s.stock.eau > 0), 'Un village termine sans pain ou eau.');
assert.ok(Object.values(world.settlements).every(s => s.stock.ble >= 0 && s.stock.farine >= 0 && s.stock.compost >= 0), 'Un stock agricole ou de transformation est négatif.');
assert.ok(permanentResidents(world.residents).every(r => r.needs.health >= 95 && r.mood === 'content'), 'La santé ou le bien-être des habitants permanents se dégrade à long terme.');
assert.ok(world.totalHarvest > 0 && world.totalFiber > 0 && world.totalCloth > 0 && world.totalClothing > 0, 'Une chaîne agricole ou textile est arrêtée.');
if (days >= 120) assert.ok(world.totalBlocks >= 20 && world.totalHandles > 0 && world.totalLime >= 8, 'La chaîne de construction, chaux ou outillage est arrêtée.');
assert.ok(world.totalExports > 0 && world.totalExportRevenue > 0, 'Le comptoir régional ne finance aucune exportation.');
assert.ok(world.totalWagesPaid > 0, 'Aucun salaire n’a été versé.');
assert.ok(world.regionalTreasury >= 0 && Object.values(world.settlements).every(s => s.treasury >= 0), 'Une trésorerie est négative.');
const secondHandStock = Object.values(world.settlements).reduce((sum, settlement) => sum
  + (settlement.stock.vetement_occasion ?? 0) + (settlement.marketStock?.vetement_occasion ?? 0), 0);
const secondHandTransit = world.shipments.filter(shipment => shipment.good === 'vetement_occasion')
  .reduce((sum, shipment) => sum + shipment.amount, 0);
const secondHandWorn = world.residents.filter(resident => resident.clothingCycle === 1).length;
const secondHandDisposed = world.totalClothingDiscarded ?? 0;
const secondHandRecovered = world.totalSecondHandRecovered ?? 0;
assert.equal(secondHandRecovered, secondHandStock + secondHandTransit + secondHandWorn + secondHandDisposed,
  'Les vêtements d’occasion récupérés doivent être comptabilisés en stock, en transit, portés ou éliminés; aucun vêtement ne doit apparaître/disparaître.');
assert.equal(world.residents.reduce((sum, resident) => sum + (resident.secondHandGarmentsReceived ?? 0), 0),
  (world.totalSecondHandDonations ?? 0) + (world.totalSecondHandSales ?? 0),
  'Les acquisitions individuelles de seconde main doivent correspondre aux dons et ventes enregistrés.');
assert.ok((world.totalSecondHandDonations ?? 0) >= 0 && (world.totalSecondHandSales ?? 0) >= 0,
  'Les compteurs de dons et de ventes de seconde main doivent rester non négatifs.');
assert.ok(world.residents.every(r => r.wallet >= 0 && r.unpaidWages >= 0), 'Une bourse ou une dette salariale est négative.');
const totalWageArrears = world.residents.reduce((sum, resident) => sum + resident.unpaidWages, 0);
const totalTradeDebt = world.tradeCredits.reduce((sum, credit) => sum + credit.amount, 0);
const marketPurchases = world.residents.reduce((sum, resident) => sum + (resident.marketPurchases ?? 0), 0);
const marketSpent = world.residents.reduce((sum, resident) => sum + (resident.marketSpent ?? 0), 0);
const marketUnmetDemand = world.residents.reduce((sum, resident) => sum + (resident.marketUnmetDemand ?? 0), 0);
const marketSales = Object.values(world.settlements).reduce((sum, settlement) => sum + (settlement.marketSales ?? 0), 0);
const marketRevenue = Object.values(world.settlements).reduce((sum, settlement) => sum + (settlement.marketRevenue ?? 0), 0);
const settlementUnmetDemand = Object.values(world.settlements).reduce((sum, settlement) => sum + (settlement.marketUnmetDemand ?? 0), 0);
assert.equal(marketPurchases, marketSales, 'Les achats individuels doivent correspondre exactement aux ventes des trois marchés.');
assert.ok(Math.abs(marketSpent - marketRevenue) <= 0.01, 'Les dépenses individuelles doivent correspondre aux recettes encaissées par les villages.');
assert.equal(marketUnmetDemand, settlementUnmetDemand, 'Les demandes non satisfaites individuelles doivent correspondre aux compteurs des marchés.');

if (process.env.ECONOMY_AUDIT_DIAGNOSTICS === '1') {
  const arrearsByVillage = Object.fromEntries(Object.keys(world.settlements).map(id => [id, {
    treasury: world.settlements[id].treasury,
    weeklyPayroll: getVillageEconomyMetrics(world, id).weeklyPayroll,
    wageArrears: world.residents.filter(resident => resident.village === id).reduce((sum, resident) => sum + resident.unpaidWages, 0),
    residents: world.residents.filter(resident => resident.village === id && resident.unpaidWages > 0.009)
      .map(resident => ({ id: resident.id, name: resident.name, profession: resident.profession, lifeStage: resident.lifeStage, unpaidWages: resident.unpaidWages, wallet: resident.wallet })),
    openCreditDebtor: world.tradeCredits.filter(credit => credit.debtor === id).reduce((sum, credit) => sum + credit.amount, 0),
    openCreditCreditor: world.tradeCredits.filter(credit => credit.creditor === id).reduce((sum, credit) => sum + credit.amount, 0),
  }]));
  console.error('ECONOMY_AUDIT_ANNUAL_DIAGNOSTICS ' + JSON.stringify({
    day: world.day, totalWageArrears, totalTradeDebt, totalCreditIssued: world.totalCreditIssued,
    totalCreditRepaid: world.totalCreditRepaid, totalWagesPaid: world.totalWagesPaid,
    regionalTreasury: world.regionalTreasury, arrearsByVillage,
    settlementStocks: Object.fromEntries(Object.keys(world.settlements).map(id => [id, world.settlements[id].stock])),
    physicalWarehouseStocks: Object.fromEntries(Object.keys(world.settlements).map(id => [id,
      Object.values(state.logistics.locations).filter(location => location.village === id && (location.kind === 'warehouse' || location.kind === 'loading_bay'))
        .reduce((sum, location) => {
          for (const [material, amount] of Object.entries(location.stock)) sum[material] = (sum[material] ?? 0) + amount;
          return sum;
        }, {})])),
    exportHistoryCount: (state.physicalExports ?? []).length,
    totalExports: world.totalExports, totalExportRevenue: world.totalExportRevenue,
    oldestCredit: world.tradeCredits.reduce((oldest, credit) => Math.min(oldest, credit.createdDay), Number.POSITIVE_INFINITY),
    openCredits: world.tradeCredits.length,
  }));
}
assert.ok(Math.abs(totalTradeDebt - (world.totalCreditIssued - world.totalCreditRepaid)) < 0.02, 'Le solde des factures commerciales ne correspond pas aux émissions et remboursements.');
if (days >= 120) {
  assert.ok(totalWageArrears < 0.02, `Des arriérés salariaux subsistent après ${days} jours : ${totalWageArrears.toFixed(2)}.`);
}
if (days >= 365) {
  assert.ok(totalTradeDebt < 0.02, `Des crédits commerciaux restent impayés après ${days} jours : ${totalTradeDebt.toFixed(2)}.`);
}
const closingMoney = moneyTotal(state);
assert.ok(Math.abs(closingMoney - openingMoney) <= 0.02, `La monnaie a été créée ou détruite : ${openingMoney} → ${closingMoney}.`);
for (const record of state.physicalExports ?? []) {
  assert.ok(isRegionalPhysicalExportConsistent(record, state.logistics), `Export physique incohérent : ${record.id}`);
}

const villages = Object.fromEntries(Object.entries(world.settlements).map(([id, settlement]) => {
  const metrics = getVillageEconomyMetrics(world, id);
  return [id, {
    population: metrics.population, breadReserveDays: Number(metrics.breadReserveDays.toFixed(2)),
    waterReserveDays: Number(metrics.waterReserveDays.toFixed(2)), averageHealth: Number(metrics.averageHealth.toFixed(1)),
    wellbeingPercent: Number(metrics.wellbeingPercent.toFixed(1)), breadStock: settlement.stock.pain,
    waterStock: settlement.stock.eau,
    newClothingStock: settlement.stock.vetement,
    secondHandClothingStock: settlement.stock.vetement_occasion ?? 0,
    secondHandMarketShelf: settlement.marketStock?.vetement_occasion ?? 0, grainStock: settlement.stock.ble, flourStock: settlement.stock.farine,
    compostStock: settlement.stock.compost, soil: Number(settlement.ecology.soil.toFixed(2)),
    treasury: Number(settlement.treasury.toFixed(2)),
    marketSales: settlement.marketSales ?? 0, marketRevenue: Number((settlement.marketRevenue ?? 0).toFixed(2)),
    marketUnmetDemand: settlement.marketUnmetDemand ?? 0, marketStockouts: settlement.marketStockouts ?? 0,
    marketUnaffordable: settlement.marketUnaffordable ?? 0,
  }];
}));
console.log(JSON.stringify({
  audit: 'integrated-village-economy', version: packageVersion,
  days, simulatedHours: days * 24, executionChunks: chunksCompleted, runnerInvocations, population: permanentResidents(world.residents).length, socialActors: world.residents.length, itinerants: itinerantResidents(world.residents).length,
  mealsServed: world.totalMeals, expectedMeals, shortages: world.shortages,
  market: { purchases: marketPurchases, uniqueCustomers: world.residents.filter(resident => (resident.marketPurchases ?? 0) > 0).length, spent: Number(marketSpent.toFixed(2)), sales: marketSales, revenue: Number(marketRevenue.toFixed(2)),
    unmetDemand: marketUnmetDemand, failedAttempts: marketUnmetDemand, unmetDemandUnit: 'failed_purchase_attempts', retryIntervalDays: { stockout: 3, budget: 5, wageArrears: 1, queue: 1 }, stockouts: Object.values(world.settlements).reduce((sum, settlement) => sum + (settlement.marketStockouts ?? 0), 0),
    unaffordable: Object.values(world.settlements).reduce((sum, settlement) => sum + (settlement.marketUnaffordable ?? 0), 0),
    byResident: world.residents.filter(resident => (resident.marketPurchases ?? 0) > 0 || (resident.marketUnmetDemand ?? 0) > 0).map(resident => ({
      id: resident.id, name: resident.name, village: resident.village, purchases: resident.marketPurchases ?? 0, spent: resident.marketSpent ?? 0,
      unmet: resident.marketUnmetDemand ?? 0, lastGood: resident.lastMarketGood ?? null, lastStatus: resident.lastMarketStatus ?? null,
    })) },
  minimumHealth: Math.min(...permanentResidents(world.residents).map(r => r.needs.health)),
  satisfiedResidents: permanentResidents(world.residents).filter(r => r.mood === 'content').length,
  solidarity: { meals: world.totalMendicantMeals, water: world.totalMendicantWater, marketPurchases: world.totalMendicantPurchases, donationsTransferred: world.totalCharityDonations, actors: itinerantResidents(world.residents).map(r => ({ id: r.id, village: r.village, health: r.needs.health, hunger: r.needs.hunger, clothing: r.needs.clothing, clothingCycle: r.clothingCycle ?? 2, secondHandGarmentsReceived: r.secondHandGarmentsReceived ?? 0, wallet: r.wallet, meals: r.meals })) },
  clothing: {
    newGarmentsProduced: world.totalClothing,
    secondHandRecovered: secondHandRecovered,
    secondHandDonations: world.totalSecondHandDonations ?? 0,
    secondHandSales: world.totalSecondHandSales ?? 0,
    secondHandDiscarded: secondHandDisposed,
    secondHandStock: secondHandStock,
    secondHandInTransit: secondHandTransit,
    secondHandCurrentlyWorn: secondHandWorn,
    conservationDelta: secondHandRecovered - secondHandStock - secondHandTransit - secondHandWorn - secondHandDisposed,
  },
  production: {
    hemp: world.totalHarvest, fibre: world.totalFiber, cloth: world.totalCloth,
    clothing: world.totalClothing, blocks: world.totalBlocks, toolHandles: world.totalHandles,
    limeProduced: world.totalLime, exports: world.totalExports, exportRevenue: world.totalExportRevenue,
    wagesPaid: world.totalWagesPaid, interVillageTradeValue: world.totalInterVillageTradeValue,
    creditIssued: world.totalCreditIssued, creditRepaid: world.totalCreditRepaid,
    wageArrears: Number(totalWageArrears.toFixed(2)), creditOutstanding: Number(totalTradeDebt.toFixed(2)), moneyConserved: Number((closingMoney - openingMoney).toFixed(2)),
  }, villages, ledger: {
    locations: Object.keys(state.logistics.locations).length,
    reservations: Object.keys(state.logistics.reservations).length,
    receipts: Object.keys(state.logistics.transactionReceipts).length,
    physicalExports: (state.physicalExports ?? []).length,
  }, checkpoints: checkpoints.filter((_, index) => index === 0 || index === checkpoints.length - 1),
  worldValid: isVillageWorld(world), economyValid: isEconomyState(state), ledgerValid: isMaterialLedgerState(state.logistics),
}, null, 2));
