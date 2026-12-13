import type { Material, Profession, Resident, Settlement, Shipment, VillageKey } from './villages';

export type WorkshopTaskStage = 'collecting' | 'hauling_in' | 'operating' | 'hauling_out';
export type WorkshopTaskTarget = 'warehouse' | 'market';
export interface WorkshopInputSource {
  locationId: string;
  amount: number;
}
export interface WorkshopInputAllocation {
  /** Units debited from the legacy settlement aggregate when the task starts. */
  aggregate: number;
  /** Units moved from physical locations into this task's workshop. */
  physical: WorkshopInputSource[];
}
export type WorkshopInputAllocations = Partial<Record<Material, WorkshopInputAllocation>>;
export interface WorkshopPhysicalStockEntry {
  total: number;
  /** Available (unreserved) quantities, in deterministic location order. */
  sources: readonly WorkshopInputSource[];
}
export type WorkshopPhysicalStock = Partial<Record<Material, WorkshopPhysicalStockEntry>>;
export type WorkshopPhysicalStockByVillage = Partial<Record<VillageKey, WorkshopPhysicalStock>>;

export interface WorkshopTask {
  id: string;
  /** Present only when this batch was started against a persisted player order. */
  orderId?: string;
  recipeId: string;
  label: string;
  stage: WorkshopTaskStage;
  inputs: Partial<Record<Material, number>>;
  /** Absent only on tasks serialized by versions before physical input allocation. */
  inputAllocations?: WorkshopInputAllocations;
  outputs: Partial<Record<Material, number>>;
  target: WorkshopTaskTarget;
  startedDay: number;
  startedHour: number;
}
export interface WorkshopRecipe {
  id: string;
  label: string;
  startHours: readonly number[];
  inputs: Partial<Record<Material, number>>;
  outputs: Partial<Record<Material, number>>;
  minimumRemaining?: Partial<Record<Material, number>>;
  target?: WorkshopTaskTarget;
}
export interface WorkshopWorldView {
  settlements: Record<VillageKey, Settlement>;
  residents: readonly Resident[];
  shipments: readonly Shipment[];
}


/**
 * Materials that must stay in the physical warehouse ledger instead of being
 * mirrored into legacy settlement counters. Fibre, teillage dust, spun yarn and
 * woven cloth are physical lots. Chènevotte intentionally remains aggregate for
 * now: circularCycle still consumes it directly from Settlement.stock during
 * composting. Moving it before that consumer migrates would silently starve the
 * compost loop and eventually the food economy. This boundary is covered by the
 * 120-day annual economy audit.
 */
const PHYSICAL_CHAIN_OUTPUTS:Readonly<Record<string,ReadonlySet<Material>>>= {
  hemp_breaking:new Set<Material>(['fibre','poussiere_chanvre']),
  spinning:new Set<Material>(['fil']),
  weaving:new Set<Material>(['toile']),
};
export function isPhysicalWorkshopOutput(recipeId:string,material:Material,target:WorkshopTaskTarget='warehouse'):boolean{
  return target==='warehouse'&&(PHYSICAL_CHAIN_OUTPUTS[recipeId]?.has(material)??false);
}

const recipe = (
  id: string,
  label: string,
  startHours: readonly number[],
  inputs: Partial<Record<Material, number>>,
  outputs: Partial<Record<Material, number>>,
  target: WorkshopTaskTarget = 'warehouse',
): WorkshopRecipe => ({ id, label, startHours, inputs, outputs, target });

/**
 * Returns a read-only stock view for recipe decisions. Physical stock is added
 * only after reservations have been subtracted by the ledger adapter.
 */
export function workshopStockView(
  settlement: Settlement,
  physicalByVillage?: WorkshopPhysicalStockByVillage,
): Settlement {
  const stock = { ...settlement.stock };
  const physical = physicalByVillage?.[settlement.id];
  if (physical) {
    for (const [material, entry] of Object.entries(physical) as [Material, WorkshopPhysicalStockEntry][]) {
      if (entry && Number.isSafeInteger(entry.total) && entry.total > 0) {
        stock[material] += entry.total;
      }
    }
  }
  return { ...settlement, stock };
}

/**
 * Allocates recipe inputs without creating a second copy: aggregate stock is
 * assigned first, then available physical lots in stable location order.
 */
export function allocateWorkshopInputs(
  inputs: Partial<Record<Material, number>>,
  settlement: Settlement,
  physicalByVillage?: WorkshopPhysicalStockByVillage,
): WorkshopInputAllocations | null {
  const physical = physicalByVillage?.[settlement.id] ?? {};
  const allocations: WorkshopInputAllocations = {};
  for (const [material, amount] of Object.entries(inputs) as [Material, number][]) {
    if (!Number.isSafeInteger(amount) || amount <= 0) return null;
    const aggregate = Math.min(settlement.stock[material] ?? 0, amount);
    let remaining = amount - aggregate;
    const sources: WorkshopInputSource[] = [];
    const candidates = [...(physical[material]?.sources ?? [])]
      .filter(source => typeof source.locationId === 'string' && Number.isSafeInteger(source.amount) && source.amount > 0)
      .sort((a, b) => a.locationId.localeCompare(b.locationId));
    for (const source of candidates) {
      if (remaining <= 0) break;
      const take = Math.min(remaining, source.amount);
      if (take > 0) sources.push({ locationId: source.locationId, amount: take });
      remaining -= take;
    }
    if (remaining > 0) return null;
    allocations[material] = { aggregate, physical: sources };
  }
  return allocations;
}

function makeFarmerRecipe(settlement: Settlement, committedHarvest: number): WorkshopRecipe | null {
  const fertility = settlement.ecology?.soil ?? 70;
  const yieldFactor = fertility < 25 ? 1 : fertility < 50 ? 2 : 3;
  const stalkTarget = settlement.id === 'val_morne' ? 34 : 12;
  const remainingCapacity = Math.max(0, stalkTarget - settlement.stock.tige_chanvre - committedHarvest);
  const stalkOutput = Math.min(yieldFactor, remainingCapacity);
  // Never consume seed, compost and water for a harvest that would only create
  // zero-valued stalks while the field's storage target is already reached.
  if (stalkOutput < 1) return null;
  return recipe('hemp_harvest', 'récolte et tri des tiges de chanvre', [6, 10],
    { chanvre_graine: 1, compost: 1, eau: 2 },
    { tige_chanvre: stalkOutput, chanvre_graine: 1, fumier: 1 });
}

/** Independent food field: one grain seed is replanted and the harvest is stored as grain.
 * This cycle is deliberately independent of hemp stalk capacity and co-products.
 */
function makeFoodCropRecipe(settlement: Settlement): WorkshopRecipe | null {
  const seedReserve = 1;
  if (settlement.stock.ble < seedReserve + 1) return null;
  const targetStock = Math.max(24, settlement.population * 3);
  if (settlement.stock.ble >= targetStock) return null;
  const fertility = settlement.ecology?.soil ?? 70;
  const yieldAmount = fertility < 25 ? 6 : fertility < 50 ? 8 : 10;
  return recipe('food_grain_harvest', 'récolte vivrière indépendante', [6, 10],
    { ble: 1, compost: 1, eau: 2 },
    { ble: yieldAmount, fumier: 1 });
}

export interface MarketRestockPlan {
  good: Material;
  amount: number;
  demand: number;
  shelfStock: number;
  availableStock: number;
  targetStock: number;
  score: number;
}

interface MarketRestockCandidate {
  good: Material;
  target: number;
  reserve: number;
  priority: number;
}

const MARKET_RESTOCK_CANDIDATES: Readonly<Record<VillageKey, readonly MarketRestockCandidate[]>> = {
  val_morne: [
    { good: 'pain', target: 4, reserve: 5, priority: 10 },
    { good: 'savon', target: 3, reserve: 1, priority: 8 },
    { good: 'baume', target: 2, reserve: 0, priority: 7 },
    { good: 'vetement_occasion', target: 2, reserve: 0, priority: 6 },
    { good: 'huile_chanvre', target: 2, reserve: 1, priority: 3 },
    { good: 'chanvre_graine', target: 3, reserve: 8, priority: 1 },
  ],
  basse_rive: [
    { good: 'pain', target: 5, reserve: 5, priority: 10 },
    { good: 'savon', target: 3, reserve: 1, priority: 8 },
    { good: 'vetement_occasion', target: 2, reserve: 1, priority: 7 },
    { good: 'toile', target: 3, reserve: 3, priority: 4 },
    { good: 'papier', target: 3, reserve: 2, priority: 3 },
    { good: 'corde', target: 2, reserve: 3, priority: 2 },
  ],
  hautes_tiges: [
    { good: 'bloc_chanvre', target: 3, reserve: 2, priority: 5 },
    { good: 'corde', target: 3, reserve: 2, priority: 4 },
    { good: 'panneau', target: 2, reserve: 0, priority: 3 },
    { good: 'vetement_occasion', target: 2, reserve: 0, priority: 8 },
    { good: 'papier', target: 2, reserve: 2, priority: 2 },
    { good: 'isolant_chanvre', target: 2, reserve: 1, priority: 1 },
  ],
};

/**
 * Demand-weighted, solvency-neutral restock planner.
 *
 * Only existing settlement stock can move to the shelf. The planner protects
 * recipe and household reserves, caps each batch at three units and ranks
 * goods using recent actionable demand before the baseline assortment score.
 * No money or goods are created by this selection function.
 */
export function chooseMarketRestockPlan(
  village: VillageKey,
  settlement: Pick<Settlement, 'stock' | 'marketStock' | 'marketDemand'>,
): MarketRestockPlan | null {
  const shelf = settlement.marketStock ?? {};
  const demandQueue = settlement.marketDemand ?? {};
  let best: MarketRestockPlan | null = null;

  for (const candidate of MARKET_RESTOCK_CANDIDATES[village]) {
    const shelfStock = Math.max(0, Math.floor(shelf[candidate.good] ?? 0));
    const deficit = Math.max(0, candidate.target - shelfStock);
    const availableStock = Math.max(0, Math.floor(settlement.stock[candidate.good] ?? 0) - candidate.reserve);
    const amount = Math.min(3, deficit, availableStock);
    if (amount < 1) continue;

    const demand = Math.max(0, Math.min(24, Math.floor(demandQueue[candidate.good] ?? 0)));
    const score = demand * 16
      + (shelfStock === 0 ? 12 : 0)
      + Math.min(3, deficit) * 2
      + candidate.priority;
    const plan: MarketRestockPlan = {
      good: candidate.good,
      amount,
      demand,
      shelfStock,
      availableStock,
      targetStock: candidate.target,
      score,
    };
    if (!best || plan.score > best.score
      || (plan.score === best.score && plan.good.localeCompare(best.good, 'en') < 0)) best = plan;
  }
  return best;
}

function makeMerchantRecipe(resident: Pick<Resident, 'village'>, settlement: Settlement, hour: number): WorkshopRecipe | null {
  if (hour !== 9 && hour !== 14) return null;
  const plan = chooseMarketRestockPlan(resident.village, settlement);
  if (!plan) return null;
  return recipe(`market_restock_${plan.good}`, `approvisionnement de l'étal en ${plan.good.replaceAll('_', ' ')}`,
    [hour], { [plan.good]: plan.amount }, { [plan.good]: plan.amount }, 'market');
}

/** Selects one physically staged work order for the resident's current shift. */
export function chooseWorkshopRecipe(
  resident: Pick<Resident, 'id' | 'profession' | 'village'>,
  settlement: Settlement,
  world: WorkshopWorldView,
  hour: number,
  physicalByVillage?: WorkshopPhysicalStockByVillage,
): WorkshopRecipe | null {
  const availableSettlement = workshopStockView(settlement, physicalByVillage);
  const inTransit = (to: VillageKey, good: Material) => world.shipments
    .filter(shipment => !shipment.returning && shipment.to === to && shipment.good === good)
    .reduce((sum, shipment) => sum + shipment.amount, 0);
  let candidate: WorkshopRecipe | null = null;
  switch (resident.profession as Profession) {
    case 'cultivateur':
      if (hour === 6 || hour === 10) {
        if (resident.id === 'mara') {
          const committed = world.residents
            .filter(item => item.village === resident.village && item.workTask?.recipeId === 'hemp_harvest')
            .reduce((sum, item) => sum + (item.workTask?.outputs.tige_chanvre ?? 0), 0);
          candidate = makeFarmerRecipe(availableSettlement, committed);
        } else {
          candidate = makeFoodCropRecipe(availableSettlement);
        }
      }
      break;
    case 'herboriste':
      // Val-Morne has no dedicated merchant. Tess keeps her herbal production
      // shifts and lends one additional morning slot to the village market.
      // Villages with a merchant retain the specialist's original schedule.
      if (hour === 9 && !world.residents.some(item => item.village === resident.village && item.profession === 'marchand')) {
        candidate = makeMerchantRecipe(resident, availableSettlement, hour);
      } else if (hour === 10) candidate = recipe('herbal_balm', 'préparation du baume de chanvre', [10], { huile_chanvre: 1, eau: 1 }, { baume: 1 });
      else if (hour === 8 || hour === 14) candidate = recipe('herbal_soap', 'fabrication du savon', [8, 14], { huile_chanvre: 1, eau: 1 }, { savon: 1 });
      break;
    case 'pressier':
      candidate = recipe('oil_press', 'pressage des graines en huile', [8, 14], { chanvre_graine: 2 }, { huile_chanvre: 2 });
      break;
    case 'teilleur':
      candidate = recipe('hemp_breaking', 'teillage et séparation des fibres', [8, 14], { tige_chanvre: 2 }, { fibre: 2, chenevotte: 2, poussiere_chanvre: 1 });
      break;
    case 'meunier':
      // Keep one grain seed in the village reserve; milling must not consume the next crop.
      if (availableSettlement.stock.ble >= 4) candidate = recipe('flour_milling', 'mouture du blé', [6, 9, 14, 15], { ble: 2 }, { farine: 1 });
      break;
    case 'papetier':
      candidate = recipe('paper_pulp', 'pressage des feuilles de papier', [9], { poussiere_chanvre: 1, chenevotte: 1, eau: 1 }, { papier: 3 });
      break;
    case 'boulanger':
      candidate = recipe('bakery_bread', 'cuisson du pain', [9, 15], { farine: 1 }, { pain: 3 });
      break;
    case 'fileuse':
      candidate = recipe('spinning', 'filage des fibres', [9, 15], { fibre: 2 }, { fil: 4 });
      break;
    case 'tisserand':
      candidate = recipe('weaving', 'tissage de la toile', [9, 15], { fil: 2 }, { toile: 2 });
      break;
    case 'cordier': {
      const highTiges = workshopStockView(world.settlements.hautes_tiges, physicalByVillage);
      const ropeInTransit = inTransit('hautes_tiges', 'corde');
      if (hour === 8 || hour === 14) {
        if (availableSettlement.stock.corde < 8 || highTiges.stock.corde + ropeInTransit < 4) {
          candidate = recipe('rope_making', 'torsion des fibres en corde', [8, 14], { fibre: 2 }, { corde: 1 });
        }
      }
      break;
    }
    case 'tailleur':
      if ((hour === 8 || hour === 14) && availableSettlement.stock.vetement < 32) {
        candidate = recipe('tailoring', 'confection des vêtements', [8, 14], { toile: 2, fil: 2 }, { vetement: 2 });
      }
      break;
    case 'macon': {
      if (hour === 9 || hour === 15) {
        if (availableSettlement.housing < availableSettlement.population || availableSettlement.stock.bloc_chanvre < 8) {
          candidate = recipe('hemp_lime_blocks', 'moulage des blocs chanvrelime', [9, 15], { chenevotte: 1, chaux: 1, eau: 1 }, { bloc_chanvre: 2 });
        } else if (availableSettlement.stock.poussiere_chanvre >= 1 && availableSettlement.stock.chenevotte >= 1) {
          candidate = recipe('hemp_insulation', 'préparation de l’isolant de chanvre', [9, 15], { poussiere_chanvre: 1, chenevotte: 1, eau: 1 }, { isolant_chanvre: 2 });
        }
      }
      break;
    }
    case 'artisan':
      if (hour === 8 || hour === 14) {
        if (availableSettlement.stock.manche_outil < 4
          && availableSettlement.stock.tige_chanvre >= 1 && availableSettlement.stock.corde >= 1) {
          // Tool handles are a required construction-chain reserve. Produce
          // that minimum before optional insulation or the panel queue.
          candidate = recipe('tool_handles', 'fabrication des manches et éléments de charpente', [8, 14], { tige_chanvre: 1, corde: 1 }, { manche_outil: 1, element_charpente: 1 });
        } else if (availableSettlement.housing < availableSettlement.population && availableSettlement.stock.panneau < 1 && availableSettlement.stock.corde > 2) {
          candidate = recipe('hemp_panels', 'assemblage des panneaux de construction', [8, 14], { bloc_chanvre: 1, corde: 1, fibre: 1 }, { panneau: 1 });
        } else if (availableSettlement.stock.poussiere_chanvre >= 1 && availableSettlement.stock.chenevotte >= 1) {
          candidate = recipe('hemp_insulation', 'préparation de l’isolant de chanvre', [8, 14], { poussiere_chanvre: 1, chenevotte: 1, eau: 1 }, { isolant_chanvre: 2 });
        }
      }
      break;
    case 'tavernier':
      candidate = recipe('tavern_bread', 'cuisson du pain pour la taverne', [10, 14], { farine: 1 }, { pain: 3 });
      break;
    case 'carrier':
      if (hour === 8 && availableSettlement.stock.pierre_calcaire < 2) {
        candidate = recipe('quarry_stone', 'extraction de la pierre calcaire', [8], {}, { pierre_calcaire: 2 });
      } else if (hour === 14) {
        const highTiges = workshopStockView(world.settlements.hautes_tiges, physicalByVillage);
        const localReserve = availableSettlement.stock.chaux < 8;
        const remoteDemand = highTiges.stock.chaux + inTransit('hautes_tiges', 'chaux') < 20;
        if (localReserve || remoteDemand) candidate = recipe('lime_kiln', 'cuisson de la chaux au combustible de chanvre', [14], { pierre_calcaire: 1, tige_chanvre: 1 }, { chaux: 2 });
      }
      break;
    case 'marchand':
      candidate = makeMerchantRecipe(resident, availableSettlement, hour);
      break;
    default:
      break;
  }
  return candidate && candidate.startHours.includes(hour) ? candidate : null;
}

export function missingWorkshopInputs(settlement: Settlement, recipe: WorkshopRecipe): Material[] {
  return (Object.entries(recipe.inputs) as [Material, number][])
    .filter(([good, amount]) => settlement.stock[good] < amount)
    .map(([good]) => good);
}

export function formatWorkshopGoods(goods: Partial<Record<Material, number>>): string {
  return Object.entries(goods).filter(([, amount]) => (amount ?? 0) > 0)
    .map(([good, amount]) => `${amount} ${good.replaceAll('_', ' ')}`).join(', ');
}
