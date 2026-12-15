#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
let ts;
try { ts = require('typescript'); }
catch {
  const fallback = process.env.TYPESCRIPT_PATH || '/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js';
  ts = require(fallback);
}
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
const root = path.resolve(__dirname, '..');
const villages = require(path.join(root, 'src/simulation/villages.ts'));
const { initialVillageWorld, advanceVillageWorld, normalizeVillageWorld, isVillageWorld } = villages;
let assertions = 0;
function check(condition, message) { assert.ok(condition, message); assertions++; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions++; }
function money(world) {
  return world.regionalTreasury + Object.values(world.settlements).reduce((sum, s) => sum + s.treasury, 0)
    + world.residents.reduce((sum, r) => sum + r.wallet, 0);
}
function garmentUnits(world) {
  const stock = Object.values(world.settlements).reduce((sum, s) => sum
    + (s.stock.vetement ?? 0) + (s.stock.vetement_occasion ?? 0)
    + (s.marketStock?.vetement ?? 0) + (s.marketStock?.vetement_occasion ?? 0), 0);
  const worn = world.residents.reduce((sum, r) => sum + ((r.clothingCycle ?? (r.residentType === 'itinerant' ? 2 : 0)) < 2 ? 1 : 0), 0);
  const inTransit = world.shipments.reduce((sum, shipment) => sum
    + (shipment.good === 'vetement' || shipment.good === 'vetement_occasion' ? shipment.amount : 0), 0);
  return stock + worn + inTransit;
}

// 1. Replacing an actually worn permanent outfit moves it into the used stock.
{
  const world = initialVillageWorld();
  const settlement = world.settlements.basse_rive;
  const target = world.residents.find(r => r.id === 'ravi');
  for (const resident of world.residents.filter(r => r.village === 'basse_rive' && r.residentType !== 'itinerant')) resident.needs.clothing = 100;
  target.needs.clothing = 40;
  settlement.stock.vetement = 1;
  const unitsBefore = garmentUnits(world);
  const next = advanceVillageWorld(world, 7, 8);
  equal(next.settlements.basse_rive.stock.vetement, 0, 'a new garment is consumed to replace the worn outfit');
  equal(next.settlements.basse_rive.stock.vetement_occasion, 1, 'the previous first-life outfit enters second-hand stock');
  equal(next.totalSecondHandRecovered, 1, 'the recovery counter increments exactly once');
  equal(next.residents.find(r => r.id === 'ravi').needs.clothing, 100, 'the recipient clothing need is restored');
  equal(next.residents.find(r => r.id === 'ravi').clothingCycle, 0, 'the resident wears a first-life garment');
  equal(garmentUnits(next), unitsBefore, 'replacement conserves the number of garments');
  check(isVillageWorld(next), 'replacement preserves the village world schema');
}

// 2. A person who cannot afford the second-hand price receives only an existing garment.
{
  const world = initialVillageWorld();
  const settlement = world.settlements.basse_rive;
  for (const resident of world.residents.filter(r => r.residentType !== 'itinerant')) resident.wallet = 0;
  for (const resident of world.residents.filter(r => r.village === 'basse_rive' && r.residentType !== 'itinerant')) resident.needs.clothing = 100;
  const recipient = world.residents.find(r => r.id === 'mireille-mendiante');
  recipient.wallet = 0;
  recipient.needs.clothing = 20;
  settlement.stock.vetement_occasion = 1;
  const unitsBefore = garmentUnits(world);
  const next = advanceVillageWorld(world, 28, 8);
  equal(next.settlements.basse_rive.stock.vetement_occasion, 0, 'in-kind donation debits the existing second-hand stock');
  equal(next.residents.find(r => r.id === recipient.id).needs.clothing, 75, 'donation improves the recipient clothing need');
  equal(next.residents.find(r => r.id === recipient.id).clothingCycle, 1, 'donated garment is tracked as second hand');
  equal(next.residents.find(r => r.id === recipient.id).secondHandGarmentsReceived, 1, 'the recipient lifetime acquisition count increments');
  equal(next.totalSecondHandDonations, 1, 'donation counter increments exactly once');
  equal(garmentUnits(next), unitsBefore, 'in-kind donation conserves the number of garments');
  check(isVillageWorld(next), 'in-kind donation preserves the village world schema');
}

// 3. No stock means no donation and no fabricated item.
{
  const world = initialVillageWorld();
  for (const resident of world.residents.filter(r => r.residentType !== 'itinerant')) resident.wallet = 0;
  const recipient = world.residents.find(r => r.id === 'mireille-mendiante');
  recipient.needs.clothing = 15;
  const next = advanceVillageWorld(world, 28, 8);
  equal(next.residents.find(r => r.id === recipient.id).needs.clothing, 15, 'no item means clothing need remains unmet');
  equal(next.totalSecondHandDonations, 0, 'no donation is recorded without an item');
  equal(next.settlements.basse_rive.stock.vetement_occasion, 0, 'no used garment is fabricated');
}

// 4. A used garment is sold at the discounted price and money remains conserved.
{
  const world = initialVillageWorld();
  for (const resident of world.residents.filter(r => r.residentType !== 'itinerant')) resident.wallet = 0;
  const recipient = world.residents.find(r => r.id === 'mireille-mendiante');
  recipient.wallet = 4;
  recipient.needs.hunger = 0;
  recipient.needs.clothing = 20;
  world.settlements.basse_rive.marketStock.vetement_occasion = 1;
  const openingMoney = money(world);
  const unitsBefore = garmentUnits(world);
  const next = advanceVillageWorld(world, 2, 18);
  equal(next.settlements.basse_rive.marketStock.vetement_occasion, 0, 'market sale debits the used-clothing shelf');
  equal(next.totalSecondHandSales, 1, 'second-hand sale counter increments');
  equal(next.residents.find(r => r.id === recipient.id).clothingCycle, 1, 'the buyer wears a second-hand garment');
  equal(next.residents.find(r => r.id === recipient.id).secondHandGarmentsReceived, 1, 'the buyer lifetime acquisition count increments');
  equal(next.residents.find(r => r.id === recipient.id).needs.clothing, 58, 'purchase improves clothing need');
  check(Math.abs(money(next) - openingMoney) < 0.001, 'market sale transfers money without minting');
  equal(garmentUnits(next), unitsBefore, 'market purchase conserves the number of garments');
}

// 5. Existing v12 saves are upgraded in memory with safe defaults.
{
  const legacy = JSON.parse(JSON.stringify(initialVillageWorld()));
  for (const settlement of Object.values(legacy.settlements)) {
    delete settlement.stock.vetement_occasion;
    delete settlement.marketStock.vetement_occasion;
  }
  for (const resident of legacy.residents) { delete resident.clothingCycle; delete resident.secondHandGarmentsReceived; }
  delete legacy.totalSecondHandRecovered;
  delete legacy.totalSecondHandDonations;
  delete legacy.totalSecondHandSales;
  delete legacy.totalClothingDiscarded;
  const restored = normalizeVillageWorld(legacy);
  equal(restored.settlements.basse_rive.stock.vetement_occasion, 0, 'legacy save gains an empty used-clothing stock');
  equal(restored.residents.find(r => r.id === 'ravi').clothingCycle, 0, 'legacy permanent residents retain a tracked current outfit');
  equal(restored.residents.find(r => r.id === 'mireille-mendiante').clothingCycle, 2, 'legacy itinerants start without a serviceable outfit');
  equal(restored.totalSecondHandRecovered, 0, 'legacy flow counters default to zero');
  equal(restored.residents.find(r => r.id === 'mireille-mendiante').secondHandGarmentsReceived, 0, 'legacy actors get a zero acquisition count');
  check(isVillageWorld(restored), 'normalized v12 world satisfies the current schema');
}

console.log(`Second-hand clothing economy: ${assertions} assertions passed; wardrobe replacement, physical recovery, in-kind donation, discounted sale, no-mint currency and v12 save normalization verified.`);
