import {
  availableMaterial,
  exportPhysicalMaterial,
  type MaterialLedgerState,
  type PhysicalExportAllocation,
} from './materialLedger';
import { BASE_MATERIAL_PRICES, type Material, type VillageKey, type VillageWorld } from './villages';

/** A completed sale to the external regional buyer; it is not an inter-village Shipment. */
export interface RegionalPhysicalExportRecord {
  id: string;
  day: number;
  hour: 18;
  village: VillageKey;
  material: Material;
  amount: number;
  unitPrice: number;
  revenue: number;
  allocations: PhysicalExportAllocation[];
  status: 'settled';
}

export interface RegionalPhysicalExportResult {
  world: VillageWorld;
  ledger: MaterialLedgerState;
  exports: RegionalPhysicalExportRecord[];
  success: boolean;
  sold: boolean;
  message: string;
}

const EXPORT_VILLAGE: VillageKey = 'basse_rive';
const EXPORT_MATERIAL: Material = 'toile';
const EXPORT_RESERVE = 4;
const MAX_EXPORT_PER_MARKET_DAY = 3;
const roundMoney = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;
const cloneWorld = (world: VillageWorld): VillageWorld => JSON.parse(JSON.stringify(world)) as VillageWorld;

/**
 * One physical export tranche: Basse-Rive's woven cloth leaves warehouse/loading
 * bay stock for the external buyer. Other goods remain on the historical aggregate
 * export path until they have their own explicit migration.
 */
export function exportRegionalPhysicalSurplus(
  worldInput: VillageWorld,
  ledgerInput: MaterialLedgerState,
  previousExports: readonly RegionalPhysicalExportRecord[] = [],
  day: number,
  hour: number,
): RegionalPhysicalExportResult {
  const noSale = (message: string): RegionalPhysicalExportResult => ({
    world: worldInput,
    ledger: ledgerInput,
    exports: [...previousExports],
    success: true,
    sold: false,
    message,
  });
  if (!Number.isSafeInteger(day) || day < 1 || hour !== 18) return noSale('Aucune fenêtre de vente régionale.');
  if (!Number.isFinite(worldInput.regionalTreasury) || worldInput.regionalTreasury <= 0) return noSale('La caisse régionale est vide ou invalide.');

  const transactionId = `regional-export-${day}-${EXPORT_VILLAGE}-${EXPORT_MATERIAL}`;
  if (previousExports.some(record => record.id === transactionId)) {
    return noSale('Cette vente régionale est déjà présente dans l’historique.');
  }

  const locations = Object.values(ledgerInput.locations)
    .filter(location => location.village === EXPORT_VILLAGE
      && (location.kind === 'warehouse' || location.kind === 'loading_bay'))
    .sort((a, b) => a.id.localeCompare(b.id));
  const freeByLocation = locations.map(location => ({
    locationId: location.id,
    amount: availableMaterial(ledgerInput, location.id, EXPORT_MATERIAL),
  })).filter(source => source.amount > 0);
  const available = freeByLocation.reduce((sum, source) => sum + source.amount, 0);
  const surplus = Math.max(0, available - EXPORT_RESERVE);
  if (surplus < 1) return noSale('Aucun surplus physique de toile exportable après réserves et engagements ateliers.');

  const settlement = worldInput.settlements[EXPORT_VILLAGE];
  if (!settlement) return noSale('Le comptoir exportateur est introuvable.');
  const listedPrice = settlement.prices[EXPORT_MATERIAL] ?? BASE_MATERIAL_PRICES[EXPORT_MATERIAL];
  if (!Number.isFinite(listedPrice) || listedPrice <= 0) return noSale('Le prix régional de la toile est invalide.');
  const unitPrice = Math.max(1, Math.round(listedPrice * 0.9));
  const amount = Math.min(MAX_EXPORT_PER_MARKET_DAY, surplus, Math.floor(worldInput.regionalTreasury / unitPrice));
  if (amount < 1) return noSale('La caisse régionale ne peut pas financer une unité de toile.');
  const revenue = amount * unitPrice;

  let remaining = amount;
  const allocations: PhysicalExportAllocation[] = [];
  for (const source of freeByLocation) {
    if (remaining <= 0) break;
    const claimed = Math.min(remaining, source.amount);
    allocations.push({ locationId: source.locationId, amount: claimed });
    remaining -= claimed;
  }
  if (remaining !== 0) return noSale('Export refusé : les allocations physiques ne couvrent pas la quantité calculée.');

  const exported = exportPhysicalMaterial(ledgerInput, {
    transactionId,
    village: EXPORT_VILLAGE,
    material: EXPORT_MATERIAL,
    amount,
    allocations,
  });
  if (!exported.success) {
    return {
      world: worldInput,
      ledger: ledgerInput,
      exports: [...previousExports],
      success: false,
      sold: false,
      message: exported.message,
    };
  }
  // A ledger receipt can outlive a partially damaged/hand-edited history array.
  // A duplicate receipt is never paid again; it is not silently repaired financially.
  if (exported.duplicate) return noSale('Reçu d’export déjà enregistré : aucun second paiement.');

  const world = cloneWorld(worldInput);
  const seller = world.settlements[EXPORT_VILLAGE];
  seller.treasury = roundMoney(seller.treasury + revenue);
  world.regionalTreasury = roundMoney(world.regionalTreasury - revenue);
  world.totalExports += amount;
  world.totalExportRevenue = roundMoney(world.totalExportRevenue + revenue);
  world.events.unshift({
    id: world.nextEventId++,
    day,
    hour,
    text: `${seller.name} exporte ${amount} toile(s) depuis ses entrepôts vers le comptoir régional : +${revenue} jetons réglés.`,
    kind: 'trade',
  });
  world.events = world.events.slice(0, 36);

  const record: RegionalPhysicalExportRecord = {
    id: transactionId,
    day,
    hour: 18,
    village: EXPORT_VILLAGE,
    material: EXPORT_MATERIAL,
    amount,
    unitPrice,
    revenue,
    allocations: allocations.map(source => ({ ...source })),
    status: 'settled',
  };
  return {
    world,
    ledger: exported.state,
    exports: [...previousExports, record],
    success: true,
    sold: true,
    message: 'Vente physique réglée; stock, trésoreries, reçu et historique mis à jour.',
  };
}

/** Runtime/save-data validation; optional export history keeps v12 saves compatible. */
export function isRegionalPhysicalExportRecord(value: unknown): value is RegionalPhysicalExportRecord {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const record = value as RegionalPhysicalExportRecord;
  if (typeof record.id !== 'string' || !Number.isSafeInteger(record.day) || record.day < 1
    || record.id !== `regional-export-${record.day}-basse_rive-toile` || record.hour !== 18
    || record.village !== EXPORT_VILLAGE || record.material !== EXPORT_MATERIAL
    || !Number.isSafeInteger(record.amount) || record.amount < 1 || record.amount > MAX_EXPORT_PER_MARKET_DAY
    || !Number.isSafeInteger(record.unitPrice) || record.unitPrice < 1
    || record.revenue !== record.amount * record.unitPrice || record.status !== 'settled'
    || !Array.isArray(record.allocations) || record.allocations.length < 1) return false;
  const ids = new Set<string>();
  let total = 0;
  for (const allocation of record.allocations) {
    if (!allocation || typeof allocation.locationId !== 'string'
      || !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/.test(allocation.locationId)
      || !Number.isSafeInteger(allocation.amount) || allocation.amount <= 0 || ids.has(allocation.locationId)) return false;
    ids.add(allocation.locationId);
    total += allocation.amount;
  }
  return total === record.amount;
}

/** Confirms that the persisted history entry is backed by the exact ledger receipt and consumed source reservations. */
export function isRegionalPhysicalExportConsistent(
  record: RegionalPhysicalExportRecord,
  ledger: MaterialLedgerState,
): boolean {
  const allocations = [...record.allocations].sort((a, b) => a.locationId.localeCompare(b.locationId));
  const signature = JSON.stringify({
    operation: 'regional_physical_export', village: record.village,
    material: record.material, amount: record.amount, allocations,
  });
  if (ledger.transactionReceipts[record.id] !== signature) return false;
  return allocations.every((allocation, index) => {
    const location = ledger.locations[allocation.locationId];
    const reservationId = `export-reserve-${record.id.slice(0, 76)}-${index}`;
    const reservation = ledger.reservations[reservationId];
    return Boolean(location && location.village === record.village
      && (location.kind === 'warehouse' || location.kind === 'loading_bay')
      && reservation && reservation.locationId === allocation.locationId
      && reservation.material === record.material && reservation.amount === allocation.amount
      && reservation.status === 'consumed');
  });
}
