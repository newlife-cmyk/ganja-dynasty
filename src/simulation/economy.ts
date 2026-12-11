import { MATERIALS, initialVillageWorld, advanceVillageWorld, isVillageWorld, type VillageWorld } from './villages';
import { createDefaultMaterialLedger, getReservedMaterialAmount, isMaterialLedgerState, type MaterialLedgerState } from './materialLedger';
import { syncWorkshopLedgerTransitions } from './workshopLedgerBridge';
import { exportRegionalPhysicalSurplus, isRegionalPhysicalExportConsistent, isRegionalPhysicalExportRecord, type RegionalPhysicalExportRecord } from './regionalExports';
import type { WorkshopPhysicalStockByVillage } from './workshopProduction';
import { assertValidWorkshopIncidentSchedule, type WorkshopIncident } from './workshopIncidents';
export type GoodId = 'ble' | 'farine' | 'pain';
export type VillageId = 'val_morne' | 'basse_rive';
export interface VillageState {
  id: VillageId;
  name: string;
  stock: Record<GoodId, number>;
  population: number;
  prosperity: number;
}
export interface TradeState { active: boolean; cargo: number; good: GoodId; from: VillageId; to: VillageId; progress: number; trips: number; }
export interface EconomyEvent { id: number; day: number; hour: number; text: string; kind: 'production'|'transformation'|'trade'|'consumption'|'warning'; }
export interface EconomyState {
  hour: number;
  day: number;
  villages: Record<VillageId, VillageState>;
  caravan: TradeState;
  eatenBread: number;
  unfedRations: number;
  totalWheatHarvested: number;
  totalFlourMilled: number;
  totalBreadBaked: number;
  events: EconomyEvent[];
  nextEventId: number;
  community: VillageWorld;
  /** Persisted physical storage layer; workshop selection now combines aggregate stocks with unreserved warehouse/loading-bay lots. */
  logistics: MaterialLedgerState;
  /** Optional for compatibility with existing v12 saves; physical regional sales are durable records. */
  physicalExports?: RegionalPhysicalExportRecord[];
}
/**
 * Build a recipe-facing stock index from unreserved warehouse/loading-bay lots.
 *
 * Important: `availableMaterial()` is ideal for individual queries, but internally
 * it scans every reservation. Calling it once per (location × material) made the
 * hourly economy tick O(locations × materials × reservations), which became the
 * dominant cost in long simulations. Aggregate active reservations once, then
 * resolve all stock entries in O(reservations + locations × materials).
 */
const workshopPhysicalStockCache = new WeakMap<MaterialLedgerState, WorkshopPhysicalStockByVillage>();
export function getWorkshopPhysicalStock(ledger:MaterialLedgerState):WorkshopPhysicalStockByVillage{
 const cached=workshopPhysicalStockCache.get(ledger);
 if(cached)return cached;
 const result:WorkshopPhysicalStockByVillage={
  val_morne:{},basse_rive:{},hautes_tiges:{},
 };
 const locations=Object.values(ledger.locations)
  .filter(location=>location.kind==='warehouse'||location.kind==='loading_bay')
  .sort((a,b)=>a.id.localeCompare(b.id));
 for(const location of locations){
  for(const material of MATERIALS){
   const amount=Math.max(0,(location.stock[material]??0)-getReservedMaterialAmount(ledger,location.id,material));
   if(amount<=0)continue;
   const village=result[location.village]!;
   const entry=village[material]??(village[material]={total:0,sources:[]});
   entry.total+=amount;
   (entry.sources as {locationId:string;amount:number}[]).push({locationId:location.id,amount});
  }
 }
 // Ledger snapshots are immutable. Reuse this deterministic projection until
 // the next reservation or stock transaction returns a different snapshot.
 workshopPhysicalStockCache.set(ledger,result);
 return result;
}

export const initialEconomy = (): EconomyState => ({
  hour: 6, day: 1,
  villages: {
    val_morne: { id:'val_morne', name:'Val-Morne', stock:{ble:18,farine:2,pain:10}, population:12, prosperity:52 },
    basse_rive: { id:'basse_rive', name:'Basse-Rive', stock:{ble:2,farine:3,pain:8}, population:14, prosperity:48 },
  },
  caravan:{active:false,cargo:0,good:'ble',from:'val_morne',to:'basse_rive',progress:0,trips:0},
  eatenBread:0,unfedRations:0,totalWheatHarvested:0,totalFlourMilled:0,totalBreadBaked:0,events:[],nextEventId:1,community:initialVillageWorld(),logistics:createDefaultMaterialLedger(),physicalExports:[],
});
const clampStock = (n:number) => Math.max(0, Math.min(9999, Math.floor(n)));
function event(s:EconomyState, text:string, kind:EconomyEvent['kind']) {
  s.events.unshift({id:s.nextEventId++,day:s.day,hour:s.hour,text,kind});
  s.events=s.events.slice(0,24);
}
/** Optional migrations that move a village meal service from aggregate rations to physical ItemEntity pantries. */
export interface EconomySimulationOptions { physicalFoodVillages?: readonly ('val_morne'|'basse_rive'|'hautes_tiges')[]; }
/** One deterministic in-game hour. All conversions consume their inputs atomically. */
export function advanceEconomyHour(input:EconomyState,incidents?:readonly WorkshopIncident[],options:EconomySimulationOptions={}):EconomyState {
  if(incidents!==undefined)assertValidWorkshopIncidentSchedule(incidents);
  // Copy only the mutable legacy economy projections here. The village world
  // and physical ledger are immutable inputs to their own transactional
  // adapters below; deep-cloning the growing ledger on every hour made long
  // simulations quadratic in the number of idempotency receipts.
  const s:EconomyState={
    ...input,
    villages:Object.fromEntries(Object.entries(input.villages).map(([id,village])=>[
      id,{...village,stock:{...village.stock}},
    ])) as EconomyState['villages'],
    caravan:{...input.caravan},
    events:input.events.map(item=>({...item})),
    community:input.community,
    logistics:input.logistics,
    physicalExports:[...(input.physicalExports??[])],
  };
  s.physicalExports ??= [];
  s.hour += 1;
  if(s.hour>=24){s.hour=0;s.day+=1;}
  const farm=s.villages.val_morne;
  const mill=s.villages.basse_rive;
  // Farm yields 3 sacks every 3 hours; the fifth day is a crop-rest / bad-weather day.
  const productionWindow=s.hour%3===0;
  const harvest=productionWindow?(s.day%5===0?0:3):0;
  farm.stock.ble=clampStock(farm.stock.ble+harvest);
  s.totalWheatHarvested+=harvest;
  if(harvest>0)event(s,`Val-Morne récolte ${harvest} sac de blé. Stock : ${farm.stock.ble}.`,'production');
  // Mill: 2 wheat -> 1 flour, one batch every three hours (eight batches per day).
  const millBatches=productionWindow?Math.min(1,Math.floor(mill.stock.ble/2)):0;
  if(millBatches>0){mill.stock.ble-=millBatches*2;mill.stock.farine+=millBatches;s.totalFlourMilled+=millBatches;event(s,`Le moulin transforme ${millBatches*2} blés en ${millBatches} farines.`,'transformation');}
  // Bakery: 1 flour -> 2 loaves, one batch every three hours.
  const bakeBatches=productionWindow?Math.min(1,mill.stock.farine):0;
  if(bakeBatches>0){mill.stock.farine-=bakeBatches;mill.stock.pain+=bakeBatches*2;s.totalBreadBaked+=bakeBatches*2;event(s,`La boulangerie cuit ${bakeBatches*2} pains.`,'transformation');}
  // One loaf feeds four residents. Meal rations are allocated by population at fixed local meal times.
  const meals:[number,VillageId,number,string][]=[
    [7,'val_morne',2,'Petit-déjeuner des familles de Val-Morne'],
    [8,'basse_rive',3,'Petit-déjeuner à la Taverne du Pont'],
    [13,'val_morne',2,'Déjeuner des familles de Val-Morne'],
    [13,'basse_rive',3,'Déjeuner à la Taverne du Pont'],
    [18,'val_morne',2,'Souper des familles de Val-Morne'],
    [19,'basse_rive',2,'Abel, le meunier, et un voisin mangent à la Taverne du Pont'],
    [22,'basse_rive',2,'Derniers pains servis aux voyageurs de passage'],
  ];
  const physicalFoodVillages = new Set(options.physicalFoodVillages ?? []);
  for(const [mealHour,villageId,demand,label] of meals){
    if(s.hour!==mealHour || physicalFoodVillages.has(villageId))continue;
    const village=s.villages[villageId]; const served=Math.min(demand,village.stock.pain);
    village.stock.pain-=served; s.eatenBread+=served;
    const missed=demand-served;
    if(missed>0){s.unfedRations+=missed;village.prosperity=Math.max(0,village.prosperity-2*missed);event(s,`${label} : ${served}/${demand} pains servis, ${missed} ration(s) manquante(s).`,'warning');}
    else {village.prosperity=Math.min(100,village.prosperity+0.15);event(s,`${label} : ${served} pains consommés par les habitants.`,'consumption');}
  }
  // Caravan: 2 wheat outward every three hours; every return leg brings one loaf home.
  if(s.caravan.active){
    s.caravan.progress=Math.min(3,s.caravan.progress+1);
    if(s.caravan.progress>=3){
      if(s.caravan.to==='basse_rive'){
        mill.stock.ble=clampStock(mill.stock.ble+s.caravan.cargo);
        event(s,`La caravane livre ${s.caravan.cargo} sacs de blé à Basse-Rive. Le moulin peut continuer.`,'trade');
        const returnCargo=s.caravan.trips%4!==3?Math.min(1,mill.stock.pain):0;
        if(returnCargo>0){mill.stock.pain-=returnCargo;s.caravan={...s.caravan,active:true,cargo:returnCargo,good:'pain',from:'basse_rive',to:'val_morne',progress:0};event(s,`La caravane repart vers Val-Morne avec ${returnCargo} pain pour les familles.`,'trade');}
        else s.caravan={...s.caravan,active:false,cargo:0,progress:0,trips:s.caravan.trips+1};
      } else {
        farm.stock.pain=clampStock(farm.stock.pain+s.caravan.cargo);
        event(s,`La caravane livre ${s.caravan.cargo} pain à Val-Morne. Les familles seront approvisionnées.`,'trade');
        s.caravan={...s.caravan,active:false,cargo:0,progress:0,trips:s.caravan.trips+1};
      }
    }
  }
  if(!s.caravan.active && productionWindow && farm.stock.ble>=2){
    farm.stock.ble-=2;s.caravan={...s.caravan,active:true,cargo:2,good:'ble',from:'val_morne',to:'basse_rive',progress:0};
    event(s,'La caravane quitte Val-Morne avec 2 sacs de blé pour Basse-Rive.','trade');
  }
  // Prosperity changes with fulfilled rations above; keep both settlements within 0..100.
  for(const village of Object.values(s.villages)) village.prosperity=Math.max(0,Math.min(100,village.prosperity));
  const previousCommunity = s.community;
  const physicalWorkshopStock = getWorkshopPhysicalStock(s.logistics);
  const advancedCommunity = advanceVillageWorld(previousCommunity,s.day,s.hour,physicalWorkshopStock,incidents,{ physicalFoodVillages: options.physicalFoodVillages });
  const ledgerSync = syncWorkshopLedgerTransitions(previousCommunity,advancedCommunity,s.logistics);
  if (ledgerSync.success) {
    s.community = ledgerSync.world;
    s.logistics = ledgerSync.ledger;
    const regionalExport = exportRegionalPhysicalSurplus(s.community, s.logistics, s.physicalExports, s.day, s.hour);
    if (regionalExport.success) {
      s.community = regionalExport.world;
      s.logistics = regionalExport.ledger;
      s.physicalExports = regionalExport.exports;
    } else {
      event(s, `Export régional suspendu : ${regionalExport.message}`, 'warning');
    }
  } else {
    // Fail closed: never let a workshop task consume aggregate stock if its
    // physical reservation or batch transaction could not be recorded.
    s.community = previousCommunity;
    event(s,`Atelier suspendu : ${ledgerSync.message}`,'warning');
  }
  return s;
}
export function runEconomyHours(state:EconomyState,hours:number):EconomyState {
  let next=state; for(let i=0;i<Math.max(0,Math.min(720,Math.floor(hours)));i++) next=advanceEconomyHour(next); return next;
}

export function isEconomyState(value:unknown):value is EconomyState {
  if(!value||typeof value!=='object')return false; const s=value as EconomyState;
  const validVillage=(v:unknown)=>{if(!v||typeof v!=='object')return false;const x=v as VillageState;return ['ble','farine','pain'].every(k=>Number.isFinite(x.stock?.[k as GoodId])&&x.stock[k as GoodId]>=0)&&Number.isFinite(x.population)&&Number.isFinite(x.prosperity);};
  const c=s.caravan; const counters=[s.eatenBread,s.unfedRations,s.totalWheatHarvested,s.totalFlourMilled,s.totalBreadBaked,s.nextEventId];
  const validCaravan=!!c&&typeof c.active==='boolean'&&Number.isFinite(c.cargo)&&c.cargo>=0&&['ble','farine','pain'].includes(c.good)&&['val_morne','basse_rive'].includes(c.from)&&['val_morne','basse_rive'].includes(c.to)&&Number.isInteger(c.progress)&&c.progress>=0&&c.progress<3&&Number.isInteger(c.trips)&&c.trips>=0;
  const logisticsValid=isMaterialLedgerState(s.logistics);
  const exportsValid=s.physicalExports===undefined||(logisticsValid&&Array.isArray(s.physicalExports)&&s.physicalExports.every(isRegionalPhysicalExportRecord)&&new Set(s.physicalExports.map(record=>record.id)).size===s.physicalExports.length&&s.physicalExports.every(record=>isRegionalPhysicalExportConsistent(record,s.logistics)));
  return Number.isInteger(s.hour)&&s.hour>=0&&s.hour<24&&Number.isInteger(s.day)&&s.day>=1&&validVillage(s.villages?.val_morne)&&validVillage(s.villages?.basse_rive)&&counters.every(n=>Number.isFinite(n)&&n>=0)&&validCaravan&&Array.isArray(s.events)&&s.events.every(e=>Number.isInteger(e.id)&&Number.isInteger(e.day)&&Number.isInteger(e.hour)&&typeof e.text==='string')&&isVillageWorld(s.community)&&logisticsValid&&exportsValid;
}
