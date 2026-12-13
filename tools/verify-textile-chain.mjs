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
const { createDefaultMaterialLedger, isMaterialLedgerState } = require(path.join(root, 'src/simulation/materialLedger.ts'));
const { initialVillageWorld, isVillageWorld } = require(path.join(root, 'src/simulation/villages.ts'));
const { syncWorkshopLedgerTransitions } = require(path.join(root, 'src/simulation/workshopLedgerBridge.ts'));
let assertions = 0;
function check(value, message) { assert.ok(value, message); assertions += 1; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions += 1; }

// Run the actual economic loop: Val-Morne teillage -> physical freight -> Basse-Rive spinning -> weaving.
{
  let economy = initialEconomy();
  const basseRive = economy.community.settlements.basse_rive;
  basseRive.stock.fibre = 0;
  basseRive.stock.fil = 0;
  basseRive.stock.toile = 0;
  // Chènevotte remains aggregate until the ecological compost consumer is migrated;
  // dust is the physical teillage co-product in this vertical.
  basseRive.stock.chenevotte = 0;
  basseRive.stock.poussiere_chanvre = 0;
  // Isolate the textile line from the neighbouring rope-maker and tailor, so the
  // scenario measures the intended chain rather than competition for its inputs.
  for (const id of ['edda', 'ravi']) economy.community.residents.find(resident => resident.id === id).profession = 'habitant';

  let shipmentId = null;
  let transitSaveVerified = false;
  let physicalArrivalVerified = false;
  let spinningCompleted = false;
  let weavingCompleted = false;
  const coProductShipmentIds = new Map();
  const coProductDelivered = new Set();
  let paperConsumedPhysicalCoProducts = false;
  for (let tick = 0; tick < 190; tick += 1) {
    economy = advanceEconomyHour(economy);
    for (const good of ['chenevotte', 'poussiere_chanvre']) {
      const shipment = economy.community.shipments.find(item => item.good === good
        && item.from === 'val_morne' && !coProductShipmentIds.has(good)
        && (good === 'poussiere_chanvre' ? Boolean(item.physicalAllocations?.length) : !item.physicalAllocations?.length));
      if (shipment && !coProductShipmentIds.has(good)) {
        coProductShipmentIds.set(good, shipment.id);
        if (good === 'poussiere_chanvre') {
          const cargo = economy.logistics.locations[`shipment-cargo-${shipment.id}`];
          check(Boolean(cargo), 'teillage dust is represented by a physical transit location');
          equal(cargo.stock[good], shipment.physicalAllocations.reduce((sum, source) => sum + source.amount, 0), 'dust cargo is transferred into transit exactly once');
        } else {
          check(!shipment.physicalAllocations?.length, 'chènevotte remains aggregate while the compost consumer is not ledger-backed');
        }
      }
      for (const [material, id] of coProductShipmentIds) {
        const current = economy.community.shipments.find(item => item.id === id);
        if (material === 'poussiere_chanvre' ? current?.physicalDelivered : current?.returning) coProductDelivered.add(material);
      }
    }
    const papermaker = economy.community.residents.find(resident => resident.profession === 'papetier' && resident.workTask?.recipeId === 'paper_pulp');
    if (papermaker?.workTask?.inputAllocations) {
      const shives = papermaker.workTask.inputAllocations.chenevotte?.aggregate ?? 0;
      const dust = papermaker.workTask.inputAllocations.poussiere_chanvre?.physical.reduce((sum, source) => sum + source.amount, 0) ?? 0;
      paperConsumedPhysicalCoProducts ||= shives > 0 && dust > 0;
    }
    const fibreShipment = economy.community.shipments.find(shipment => shipment.good === 'fibre' && shipment.physicalAllocations?.length);
    if (!transitSaveVerified && fibreShipment) {
      shipmentId = fibreShipment.id;
      const cargo = economy.logistics.locations[`shipment-cargo-${shipmentId}`];
      check(Boolean(cargo), 'the new fibre freight has a persistent transit location');
      equal(cargo.kind, 'transit', 'the freight cargo is represented as transit stock');
      equal(cargo.stock.fibre, 2, 'the dispatched fibre lot is transferred into transit exactly once');
      const saved = JSON.parse(JSON.stringify(economy));
      check(isEconomyState(saved), 'a JSON snapshot made while the fibre is in transit satisfies the full economy schema');
      economy = saved;
      transitSaveVerified = true;
    }
    const trackedShipment = shipmentId === null
      ? undefined
      : economy.community.shipments.find(shipment => shipment.id === shipmentId);
    if (!physicalArrivalVerified && trackedShipment?.physicalDelivered) {
      equal(economy.logistics.locations['shipment-cargo-' + shipmentId].stock.fibre ?? 0, 0,
        'the transit location is emptied when the shipment is received');
      equal(economy.logistics.locations['basse_rive-warehouse'].stock.fibre, 2,
        'the full physical fibre load is credited to Basse-Rive on arrival');
      check(Boolean(economy.logistics.transactionReceipts[`shipment-arrival-${shipmentId}`]),
        'the delivery has a durable idempotency receipt');
      physicalArrivalVerified = true;
    }
    spinningCompleted ||= economy.community.events.some(event => event.text.includes('Yuna termine filage des fibres'));
    weavingCompleted ||= economy.community.events.some(event => event.text.includes('Bram termine tissage de la toile'));
  }

  check(transitSaveVerified, 'the scenario persisted a save in the middle of physical freight');
  check(physicalArrivalVerified, 'the cargo completed its real road journey and reached Basse-Rive');
  check(spinningCompleted, 'Yuna completed at least one spinning batch after the fibre arrived');
  check(weavingCompleted, 'Bram completed at least one weaving batch after physical yarn existed');
  equal(coProductShipmentIds.size, 2, 'both teillage co-products enter the inter-village freight network');
  check(coProductDelivered.size === 2, 'both co-product shipments reached Basse-Rive (physical dust and aggregate shives)');
  check(paperConsumedPhysicalCoProducts, 'the papermaker combines aggregate shives with physically reserved dust without duplicate stock');
  const warehouse = economy.logistics.locations['basse_rive-warehouse'];
  equal(economy.community.settlements.basse_rive.stock.fil, 0,
    'spun yarn is not duplicated in the legacy aggregate stock');
  equal(economy.community.settlements.basse_rive.stock.toile, 0,
    'woven cloth is not duplicated in the legacy aggregate stock');
  check((warehouse.stock.fil ?? 0) > 0, 'remaining yarn is stored in the physical warehouse');
  check((warehouse.stock.toile ?? 0) > 0, 'remaining cloth is stored in the physical warehouse');
  check(Object.keys(economy.logistics.transactionReceipts).some(id => id.startsWith('workshop-batch-yuna:')),
    'spinning batches have durable production receipts');
  check(Object.keys(economy.logistics.transactionReceipts).some(id => id.startsWith('workshop-batch-bram:')),
    'weaving batches have durable production receipts');
  check(!economy.events.some(event => event.text.startsWith('Atelier suspendu :')),
    'the complete chain runs without ledger rollback warnings');
  check(isEconomyState(economy), 'the final chain state remains serializable and valid');
}

// A full destination is an atomic arrival failure: no cargo is lost and the same arrival can be retried.
{
  const previousWorld = initialVillageWorld();
  previousWorld.nextShipmentId = 9002;
  previousWorld.shipments.push({
    id: 9001, from: 'val_morne', to: 'basse_rive', good: 'fibre', amount: 2,
    progress: 72, duration: 73, returning: false, roadEdgeIds: [], roadDirections: [], roadDistance: 500,
    physicalAllocations: [{ locationId: 'val_morne-warehouse', amount: 2 }],
  });
  const arrivedWorld = JSON.parse(JSON.stringify(previousWorld));
  arrivedWorld.shipments[0].returning = true;
  arrivedWorld.shipments[0].progress = 0;
  const ledger = createDefaultMaterialLedger();
  ledger.locations['shipment-cargo-9001'] = {
    id: 'shipment-cargo-9001', village: 'val_morne', kind: 'transit', capacity: 2, stock: { fibre: 2 },
  };
  ledger.locations['basse_rive-warehouse'].capacity = 1;

  const blocked = syncWorkshopLedgerTransitions(previousWorld, arrivedWorld, ledger);
  check(!blocked.success, 'arrival is refused while the destination warehouse has insufficient capacity');
  equal(blocked.world, previousWorld, 'the failed arrival restores the previous community world');
  equal(blocked.ledger, ledger, 'the failed arrival restores the previous ledger');
  equal(ledger.locations['shipment-cargo-9001'].stock.fibre, 2, 'the cargo remains safely in transit after rollback');
  equal(ledger.locations['basse_rive-warehouse'].stock.fibre ?? 0, 0, 'no partial fibre reaches the full destination');
  check(!Object.hasOwn(ledger.transactionReceipts, 'shipment-arrival-9001'), 'a failed delivery does not write a success receipt');

  ledger.locations['basse_rive-warehouse'].capacity = 2;
  const retried = syncWorkshopLedgerTransitions(previousWorld, arrivedWorld, ledger);
  check(retried.success, `the same arrival succeeds when capacity is restored: ${retried.message}`);
  equal(retried.ledger.locations['shipment-cargo-9001'].stock.fibre ?? 0, 0, 'the retried transfer empties the transit cargo');
  equal(retried.ledger.locations['basse_rive-warehouse'].stock.fibre, 2, 'the retry delivers the original two units once');
  equal(retried.world.shipments[0].physicalDelivered, true, 'the shipment records its delivered state');
  check(isMaterialLedgerState(retried.ledger), 'the retried ledger satisfies its validation contract');
  check(isVillageWorld(retried.world), 'the retry result satisfies the village save contract');

  const replayed = syncWorkshopLedgerTransitions(previousWorld, arrivedWorld, retried.ledger);
  check(replayed.success, 'replaying the same arrival receipt remains successful');
  equal(replayed.ledger.locations['basse_rive-warehouse'].stock.fibre, 2, 'replaying the receipt cannot duplicate delivered fibre');
}

console.log(`Industrial physical-chain check: ${assertions} assertions passed; teillage co-products, mixed physical/aggregate freight, JSON save/recovery, downstream papermaking, spinning, weaving and capacity-safe idempotent arrival verified.`);
