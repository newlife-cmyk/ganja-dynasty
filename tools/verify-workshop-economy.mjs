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

const villages = require(path.join(root, 'src/simulation/villages.ts'));
const { initialEconomy, advanceEconomyHour } = require(path.join(root, 'src/simulation/economy.ts'));
const production = require(path.join(root, 'src/simulation/workshopProduction.ts'));
const routines = require(path.join(root, 'src/simulation/npcRoutines.ts'));
const layout = require(path.join(root, 'src/simulation/villageLayout.ts'));
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }
function close(actual, expected, message, epsilon = 1e-6) {
  check(Math.abs(actual - expected) <= epsilon, `${message}: ${actual} != ${expected}`);
}
function advanceHours(world, day, hours) {
  let current = world;
  for (const hour of hours) current = villages.advanceVillageWorld(current, day, hour);
  return current;
}
function advanceEconomyTo(state, day, hour) {
  let current = state;
  while (current.day < day || (current.day === day && current.hour < hour)) current = advanceEconomyHour(current);
  return current;
}

// A production recipe cannot reserve more field output than the village can store.
{
  const world = villages.initialVillageWorld();
  const valMorne = world.settlements.val_morne;
  valMorne.stock.tige_chanvre = 34;
  equal(production.chooseWorkshopRecipe(world.residents.find(item => item.id === 'mara'), valMorne, world, 6), null,
    'a field at its storage cap does not start a zero-yield harvest');
  valMorne.stock.tige_chanvre = 28;
  const first = production.chooseWorkshopRecipe(world.residents.find(item => item.id === 'mara'), valMorne, world, 6);
  check(Boolean(first), 'a field below its storage target can harvest');
  const committedWorld = {
    ...world,
    residents: world.residents.map(item => item.id === 'mara'
      ? { ...item, workTask: { id: 'mara:1:6:hemp_harvest', recipeId: 'hemp_harvest', label: 'récolte', stage: 'operating', inputs: {}, outputs: { tige_chanvre: 3 }, target: 'warehouse', startedDay: 1, startedHour: 6 } }
      : item),
  };
  const second = production.chooseWorkshopRecipe(world.residents.find(item => item.id === 'toma'), valMorne, committedWorld, 6);
  equal(second?.id, 'food_grain_harvest', 'the second farmer runs the independent food crop rather than competing for hemp capacity');
  equal(second?.outputs.ble, 10, 'the food crop replants one grain seed and returns a fertility-scaled harvest');
}

// The artisan must satisfy the tool-handle construction reserve before repeatedly making insulation.
{
  const world = villages.initialVillageWorld();
  const high = world.settlements.hautes_tiges;
  high.housing = high.population - 2;
  high.stock.manche_outil = 0;
  high.stock.tige_chanvre = 3;
  high.stock.corde = 3;
  high.stock.poussiere_chanvre = 4;
  high.stock.chenevotte = 4;
  high.stock.eau = 4;
  const lio = world.residents.find(item => item.id === 'lio');
  const handles = production.chooseWorkshopRecipe(lio, high, world, 8);
  equal(handles?.id, 'tool_handles', 'Lio prioritizes required tool handles before optional insulation');
  equal(handles?.inputs.tige_chanvre, 1, 'tool handles consume one real hemp stalk');
  equal(handles?.inputs.corde, 1, 'tool handles consume one real rope');
  equal(handles?.outputs.manche_outil, 1, 'tool handle production creates one handle only after consuming inputs');
  high.stock.manche_outil = 4;
  high.stock.panneau = 1;
  const insulation = production.chooseWorkshopRecipe(lio, high, world, 8);
  equal(insulation?.id, 'hemp_insulation', 'insulation resumes once the four-handle reserve is met');
}

// Oren takes a teillage order through collection, inward haul, machine operation and delivery.
{
  let world = villages.advanceVillageWorld(villages.initialVillageWorld(), 1, 8);
  const oren = () => world.residents.find(item => item.id === 'oren');
  equal(oren().workTask?.recipeId, 'hemp_breaking', 'Oren receives the teillage work order');
  equal(oren().workTask?.stage, 'collecting', 'the order begins at collection');
  equal(oren().workTask?.inputs.tige_chanvre, 2, 'two stalks are reserved in the work order');
  equal(world.settlements.val_morne.stock.tige_chanvre, 26, 'reserved stalks leave the warehouse exactly once');
  const teilleuse = layout.getResidentStation('val_morne', 0).position;
  const collectingPose = routines.residentRoutinePose(teilleuse, 'val_morne', 'oren', 4, oren().activity, oren().profession);
  check(Math.hypot(collectingPose.x - teilleuse[0], collectingPose.z - teilleuse[1]) > 0.5,
    'the teilleur physically walks away from the machine to collect reserved stalks');
  check(layout.isVillageWalkablePoint([collectingPose.x, collectingPose.z], 0.32),
    'the material collection pose stays on a walkable supply point');
  world = villages.advanceVillageWorld(world, 1, 9);
  equal(oren().workTask?.stage, 'hauling_in', 'raw materials are carried into the workshop');
  const haulingPose = routines.residentRoutinePose(teilleuse, 'val_morne', 'oren', 4, oren().activity, oren().profession);
  check(Math.hypot(haulingPose.x - teilleuse[0], haulingPose.z - teilleuse[1]) < Math.hypot(collectingPose.x - teilleuse[0], collectingPose.z - teilleuse[1]),
    'the worker returns from the supply point while carrying raw materials');
  world = villages.advanceVillageWorld(world, 1, 10);
  equal(oren().workTask?.stage, 'operating', 'the teilleuse enters its operating stage');
  check(oren().activity.includes('alimente et actionne'), 'the active task exposes a machine-operating activity to the 3D rig');
  world = villages.advanceVillageWorld(world, 1, 13);
  equal(oren().workTask?.stage, 'hauling_out', 'finished materials are carried out of the workshop');
  world = villages.advanceVillageWorld(world, 1, 14);
  equal(oren().workTask, null, 'the completed order is cleared');
  equal(world.settlements.val_morne.stock.fibre, 0, 'fibres are committed only by the physical ledger bridge');
  equal(world.settlements.val_morne.stock.chenevotte, 0, 'the pure village tick does not commit co-products without the ledger bridge');
  equal(world.settlements.val_morne.stock.poussiere_chanvre, 0, 'the pure village tick does not commit hemp dust without the ledger bridge');
  equal(world.totalFiber, 2, 'production metrics count physical fibre output');
  check(villages.isVillageWorld(world), 'the resulting economic world satisfies the save contract');
}

// Nora restocks and sells bread only after the pure village tick has been reconciled with the physical ledger.
{
  const initial = initialEconomy();
  const breadBefore = initial.community.settlements.basse_rive.stock.pain;
  let economy = advanceEconomyTo(initial, 1, 9);
  let world = economy.community;
  equal(world.settlements.basse_rive.stock.pain, breadBefore + 2, 'opening flour is baked into nine real loaves before breakfast; meals and Nora’s order debit their exact quantities');
  equal(world.settlements.basse_rive.marketStock?.pain, 0, 'reserved goods are not displayed before the physical delivery');
  economy = advanceEconomyTo(economy, 1, 14);
  world = economy.community;
  equal(world.residents.find(item => item.id === 'nora').workTask, null, 'Nora completes the shelf-restocking order');
  equal(world.settlements.basse_rive.marketStock?.pain, 3, 'three loaves reach the market shelf');

  const yuna = world.residents.find(item => item.id === 'yuna');
  yuna.needs.hunger = 90; yuna.needs.clothing = 100; yuna.needs.health = 100; yuna.wallet = 20;
  for (const resident of world.residents.filter(item => item.village === 'basse_rive' && item.profession !== 'marchand' && item.id !== 'yuna')) {
    resident.needs.hunger = 10; resident.needs.clothing = 100; resident.needs.health = 100;
  }
  world.regionalTreasury = 0;
  world.tradeCredits = [];
  world.totalCreditIssued = world.totalCreditRepaid;
  economy = advanceEconomyTo(economy, 1, 17);
  world = economy.community;
  const buyerBefore = world.residents.find(item => item.id === 'yuna');
  const moneyBefore = buyerBefore.wallet + world.settlements.basse_rive.treasury;
  const treasuryBefore = world.settlements.basse_rive.treasury;
  const shelfBefore = world.settlements.basse_rive.marketStock.pain;
  const price = world.settlements.basse_rive.prices.pain ?? 4;
  economy = advanceEconomyTo(economy, 1, 18);
  world = economy.community;
  const buyerAfter = world.residents.find(item => item.id === 'yuna');
  equal(world.settlements.basse_rive.marketStock.pain, shelfBefore - 1, 'a household buys one loaf from the staffed shelf');
  close(buyerAfter.wallet, buyerBefore.wallet - price, 'the customer pays the price published at the last market update');
  close(world.settlements.basse_rive.treasury, treasuryBefore + price, 'the merchant transfers the payment into the village treasury');
  close(buyerAfter.wallet + world.settlements.basse_rive.treasury, moneyBefore, 'the market exchange moves money without creating currency');
  check(buyerAfter.needs.hunger < 90, 'the purchased food improves the customer need');
  check(buyerAfter.lastEvent.includes('acheté pain'), 'the customer receives a personal purchase event');
  check(villages.isVillageWorld(world), 'market activity preserves the save contract');
}

// One targeted six-day production-to-trade chain proves that papermaking consumes bridge-committed co-products and then dispatches real paper.
{
  let economy = initialEconomy();
  let paperProduced = false;
  let paperContract = false;
  while (economy.day < 6 || (economy.day === 6 && economy.hour < 22)) {
    economy = advanceEconomyHour(economy);
    paperProduced ||= economy.community.events.some(event => event.text.includes('June termine pressage des feuilles de papier'));
    paperContract ||= economy.community.events.some(event => event.text.includes('Contrat de gros : 2 papier de Basse-Rive vers Hautes-Tiges'));
  }
  const world = economy.community;
  check(paperProduced, 'the teillage co-products reach Basse-Rive and activate the paper mill');
  equal(world.settlements.basse_rive.stock.papier, 1, 'one paper unit remains in the papermill warehouse reserve');
  check(world.shipments.some(shipment => !shipment.returning && shipment.from === 'basse_rive' && shipment.to === 'hautes_tiges' && shipment.good === 'papier' && shipment.amount === 2),
    'finished paper leaves Basse-Rive for the construction village');
  check(paperContract, 'the finished paper shipment is recorded as a paid inter-village trade contract');
  check(villages.isVillageWorld(world), 'the six-day production chain preserves all economic invariants');
}

// A saved work order is persistent, and legacy worlds migrate without losing their warehouse stocks.
{
  const world = villages.advanceVillageWorld(villages.initialVillageWorld(), 1, 8);
  const restored = villages.normalizeVillageWorld(JSON.parse(JSON.stringify(world)));
  equal(restored.residents.find(item => item.id === 'oren').workTask?.stage, 'collecting', 'work order survives save normalization');
  check(restored.settlements.basse_rive.marketStock !== undefined, 'market shelf exists after normalization');
  check(villages.isVillageWorld(restored), 'normalized active-work world is valid');
  const legacy = JSON.parse(JSON.stringify(world));
  for (const settlement of Object.values(legacy.settlements)) delete settlement.marketStock;
  for (const resident of legacy.residents) delete resident.workTask;
  const migrated = villages.normalizeVillageWorld(legacy);
  check(Object.values(migrated.settlements).every(settlement => settlement.marketStock !== undefined), 'old settlements receive empty market shelves');
  check(villages.isVillageWorld(migrated), 'legacy world remains save-compatible');
}

console.log(`Workshop economy check: ${assertions} assertions passed; reserved inputs, staged production, physical co-products, market restock, household sale and save migration verified.`);
