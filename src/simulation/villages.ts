import { ROAD_EDGES, initialRoadConditions, normalizeRoadConditions, type RoadConditionMap } from './roadNetwork';
import { findVillageRoadPath } from './roadRouting';
import { allocateWorkshopInputs, chooseWorkshopRecipe, formatWorkshopGoods, missingWorkshopInputs, workshopStockView, type WorkshopInputAllocation, type WorkshopInputAllocations, type WorkshopPhysicalStockByVillage, type WorkshopTask } from './workshopProduction';
import { assertValidWorkshopIncidentSchedule, calculateFoodReservePlan, getActiveWorkshopIncident, getWorkshopIncidentTransitions, type WorkshopFacility, type WorkshopIncident } from './workshopIncidents';
import { advanceRecruitmentArrivals, awardProfessionExperience } from './villageEmployment';
import { normalizeWorkshopOrders, nextWorkshopOrderId, getWorkshopOrderRecipe, selectWorkshopOrder, hasManagedWorkshopOrders, reserveWorkshopOrderBatch, completeWorkshopOrderBatch, blockWorkshopOrder, reconcileWorkshopOrderReservations, type WorkshopOrder } from './workshopOrders';
/** Deterministic village simulation. Quantities are physical units; recipes debit inputs atomically. */
export type VillageKey = 'val_morne' | 'basse_rive' | 'hautes_tiges';
export type Material = 'compost'|'fumier'|'chanvre_graine'|'tige_chanvre'|'fibre'|'chenevotte'|'poussiere_chanvre'|'fil'|'toile'|'papier'|'vetement'|'vetement_occasion'|'corde'|'bloc_chanvre'|'isolant_chanvre'|'panneau'|'element_charpente'|'manche_outil'|'huile_chanvre'|'savon'|'baume'|'ble'|'farine'|'pain'|'pierre_calcaire'|'chaux'|'eau'|'ration';
export type Profession = 'cultivateur'|'teilleur'|'papetier'|'meunier'|'boulanger'|'fileuse'|'tisserand'|'cordier'|'tailleur'|'carrier'|'macon'|'tavernier'|'marchand'|'herboriste'|'pressier'|'artisan'|'coursier'|'habitant'|'mendiant';
export type ResidentType = 'permanent'|'itinerant';
export type LifeStage = 'actif'|'apprenti'|'enfant'|'aîné';
export interface Needs { hunger:number; rest:number; social:number; health:number; clothing:number; }
export type ResidentWorkforceState = 'unassigned'|'commuting'|'working'|'hauling'|'waiting_inputs'|'waiting_order'|'blocked'|'paused'|'recovering'|'off_shift';
export interface Resident {
  id:string; name:string; village:VillageKey; profession:Profession; lifeStage:LifeStage; workplace:string; home:string; residentType?:ResidentType;
  /** Employment-system progression; optional in pre-v13 saves and normalized on load. */
  employmentPostId?:string; professionLevel?:number; professionXp?:number; workPriority?:0|1|2|3; workforceState?:ResidentWorkforceState; workforceReason?:string;
  traits:{patience:number;generosity:number;ambition:number;sociability:number;honesty:number};
  needs:Needs; activity:string; mood:'content'|'fatigue'|'affame'|'isole'|'malade';
  relationships:Record<string,number>; playerBond:{trust:number;respect:number;affinity:number;meetings:number;memory:string[]}; meals:number; workHours:number; lastEvent:string;
  wallet:number; unpaidWages:number; /** 0=new/first-life garment, 1=second-hand garment, 2=no serviceable garment. */ clothingCycle?:0|1|2; /** Lifetime count of second-hand garments acquired by this actor. */ secondHandGarmentsReceived?:number;
  /** Persistent autonomous market activity; marketUnmetDemand counts failed attempts, not unique people/orders. Optional for v12 saves. */ marketPurchases?:number; marketSpent?:number; marketUnmetDemand?:number; lastMarketAttemptDay?:number; lastMarketPurchaseDay?:number; lastMarketGood?:Material; lastMarketStatus?:'achete'|'rupture'|'budget'|'arriere_salaire'|'file_attente'; workTask?:WorkshopTask|null;
}
export interface Settlement { id:VillageKey; name:string; population:number; prosperity:number; housing:number; treasury:number; stock:Record<Material,number>; marketStock?:Partial<Record<Material,number>>; /** Capped, per-good stockout-only restock queue. */ marketDemand?:Partial<Record<Material,number>>; /** 1 = stockout-only actionable demand queue; missing versions are legacy attempt-mixed data. */ marketDemandVersion?:1; prices:Partial<Record<Material,number>>; shortages:Material[]; ecology:{soil:number;water:number;organicMatter:number;wasteRecovered:number;waterUsed:number}; /** Market counters; marketUnmetDemand is the cumulative number of failed purchase attempts. */ marketSales?:number; marketRevenue?:number; marketUnmetDemand?:number; marketStockouts?:number; marketUnaffordable?:number; }
export interface Shipment { id:number; from:VillageKey; to:VillageKey; good:Material; amount:number; progress:number; duration:number; returning:boolean; roadEdgeIds:string[]; roadDirections:boolean[]; roadDistance:number; /** Portion sourced from physical warehouse/loading-bay lots, held in a transit ledger location. */ physicalAllocations?: {locationId:string;amount:number}[]; /** Set by the ledger bridge after physical cargo reaches the destination warehouse. */ physicalDelivered?:boolean; }

/** Switch a delivered freight cart to its empty return leg without changing its cargo ledger. */
export function beginShipmentReturn(shipment: Shipment, condition: RoadConditionMap = {}): Shipment {
 // Regional cart corridors are directional. The empty wagon therefore plans a
 // fresh return route over the paired corridor instead of illegally reversing
 // down a one-way trunk. If every return corridor is closed, retain the known
 // physical path as a recovery fallback rather than deleting an active wagon.
 const reverse = findVillageRoadPath(shipment.to, shipment.from, condition, { mode: 'cart' });
 const roadEdgeIds = reverse?.edgeIds ?? [...shipment.roadEdgeIds].reverse();
 const roadDirections = reverse?.legs.map(leg => leg.forward) ?? [...shipment.roadDirections].reverse().map(forward => !forward);
 const roadDistance = reverse?.distance ?? shipment.roadDistance;
 return {...shipment,returning:true,progress:0,duration:Math.max(2,Math.ceil(roadDistance/7)),roadEdgeIds,roadDirections,roadDistance};
}
export interface TradeCredit { id:number; creditor:VillageKey; debtor:VillageKey; amount:number; createdDay:number; }
export interface VillageEmploymentOffice { level:number; nextCandidateDay:number; }
export interface VillageWorld {
  settlements:Record<VillageKey,Settlement>; residents:Resident[]; shipments:Shipment[]; tradeCredits:TradeCredit[];
  employmentOffices:Record<VillageKey,VillageEmploymentOffice>;
  /** Persistent player instructions; active batches are linked by WorkshopTask.orderId. */
  workshopOrders:WorkshopOrder[];
  nextWorkshopOrderId:number;
  nextShipmentId:number; totalHarvest:number; totalFiber:number; totalCloth:number; totalClothing:number; totalBlocks:number; totalHandles:number; totalMeals:number; totalLime:number;
  /** Social demand generated by itinerant mendicants; kept separate from permanent-resident meal guarantees. */
  totalMendicantMeals:number; totalMendicantWater:number; totalMendicantPurchases:number; totalCharityDonations:number;
  /** Auditable second-hand garment transfers; garments move between wardrobes, stocks and shelves. */
  totalSecondHandRecovered?:number; totalSecondHandDonations?:number; totalSecondHandSales?:number; totalClothingDiscarded?:number;
  regionalTreasury:number; totalExports:number; totalExportRevenue:number; totalWagesPaid:number; totalInterVillageTradeValue:number;
  nextCreditId:number; totalCreditIssued:number; totalCreditRepaid:number;
  roadCondition:Record<string,number>; totalRoadMaintenance:number; totalRoadWear:number;
  shortages:number; events:{id:number;day:number;hour:number;text:string;kind:'work'|'trade'|'need'|'social'|'build'}[]; nextEventId:number;
}
export interface VillageEconomyMetrics {
 population:number; employed:number; apprentices:number; children:number; elders:number;
 dailyBreadDemand:number; breadReserveDays:number; dailyWaterDemand:number; waterInStock:number; waterReserveDays:number;
 averageHealth:number; wellbeingPercent:number; shipmentsIn:number; shipmentsOut:number; stockValue:number; treasury:number; weeklyPayroll:number; wageArrears:number; tradeDebt:number; tradeReceivable:number;
}
export const MATERIALS:Material[]=['compost','fumier','chanvre_graine','tige_chanvre','fibre','chenevotte','poussiere_chanvre','fil','toile','papier','vetement','vetement_occasion','corde','bloc_chanvre','isolant_chanvre','panneau','element_charpente','manche_outil','huile_chanvre','savon','baume','ble','farine','pain','pierre_calcaire','chaux','eau','ration'];
const goods=MATERIALS;
export const BASE_MATERIAL_PRICES:Record<Material,number>={compost:3,fumier:1,chanvre_graine:3,tige_chanvre:2,fibre:5,chenevotte:2,poussiere_chanvre:1,fil:7,toile:12,papier:10,vetement:18,vetement_occasion:3,corde:6,bloc_chanvre:9,isolant_chanvre:8,panneau:14,element_charpente:16,manche_outil:8,huile_chanvre:7,savon:5,baume:8,ble:2,farine:3,pain:4,pierre_calcaire:3,chaux:5,eau:1,ration:3};
const stock=(values:Partial<Record<Material,number>>={}):Record<Material,number>=>Object.fromEntries(goods.map(g=>[g,Math.max(0,values[g]??0)])) as Record<Material,number>;
const resident=(id:string,name:string,village:VillageKey,profession:Profession,workplace:string,home:string,traits:Resident['traits'],lifeStage:LifeStage='actif',residentType:ResidentType='permanent'):Resident=>({id,name,village,profession,lifeStage,workplace,home,residentType,traits,needs:{hunger:18,rest:16,social:22,health:100,clothing:85},activity:'commence sa journée',mood:'content',relationships:{},playerBond:{trust:0,respect:0,affinity:0,meetings:0,memory:[]},meals:0,workHours:0,lastEvent:'la journée commence',wallet:residentType==='itinerant'?0:lifeStage==='actif'?5:lifeStage==='apprenti'?2:1,unpaidWages:0,clothingCycle:residentType==='itinerant'?2:0,secondHandGarmentsReceived:0,professionLevel:lifeStage==='actif'&&profession!=='habitant'&&profession!=='mendiant'&&residentType!=='itinerant'?1:0,professionXp:0,workPriority:2,workforceState:residentType==='itinerant'?'unassigned':profession==='habitant'?'off_shift':'waiting_order',workforceReason:residentType==='itinerant'?'Voyageur sans contrat : en attente d’une proposition de travail.':profession==='habitant'?'Activité de foyer : aucune affectation de production.':'En attente de la prochaine décision de l’intendant.'});
const isItinerant=(r:Pick<Resident,'residentType'>):boolean=>r.residentType==='itinerant';
export function initialVillageWorld():VillageWorld {
 const residents=[
  resident('mara','Mara','val_morne','cultivateur','Champs des Tiges','Maison des Racines',{patience:9,generosity:9,ambition:4,sociability:6,honesty:9}),
  resident('toma','Toma','val_morne','cultivateur','Champs des Tiges','Maison des Racines',{patience:6,generosity:6,ambition:7,sociability:4,honesty:8}),
  resident('tess','Tess','val_morne','herboriste','Jardin des Simples','Maison des Racines',{patience:9,generosity:8,ambition:5,sociability:7,honesty:9}),
  resident('oren','Oren','val_morne','teilleur','Teilleuse des Tiges','Maison du Puits',{patience:5,generosity:5,ambition:8,sociability:5,honesty:7}),
  resident('ilyes','Ilyes','val_morne','carrier','Route des Villages','Abri du Voyageur',{patience:4,generosity:5,ambition:9,sociability:7,honesty:6}),
  resident('nora','Nora','basse_rive','marchand','Marché du Chanvre','Maison du Marché',{patience:6,generosity:5,ambition:9,sociability:9,honesty:8}),
  resident('abel','Abel','basse_rive','meunier','Moulin des Fibres','Maison du Moulin',{patience:8,generosity:7,ambition:4,sociability:5,honesty:9}),
  resident('sana','Sana','basse_rive','tavernier','Taverne du Pont','Chambre Haute',{patience:8,generosity:9,ambition:5,sociability:10,honesty:8}),
  resident('yuna','Yuna','basse_rive','fileuse','Atelier du Fil','Maison du Marché',{patience:8,generosity:6,ambition:7,sociability:6,honesty:8}),
  resident('bram','Bram','basse_rive','tisserand','Métier à Tisser','Maison des Berges',{patience:7,generosity:6,ambition:6,sociability:5,honesty:9}),
  resident('edda','Edda','basse_rive','cordier','Corderie','Maison des Berges',{patience:7,generosity:8,ambition:5,sociability:7,honesty:8}),
  resident('kofi','Kofi','hautes_tiges','macon','Chantier Chanvrelime','Maison Haute',{patience:8,generosity:7,ambition:7,sociability:5,honesty:9}),
  resident('lio','Lio','hautes_tiges','artisan','Atelier des Panneaux','Maison Haute',{patience:6,generosity:6,ambition:8,sociability:6,honesty:7}),
  resident('sana2','Mina','hautes_tiges','cultivateur','Terrasses de Chanvre','Maison Haute',{patience:9,generosity:8,ambition:4,sociability:8,honesty:9}),
  resident('rohan','Rohan','hautes_tiges','marchand','Comptoir des Hauts','Maison du Belvédère',{patience:5,generosity:5,ambition:8,sociability:8,honesty:7}),
  resident('ravi','Ravi','basse_rive','tailleur','Atelier des Habits','Maison des Berges',{patience:8,generosity:7,ambition:6,sociability:6,honesty:8}),
  resident('elio','Elio','basse_rive','boulanger','Four des Berges','Maison du Four',{patience:7,generosity:8,ambition:6,sociability:8,honesty:9}),
  // Members of the households who are not assigned a full production post.
  resident('lina','Lina','val_morne','habitant','Foyer des Racines','Maison des Racines',{patience:8,generosity:8,ambition:5,sociability:8,honesty:9},'enfant'),
  resident('noe','Noé','val_morne','habitant','Apprentissage du village','Maison des Racines',{patience:6,generosity:7,ambition:7,sociability:8,honesty:8},'apprenti'),
  resident('rose','Rose','val_morne','habitant','Foyer des Racines','Maison du Puits',{patience:9,generosity:9,ambition:3,sociability:6,honesty:10},'aîné'),
  resident('malo','Malo','val_morne','habitant','Foyer du Puits','Maison du Puits',{patience:7,generosity:6,ambition:5,sociability:5,honesty:8},'enfant'),
  resident('zelie','Zélie','val_morne','habitant','Foyer du Voyageur','Abri du Voyageur',{patience:8,generosity:7,ambition:5,sociability:7,honesty:9},'apprenti'),
  resident('sami','Sami','val_morne','habitant','Foyer des Tiges','Maison des Racines',{patience:6,generosity:8,ambition:6,sociability:8,honesty:7},'enfant'),
  resident('alix','Alix','val_morne','habitant','Foyer du Puits','Maison du Puits',{patience:8,generosity:7,ambition:4,sociability:6,honesty:9},'aîné'),
  resident('june','June','basse_rive','papetier','Papeterie des Berges','Maison du Marché',{patience:8,generosity:7,ambition:6,sociability:7,honesty:8},'apprenti'),
  resident('loris','Loris','basse_rive','habitant','Foyer du Four','Maison du Four',{patience:7,generosity:8,ambition:5,sociability:7,honesty:8},'enfant'),
  resident('hana','Hana','basse_rive','habitant','Foyer des Berges','Maison des Berges',{patience:8,generosity:9,ambition:5,sociability:8,honesty:9},'enfant'),
  resident('mael','Maël','basse_rive','cultivateur','Parcelles du Tissage','Maison des Berges',{patience:7,generosity:6,ambition:7,sociability:6,honesty:8},'apprenti'),
  resident('odette','Odette','basse_rive','habitant','Foyer du Moulin','Maison du Moulin',{patience:10,generosity:8,ambition:3,sociability:6,honesty:10},'aîné'),
  resident('yara','Yara','basse_rive','habitant','Foyer de la Taverne','Chambre Haute',{patience:8,generosity:9,ambition:5,sociability:9,honesty:8},'enfant'),
  resident('nia','Nia','hautes_tiges','habitant','Apprentissage du Bâti','Maison Haute',{patience:7,generosity:7,ambition:7,sociability:6,honesty:8},'apprenti'),
  resident('noam','Noam','hautes_tiges','habitant','Foyer du Belvédère','Maison du Belvédère',{patience:6,generosity:7,ambition:6,sociability:8,honesty:8},'enfant'),
  resident('alma','Alma','hautes_tiges','habitant','Foyer des Terrasses','Maison Haute',{patience:8,generosity:8,ambition:5,sociability:7,honesty:9},'enfant'),
  resident('pavel','Pavel','hautes_tiges','habitant','Foyer du Belvédère','Maison du Belvédère',{patience:9,generosity:8,ambition:4,sociability:5,honesty:10},'aîné'),
  resident('yuki','Yuki','hautes_tiges','habitant','Apprentissage des Panneaux','Maison Haute',{patience:7,generosity:6,ambition:8,sociability:7,honesty:8},'apprenti'),
  resident('silo','Silo','hautes_tiges','habitant','Foyer des Terrasses','Maison Haute',{patience:8,generosity:7,ambition:5,sociability:6,honesty:9},'enfant'),
  resident('isam','Isam','hautes_tiges','habitant','Foyer du Belvédère','Maison du Belvédère',{patience:7,generosity:8,ambition:6,sociability:7,honesty:8},'enfant'),
  // Itinerant social actors: they are visible and simulated, but do not inflate
  // the permanent census, housing load, payroll or guaranteed household meals.
  resident('leon-mendiant','Léon','val_morne','mendiant','Parvis de l’Abri - Val-Morne','Abri du Voyageur',{patience:5,generosity:6,ambition:3,sociability:8,honesty:7},'actif','itinerant'),
  resident('mireille-mendiante','Mireille','basse_rive','mendiant','Soupe populaire - Basse-Rive','Maison du Moulin',{patience:8,generosity:9,ambition:2,sociability:9,honesty:9},'actif','itinerant'),
  resident('sacha-mendiant','Sacha','hautes_tiges','mendiant','Place du Belvédère - Hautes-Tiges','Maison du Belvédère',{patience:6,generosity:7,ambition:4,sociability:7,honesty:8},'actif','itinerant'),
 ];
 return {employmentOffices:{val_morne:{level:0,nextCandidateDay:0},basse_rive:{level:0,nextCandidateDay:0},hautes_tiges:{level:0,nextCandidateDay:0}},workshopOrders:[],nextWorkshopOrderId:1,settlements:{
  val_morne:{id:'val_morne',name:'Val-Morne',population:12,prosperity:56,housing:12,treasury:80,marketStock:stock({}),marketDemand:{},marketDemandVersion:1,marketSales:0,marketRevenue:0,marketUnmetDemand:0,marketStockouts:0,marketUnaffordable:0,ecology:{soil:82,water:76,organicMatter:34,wasteRecovered:0,waterUsed:0},stock:stock({compost:8,fumier:3,chanvre_graine:20,tige_chanvre:28,ble:20,pain:8,eau:40,chaux:2,huile_chanvre:2}),prices:{tige_chanvre:2,chanvre_graine:3,ble:2,pain:4},shortages:[]},
  basse_rive:{id:'basse_rive',name:'Basse-Rive',population:14,prosperity:51,housing:14,treasury:120,marketStock:stock({}),marketDemand:{},marketDemandVersion:1,marketSales:0,marketRevenue:0,marketUnmetDemand:0,marketStockouts:0,marketUnaffordable:0,ecology:{soil:68,water:70,organicMatter:25,wasteRecovered:0,waterUsed:0},stock:stock({compost:5,fumier:2,chanvre_graine:4,tige_chanvre:8,fibre:12,chenevotte:6,fil:5,ble:4,farine:3,pain:12,eau:48,chaux:6,huile_chanvre:2}),prices:{fibre:5,fil:7,toile:12,pain:4},shortages:[]},
  hautes_tiges:{id:'hautes_tiges',name:'Hautes-Tiges',population:11,prosperity:48,housing:9,treasury:80,marketStock:stock({}),marketDemand:{},marketDemandVersion:1,marketSales:0,marketRevenue:0,marketUnmetDemand:0,marketStockouts:0,marketUnaffordable:0,ecology:{soil:74,water:64,organicMatter:29,wasteRecovered:0,waterUsed:0},stock:stock({compost:6,fumier:2,chenevotte:10,chaux:16,eau:32,ble:12,pain:6,bloc_chanvre:3,corde:8,huile_chanvre:1,chanvre_graine:12}),prices:{bloc_chanvre:9,panneau:14,vetement:18},shortages:[]},
 },residents,shipments:[],nextShipmentId:1,tradeCredits:[],nextCreditId:1,totalHarvest:0,totalFiber:0,totalCloth:0,totalClothing:0,totalBlocks:0,totalHandles:0,totalMeals:0,totalLime:0,totalMendicantMeals:0,totalMendicantWater:0,totalMendicantPurchases:0,totalCharityDonations:0,totalSecondHandRecovered:0,totalSecondHandDonations:0,totalSecondHandSales:0,totalClothingDiscarded:0,regionalTreasury:250000,totalExports:0,totalExportRevenue:0,totalWagesPaid:0,totalInterVillageTradeValue:0,totalCreditIssued:0,totalCreditRepaid:0,roadCondition:initialRoadConditions(),totalRoadMaintenance:0,totalRoadWear:0,shortages:0,events:[],nextEventId:1};
}
const clamp=(n:number,min=0,max=9999)=>Math.max(min,Math.min(max,Math.floor(n)));
/** Financial values are stored to cents; never pass money through the integer stock clamp. */
const clampMoney=(n:unknown,min=0,max=1_000_000_000):number=>{const value=typeof n==='number'&&Number.isFinite(n)?n:0;return Math.round(Math.max(min,Math.min(max,value))*100)/100;};
function log(w:VillageWorld,day:number,hour:number,text:string,kind:VillageWorld['events'][number]['kind']){w.events.unshift({id:w.nextEventId++,day,hour,text,kind});w.events=w.events.slice(0,36);}
function produce(s:Settlement,input:Partial<Record<Material,number>>,output:Partial<Record<Material,number>>):boolean{
 for(const [g,n] of Object.entries(input) as [Material,number][])if(s.stock[g]<n)return false;
 for(const [g,n] of Object.entries(input) as [Material,number][])s.stock[g]=clamp(s.stock[g]-n);
 for(const [g,n] of Object.entries(output) as [Material,number][])s.stock[g]=clamp(s.stock[g]+n);
 return true;
}
function workShift(hour:number){return hour>=6&&hour<=10||hour>=13&&hour<=15;}
function setMood(r:Resident){const n=r.needs;r.mood=n.health<45?'malade':n.hunger>78?'affame':n.rest>82?'fatigue':n.social>82?'isole':'content';}
function setWorkforce(r:Resident,state:ResidentWorkforceState,reason=''){r.workforceState=state;if(reason)r.workforceReason=reason;else delete r.workforceReason;}
function taskWorkforceState(task:WorkshopTask):ResidentWorkforceState{return task.stage==='operating'?'working':'hauling';}
function taskActivity(task:WorkshopTask, workplace:string):string{
 if(task.stage==='collecting')return `récupère ${formatWorkshopGoods(task.inputs)} pour ${workplace}`;
 if(task.stage==='hauling_in')return `transporte les matières premières vers ${workplace}`;
 if(task.stage==='operating')return `alimente et actionne ${workplace} : ${task.label}`;
 return task.target==='market'?`transporte les produits vers l'étal de ${workplace}`:`transporte les produits finis depuis ${workplace}`;
}
function finishWorkshopTask(w:VillageWorld,r:Resident,task:WorkshopTask,day:number,hour:number):void{
 const settlement=w.settlements[r.village];
 // Outputs are committed only by the ledger bridge after this world tick.
 // This prevents a second resident or same-hour consumer from spending goods
 // before the physical batch has passed its capacity and idempotency checks.
 switch(task.recipeId){
  case 'hemp_harvest': w.totalHarvest+=task.outputs.tige_chanvre??0;settlement.ecology.soil=Math.max(0,settlement.ecology.soil-.25);settlement.ecology.organicMatter=Math.max(0,settlement.ecology.organicMatter-.8);break;
  case 'hemp_breaking': w.totalFiber+=task.outputs.fibre??0;break;
  case 'weaving': w.totalCloth+=task.outputs.toile??0;break;
  case 'tailoring': w.totalClothing+=task.outputs.vetement??0;break;
  case 'hemp_lime_blocks': w.totalBlocks+=task.outputs.bloc_chanvre??0;break;
  case 'tool_handles': w.totalHandles+=task.outputs.manche_outil??0;break;
  case 'lime_kiln': w.totalLime+=task.outputs.chaux??0;break;
 }
 if(task.orderId)w.workshopOrders=completeWorkshopOrderBatch(w.workshopOrders,task.orderId,task.id,day,hour);
 const leveledUp=awardProfessionExperience(r,10);
 const goodsText=formatWorkshopGoods(task.outputs);
 r.lastEvent=task.target==='market'?`a approvisionné l'étal en ${goodsText}`:`a livré ${goodsText} à la réserve de ${settlement.name}`;
 r.activity=task.target==='market'?`range ${goodsText} sur l'étal`:`range ${goodsText} dans la réserve`;
 r.workTask=null;setWorkforce(r,'working','Lot terminé : produits livrés et disponibles dans la réserve.');
 log(w,day,hour,`${r.name} termine ${task.label} : ${goodsText} livrés${task.target==='market'?' sur le marché':''}.${leveledUp?` Niveau de métier ${r.professionLevel} atteint !`:''}`,'work');
}
function advanceWorkshopTask(w:VillageWorld,r:Resident,day:number,hour:number):void{
 const task=r.workTask;if(!task)return;
 r.workHours++;
 // Experienced workers resolve two deterministic work phases per village tick.
 // The same task, inputs, ledger commit and outputs are preserved; only labour time changes.
 const phases=(r.professionLevel??1)>=5?2:1;
 for(let phase=0;phase<phases;phase++){
  if(task.stage==='collecting')task.stage='hauling_in';
  else if(task.stage==='hauling_in')task.stage=task.target==='market'?'hauling_out':'operating';
  else if(task.stage==='operating')task.stage='hauling_out';
  else {finishWorkshopTask(w,r,task,day,hour);return;}
 }
 r.activity=taskActivity(task,r.workplace);setWorkforce(r,taskWorkforceState(task),task.stage==='operating'?`Produit ${task.label}.`:'Déplace les matières ou produits du lot.');
}
/** Consume the per-tick planning view so two residents cannot claim the same physical lot. */
function consumePhysicalWorkshopInputs(
 physicalByVillage:WorkshopPhysicalStockByVillage|undefined,
 village:VillageKey,
 allocations:WorkshopInputAllocations,
):void{
 const stock=physicalByVillage?.[village];
 if(!stock)return;
 for(const [material,allocation] of Object.entries(allocations) as [Material,WorkshopInputAllocation][]){
  const entry=stock[material];
  if(!entry)continue;
  const claimed=new Map(allocation.physical.map(source=>[source.locationId,source.amount]));
  if(claimed.size===0)continue;
  entry.total=Math.max(0,entry.total-allocation.physical.reduce((sum,source)=>sum+source.amount,0));
  entry.sources=entry.sources.flatMap(source=>{
   const remaining=source.amount-(claimed.get(source.locationId)??0);
   return remaining>0?[{locationId:source.locationId,amount:remaining}]:[];
  });
 }
}

function startWorkshopTask(w:VillageWorld,r:Resident,day:number,hour:number,physicalByVillage?:WorkshopPhysicalStockByVillage):boolean{
 const settlement=w.settlements[r.village];
 const order=selectWorkshopOrder(w.workshopOrders,r,hour);
 const managed=hasManagedWorkshopOrders(w.workshopOrders,r);
 const orderRecipe=order?getWorkshopOrderRecipe(order.recipeId,r.profession):undefined;
 const selected=order&&orderRecipe?{
  id:orderRecipe.id,label:orderRecipe.label,startHours:orderRecipe.startHours,
  inputs:orderRecipe.inputs,outputs:orderRecipe.outputs,minimumRemaining:orderRecipe.minimumRemaining,target:orderRecipe.target,
 }:managed?null:chooseWorkshopRecipe(r,settlement,w,hour,physicalByVillage);
 if(!selected)return false;
 const availableSettlement=workshopStockView(settlement,physicalByVillage);
 const missing=[...new Set([
  ...missingWorkshopInputs(availableSettlement,selected),
  ...Object.entries(selected.minimumRemaining??{}).filter(([good,minimum])=>availableSettlement.stock[good as Material]<(selected.inputs[good as Material]??0)+(minimum??0)).map(([good])=>good as Material),
 ])];
 if(missing.length){
  const reason=`Matières premières manquantes : ${missing.map(g=>g.replaceAll('_',' ')).join(', ')}.`;
  if(order)w.workshopOrders=blockWorkshopOrder(w.workshopOrders,order.id,reason,day,hour);
  r.activity=order?`ordre bloqué · ${reason}`:`attend les matières premières : ${missing.map(g=>g.replaceAll('_',' ')).join(', ')}`;setWorkforce(r,'waiting_inputs',reason);
  return true;
 }
 const inputAllocations=allocateWorkshopInputs(selected.inputs,settlement,physicalByVillage);
 if(!inputAllocations){
  if(order)w.workshopOrders=blockWorkshopOrder(w.workshopOrders,order.id,'Répartition des stocks disponible impossible.',day,hour);
  r.activity='attend la confirmation des stocks disponibles';setWorkforce(r,'waiting_inputs','Réservation des stocks impossible : vérifier les lots et le dépôt.');
  return true;
 }
 const taskId=`${r.id}:${day}:${hour}:${selected.id}`;
 if(order){
  const reserved=reserveWorkshopOrderBatch(w.workshopOrders,order.id,taskId,day,hour);
  if(reserved.every(item=>item.id!==order.id||item.reservedBatches===order.reservedBatches)){
   r.activity='attend la réservation du prochain lot';setWorkforce(r,'waiting_order','Une autre tâche détient déjà le prochain lot de cette commande.');
   return true;
  }
  w.workshopOrders=reserved;
 }
 for(const [good,allocation] of Object.entries(inputAllocations) as [Material,WorkshopInputAllocation][]){
  settlement.stock[good]=Math.max(0,settlement.stock[good]-allocation.aggregate);
 }
 consumePhysicalWorkshopInputs(physicalByVillage,r.village,inputAllocations);
 const task:WorkshopTask={
  id:taskId,
  ...(order?{orderId:order.id}:{}),
  recipeId:selected.id,
  label:selected.label,
  stage:'collecting',
  inputs:{...selected.inputs},
  inputAllocations,
  outputs:{...selected.outputs},
  target:selected.target??'warehouse',
  startedDay:day,
  startedHour:hour,
 };
 r.workTask=task;r.workHours++;r.activity=taskActivity(task,r.workplace);setWorkforce(r,taskWorkforceState(task),`Lot ${task.label} engagé.`);
 log(w,day,hour,`${r.name} prépare ${selected.label} : collecte ${formatWorkshopGoods(selected.inputs)||'les ressources du site'}.`,'work');
 return true;
}
const MARKET_SHELF_CAPACITY_PER_GOOD=12;
const MARKET_RESTOCK_LIMIT_PER_GOOD_PER_SHIFT=6;

/**
 * A staffed merchant moves only goods backed by an active, stockout-derived
 * demand from the village warehouse to the market shelf. The transfer is
 * inventory-neutral: no products or money are created by restocking.
 */
/**
 * Market stock is a scheduled settlement operation backed by an existing staff
 * role, not a side effect of one employee being healthy enough to run a task.
 * This keeps an established market supplied while its merchant recovers.
 */
function restockVillageMarkets(w:VillageWorld,day:number,hour:number):void{
 if(hour!==9&&hour!==14)return;
 for(const village of ['val_morne','basse_rive','hautes_tiges'] as VillageKey[]){
  const staff=w.residents.find(resident=>resident.village===village
   &&['marchand','tavernier','herboriste'].includes(resident.profession));
  if(!staff)continue;
  restockMarketDemand(w,w.settlements[village],day,hour,staff.name);
 }
}

function restockMarketDemand(
 w:VillageWorld,
 settlement:Settlement,
 day:number,
 hour:number,
 merchantName:string,
):{good:Material;amount:number}[]{
 if(hour!==9&&hour!==14)return [];
 const demand=settlement.marketDemand??{};
 if(Object.keys(demand).length===0)return [];
 const shelf=settlement.marketStock??(settlement.marketStock=stock());
 const movedGoods:{good:Material;amount:number}[]=[];
 for(const good of goods){
  const requested=demand[good];
  const outstanding=Number.isSafeInteger(requested)?Math.max(0,Number(requested)-Math.max(0,Math.floor(shelf[good]??0))):0;
  if(outstanding<=0)continue;
  const warehouseStock=Math.max(0,Math.floor(settlement.stock[good]??0));
  const shelfStock=Math.max(0,Math.floor(shelf[good]??0));
  const shelfCapacity=Math.max(0,MARKET_SHELF_CAPACITY_PER_GOOD-shelfStock);
  const amount=Math.min(outstanding,warehouseStock,shelfCapacity,MARKET_RESTOCK_LIMIT_PER_GOOD_PER_SHIFT);
  if(amount<=0)continue;
  settlement.stock[good]=warehouseStock-amount;
  shelf[good]=shelfStock+amount;
  movedGoods.push({good,amount});
 }
 for(const entry of movedGoods){
  log(w,day,hour,`${merchantName} réapprovisionne l’étal de ${settlement.name} : ${entry.amount} ${entry.good.replaceAll('_',' ')} prélevé(s) sur la réserve.`,'trade');
 }
 return movedGoods;
}

function workResident(w:VillageWorld,r:Resident,day:number,hour:number,physicalByVillage?:WorkshopPhysicalStockByVillage,incidents?:readonly WorkshopIncident[]){
 const settlement=w.settlements[r.village];
 const facility:WorkshopFacility|undefined=r.profession==='meunier'?'mill':r.profession==='boulanger'?'bakery':undefined;
 const outage=facility?getActiveWorkshopIncident(incidents,r.village,facility,day,hour):null;
 if(outage){
  const remaining=Math.max(0,(outage.startDay-1)*24+outage.startHour+outage.durationHours-((day-1)*24+hour));
  r.activity=`${facility==='mill'?'moulin':'four'} indisponible : réparation en cours (${remaining} h restantes)`;
  setWorkforce(r,'blocked',`Équipement en panne : ${remaining} h de réparation restantes.`);
  return;
 }
 if(isItinerant(r)){
  if(hour>=22||hour<6)r.activity='se repose à l’abri';
  else if(hour===7||hour===13||hour===19)r.activity='cherche un repas auprès des habitants';
  else if(hour>=16&&hour<20)r.activity='mendie près du marché';
  else r.activity='parcourt le village et cherche de petits services';
  r.workTask=null;setWorkforce(r,'unassigned','Voyageur sans contrat : en attente d’une proposition de travail.');
  return;
 }
 if(r.profession==='habitant'){
  if(r.lifeStage==='enfant')r.activity=hour>=8&&hour<15?'apprend et joue près du foyer':hour>=20||hour<7?'dort chez lui':'reste auprès de sa famille';
  else if(r.lifeStage==='apprenti')r.activity=hour>=8&&hour<15?`apprend auprès de ${r.home}`:hour>=20||hour<7?'dort chez lui':'aide aux tâches du foyer';
  else if(r.lifeStage==='aîné')r.activity=hour>=20||hour<7?'se repose au foyer':hour>=9&&hour<17?'transmet son savoir et entretient le foyer':'échange avec les voisins';
  else r.activity=hour>=20||hour<7?'dort chez lui':hour>=8&&hour<16?'aide aux tâches du foyer':'échange avec les voisins';
  setWorkforce(r,'off_shift','Activité de foyer : aucune affectation de production.');
  return;
 }
 if(r.id==='ilyes'&&hour===7&&r.activity.startsWith('entretient le chemin')){setWorkforce(r,'working','Tournée d’entretien routier.');return;}
 if(!workShift(hour)){
  r.activity=hour>=21||hour<6?'dort chez lui':hour===11||hour===12?'prend sa pause':hour>=16&&hour<21?'rentre et échange avec les voisins':'prépare sa journée';
  setWorkforce(r,'off_shift',hour===11||hour===12?'Pause de service.':'Hors des horaires de travail.');
  return;
 }
 if(r.needs.health<25||r.needs.hunger>=96||r.needs.rest>=98){
  r.activity=r.needs.health<25?'se repose et cherche des soins':r.needs.hunger>=96?'interrompt le travail pour chercher à manger':'prend un repos prolongé avant de reprendre';
  setWorkforce(r,'recovering',r.needs.health<25?'Santé trop faible pour travailler.':r.needs.hunger>=96?'Faim critique : priorité au repas.':'Épuisement : récupération nécessaire.');
  return;
 }
 if(r.workTask){advanceWorkshopTask(w,r,day,hour);return;}
 if((r.workPriority??2)===0){r.activity='en pause : attend une nouvelle consigne de la Maison des Métiers';setWorkforce(r,'paused','Priorité de travail réglée sur pause.');return;}
 if(!r.workplace||!r.workplace.trim()){
  r.activity='attend une affectation à un bâtiment';setWorkforce(r,'unassigned','Aucun lieu de travail renseigné.');return;
 }
 const scheduled=startWorkshopTask(w,r,day,hour,physicalByVillage);
 if(scheduled)return;
 if(r.profession==='marchand'&&(hour===9||hour===14)){r.activity=`inspecte les stocks et les commandes de ${settlement.name}`;setWorkforce(r,'working','Inspection des stocks et de la demande du marché.');}
 else if(r.profession==='carrier'&&hour===8){r.activity='inspecte la carrière et prépare les outils';setWorkforce(r,'working','Préparation de la tournée logistique.');}
 else if(r.profession==='coursier'){r.activity='se tient prêt pour une tournée de transport physique';setWorkforce(r,'waiting_order','En attente d’une demande du répartiteur logistique physique.');}
 else {r.activity=`attend une tâche compatible à ${r.workplace}`;setWorkforce(r,'waiting_order','Aucune recette ou commande éligible à cet horaire.');}
}

function moveGoods(w:VillageWorld,day:number,hour:number,physicalByVillage?:WorkshopPhysicalStockByVillage){
 // A freight cart completes a loaded delivery and then returns empty over the
 // same road edges. The payload is credited only once, at the destination.
 const remaining:Shipment[]=[];
 for(const shipment of w.shipments){
  shipment.progress=Math.min(shipment.duration,shipment.progress+1);
  if(shipment.progress<shipment.duration){remaining.push(shipment);continue;}
  if(!shipment.returning){
   const dest=w.settlements[shipment.to];
   const physicalAmount=(shipment.physicalAllocations??[]).reduce((sum,source)=>sum+source.amount,0);
   const aggregateAmount=Math.max(0,shipment.amount-physicalAmount);
   dest.stock[shipment.good]=clamp(dest.stock[shipment.good]+aggregateAmount);
   log(w,day,hour,`Livraison à ${dest.name} : ${shipment.amount} ${shipment.good.replaceAll('_',' ')} après ${shipment.duration} h de route.`,'trade');
   // The empty cart still traverses the same physical corridor; account for
   // its lower axle load separately from the loaded outbound trip.
   const returnWear=0.0007;
   for(const edgeId of shipment.roadEdgeIds){w.roadCondition[edgeId]=Math.max(0,(w.roadCondition[edgeId]??100)-returnWear);w.totalRoadWear+=returnWear;}
   remaining.push(beginShipmentReturn(shipment, w.roadCondition));
  }else{
   const source=w.settlements[shipment.from];
   log(w,day,hour,`La charrette vide est rentrée à ${source.name} après sa tournée.`,'trade');
  }
 }
 w.shipments=remaining;
 const routes:{from:VillageKey;to:VillageKey;good:Material;amount:number;reserve:number;hour:number;weekly?:boolean;weekParity?:0|1;targetStock?:number}[]=[
  {from:'val_morne',to:'basse_rive',good:'ble',amount:8,reserve:8,hour:8,targetStock:Math.max(18,Math.ceil(w.settlements.basse_rive.population*1.7))},
  {from:'val_morne',to:'basse_rive',good:'tige_chanvre',amount:6,reserve:4,hour:9,targetStock:Math.max(12,Math.ceil(w.settlements.basse_rive.population*1.15))},
  // Physical teillage output is moved to Basse-Rive as an actual ledger-backed cargo.
  {from:'val_morne',to:'basse_rive',good:'fibre',amount:2,reserve:0,hour:15,targetStock:16},
  {from:'val_morne',to:'hautes_tiges',good:'tige_chanvre',amount:2,reserve:2,hour:12,targetStock:10},
  // The teilleuse feeds both paper and construction: dust is a real input, not a cosmetic by-product.
  {from:'val_morne',to:'basse_rive',good:'chenevotte',amount:2,reserve:0,hour:15,targetStock:4},
  {from:'val_morne',to:'basse_rive',good:'poussiere_chanvre',amount:1,reserve:0,hour:15,targetStock:4},
  {from:'basse_rive',to:'hautes_tiges',good:'fibre',amount:2,reserve:8,hour:14,targetStock:2},
  {from:'val_morne',to:'hautes_tiges',good:'chenevotte',amount:2,reserve:0,hour:16,targetStock:8},
  {from:'basse_rive',to:'hautes_tiges',good:'corde',amount:2,reserve:2,hour:16,targetStock:4},
  {from:'val_morne',to:'hautes_tiges',good:'poussiere_chanvre',amount:1,reserve:0,hour:17,targetStock:4},
  {from:'basse_rive',to:'hautes_tiges',good:'papier',amount:2,reserve:1,hour:17,targetStock:6},
  // The bakery's surplus supplies Val-Morne on a weekly wholesale route;
  // the buyer pays from its treasury, and Basse-Rive keeps a two-day bread buffer.
  {from:'basse_rive',to:'val_morne',good:'pain',amount:2,reserve:24,hour:21,weekly:true,targetStock:16},
  {from:'val_morne',to:'hautes_tiges',good:'chaux',amount:2,reserve:2,hour:15,targetStock:20},
  {from:'hautes_tiges',to:'val_morne',good:'bloc_chanvre',amount:1,reserve:2,hour:19,targetStock:4},
  {from:'hautes_tiges',to:'val_morne',good:'isolant_chanvre',amount:1,reserve:2,hour:20,targetStock:3},
  {from:'hautes_tiges',to:'val_morne',good:'manche_outil',amount:1,reserve:1,hour:22,targetStock:4},
  {from:'basse_rive',to:'val_morne',good:'vetement',amount:4,reserve:14,hour:20,weekly:true,targetStock:12},
  {from:'basse_rive',to:'hautes_tiges',good:'vetement',amount:4,reserve:14,hour:18,weekly:true,targetStock:12},
  // Recovered garments are real stock. Alternate destinations so one village cannot
  // monopolize a small trickle of second-hand clothing from the tailor.
  {from:'basse_rive',to:'val_morne',good:'vetement_occasion',amount:1,reserve:0,hour:20,weekly:true,weekParity:0,targetStock:1},
  {from:'basse_rive',to:'hautes_tiges',good:'vetement_occasion',amount:1,reserve:0,hour:20,weekly:true,weekParity:1,targetStock:1},
 ];
 for(const route of routes){
  if(hour!==route.hour||(route.weekly&&day%7!==0)||(route.weekParity!==undefined&&Math.floor((day-1)/7)%2!==route.weekParity))continue;
  const from=w.settlements[route.from];
  const sourcePhysical=physicalByVillage?.[route.from]?.[route.good];
  const physicalAvailable=sourcePhysical?.total??0;
  const available=Math.max(0,(from.stock[route.good]??0)+physicalAvailable-route.reserve);
  const destination=w.settlements[route.to];
  const destinationPhysical=physicalByVillage?.[route.to]?.[route.good]?.total??0;
  const inTransit=w.shipments.filter(shipment=>!shipment.returning&&shipment.to===route.to&&shipment.good===route.good).reduce((sum,shipment)=>sum+shipment.amount,0);
  const targetGap=route.targetStock===undefined?route.amount:Math.max(0,route.targetStock-destination.stock[route.good]-destinationPhysical-inTransit);
  const unitPrice=Math.max(1,Math.floor((from.prices[route.good]??BASE_MATERIAL_PRICES[route.good])*0.7));
  const amount=Math.min(route.amount,available,targetGap);
  if(amount<=0)continue;
  // Physical warehouse lots are prioritized for the ledger-backed freight chain.
  // The aggregate share remains in the legacy stock model and is credited there on arrival.
  let physicalRemaining=amount;
  const physicalAllocations:{locationId:string;amount:number}[]=[];
  for(const source of [...(sourcePhysical?.sources??[])].sort((a,b)=>a.locationId.localeCompare(b.locationId))){
   if(physicalRemaining<=0)break;
   const take=Math.min(physicalRemaining,source.amount);
   if(take>0)physicalAllocations.push({locationId:source.locationId,amount:take});
   physicalRemaining-=take;
  }
  const physicalAmount=physicalAllocations.reduce((sum,source)=>sum+source.amount,0);
  const aggregateAmount=amount-physicalAmount;
  if(aggregateAmount>from.stock[route.good])continue;
  if(sourcePhysical&&physicalAmount>0){
   sourcePhysical.total=Math.max(0,sourcePhysical.total-physicalAmount);
   const claimed=new Map(physicalAllocations.map(source=>[source.locationId,source.amount]));
   sourcePhysical.sources=sourcePhysical.sources.flatMap(source=>{
    const remaining=source.amount-(claimed.get(source.locationId)??0);
    return remaining>0?[{locationId:source.locationId,amount:remaining}]:[];
   });
  }
  const roadTraffic:Record<string,number>={};
  for(const active of w.shipments)for(const edgeId of active.roadEdgeIds)roadTraffic[edgeId]=(roadTraffic[edgeId]??0)+1;
  const roadPath=findVillageRoadPath(route.from,route.to,w.roadCondition,{mode:'cart',traffic:roadTraffic});
  if(!roadPath||roadPath.edgeIds.length===0)continue;
  const duration=Math.max(2,Math.ceil(roadPath.distance/7));
  const invoice=amount*unitPrice;
  const cashPaid=roundMoney(Math.min(destination.treasury,invoice));
  const creditDue=roundMoney(invoice-cashPaid);
  from.stock[route.good]-=aggregateAmount;
  // The buyer pays what it can at dispatch; the unpaid balance becomes a
  // recorded bilateral trade credit instead of creating currency or blocking food.
  destination.treasury=roundMoney(Math.max(0,destination.treasury-cashPaid));
  from.treasury=roundMoney(from.treasury+cashPaid);
  if(creditDue>0){
   w.tradeCredits.push({id:w.nextCreditId++,creditor:route.from,debtor:route.to,amount:creditDue,createdDay:day});
   w.totalCreditIssued=roundMoney(w.totalCreditIssued+creditDue);
  }
  w.totalInterVillageTradeValue=roundMoney(w.totalInterVillageTradeValue+invoice);
  w.shipments.push({id:w.nextShipmentId++,from:route.from,to:route.to,good:route.good,amount,progress:0,duration,returning:false,roadEdgeIds:[...roadPath.edgeIds],roadDirections:roadPath.legs.map(leg=>leg.forward),roadDistance:roadPath.distance,...(physicalAllocations.length?{physicalAllocations}: {})});
  // Loaded carts wear only the segments they actually traverse.
  const wear=0.0018+amount*0.00042;
  for(const edgeId of roadPath.edgeIds){w.roadCondition[edgeId]=Math.max(0,(w.roadCondition[edgeId]??100)-wear);w.totalRoadWear+=wear;}
  log(w,day,hour,`Contrat de gros : ${amount} ${route.good.replaceAll('_',' ')} de ${from.name} vers ${destination.name}, facture ${invoice} jetons, payé ${cashPaid.toFixed(2)}${creditDue>0?`, crédit ${creditDue.toFixed(2)}`:''} ; départ de la charrette.`,'trade');
 }
}

function meetAndEat(w:VillageWorld,day:number,hour:number,physicalFoodVillages:ReadonlySet<VillageKey>=new Set()){
 for(const r of w.residents){const s=w.settlements[r.village];r.needs.hunger=clamp(r.needs.hunger+(isItinerant(r)?1:3),0,100);r.needs.rest=clamp(r.needs.rest+(hour>=6&&hour<20?2:0),0,100);r.needs.social=clamp(r.needs.social+(hour>=8&&hour<20?1:0),0,100);
  if(hour>=22||hour<6){const home=w.settlements[r.village];r.needs.rest=clamp(r.needs.rest-(home.population>home.housing?5:9));}if(hour===18)r.needs.social=clamp(r.needs.social-18);if(hour===23){r.needs.clothing=clamp(r.needs.clothing-2);if(r.needs.clothing===0&&r.clothingCycle===1){r.clothingCycle=2;w.totalClothingDiscarded=(w.totalClothingDiscarded??0)+1;r.lastEvent='son vêtement de seconde main est arrivé en fin de vie';}else if(r.needs.clothing===0&&r.clothingCycle===0){r.clothingCycle=2;r.lastEvent='son vêtement est trop usé pour être remis en circulation';}}
  if(r.needs.hunger>80||r.needs.health<45||r.needs.clothing<20)s.prosperity=Math.max(0,s.prosperity-.08);if(hour===20&&s.stock.savon>0&&r.needs.health<100){s.stock.savon--;r.needs.health=clamp(r.needs.health+2);}setMood(r);
 }
 if(hour===7||hour===13||hour===19){
  for(const village of Object.values(w.settlements)){
   // A physically migrated village receives meals only from ItemEntity pantries;
   // its legacy aggregate bread/ration counters must not feed residents in parallel.
   if(physicalFoodVillages.has(village.id))continue;
   const group=w.residents.filter(r=>r.village===village.id&&!isItinerant(r));const demand=group.length;
   const availableRations=village.stock.ration;
   const remaining=Math.max(0,demand-availableRations);
   const loaves=Math.min(village.stock.pain,Math.ceil(remaining/4));
   village.stock.pain-=loaves;
   const totalPortions=availableRations+loaves*4;
   const servings=Math.min(demand,totalPortions);
   village.stock.ration=Math.max(0,totalPortions-servings);
   const fed=group.slice().sort((a,b)=>b.needs.hunger-a.needs.hunger);
   fed.forEach((r,index)=>{if(index<servings){r.needs.hunger=clamp(r.needs.hunger-48);r.needs.health=clamp(r.needs.health+1,0,100);r.meals++;r.lastEvent='a mangé du pain avec les habitants';if(village.id==='basse_rive'&&hour===19)r.activity='mange et discute à la Taverne du Pont';w.totalMeals++;}else{r.needs.health=clamp(r.needs.health-3);w.shortages++;}});
   const missed=demand-servings;if(missed>0){village.prosperity=Math.max(0,village.prosperity-.4*missed);log(w,day,hour,`${village.name} : ${servings}/${demand} habitants servis, ${missed} repas manquants.`,'need');}else log(w,day,hour,`${village.name} : repas partagé, ${loaves} miche(s) consommée(s) pour ${demand} habitants.`,'social');
   // A single daily meal may be served to itinerants, but only from surplus
   // rations or bread above the permanent-household safety reserve. Their needs
   // can remain unmet; they never displace a resident meal or create food.
   if(hour===19){
    const itinerants=w.residents.filter(r=>r.village===village.id&&isItinerant(r)).sort((a,b)=>b.needs.hunger-a.needs.hunger||a.id.localeCompare(b.id,'en'));
    // Protect the same bread reserve used by the village market: three meal
    // cycles for the permanent population. Itinerants may eat only above it,
    // so today's solidarity meal cannot consume tomorrow's household ration.
    const breadSafetyReserve=Math.max(1,Math.ceil(village.population/4)*3);
    let sparePortions=Math.max(0,village.stock.ration-1);
    if(sparePortions<itinerants.length&&village.stock.pain>breadSafetyReserve){
     village.stock.pain--;
     village.stock.ration+=4;
     sparePortions=Math.max(0,village.stock.ration-1);
    }
    let servedItinerants=0;
    for(const person of itinerants){
     if(sparePortions<=0)break;
     if(person.needs.hunger<=50)continue;
     village.stock.ration--;
     sparePortions--;
     person.needs.hunger=clamp(person.needs.hunger-38);
     person.needs.health=clamp(person.needs.health+0.5,0,100);
     person.meals++;
     person.lastEvent='a reçu un repas solidaire prélevé sur le surplus';
     servedItinerants++;w.totalMendicantMeals++;
    }
    if(servedItinerants>0)log(w,day,hour,`${village.name} sert ${servedItinerants} repas solidaire(s) aux personnes itinérantes, sur le surplus disponible.`,'social');
   }
  }
 }
 if(hour===8){for(const village of Object.values(w.settlements)){
  const group=w.residents.filter(r=>r.village===village.id&&!isItinerant(r));
  const served=Math.min(village.stock.eau,group.length);village.stock.eau-=served;
  if(served<group.length){group.slice(served).forEach(r=>r.needs.health=clamp(r.needs.health-2));w.shortages+=group.length-served;log(w,day,hour,`${village.name} manque d'eau pour ${group.length-served} habitant(s).`,'need');}
  const itinerants=w.residents.filter(r=>r.village===village.id&&isItinerant(r));
  const waterSafetyReserve=Math.ceil(village.population*0.1);
  for(const person of itinerants){if(village.stock.eau<=waterSafetyReserve)break;village.stock.eau--;person.needs.health=clamp(person.needs.health+0.15,0,100);person.lastEvent='a bu de l’eau issue de la réserve disponible';w.totalMendicantWater++;}
 }}
 if(hour===8&&day%7===0){for(const village of Object.values(w.settlements)){
  // Permanent residents remain first in line, but a new garment is issued only
  // when clothing need is material. Their existing outfit moves into the used
  // stock exactly once; the new garment replaces it rather than duplicating it.
  const group=w.residents.filter(r=>r.village===village.id&&!isItinerant(r)).sort((a,b)=>a.needs.clothing-b.needs.clothing||a.id.localeCompare(b.id,'en'));
  for(const r of group){
   if(r.needs.clothing>48||village.stock.vetement<=0)continue;
   const cycle=r.clothingCycle??0;
   if(cycle===0){village.stock.vetement_occasion++;w.totalSecondHandRecovered=(w.totalSecondHandRecovered??0)+1;log(w,day,hour,`${r.name} remet son ancien vêtement en circulation après remplacement.`,'social');}
   else if(cycle===1)w.totalClothingDiscarded=(w.totalClothingDiscarded??0)+1;
   village.stock.vetement--;r.clothingCycle=0;r.needs.clothing=100;r.lastEvent='a reçu un vêtement neuf ; son ancien vêtement a été réemployé si son état le permet';
  }
  // A no-cost in-kind donation is reserved for people who cannot afford the
  // second-hand price. Other itinerants can use the staffed market shelf.
  const itinerants=w.residents.filter(r=>r.village===village.id&&isItinerant(r))
   .sort((a,b)=>a.needs.clothing-b.needs.clothing||a.id.localeCompare(b.id,'en'));
  if(day%28===0)for(const person of itinerants){
   const usedPrice=village.prices.vetement_occasion??BASE_MATERIAL_PRICES.vetement_occasion;
   const usedFromReserve=village.stock.vetement_occasion>0;
   const usedFromShelf=!usedFromReserve&&(village.marketStock?.vetement_occasion??0)>0;
   const hasMerchant=w.residents.some(r=>r.village===village.id&&r.profession==='marchand');
   const marketShelfHasItem=(village.marketStock?.vetement_occasion??0)>0;
   const marketCanRestock=(village.stock.vetement_occasion>(village.id==='basse_rive'?1:0));
   const canBuyLocally=hasMerchant&&person.wallet+0.001>=usedPrice&&(marketShelfHasItem||marketCanRestock);
   if(person.needs.clothing>60||canBuyLocally||(!usedFromReserve&&!usedFromShelf))continue;
   if(person.clothingCycle===1)w.totalClothingDiscarded=(w.totalClothingDiscarded??0)+1;
   if(usedFromReserve)village.stock.vetement_occasion--;else village.marketStock!.vetement_occasion=(village.marketStock!.vetement_occasion??0)-1;
   person.clothingCycle=1;person.secondHandGarmentsReceived=(person.secondHandGarmentsReceived??0)+1;person.needs.clothing=75;
   person.lastEvent='a reçu un vêtement de seconde main issu du stock récupéré';
   w.totalSecondHandDonations=(w.totalSecondHandDonations??0)+1;
   log(w,day,hour,`${person.name} reçoit un vêtement de seconde main donné par le circuit de réemploi de ${village.name}.`,'social');
  }
 }}
 // Neighbours meet by compatibility and history, not by arbitrary roster adjacency.
 if(hour===17){
  for(const village of ['val_morne','basse_rive','hautes_tiges'] as VillageKey[]){
   const waiting=w.residents.filter(r=>r.village===village&&r.lifeStage!=='enfant').slice().sort((a,b)=>a.id.localeCompare(b.id,'en'));
   while(waiting.length>=2){
    const a=waiting.shift()!;let bestIndex=0;let bestScore=-Infinity;
    for(let i=0;i<waiting.length;i++){
     const b=waiting[i];
     const familiarity=(a.relationships[b.id]??0)+(b.relationships[a.id]??0);
     const compatibility=(a.traits.sociability+b.traits.sociability+a.traits.generosity+b.traits.generosity)/40;
     const personalityFit=10-Math.abs(a.traits.patience-b.traits.patience)/2-Math.abs(a.traits.honesty-b.traits.honesty)/4;
     const score=familiarity+compatibility+personalityFit;
     if(score>bestScore){bestScore=score;bestIndex=i;}
    }
    const b=waiting.splice(bestIndex,1)[0];
    const delta=0.15+(a.traits.sociability+b.traits.generosity)/100;
    a.relationships[b.id]=Math.min(100,(a.relationships[b.id]??0)+delta);
    b.relationships[a.id]=Math.min(100,(b.relationships[a.id]??0)+delta);
    a.needs.social=clamp(a.needs.social-6);b.needs.social=clamp(b.needs.social-6);
    a.lastEvent=`a échangé avec ${b.name}`;b.lastEvent=`a échangé avec ${a.name}`;
    log(w,day,hour,`${a.name} et ${b.name} prennent un moment ensemble à ${w.settlements[village].name}.`,'social');
   }
   if(waiting.length===1){const elder=waiting[0];elder.activity='échange avec les voisins';elder.needs.social=clamp(elder.needs.social-3);}
  }
 }
}

/** Voluntary alms transfer existing resident money; no public or regional currency is minted. */
function distributeCharity(w:VillageWorld,day:number,hour:number):void{
 if(hour!==18||day%2!==0)return;
 const ids:VillageKey[]=['val_morne','basse_rive','hautes_tiges'];
 for(let index=0;index<ids.length;index++){
  const village=ids[index];
  const itinerant=w.residents.find(r=>r.village===village&&isItinerant(r));
  if(!itinerant||itinerant.wallet>=4)continue;
  const donors=w.residents.filter(r=>r.village===village&&!isItinerant(r)&&r.traits.generosity>=8&&r.wallet>1.25)
   .sort((a,b)=>b.traits.generosity-a.traits.generosity||b.wallet-a.wallet||a.id.localeCompare(b.id,'en'));
  if(!donors.length)continue;
  const donor=donors[(Math.floor((day-1)/2)+index)%donors.length];
  const amount=roundMoney(Math.min(0.5,Math.max(0,donor.wallet-1)));
  if(amount<=0)continue;
  donor.wallet=roundMoney(donor.wallet-amount);
  itinerant.wallet=roundMoney(itinerant.wallet+amount);
  w.totalCharityDonations=roundMoney(w.totalCharityDonations+amount);
  itinerant.lastEvent=`a reçu ${amount.toFixed(2)} jeton(s) de ${donor.name}`;
  log(w,day,hour,`${donor.name} donne ${amount.toFixed(2)} jeton à ${itinerant.name} ; transfert entre bourses, sans création de monnaie.`,'social');
 }
}

/** A resident's currently active shopping needs, ordered by urgency. */
function marketNeedsForResident(resident:Resident):{goods:Material[];benefit:number;urgency:number}[]{
 const needs:{goods:Material[];benefit:number;urgency:number}[]=[];
 if(resident.needs.clothing<62){
  const usedFirst=(resident.clothingCycle??2)===2;
  needs.push({goods:usedFirst?['vetement_occasion','vetement']:['vetement','vetement_occasion'],benefit:usedFirst?38:42,urgency:72-resident.needs.clothing});
 }
 if(resident.needs.health<54)needs.push({goods:['baume','savon'],benefit:12,urgency:68-resident.needs.health});
 else if(resident.needs.health<74)needs.push({goods:['savon','baume'],benefit:7,urgency:58-resident.needs.health});
 if(resident.needs.hunger>58)needs.push({goods:['pain'],benefit:28,urgency:resident.needs.hunger-48});
 return needs.sort((a,b)=>b.urgency-a.urgency);
}

function recordUnmetMarketDemand(settlement:Settlement,resident:Resident,day:number,good:Material,status:'rupture'|'budget'|'arriere_salaire'|'file_attente'){
 resident.lastMarketAttemptDay=day;resident.lastMarketGood=good;resident.lastMarketStatus=status;
 // These are failed attempts, not unique people or outstanding purchase orders.
 resident.marketUnmetDemand=(resident.marketUnmetDemand??0)+1;
 settlement.marketUnmetDemand=(settlement.marketUnmetDemand??0)+1;
 // Only genuine stockouts create actionable restock orders. A customer who
 // cannot afford a good, has unpaid wages, or is queued must not trigger a
 // merchant to spend scarce stock replenishing something they cannot buy.
 // Raw telemetry below still records every failed attempt for diagnostics.
 if(status==='rupture'){
  // A legacy in-memory v12 world can pass the permissive validator without a
  // demand semantics marker. Clear any ambiguous queue before adopting v1.
  if(settlement.marketDemandVersion!==1){settlement.marketDemand={};settlement.marketDemandVersion=1;}
  const demand=settlement.marketDemand??(settlement.marketDemand={});
  demand[good]=Math.min(24,Math.max(0,Math.floor(demand[good]??0))+1);
  settlement.marketStockouts=(settlement.marketStockouts??0)+1;
 }
 if(status==='budget'||status==='arriere_salaire')settlement.marketUnaffordable=(settlement.marketUnaffordable??0)+1;
}

/** Avoid retrying an unchanged failure every single day while keeping the market responsive. */
function marketRetryInterval(resident:Resident):number{
 switch(resident.lastMarketStatus){
  case 'rupture':return 3;
  case 'budget':return 5;
  case 'arriere_salaire':return 1;
  case 'file_attente':return 1;
  default:return 1;
 }
}

/**
 * Residents buy only from staffed, physically stocked shelves. A successful
 * purchase transfers money to the settlement treasury and records the need;
 * wage arrears and a small personal reserve prevent the market from draining
 * household liquidity. At most one item/person/day and three sales/village/day.
 */
function tradeAtVillageMarkets(w:VillageWorld,day:number,hour:number):void{
 if(hour!==18)return;
 for(const village of ['val_morne','basse_rive','hautes_tiges'] as VillageKey[]){
  const settlement=w.settlements[village];
  const shelf=settlement.marketStock??(settlement.marketStock=stock());
  const staffed=w.residents.some(r=>r.village===village&&['marchand','tavernier','herboriste'].includes(r.profession));
  if(!staffed)continue;
  const customers=w.residents.filter(r=>r.village===village&&r.profession!=='marchand')
   .map(resident=>({resident,needs:marketNeedsForResident(resident)}))
   .filter(entry=>{
    if(entry.needs.length===0)return false;
    const lastAttempt=entry.resident.lastMarketAttemptDay;
    return lastAttempt===undefined||day-lastAttempt>=marketRetryInterval(entry.resident);
   })
   .sort((a,b)=>{
    const aLast=a.resident.lastMarketAttemptDay??0;const bLast=b.resident.lastMarketAttemptDay??0;
    return aLast-bLast||b.needs[0].urgency-a.needs[0].urgency||a.resident.id.localeCompare(b.resident.id,'en');
   });
  let sales=0;
  for(const entry of customers){
   const customer=entry.resident;
   const primaryGood=entry.needs[0].goods[0];
   if(sales>=3){recordUnmetMarketDemand(settlement,customer,day,primaryGood,'file_attente');continue;}
   if(!isItinerant(customer)&&customer.unpaidWages>0.009){recordUnmetMarketDemand(settlement,customer,day,primaryGood,'arriere_salaire');continue;}
   const personalReserve=isItinerant(customer)?0:1;
   let purchased:{good:Material;price:number;benefit:number}|null=null;
   let sawUnaffordable=false;
   for(const need of entry.needs){
    for(const good of need.goods){
     const count=shelf[good]??0;
     if(count<=0)continue;
     const rawPrice=settlement.prices[good]??BASE_MATERIAL_PRICES[good];
     const price=roundMoney(Math.max(0,rawPrice));
     if(price<=0||customer.wallet+0.001<price+personalReserve){sawUnaffordable=true;continue;}
     purchased={good,price,benefit:need.benefit};
     break;
    }
    if(purchased)break;
   }
   if(!purchased){
    recordUnmetMarketDemand(settlement,customer,day,primaryGood,sawUnaffordable?'budget':'rupture');
    continue;
   }
   shelf[purchased.good]=Math.max(0,(shelf[purchased.good]??0)-1);
   // Close one outstanding request. If an acceptable substitute was bought,
   // clear one unit from both the requested and delivered good, never below 0.
   if(settlement.marketDemandVersion!==1){settlement.marketDemand={};settlement.marketDemandVersion=1;}
   const demandQueue=settlement.marketDemand??(settlement.marketDemand={});
   demandQueue[primaryGood]=Math.max(0,(demandQueue[primaryGood]??0)-1);
   if(purchased.good!==primaryGood)demandQueue[purchased.good]=Math.max(0,(demandQueue[purchased.good]??0)-1);
   customer.wallet=roundMoney(customer.wallet-purchased.price);
   settlement.treasury=roundMoney(settlement.treasury+purchased.price);
   settlement.marketSales=(settlement.marketSales??0)+1;
   settlement.marketRevenue=roundMoney((settlement.marketRevenue??0)+purchased.price);
   customer.marketPurchases=(customer.marketPurchases??0)+1;
   customer.marketSpent=roundMoney((customer.marketSpent??0)+purchased.price);
   customer.lastMarketAttemptDay=day;customer.lastMarketPurchaseDay=day;
   customer.lastMarketGood=purchased.good;customer.lastMarketStatus='achete';
   if(purchased.good==='vetement'){
    // A replacement must retire the previous outfit exactly once. A usable
    // first-life garment returns to the second-hand pool; a worn second-hand
    // garment is disposed. Without this step market purchases silently erased
    // or duplicated clothing inventory compared with the weekly issue path.
    if(customer.clothingCycle===0){
     settlement.stock.vetement_occasion=clamp((settlement.stock.vetement_occasion??0)+1);
     w.totalSecondHandRecovered=(w.totalSecondHandRecovered??0)+1;
    }else if(customer.clothingCycle===1){
     w.totalClothingDiscarded=(w.totalClothingDiscarded??0)+1;
    }
    customer.clothingCycle=0;
    customer.needs.clothing=clamp(customer.needs.clothing+purchased.benefit,0,100);
   }
   else if(purchased.good==='vetement_occasion'){
    if(customer.clothingCycle===0){
     settlement.stock.vetement_occasion=clamp((settlement.stock.vetement_occasion??0)+1);
     w.totalSecondHandRecovered=(w.totalSecondHandRecovered??0)+1;
    }else if(customer.clothingCycle===1){
     w.totalClothingDiscarded=(w.totalClothingDiscarded??0)+1;
    }
    customer.clothingCycle=1;customer.secondHandGarmentsReceived=(customer.secondHandGarmentsReceived??0)+1;
    customer.needs.clothing=clamp(customer.needs.clothing+purchased.benefit,0,100);
    w.totalSecondHandSales=(w.totalSecondHandSales??0)+1;
   }else if(purchased.good==='pain')customer.needs.hunger=clamp(customer.needs.hunger-purchased.benefit,0,100);
   else customer.needs.health=clamp(customer.needs.health+purchased.benefit,0,100);
   customer.lastEvent=`a acheté ${purchased.good.replaceAll('_',' ')} à l'étal de ${settlement.name}`;
   if(isItinerant(customer)){w.totalMendicantPurchases++;if(purchased.good==='pain'){customer.meals++;w.totalMendicantMeals++;}}
   log(w,day,hour,`${customer.name} achète ${purchased.good.replaceAll('_',' ')} au marché de ${settlement.name} pour ${purchased.price.toFixed(2)} jetons.`,'trade');
   sales++;
  }
 }
}
/** Boucles écologiques : les résidus deviennent amendement, l'eau est comptée et les sols se régénèrent lentement. */
function circularCycle(w:VillageWorld,day:number,hour:number){
 for(const s of Object.values(w.settlements)){
  // Les habitants produisent du fumier ; les résidus de chènevotte sont compostés en lots.
  if(hour===5){
   // Only the permanent settlement's documented sanitation flow is collected
   // as workshop-grade manure. Itinerant waste is not composted until the world
   // has a modeled collection service; otherwise one extra person can cross a
   // floor threshold and trigger an unfunded chènevotte import/compost loop.
   s.stock.fumier=clamp(s.stock.fumier+Math.max(1,Math.floor(s.population/6)));
  }
  if(hour===6){
   // Seasonal rain recharges the aquifer; pumping only restores a working reserve,
   // rather than minting a fixed amount of water regardless of local demand.
   const rainfall=[1.2,0.8,0.5,1.4,0.3,1.0,0.6][day%7];
   s.ecology.water=Math.min(100,s.ecology.water+rainfall);
   const farmers=w.residents.filter(r=>r.village===s.id&&r.profession==='cultivateur').length;
   const herbalists=w.residents.filter(r=>r.village===s.id&&r.profession==='herboriste').length;
   const masons=w.residents.filter(r=>r.village===s.id&&r.profession==='macon').length;
   const itinerants=w.residents.filter(r=>r.village===s.id&&isItinerant(r)).length;
   const dailyDemand=s.population+itinerants+Math.ceil(s.population/10)+farmers*4+herbalists*3+masons*2;
   const reserveTarget=Math.ceil(dailyDemand*1.5);
   const need=Math.max(0,reserveTarget-s.stock.eau);
   const aquiferFactor=0.9+s.ecology.water/100;
   const pumpingCapacity=Math.ceil(dailyDemand*aquiferFactor);
   const pumped=Math.min(need,pumpingCapacity);
   s.stock.eau=clamp(s.stock.eau+pumped);
   s.ecology.water=Math.max(0,s.ecology.water-pumped/Math.max(1,s.population)*0.08);
  }
  // Keep one chènevotte available for the papermill when this village has a papetier.
  // Without this priority, the 09:00 compost cycle always consumed the last unit
  // just before the paper recipe could reserve its co-product.
  const paperReserve=w.residents.some(resident=>resident.village===s.id&&resident.profession==='papetier')?1:0;
  if(hour===9||hour===18){
   if(s.stock.fumier>=2&&s.stock.chenevotte>paperReserve){
    if(produce(s,{fumier:2,chenevotte:1},{compost:2})){s.ecology.organicMatter=Math.min(100,s.ecology.organicMatter+2);s.ecology.wasteRecovered+=3;log(w,day,hour,`${s.name} composte fumier et chènevotte : 2 amendements récupérés.`,'work');}
   }else if(s.stock.fumier>=2){
    if(produce(s,{fumier:2},{compost:1})){s.ecology.organicMatter=Math.min(100,s.ecology.organicMatter+1);s.ecology.wasteRecovered+=3;log(w,day,hour,`${s.name} composte 2 unités de fumier : 1 amendement de secours récupéré.`,'work');}
   }
  }
  if(hour===10&&s.stock.eau>0){const used=Math.min(s.stock.eau,Math.max(1,Math.ceil(s.population/10)));s.stock.eau-=used;s.ecology.waterUsed+=used;}
  // La matière organique restaure la fertilité ; sans compost, le sol s'épuise progressivement.
  if(hour===23){
   if(s.ecology.organicMatter>=35){s.ecology.soil=Math.min(100,s.ecology.soil+1.2);s.ecology.organicMatter-=0.5;}else s.ecology.soil=Math.max(0,s.ecology.soil-0.15);
   // Stored grain slowly loses quality. A 1.5% daily loss stabilizes surplus silos
   // instead of allowing an unlimited stockpile to form from a small daily surplus.
   if(s.stock.ble>=20){
    const spoiledGrain=Math.max(1,Math.floor(s.stock.ble*0.015));
    s.stock.ble=Math.max(0,s.stock.ble-spoiledGrain);
    s.ecology.wasteRecovered+=spoiledGrain;
    s.ecology.organicMatter=Math.min(100,s.ecology.organicMatter+spoiledGrain*0.02);
   }
   // Bread has a finite shelf life, but an emergency reserve is protected.
   // Only the surplus above the 7-day repair window + one-day margin is composted.
   const breadReserve=calculateFoodReservePlan(s.population,7*24).requiredBreadForBakeryOutage;
   const breadSurplus=Math.max(0,s.stock.pain-breadReserve);
   if(breadSurplus>=1){
    const spoiled=Math.max(1,Math.floor(breadSurplus*0.08));
    s.stock.pain=Math.max(breadReserve,s.stock.pain-spoiled);
    s.ecology.wasteRecovered+=spoiled;
    s.ecology.organicMatter=Math.min(100,s.ecology.organicMatter+spoiled*0.05);
    log(w,day,hour,`${s.name} valorise ${spoiled} miche(s) rassie(s) dans le cycle organique.`,'work');
   }
  }
  s.ecology.soil=Math.max(0,Math.min(100,s.ecology.soil));s.ecology.water=Math.max(0,Math.min(100,s.ecology.water));s.ecology.organicMatter=Math.max(0,Math.min(100,s.ecology.organicMatter));
 }
}
function marketTargetStock(settlement:Settlement,good:Material):number{
 const population=settlement.population;
 if(good==='pain')return Math.max(3,Math.ceil(population/4)*2);
 if(good==='eau')return Math.max(4,Math.ceil(population*1.5));
 if(good==='ration')return Math.max(4,Math.ceil(population*0.25));
 if(good==='vetement')return Math.max(2,Math.ceil(population*0.08));
 if(good==='vetement_occasion')return Math.max(1,Math.ceil(population*0.04));
 if(['tige_chanvre','fibre','ble','farine','toile','fil','chenevotte','poussiere_chanvre','papier'].includes(good))return Math.max(4,Math.ceil(population*0.35));
 return Math.max(2,Math.ceil(population*0.12));
}
export function updateMarketPrices(settlement:Settlement,physicalByVillage?:WorkshopPhysicalStockByVillage){
 const pricedStock=workshopStockView(settlement,physicalByVillage).stock;
 for(const good of goods){
  const base=BASE_MATERIAL_PRICES[good];
  const target=marketTargetStock(settlement,good);
  const stockLevel=pricedStock[good];
  const pressure=(target-stockLevel)/target;
  const multiplier=Math.max(0.65,Math.min(1.8,1+pressure*0.45));
  settlement.prices[good]=Math.max(1,Math.min(80,Math.round(base*multiplier)));
 }
}
const WEEKLY_WAGE:Partial<Record<Profession,number>>={
 cultivateur:4,teilleur:5,papetier:5,meunier:4,boulanger:4,fileuse:4,tisserand:5,cordier:4,tailleur:5,
 carrier:5,macon:5,tavernier:4,marchand:4,herboriste:4,pressier:4,artisan:5,coursier:5,
};
function wageDueFor(r:Resident):number{
 if(r.lifeStage==='apprenti')return 1;
 if(r.lifeStage!=='actif'||r.profession==='habitant')return 0;
 return WEEKLY_WAGE[r.profession]??0;
}
const EXPORT_BASKET:Record<VillageKey,{good:Material;reserve:number}[]>={
 val_morne:[{good:'huile_chanvre',reserve:3},{good:'chanvre_graine',reserve:16},{good:'chaux',reserve:4},{good:'tige_chanvre',reserve:20},{good:'fibre',reserve:20},{good:'poussiere_chanvre',reserve:8}],
 basse_rive:[{good:'fil',reserve:4},{good:'toile',reserve:4},{good:'papier',reserve:2},{good:'vetement',reserve:14},{good:'corde',reserve:4},{good:'fibre',reserve:4}],
 hautes_tiges:[{good:'manche_outil',reserve:2},{good:'bloc_chanvre',reserve:8},{good:'isolant_chanvre',reserve:5},{good:'chaux',reserve:12},{good:'chenevotte',reserve:8}],
};
/** Export surplus to a finite regional buyer; payment moves money, it does not mint it. */
function exportSurplus(w:VillageWorld,day:number,hour:number){
 if(hour!==18||w.regionalTreasury<=0)return;
 const ids:VillageKey[]=['val_morne','basse_rive','hautes_tiges'];
 for(const id of ids){
  const settlement=w.settlements[id];const basket=EXPORT_BASKET[id];
  const offset=(day-1)%basket.length;
  let categoriesSold=0;
  // The regional buyer takes a small assortment every market day. This keeps
  // the textile village from depending on a single rotating export item and
  // gives its treasury enough diversified revenue to fund local payroll.
  for(let step=0;step<basket.length&&categoriesSold<2;step++){
   const candidate=basket[(offset+step)%basket.length];
   // Toile is now physically authoritative in Basse-Rive's ledger and has its
   // own export transaction. Never sell a legacy aggregate copy in parallel.
   if(id==='basse_rive'&&candidate.good==='toile')continue;
   const surplus=Math.max(0,settlement.stock[candidate.good]-candidate.reserve);
   if(surplus<1)continue;
   const listed=settlement.prices[candidate.good]??BASE_MATERIAL_PRICES[candidate.good];
   const unitPrice=Math.max(1,Math.round(listed*0.9));
   const amount=Math.min(3,surplus,Math.floor(w.regionalTreasury/unitPrice));
   if(amount<1)continue;
   const revenue=amount*unitPrice;
   settlement.stock[candidate.good]-=amount;
   settlement.treasury=roundMoney(settlement.treasury+revenue);
   w.regionalTreasury=roundMoney(w.regionalTreasury-revenue);
   w.totalExports+=amount;w.totalExportRevenue=roundMoney(w.totalExportRevenue+revenue);
   categoriesSold++;
   log(w,day,hour,`${settlement.name} exporte ${amount} ${candidate.good.replaceAll('_',' ')} au comptoir régional : +${revenue} jetons dans la caisse.`,'trade');
  }
 }
}
function roundMoney(value:number):number{return Math.round(value*100)/100;}
/** Weekly payroll: workers and apprentices earn income; an empty treasury creates arrears, never money. */
function settleWeeklyPayroll(w:VillageWorld,day:number,hour:number){
 if(hour!==18||day%7!==0)return;
 for(const id of ['val_morne','basse_rive','hautes_tiges'] as VillageKey[]){
  const settlement=w.settlements[id];
  const staff=w.residents.filter(r=>r.village===id&&wageDueFor(r)>0);
  for(const resident of staff)resident.unpaidWages=roundMoney(resident.unpaidWages+wageDueFor(resident));
  const due=roundMoney(staff.reduce((sum,r)=>sum+r.unpaidWages,0));
  const paid=roundMoney(Math.min(settlement.treasury,due));
  if(paid<=0)continue;
  let distributed=0;
  staff.forEach((resident,index)=>{
   const share=index===staff.length-1?roundMoney(paid-distributed):roundMoney(paid*resident.unpaidWages/Math.max(0.01,due));
   const amount=Math.min(resident.unpaidWages,Math.max(0,share));
   resident.wallet=roundMoney(resident.wallet+amount);
   resident.unpaidWages=roundMoney(Math.max(0,resident.unpaidWages-amount));
   distributed=roundMoney(distributed+amount);
  });
  // Correct rare cent-rounding residue against the final employee's payment.
  const residue=roundMoney(paid-distributed);
  if(residue>0&&staff.length){staff[staff.length-1].wallet=roundMoney(staff[staff.length-1].wallet+residue);staff[staff.length-1].unpaidWages=roundMoney(Math.max(0,staff[staff.length-1].unpaidWages-residue));}
  settlement.treasury=roundMoney(Math.max(0,settlement.treasury-paid));
  w.totalWagesPaid=roundMoney(w.totalWagesPaid+paid);
  log(w,day,hour,`${settlement.name} verse ${paid.toFixed(2)} jetons de salaires ; arriérés restants ${roundMoney(staff.reduce((sum,r)=>sum+r.unpaidWages,0)).toFixed(2)}.`,'work');
 }
}
/** Repay trade invoices from cash above the buyer's operating reserve. */
function settleTradeCredits(w:VillageWorld,day:number,hour:number){
 if(hour!==18||w.tradeCredits.length===0)return;
 w.tradeCredits.sort((a,b)=>a.createdDay-b.createdDay||a.id-b.id);
 const outstanding:TradeCredit[]=[];
 const dailyBudgets:Record<VillageKey,number>={val_morne:0,basse_rive:0,hautes_tiges:0};
 for(const id of ['val_morne','basse_rive','hautes_tiges'] as VillageKey[]){
  const buyer=w.settlements[id];
  const operatingReserve=Math.max(12,Math.ceil(buyer.population*1.5));
  // The cap applies to the buyer's total debt service, not to every invoice.
  // Without a shared budget, many small invoices could each consume 30% of
  // the same cash balance and silently empty the operating treasury.
  dailyBudgets[id]=roundMoney(Math.max(0,buyer.treasury-operatingReserve)*0.25);
 }
 for(const invoice of w.tradeCredits){
  const buyer=w.settlements[invoice.debtor];const seller=w.settlements[invoice.creditor];
  const payment=roundMoney(Math.min(invoice.amount,dailyBudgets[invoice.debtor]));
  if(payment>0){
   buyer.treasury=roundMoney(Math.max(0,buyer.treasury-payment));
   seller.treasury=roundMoney(seller.treasury+payment);
   invoice.amount=roundMoney(Math.max(0,invoice.amount-payment));
   dailyBudgets[invoice.debtor]=roundMoney(Math.max(0,dailyBudgets[invoice.debtor]-payment));
   w.totalCreditRepaid=roundMoney(w.totalCreditRepaid+payment);
   log(w,day,hour,`${buyer.name} rembourse ${payment.toFixed(2)} jetons à ${seller.name} ; reste dû ${invoice.amount.toFixed(2)}.`,'trade');
  }
  if(invoice.amount>0.009)outstanding.push(invoice);
 }
 w.tradeCredits=outstanding;
}
function housingAndMarket(w:VillageWorld,day:number,hour:number,physicalByVillage?:WorkshopPhysicalStockByVillage){
 if(hour!==16)return;
 const high=w.settlements.hautes_tiges;
 if(high.housing<high.population&&high.stock.bloc_chanvre>=4&&high.stock.corde>=2&&high.stock.panneau>=1){
  high.stock.bloc_chanvre-=4;high.stock.corde-=2;high.stock.panneau-=1;high.housing++;
  high.prosperity=Math.min(100,high.prosperity+1.5);
  log(w,day,hour,'Hautes-Tiges construit une pièce en chanvrelime et panneaux de chanvre. Capacité de logement +1.','build');
 }
 for(const settlement of Object.values(w.settlements)){
  const breadReserve=Math.ceil(settlement.population/4)*3;
  const waterReserve=settlement.population+Math.ceil(settlement.population/10);
  const clothingReserve=Math.max(1,Math.ceil(settlement.population/7));
  settlement.shortages=[];
  if(settlement.stock.pain<breadReserve)settlement.shortages.push('pain');
  if(settlement.stock.eau<waterReserve)settlement.shortages.push('eau');
  if(settlement.stock.vetement<clothingReserve)settlement.shortages.push('vetement');
  updateMarketPrices(settlement,physicalByVillage);
 }
}


const defaultTraits:Resident['traits']={patience:7,generosity:7,ambition:5,sociability:7,honesty:8};
export function getVillageEconomyMetrics(world:VillageWorld,id:VillageKey):VillageEconomyMetrics{
 const settlement=world.settlements[id];
 const people=world.residents.filter(r=>r.village===id);
 const permanentPeople=people.filter(r=>!isItinerant(r));
 const itinerantCount=people.filter(isItinerant).length;
 const count=(profession:Profession)=>permanentPeople.filter(r=>r.profession===profession).length;
 const dailyBreadDemand=(settlement.population*3+itinerantCount)/4;
 const dailyWaterDemand=settlement.population+itinerantCount+Math.ceil(settlement.population/10)+count('cultivateur')*4+count('herboriste')*3+count('macon')*2;
 const reserveTarget=Math.ceil(dailyWaterDemand*1.5);
 const pumpingCapacity=Math.ceil(dailyWaterDemand*(0.9+settlement.ecology.water/100));
 const expectedPumped=Math.min(Math.max(0,reserveTarget-settlement.stock.eau),pumpingCapacity);
 const waterInStock=settlement.stock.eau;
 const waterCoverageDays=(waterInStock+expectedPumped)/Math.max(0.01,dailyWaterDemand);
 const averageHealth=people.length?people.reduce((sum,r)=>sum+r.needs.health,0)/people.length:0;
 const wellbeingPercent=people.length?100*people.filter(r=>r.mood==='content').length/people.length:0;
 return {
  population:settlement.population,employed:permanentPeople.filter(r=>r.profession!=='habitant').length,
  apprentices:people.filter(r=>r.lifeStage==='apprenti').length,children:people.filter(r=>r.lifeStage==='enfant').length,elders:people.filter(r=>r.lifeStage==='aîné').length,
  dailyBreadDemand,breadReserveDays:(settlement.stock.pain+settlement.stock.ration/4)/Math.max(0.01,dailyBreadDemand),dailyWaterDemand,waterInStock,waterReserveDays:waterCoverageDays,
  averageHealth,wellbeingPercent,
  treasury:settlement.treasury,weeklyPayroll:people.reduce((sum,r)=>sum+wageDueFor(r),0),wageArrears:people.reduce((sum,r)=>sum+r.unpaidWages,0),
  tradeDebt:world.tradeCredits.filter(c=>c.debtor===id).reduce((sum,c)=>sum+c.amount,0),tradeReceivable:world.tradeCredits.filter(c=>c.creditor===id).reduce((sum,c)=>sum+c.amount,0),
  shipmentsIn:world.shipments.filter(s=>!s.returning&&s.to===id).reduce((sum,s)=>sum+s.amount,0),
  shipmentsOut:world.shipments.filter(s=>!s.returning&&s.from===id).reduce((sum,s)=>sum+s.amount,0),
  stockValue:goods.reduce((sum,good)=>sum+settlement.stock[good]*(settlement.prices[good]??BASE_MATERIAL_PRICES[good]),0),
 };
}
/** Rebuilds the v0.10.26 production post for Maël without minting seeds. */
function migrateMaelToHempPlot(source:Record<string,any>):void{
 const mael=Array.isArray(source.residents)?source.residents.find((r:any)=>r?.id==='mael'):null;
 if(!mael||mael.profession!=='habitant'||mael.workplace!=='Apprentissage du Tissage')return;
 mael.profession='cultivateur';mael.workplace='Parcelles du Tissage';mael.activity='prépare les parcelles de chanvre';
 const val=source.settlements?.val_morne;const basse=source.settlements?.basse_rive;
 if(val?.stock&&basse?.stock){
  const transfer=Math.min(4,Math.max(0,Math.floor(val.stock.chanvre_graine??0)));
  val.stock.chanvre_graine=Math.max(0,Math.floor(val.stock.chanvre_graine??0)-transfer);
  basse.stock.chanvre_graine=Math.max(0,Math.floor(basse.stock.chanvre_graine??0))+transfer;
 }
}


function isValidWorkshopInputAllocations(value:unknown,inputs:Partial<Record<Material,number>>):boolean{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const entries=Object.entries(value as Record<string,unknown>);
 if(entries.some(([good])=>!goods.includes(good as Material))||entries.length!==Object.keys(inputs).length)return false;
 for(const [good,amount] of Object.entries(inputs)){
  const allocation=(value as Record<string,unknown>)[good] as {aggregate?:unknown;physical?:unknown}|undefined;
  if(!allocation||typeof allocation!=='object'||!Number.isSafeInteger(allocation.aggregate)||Number(allocation.aggregate)<0||!Array.isArray(allocation.physical))return false;
  let physicalTotal=0;const sourceIds=new Set<string>();
  for(const source of allocation.physical){
   if(!source||typeof source!=='object')return false;
   const item=source as {locationId?:unknown;amount?:unknown};
   if(typeof item.locationId!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/.test(item.locationId)||!Number.isSafeInteger(item.amount)||Number(item.amount)<=0||sourceIds.has(item.locationId))return false;
   sourceIds.add(item.locationId);physicalTotal+=Number(item.amount);
  }
  if(Number(allocation.aggregate)+physicalTotal!==amount)return false;
 }
 return true;
}

export function normalizeVillageWorld(input:unknown):VillageWorld{
 let source:Record<string,any>;
 try{source=JSON.parse(JSON.stringify(input??{})) as Record<string,any>;}catch{return initialVillageWorld();}
 if(!source||typeof source!=='object'||!source.settlements||typeof source.settlements!=='object')return initialVillageWorld();
 const baseline=initialVillageWorld();
 source.residents=Array.isArray(source.residents)?source.residents.filter((r:any)=>r&&typeof r.id==='string'&&typeof r.name==='string'&&['val_morne','basse_rive','hautes_tiges'].includes(r.village)):[];
 // v0.10.11 accidentally inserted this one extra household record, while also
 // raising the saved High-Tiges headcount to 12. Remove only that exact artifact.
 const legacyPierre=source.residents.find((r:any)=>r.id==='pierre'&&r.name==='Pierre'&&r.village==='hautes_tiges'&&r.workplace==='Foyer des Terrasses'&&r.home==='Maison Haute'&&r.lifeStage==='aîné');
 const legacyHighTigesPermanentCount=source.residents.filter((r:any)=>r.village==='hautes_tiges'&&r.residentType!=='itinerant'&&r.profession!=='mendiant').length;
 if(legacyPierre&&legacyHighTigesPermanentCount===12)source.residents=source.residents.filter((r:any)=>r!==legacyPierre);
 const seenIds=new Set<string>();
 source.residents=source.residents.filter((r:any)=>{if(seenIds.has(r.id))return false;seenIds.add(r.id);return true;});
 source.settlements=source.settlements&&typeof source.settlements==='object'?source.settlements:{};
 migrateMaelToHempPlot(source);
 const world=source as unknown as VillageWorld;
 const rawOffices=source.employmentOffices&&typeof source.employmentOffices==='object'?source.employmentOffices:{};
 world.employmentOffices=Object.fromEntries((['val_morne','basse_rive','hautes_tiges'] as VillageKey[]).map(id=>{const raw=rawOffices[id]??{};return [id,{level:clamp(raw.level??0,0,3),nextCandidateDay:clamp(raw.nextCandidateDay??0,0,1_000_000)}];})) as Record<VillageKey,VillageEmploymentOffice>;
 for(const id of ['val_morne','basse_rive','hautes_tiges'] as VillageKey[]){
  const base=baseline.settlements[id];
  const persistedDemandVersion=source.settlements[id]?.marketDemandVersion;
  const raw={...base,...(source.settlements[id]&&typeof source.settlements[id]==='object'?source.settlements[id]:{})};
  source.settlements[id]=raw;
  const group=source.residents.filter((r:any)=>r.village===id&&r.residentType!=='itinerant'&&r.profession!=='mendiant');
  // The headcount is represented by individual residents; population-only inflation
  // from older buggy saves is corrected from the roster, never by inventing workers.
  const target=Math.max(base.population,group.length);
  const known=baseline.residents.filter(r=>r.village===id&&!isItinerant(r));
  for(const template of known){
   if(group.length>=target)break;
   if(source.residents.some((r:any)=>r.id===template.id))continue;
   const restored=JSON.parse(JSON.stringify(template)) as Resident;
   source.residents.push(restored);group.push(restored);
  }
  while(group.length<target){
   const index=group.length+1;
   let idSuffix=`${id}-foyer-${index}`;
   while(source.residents.some((r:any)=>r.id===idSuffix))idSuffix=`${idSuffix}-x`;
   const filler=resident(idSuffix,`Habitant ${index}`,id,'habitant','Foyer familial',base.name,defaultTraits,'actif');
   source.residents.push(filler);group.push(filler);
  }
  for(const template of baseline.residents.filter(r=>r.village===id&&isItinerant(r))){
   if(!source.residents.some((r:any)=>r.id===template.id))source.residents.push(JSON.parse(JSON.stringify(template)) as Resident);
  }
  const settlement=world.settlements[id] as Settlement;
  settlement.id=id;
  settlement.population=target;
  settlement.name=typeof raw.name==='string'?raw.name:base.name;
  settlement.housing=Number.isFinite(raw.housing)?Math.max(0,Math.floor(raw.housing)):base.housing;
  settlement.treasury=clampMoney(raw.treasury??base.treasury,0,1_000_000_000);
  settlement.prosperity=Number.isFinite(raw.prosperity)?Math.max(0,Math.min(100,raw.prosperity)):base.prosperity;
  settlement.stock=stock(Object.fromEntries(goods.map(g=>[g,Number.isFinite(raw.stock?.[g])?Math.max(0,Math.floor(raw.stock[g])):0])) as Partial<Record<Material,number>>);
  settlement.marketStock=stock(Object.fromEntries(goods.map(g=>[g,Number.isFinite(raw.marketStock?.[g])?Math.max(0,Math.floor(raw.marketStock[g])):0])) as Partial<Record<Material,number>>);
  // Old v12 queues mixed stockouts with unaffordable/arrears attempts. Only
  // preserve demand when its semantic version is explicit; never auto-reorder
  // a legacy queue that may contain customers unable to pay.
  settlement.marketDemandVersion=1;
  const actionableDemand=persistedDemandVersion===1?raw.marketDemand:{};
  settlement.marketDemand=Object.fromEntries(goods.map(g=>[g,Number.isFinite(actionableDemand?.[g])?Math.max(0,Math.min(24,Math.floor(actionableDemand[g]))):0]).filter(([,amount])=>Number(amount)>0)) as Partial<Record<Material,number>>;
  settlement.prices=raw.prices&&typeof raw.prices==='object'?Object.fromEntries(Object.entries(raw.prices).filter(([g,v])=>goods.includes(g as Material)&&Number.isFinite(v)&&Number(v)>0)) as Partial<Record<Material,number>>:{};
  settlement.shortages=Array.isArray(raw.shortages)?raw.shortages.filter((g:any)=>goods.includes(g)):[];
  settlement.marketSales=clamp(raw.marketSales??0);settlement.marketRevenue=clampMoney(raw.marketRevenue??0);settlement.marketUnmetDemand=clamp(raw.marketUnmetDemand??0);settlement.marketStockouts=clamp(raw.marketStockouts??0);settlement.marketUnaffordable=clamp(raw.marketUnaffordable??0);
  settlement.ecology={soil:clamp(raw.ecology?.soil??70,0,100),water:clamp(raw.ecology?.water??70,0,100),organicMatter:clamp(raw.ecology?.organicMatter??25,0,100),wasteRecovered:clamp(raw.ecology?.wasteRecovered??0),waterUsed:clamp(raw.ecology?.waterUsed??0)};
 }
 const validProfessions:Profession[]=['cultivateur','teilleur','papetier','meunier','boulanger','fileuse','tisserand','cordier','tailleur','carrier','macon','tavernier','marchand','herboriste','pressier','artisan','coursier','habitant','mendiant'];
 for(const r of world.residents){
  if(!validProfessions.includes(r.profession))r.profession='habitant';
  r.residentType=r.residentType==='itinerant'||r.profession==='mendiant'?'itinerant':'permanent';
  if(r.residentType==='itinerant')r.profession='mendiant';
  if(!['actif','apprenti','enfant','aîné'].includes(r.lifeStage))r.lifeStage=r.profession==='habitant'?'actif':'actif';
  r.workplace=typeof r.workplace==='string'?r.workplace:'Foyer familial';r.home=typeof r.home==='string'?r.home:'Logement communal';
  r.traits={...defaultTraits,...r.traits};
  r.professionLevel=clamp(r.professionLevel??(r.profession==='habitant'||r.residentType==='itinerant'?0:1),0,10);
  r.professionXp=clamp(r.professionXp??0,0,999);
  r.workPriority=(Number.isFinite(r.workPriority)?clamp(r.workPriority as number,0,3):2) as 0|1|2|3;
  if(typeof r.employmentPostId!=='string'||r.employmentPostId.length>64)r.employmentPostId=undefined;
  r.needs={hunger:clamp(r.needs?.hunger??18,0,100),rest:clamp(r.needs?.rest??16,0,100),social:clamp(r.needs?.social??22,0,100),health:clamp(r.needs?.health??100,0,100),clothing:clamp(r.needs?.clothing??85,0,100)};
  r.clothingCycle=r.clothingCycle===0||r.clothingCycle===1||r.clothingCycle===2?r.clothingCycle:(r.residentType==='itinerant'?2:0);
  r.secondHandGarmentsReceived=clamp(r.secondHandGarmentsReceived??0);
  r.marketPurchases=clamp(r.marketPurchases??0);r.marketSpent=clampMoney(r.marketSpent??0,0,1_000_000);r.marketUnmetDemand=clamp(r.marketUnmetDemand??0);
  const lastAttemptDay=r.lastMarketAttemptDay;const lastPurchaseDay=r.lastMarketPurchaseDay;
  r.lastMarketAttemptDay=typeof lastAttemptDay==='number'&&Number.isInteger(lastAttemptDay)&&lastAttemptDay>=0?lastAttemptDay:undefined;
  r.lastMarketPurchaseDay=typeof lastPurchaseDay==='number'&&Number.isInteger(lastPurchaseDay)&&lastPurchaseDay>=0?lastPurchaseDay:undefined;
  if(!['achete','rupture','budget','arriere_salaire','file_attente'].includes(r.lastMarketStatus??''))r.lastMarketStatus=undefined;
  if(!goods.includes(r.lastMarketGood as Material))r.lastMarketGood=undefined;
  r.relationships=r.relationships&&typeof r.relationships==='object'?r.relationships:{};
  r.playerBond={trust:clamp(r.playerBond?.trust??0,-20,20),respect:clamp(r.playerBond?.respect??0,-20,20),affinity:clamp(r.playerBond?.affinity??0,-20,20),meetings:clamp(r.playerBond?.meetings??0),memory:Array.isArray(r.playerBond?.memory)?r.playerBond.memory.slice(-8):[]};
  r.meals=clamp(r.meals??0);r.workHours=clamp(r.workHours??0);r.wallet=clampMoney(r.wallet??(r.residentType==='itinerant'?0:r.lifeStage==='actif'?5:r.lifeStage==='apprenti'?2:1),0,1_000_000);r.unpaidWages=clampMoney(r.unpaidWages??0,0,1_000_000);r.activity=typeof r.activity==='string'?r.activity:'reprend sa routine';r.lastEvent=typeof r.lastEvent==='string'?r.lastEvent:'la journée continue';
  if(!['content','fatigue','affame','isole','malade'].includes(r.mood))r.mood='content';
  const validWorkforceStates:ResidentWorkforceState[]=['unassigned','commuting','working','hauling','waiting_inputs','waiting_order','blocked','paused','recovering','off_shift'];
  if(!validWorkforceStates.includes(r.workforceState as ResidentWorkforceState))r.workforceState=r.residentType==='itinerant'?'unassigned':r.profession==='habitant'?'off_shift':r.workTask?(r.workTask.stage==='operating'?'working':'hauling'):'waiting_order';
  if(typeof r.workforceReason!=='string'||r.workforceReason.length>180)r.workforceReason=undefined;
  const task=r.workTask;
  if(task&&typeof task==='object'&&typeof task.id==='string'&&typeof task.recipeId==='string'&&['collecting','hauling_in','operating','hauling_out'].includes(task.stage)&&['warehouse','market'].includes(task.target)&&task.inputs&&typeof task.inputs==='object'&&task.outputs&&typeof task.outputs==='object'){
   const safeGoods=(record:Record<string,unknown>)=>Object.entries(record).every(([good,amount])=>goods.includes(good as Material)&&Number.isInteger(amount)&&Number(amount)>=0);
   const allocationPayload=task.inputAllocations;
   const allocationsValid=allocationPayload===undefined||isValidWorkshopInputAllocations(allocationPayload,task.inputs as Partial<Record<Material,number>>);
   if(safeGoods(task.inputs as Record<string,unknown>)&&safeGoods(task.outputs as Record<string,unknown>)&&allocationsValid&&Number.isInteger(task.startedDay)&&task.startedDay>=1&&Number.isInteger(task.startedHour)&&task.startedHour>=0&&task.startedHour<=23)r.workTask=task;
   else{
    // Legacy tasks had every input debited from the aggregate. New tasks may
    // mix aggregate and physical sources; never refund unknown physical units.
    if(allocationPayload===undefined){for(const [good,amount] of Object.entries((task as any).inputs??{})){if(goods.includes(good as Material)&&Number.isFinite(amount)&&Number(amount)>0)world.settlements[r.village].stock[good as Material]+=clamp(Number(amount));}}
    else if(allocationsValid){for(const [good,allocation] of Object.entries(allocationPayload as Record<string,{aggregate:number}>)){if(goods.includes(good as Material))world.settlements[r.village].stock[good as Material]+=clamp(allocation.aggregate);}}
    r.workTask=null;
   }
  }else r.workTask=null;
 }
 const shipmentIds=new Set<number>();
 world.shipments=Array.isArray(source.shipments)?source.shipments.filter((s:any)=>s&&Number.isInteger(s.id)&&s.id>0&&!shipmentIds.has(s.id)&&['val_morne','basse_rive','hautes_tiges'].includes(s.from)&&['val_morne','basse_rive','hautes_tiges'].includes(s.to)&&s.from!==s.to&&goods.includes(s.good)&&Number.isInteger(s.amount)&&s.amount>0&&Number.isInteger(s.progress)&&s.progress>=0&&Number.isInteger(s.duration)&&s.duration>0&&s.progress<s.duration&&(shipmentIds.add(s.id),true)).map((shipment:any)=>{
  const physicalAllocations=shipment.physicalAllocations;
  if(physicalAllocations!==undefined){
   if(!Array.isArray(physicalAllocations)||physicalAllocations.length===0)return false;
   const sourceIds=new Set<string>();let total=0;
   for(const source of physicalAllocations){
    if(!source||typeof source.locationId!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/.test(source.locationId)||!Number.isSafeInteger(source.amount)||source.amount<=0||sourceIds.has(source.locationId))return false;
    sourceIds.add(source.locationId);total+=source.amount;
   }
   if(total>shipment.amount|| (shipment.physicalDelivered!==undefined&&typeof shipment.physicalDelivered!=='boolean'))return false;
  }else if(shipment.physicalDelivered!==undefined)return false;
  const returning=shipment.returning===true;
  const route=findVillageRoadPath(returning?shipment.to:shipment.from,returning?shipment.from:shipment.to,source.roadCondition&&typeof source.roadCondition==='object'?source.roadCondition:{},{mode:'cart'});
  const legacyIds=Array.isArray(shipment.roadEdgeIds)?shipment.roadEdgeIds.filter((id:string)=>ROAD_EDGES.some(edge=>edge.id===id)):[];
  const legacyDirections=Array.isArray(shipment.roadDirections)?shipment.roadDirections.slice(0,legacyIds.length).map(Boolean):[];
  // Saved routes from pre-directional builds may point against a new one-way
  // regional feeder. Replan on load and preserve the cart's approximate time
  // fraction so it does not restart or jump to a different journey phase.
  const routeChanged=Boolean(route&&(legacyIds.join('|')!==route.edgeIds.join('|')||legacyDirections.join('|')!==route.legs.map(leg=>leg.forward).join('|')));
  const ids=route?.edgeIds??legacyIds;
  const directions=route?.legs.map(leg=>leg.forward)??legacyDirections;
  const roadDistance=route?.distance??(Number.isFinite(shipment.roadDistance)?Math.max(0,shipment.roadDistance):0);
  const duration=routeChanged?Math.max(2,Math.ceil(roadDistance/7)):shipment.duration;
  const progress=routeChanged?Math.min(duration-1,Math.floor((shipment.progress/Math.max(1,shipment.duration))*duration)):shipment.progress;
  return {...shipment,returning,progress,duration,roadEdgeIds:ids,roadDirections:directions,roadDistance};
 }):[];
 const creditIds=new Set<number>();
 world.tradeCredits=Array.isArray(source.tradeCredits)?source.tradeCredits.filter((c:any)=>c&&Number.isInteger(c.id)&&c.id>0&&!creditIds.has(c.id)&&['val_morne','basse_rive','hautes_tiges'].includes(c.creditor)&&['val_morne','basse_rive','hautes_tiges'].includes(c.debtor)&&c.creditor!==c.debtor&&Number.isFinite(c.amount)&&c.amount>0&&Number.isInteger(c.createdDay)&&c.createdDay>0&&(creditIds.add(c.id),true)).map((c:any)=>({...c,amount:roundMoney(c.amount)})).filter((c:any)=>c.amount>0):[];
 world.nextCreditId=Number.isFinite(source.nextCreditId)?Math.max(1,Math.floor(source.nextCreditId)):1;
 world.roadCondition=normalizeRoadConditions(source.roadCondition);
 world.totalRoadMaintenance=Math.max(0,Number.isFinite(source.totalRoadMaintenance)?Number(source.totalRoadMaintenance):0);world.totalRoadWear=Math.max(0,Number.isFinite(source.totalRoadWear)?Number(source.totalRoadWear):0);
 world.nextShipmentId=Number.isFinite(source.nextShipmentId)?Math.max(1,Math.floor(source.nextShipmentId)):1;
 world.workshopOrders=normalizeWorkshopOrders(source.workshopOrders);
 const activeOrderCounts=new Map<string,string[]>();
 for(const resident of world.residents){const orderId=resident.workTask?.orderId;const taskId=resident.workTask?.id;if(orderId&&taskId){const ids=activeOrderCounts.get(orderId)??[];ids.push(taskId);activeOrderCounts.set(orderId,ids);}}
 world.workshopOrders=reconcileWorkshopOrderReservations(world.workshopOrders,activeOrderCounts);
 world.nextWorkshopOrderId=nextWorkshopOrderId(source.nextWorkshopOrderId,world.workshopOrders);
 world.totalHarvest=clamp(source.totalHarvest??0);world.totalFiber=clamp(source.totalFiber??0);world.totalCloth=clamp(source.totalCloth??0);world.totalClothing=clamp(source.totalClothing??0);world.totalBlocks=clamp(source.totalBlocks??0);world.totalHandles=clamp(source.totalHandles??0);world.totalMeals=clamp(source.totalMeals??0);world.totalLime=clamp(source.totalLime??0);
 world.totalMendicantMeals=clamp(source.totalMendicantMeals??0);world.totalMendicantWater=clamp(source.totalMendicantWater??0);world.totalMendicantPurchases=clamp(source.totalMendicantPurchases??0);world.totalCharityDonations=roundMoney(Math.max(0,Number.isFinite(source.totalCharityDonations)?source.totalCharityDonations:0));
 world.totalSecondHandRecovered=clamp(source.totalSecondHandRecovered??0);world.totalSecondHandDonations=clamp(source.totalSecondHandDonations??0);world.totalSecondHandSales=clamp(source.totalSecondHandSales??0);world.totalClothingDiscarded=clamp(source.totalClothingDiscarded??0);
 world.regionalTreasury=clampMoney(source.regionalTreasury??250000,0,1_000_000_000);world.totalExports=clamp(source.totalExports??0);world.totalExportRevenue=clampMoney(source.totalExportRevenue??0);world.totalWagesPaid=clampMoney(source.totalWagesPaid??0);world.totalInterVillageTradeValue=clampMoney(source.totalInterVillageTradeValue??0);world.totalCreditRepaid=clampMoney(source.totalCreditRepaid??0);
 const openInvoices=roundMoney(world.tradeCredits.reduce((sum,credit)=>sum+credit.amount,0));
 // The ledger identity is exact: issued credit = repaid + currently open invoices.
 // Reconcile legacy/corrupted totals rather than preserving an impossible surplus.
 world.totalCreditIssued=roundMoney(openInvoices+world.totalCreditRepaid);
 const largestCreditId=world.tradeCredits.reduce((max,credit)=>Math.max(max,credit.id),0);
 world.nextCreditId=Math.max(world.nextCreditId,largestCreditId+1);
 world.nextShipmentId=Math.max(world.nextShipmentId,...world.shipments.map(shipment=>shipment.id+1),1);
 world.shortages=clamp(source.shortages??0);
 const eventIds=new Set<number>();
 world.events=Array.isArray(source.events)?source.events.filter((e:any)=>e&&Number.isInteger(e.id)&&e.id>0&&!eventIds.has(e.id)&&Number.isInteger(e.day)&&e.day>=1&&Number.isInteger(e.hour)&&e.hour>=0&&e.hour<=23&&typeof e.text==='string'&&['work','trade','need','social','build'].includes(e.kind)&&(eventIds.add(e.id),true)).slice(0,36):[];
 world.nextEventId=Number.isFinite(source.nextEventId)?Math.max(1,Math.floor(source.nextEventId)):1;
 world.nextEventId=Math.max(world.nextEventId,...world.events.map(event=>event.id+1),1);
 return world;
}

/** A carrier crew follows the repair graph even when a damaged segment is closed. */
function maintainRegionalRoads(w:VillageWorld,day:number,hour:number):void{
 if(hour!==7||day%2!==0)return;
 const crew=w.residents
  .filter(resident=>resident.village==='val_morne'&&resident.profession==='carrier'&&resident.residentType!=='itinerant'
   &&(resident.workPriority??2)>0&&!resident.workTask&&resident.needs.hunger<96&&resident.needs.rest<98&&resident.needs.health>=25)
  .sort((a,b)=>(a.workPriority??2)-(b.workPriority??2)||a.workHours-b.workHours||a.id.localeCompare(b.id,'en'))[0];
 const source=w.settlements.val_morne;
 if(!crew||source.stock.pierre_calcaire<1||source.stock.tige_chanvre<1)return;
 const candidates=ROAD_EDGES.filter(edge=>(w.roadCondition[edge.id]??100)<96)
  .sort((a,b)=>(w.roadCondition[a.id]??100)-(w.roadCondition[b.id]??100)||a.id.localeCompare(b.id));
 const target=candidates.find(edge=>{
  const fromVillage=(edge.from.startsWith('vm_')?'val_morne':edge.from.startsWith('ht_')?'hautes_tiges':'basse_rive') as VillageKey;
  const toVillage=(edge.to.startsWith('vm_')?'val_morne':edge.to.startsWith('ht_')?'hautes_tiges':'basse_rive') as VillageKey;
  return Boolean(findVillageRoadPath('val_morne',fromVillage,w.roadCondition,{allowClosed:true,mode:'cart'})||findVillageRoadPath('val_morne',toVillage,w.roadCondition,{allowClosed:true,mode:'cart'}));
 });
 if(!target)return;
 source.stock.pierre_calcaire--;source.stock.tige_chanvre--;
 const restored=Math.min(100,(w.roadCondition[target.id]??100)+5.5);
 const delta=restored-(w.roadCondition[target.id]??100);w.roadCondition[target.id]=restored;w.totalRoadMaintenance+=delta;
 crew.activity=`entretient le chemin ${target.id.replaceAll('-',' ')}`;crew.lastEvent=`a réparé ${target.id.replaceAll('-',' ')} (+${delta.toFixed(1)} %)`;
 log(w,day,hour,`Équipe d'entretien : ${target.id.replaceAll('-',' ')} restauré à ${restored.toFixed(1)} %.`,'work');
}

export interface VillageSimulationOptions { physicalFoodVillages?: readonly VillageKey[]; }
export function advanceVillageWorld(input:VillageWorld,day:number,hour:number,physicalByVillage?:WorkshopPhysicalStockByVillage,incidents?:readonly WorkshopIncident[],options:VillageSimulationOptions={}):VillageWorld{
 if(incidents!==undefined)assertValidWorkshopIncidentSchedule(incidents);
 const w:VillageWorld=isVillageWorld(input)?JSON.parse(JSON.stringify(input)) as VillageWorld:normalizeVillageWorld(input);
 const availablePhysical:WorkshopPhysicalStockByVillage|undefined=physicalByVillage?Object.fromEntries(
  Object.entries(physicalByVillage).map(([village,stockByMaterial])=>[village,Object.fromEntries(
   Object.entries(stockByMaterial??{}).map(([material,entry])=>[material,entry?{total:entry.total,sources:entry.sources.map(source=>({...source}))}:entry]),
  )]),
 ) as WorkshopPhysicalStockByVillage:undefined;
 for(const s of Object.values(w.settlements)){for(const good of goods)if(!Number.isFinite(s.stock[good]))s.stock[good]=0;if(!s.ecology)s.ecology={soil:70,water:70,organicMatter:25,wasteRecovered:0,waterUsed:0};}
 // Incident transitions are explicit and deterministic; repairs occur automatically at the scheduled end hour.
 for(const transition of getWorkshopIncidentTransitions(incidents,day,hour)){
  const label=transition.incident.facility==='mill'?'moulin':'four';
  if(transition.transition==='started')log(w,day,hour,`${w.settlements[transition.incident.village].name} : ${label} arrêté (${transition.incident.cause.replaceAll('_',' ')}), réparation prévue dans ${transition.incident.durationHours} h.`,'work');
  else log(w,day,hour,`${w.settlements[transition.incident.village].name} : ${label} réparé et remis en service.`,'work');
 }
 // Infrastructure (water, compost and aquifer) updates before anyone starts work.
 circularCycle(w,day,hour);
 maintainRegionalRoads(w,day,hour);
 for(const {resident:r} of w.residents.map((resident,index)=>({resident,index})).sort((a,b)=>(a.resident.workPriority??2)-(b.resident.workPriority??2)||a.index-b.index))workResident(w,r,day,hour,availablePhysical,incidents);
 restockVillageMarkets(w,day,hour);
 advanceRecruitmentArrivals(w,day,hour);
 for(const local of Object.values(w.settlements)){
  // Legacy/aggregate transformations share the same facility availability as named workers.
  // This prevents a test outage from pausing a resident while hidden fallback production continues.
  if(!getActiveWorkshopIncident(incidents,local.id,'mill',day,hour)&&(hour===12||hour===14||hour===16||(local.id==='basse_rive'&&hour===10)))produce(local,{ble:2},{farine:1});
  if(!getActiveWorkshopIncident(incidents,local.id,'bakery',day,hour)&&(hour===7||hour===17))produce(local,{farine:3},{pain:9});
 }
 moveGoods(w,day,hour,availablePhysical);meetAndEat(w,day,hour,new Set(options.physicalFoodVillages ?? []));housingAndMarket(w,day,hour,availablePhysical);
 exportSurplus(w,day,hour);settleWeeklyPayroll(w,day,hour);settleTradeCredits(w,day,hour);distributeCharity(w,day,hour);tradeAtVillageMarkets(w,day,hour);
 for(const s of Object.values(w.settlements)){s.prosperity=Math.max(0,Math.min(100,s.prosperity));for(const good of goods)s.stock[good]=clamp(s.stock[good]);}
 if(hour===23){const permanent=w.residents.filter(r=>!isItinerant(r));const itinerants=w.residents.filter(isItinerant);log(w,day,hour,`Bilan du jour ${day} : ${permanent.filter(r=>r.mood==='content').length}/${permanent.length} habitants permanents se sentent bien ; ${itinerants.length} personne(s) itinérante(s), ${w.totalMeals} repas garantis et ${w.totalMendicantMeals} repas solidaires servis au total ; ${w.shipments.length} charrette(s) en route.`,'social');}
 return w;
}
export type VillageChoice='help'|'honest'|'trade'|'rude';
export function meetVillageResident(input:VillageWorld,id:string):{world:VillageWorld;line:string}{
 const world:VillageWorld=JSON.parse(JSON.stringify(input));const r=world.residents.find(x=>x.id===id);if(!r)return {world,line:'Cette personne est introuvable.'};
 r.playerBond.meetings++;const mood=r.needs.hunger>75?'a faim et manque de patience':r.needs.rest>80?'semble épuisé':r.playerBond.trust>5?'te reconnaît et t’accueille chaleureusement':r.playerBond.trust< -3?'reste sur ses gardes':'t’observe avec curiosité';
 return {world,line:`${r.name} ${mood}. ${r.activity}. « Je suis ${r.name}, ${r.profession.replaceAll('_',' ')} à ${r.workplace}. »`};
}
export function chooseVillageResponse(input:VillageWorld,id:string,choice:VillageChoice):{world:VillageWorld;line:string}{
 const world:VillageWorld=JSON.parse(JSON.stringify(input));const r=world.residents.find(x=>x.id===id);if(!r)return {world,line:'Aucune réponse.'};const b=r.playerBond;
 const values={help:{trust:1+r.traits.generosity/5,respect:1,affinity:2},honest:{trust:1+r.traits.honesty/4,respect:2,affinity:1},trade:{trust:r.traits.honesty>=7?1:0,respect:1+r.traits.ambition/5,affinity:r.traits.ambition>=7?2:0},rude:{trust:-2-r.traits.patience/5,respect:-2,affinity:-2}}[choice];
 b.trust=Math.max(-20,Math.min(20,b.trust+values.trust));b.respect=Math.max(-20,Math.min(20,b.respect+values.respect));b.affinity=Math.max(-20,Math.min(20,b.affinity+values.affinity));b.memory=[...b.memory,choice].slice(-8);
 const response=choice==='help'?(r.traits.generosity>=7?'Ton aide lui fait plaisir.':'Ton aide est acceptée, mais la prudence reste de mise.') :choice==='honest'?(r.traits.honesty>=8?'Ta franchise gagne son respect.':'La franchise est appréciée, mais les actes devront suivre.') :choice==='trade'?(r.traits.ambition>=7?'Il voit une occasion de faire affaire.':'L’offre est examinée avec prudence.'):(r.traits.patience<=5?'La provocation déclenche une réaction vive et met fin à la discussion.':'La discussion se refroidit et la confiance recule.');
 r.lastEvent=`a parlé avec toi : ${choice}`;return {world,line:`${r.name} : « ${response} »`};
}

export function isVillageWorld(value:unknown):value is VillageWorld{
 if(!value||typeof value!=='object')return false;
 const w=value as VillageWorld;
 const ids:VillageKey[]=['val_morne','basse_rive','hautes_tiges'];
 const validSettlement=(s:unknown)=>{
  if(!s||typeof s!=='object')return false;
  const x=s as Settlement;
  if(!goods.every(g=>Number.isFinite(x.stock?.[g])&&x.stock[g]>=0))return false;
  const marketStock=x.marketStock;
  if(marketStock&&!goods.every(g=>Number.isFinite(marketStock[g]??0)&&Number(marketStock[g]??0)>=0))return false;
  if(x.marketDemandVersion!==undefined&&x.marketDemandVersion!==1)return false;
  const marketDemand=x.marketDemand;
  if(marketDemand&&Object.entries(marketDemand).some(([good,amount])=>!goods.includes(good as Material)||!Number.isSafeInteger(amount)||Number(amount)<0||Number(amount)>24))return false;
  if(!Number.isInteger(x.population)||x.population<=0||!Number.isFinite(x.prosperity)||x.prosperity<0||x.prosperity>100||!Number.isInteger(x.housing)||x.housing<0||!Number.isFinite(x.treasury)||x.treasury<0)return false;
  if(['marketSales','marketRevenue','marketUnmetDemand','marketStockouts','marketUnaffordable'].some(key=>{const value=(x as any)[key];return value!==undefined&&(!Number.isFinite(value)||value<0);}))return false;
  if(!x.ecology||!['soil','water','organicMatter'].every(k=>Number.isFinite(x.ecology[k as keyof Settlement['ecology']])&&x.ecology[k as keyof Settlement['ecology']]>=0&&x.ecology[k as keyof Settlement['ecology']]<=100))return false;
  if(!Number.isFinite(x.ecology.wasteRecovered)||x.ecology.wasteRecovered<0||!Number.isFinite(x.ecology.waterUsed)||x.ecology.waterUsed<0)return false;
  if(!Array.isArray(x.shortages)||!x.shortages.every(g=>goods.includes(g)))return false;
  return !x.prices||Object.entries(x.prices).every(([g,p])=>goods.includes(g as Material)&&Number.isFinite(p)&&Number(p)>0);
 };
 if(!w.settlements||!ids.every(id=>validSettlement(w.settlements[id]))||!Array.isArray(w.residents)||!Array.isArray(w.shipments)||!Array.isArray(w.tradeCredits)||!Array.isArray(w.events))return false;
 if(!w.shipments.every(shipment=>{
  if(!shipment||!Number.isInteger(shipment.id)||shipment.id<=0||!ids.includes(shipment.from)||!ids.includes(shipment.to)||shipment.from===shipment.to||!goods.includes(shipment.good)||!Number.isInteger(shipment.amount)||shipment.amount<=0||!Number.isInteger(shipment.progress)||shipment.progress<0||!Number.isInteger(shipment.duration)||shipment.duration<=0||shipment.progress>=shipment.duration||typeof shipment.returning!=='boolean')return false;
  if(shipment.physicalAllocations===undefined)return shipment.physicalDelivered===undefined;
  if(!Array.isArray(shipment.physicalAllocations)||shipment.physicalAllocations.length===0||(shipment.physicalDelivered!==undefined&&typeof shipment.physicalDelivered!=='boolean'))return false;
  const sourceIds=new Set<string>();let total=0;
  for(const source of shipment.physicalAllocations){if(!source||typeof source.locationId!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/.test(source.locationId)||!Number.isSafeInteger(source.amount)||source.amount<=0||sourceIds.has(source.locationId))return false;sourceIds.add(source.locationId);total+=source.amount;}
  return total<=shipment.amount;
 }))return false;
 if(ids.some(id=>w.residents.filter(r=>r.village===id&&!isItinerant(r)).length!==w.settlements[id].population))return false;
 if(ids.some(id=>w.residents.filter(r=>r.village===id&&isItinerant(r)).length>1))return false;
 if(!w.employmentOffices||ids.some(id=>!w.employmentOffices[id]||!Number.isInteger(w.employmentOffices[id].level)||w.employmentOffices[id].level<0||w.employmentOffices[id].level>3||!Number.isInteger(w.employmentOffices[id].nextCandidateDay)||w.employmentOffices[id].nextCandidateDay<0))return false;
 if(!Array.isArray(w.workshopOrders)||!Number.isSafeInteger(w.nextWorkshopOrderId)||w.nextWorkshopOrderId<1)return false;
 const orderIds=new Set<string>();
 if(!w.workshopOrders.every(order=>{
  if(!order||typeof order.id!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,79}$/.test(order.id)||orderIds.has(order.id)
   ||!ids.includes(order.village)||typeof order.workplace!=='string'||!order.workplace.trim()||order.workplace.length>120
   ||!Number.isInteger(order.targetBatches)||order.targetBatches<1||order.targetBatches>999
   ||!Number.isInteger(order.completedBatches)||order.completedBatches<0||!Number.isInteger(order.reservedBatches)||order.reservedBatches<0
   ||order.completedBatches+order.reservedBatches>order.targetBatches||!Number.isInteger(order.priority)||order.priority<1||order.priority>3
   ||!['queued','active','paused','blocked','completed','cancelled'].includes(order.status)
   ||!Number.isInteger(order.createdDay)||order.createdDay<1||!Number.isInteger(order.createdHour)||order.createdHour<0||order.createdHour>23
   ||!Array.isArray(order.history)||order.history.length>24
   ||!Array.isArray(order.reservedTaskIds)||order.reservedTaskIds.length!==order.reservedBatches
   ||!Array.isArray(order.completedTaskIds)||order.completedTaskIds.length>999
   ||new Set(order.reservedTaskIds).size!==order.reservedTaskIds.length||new Set(order.completedTaskIds).size!==order.completedTaskIds.length
   ||order.reservedTaskIds.some(taskId=>order.completedTaskIds.includes(taskId)))return false;
  const definition=order && typeof order.recipeId==='string' ? getWorkshopOrderRecipe(order.recipeId,order.profession) : undefined;
  if(!definition||definition.output!==order.output)return false;
  if(order.status==='blocked'&&(typeof order.blockedReason!=='string'||!order.blockedReason.trim()))return false;
  if(order.status!=='blocked'&&order.blockedReason!==undefined)return false;
  orderIds.add(order.id);return true;
 }))return false;
 const validProfessions:Profession[]=['cultivateur','teilleur','papetier','meunier','boulanger','fileuse','tisserand','cordier','tailleur','carrier','macon','tavernier','marchand','herboriste','pressier','artisan','coursier','habitant','mendiant'];
 const validStages:LifeStage[]=['actif','apprenti','enfant','aîné'];
 const idsSeen=new Set<string>();
 if(!w.residents.every(r=>{
  if(!r||typeof r.id!=='string'||!r.id||idsSeen.has(r.id)||typeof r.name!=='string'||!ids.includes(r.village)||!validProfessions.includes(r.profession)||!validStages.includes(r.lifeStage)||(r.residentType!==undefined&&!['permanent','itinerant'].includes(r.residentType)))return false;
  if(!r.needs||!['hunger','rest','social','health','clothing'].every(k=>Number.isFinite(r.needs[k as keyof Needs])&&r.needs[k as keyof Needs]>=0&&r.needs[k as keyof Needs]<=100))return false;
  if(!Number.isFinite(r.wallet)||r.wallet<0||!Number.isFinite(r.unpaidWages)||r.unpaidWages<0)return false;
  if(r.professionLevel!==undefined&&(!Number.isInteger(r.professionLevel)||r.professionLevel<0||r.professionLevel>10))return false;
  if(r.professionXp!==undefined&&(!Number.isInteger(r.professionXp)||r.professionXp<0||r.professionXp>999))return false;
  if(r.workPriority!==undefined&&(!Number.isInteger(r.workPriority)||r.workPriority<0||r.workPriority>3))return false;
  if(r.workforceState!==undefined&&!['unassigned','commuting','working','hauling','waiting_inputs','waiting_order','blocked','paused','recovering','off_shift'].includes(r.workforceState))return false;
  if(r.workforceReason!==undefined&&(typeof r.workforceReason!=='string'||r.workforceReason.length>180))return false;
  if(r.employmentPostId!==undefined&&(typeof r.employmentPostId!=='string'||r.employmentPostId.length>64))return false;
  if(!r.traits||!['patience','generosity','ambition','sociability','honesty'].every(k=>Number.isFinite(r.traits[k as keyof Resident['traits']])))return false;
  if(!r.relationships||typeof r.relationships!=='object'||!r.playerBond||!Number.isFinite(r.playerBond.trust)||!Number.isFinite(r.playerBond.respect)||!Number.isFinite(r.playerBond.affinity)||!Array.isArray(r.playerBond.memory))return false;
  if(!Number.isFinite(r.meals)||r.meals<0||!Number.isFinite(r.workHours)||r.workHours<0)return false;
  if(r.clothingCycle!==undefined&&![0,1,2].includes(r.clothingCycle))return false;
  if(r.secondHandGarmentsReceived!==undefined&&(!Number.isSafeInteger(r.secondHandGarmentsReceived)||r.secondHandGarmentsReceived<0))return false;
  if([r.marketPurchases,r.marketUnmetDemand].some(value=>value!==undefined&&(!Number.isSafeInteger(value)||value<0)))return false;
  if(r.marketSpent!==undefined&&(!Number.isFinite(r.marketSpent)||r.marketSpent<0))return false;
  if(r.lastMarketAttemptDay!==undefined&&(!Number.isInteger(r.lastMarketAttemptDay)||r.lastMarketAttemptDay<0))return false;
  if(r.lastMarketPurchaseDay!==undefined&&(!Number.isInteger(r.lastMarketPurchaseDay)||r.lastMarketPurchaseDay<0))return false;
  if(r.lastMarketGood!==undefined&&!goods.includes(r.lastMarketGood))return false;
  if(r.lastMarketStatus!==undefined&&!['achete','rupture','budget','arriere_salaire','file_attente'].includes(r.lastMarketStatus))return false;
  if(r.workTask!==undefined&&r.workTask!==null){
   const task=r.workTask as WorkshopTask;
   const validStage=['collecting','hauling_in','operating','hauling_out'].includes(task.stage);
   const validTarget=task.target==='warehouse'||task.target==='market';
   const validGoods=(record:unknown)=>Boolean(record&&typeof record==='object'&&Object.entries(record).every(([good,amount])=>goods.includes(good as Material)&&Number.isInteger(amount)&&Number(amount)>=0));
   const validAllocations=(value:unknown,inputs:Partial<Record<Material,number>>)=>{
    if(value===undefined)return true;
    if(!value||typeof value!=='object'||Array.isArray(value))return false;
    const entries=Object.entries(value as Record<string,unknown>);
    if(entries.some(([good])=>!goods.includes(good as Material)))return false;
    for(const [good,amount] of Object.entries(inputs)){
     const allocation=(value as Record<string,unknown>)[good];
     if(!allocation||typeof allocation!=='object'||Array.isArray(allocation))return false;
     const item=allocation as {aggregate?:unknown;physical?:unknown};
     if(!Number.isSafeInteger(item.aggregate)||Number(item.aggregate)<0||!Array.isArray(item.physical))return false;
     let physicalTotal=0;const sourceIds=new Set<string>();
     for(const source of item.physical){
      if(!source||typeof source!=='object')return false;
      const entry=source as {locationId?:unknown;amount?:unknown};
      if(typeof entry.locationId!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/.test(entry.locationId)||!Number.isSafeInteger(entry.amount)||Number(entry.amount)<=0||sourceIds.has(entry.locationId))return false;
      sourceIds.add(entry.locationId);physicalTotal+=Number(entry.amount);
     }
     if(Number(item.aggregate)+physicalTotal!==amount)return false;
    }
    return entries.length===Object.keys(inputs).length;
   };
   if(typeof task.id!=='string'||typeof task.recipeId!=='string'||(task.orderId!==undefined&&(typeof task.orderId!=='string'||!orderIds.has(task.orderId)))||typeof task.label!=='string'||!validStage||!validTarget||!validGoods(task.inputs)||!validGoods(task.outputs)||!validAllocations(task.inputAllocations,task.inputs)||!Number.isInteger(task.startedDay)||task.startedDay<1||!Number.isInteger(task.startedHour)||task.startedHour<0||task.startedHour>23)return false;
  }
  idsSeen.add(r.id);return true;
 }))return false;
 const creditIds=new Set<number>();
 if(!w.tradeCredits.every(c=>Number.isInteger(c.id)&&c.id>0&&!creditIds.has(c.id)&&ids.includes(c.creditor)&&ids.includes(c.debtor)&&c.creditor!==c.debtor&&Number.isFinite(c.amount)&&c.amount>0&&Number.isInteger(c.createdDay)&&c.createdDay>0&&(creditIds.add(c.id),true)))return false;
 const shipmentIds=new Set<number>();
 if(!w.shipments.every(s=>Number.isInteger(s.id)&&s.id>0&&!shipmentIds.has(s.id)&&ids.includes(s.from)&&ids.includes(s.to)&&s.from!==s.to&&goods.includes(s.good)&&Number.isInteger(s.amount)&&s.amount>0&&Number.isInteger(s.progress)&&s.progress>=0&&Number.isInteger(s.duration)&&s.duration>0&&s.progress<s.duration&&typeof s.returning==='boolean'&&Array.isArray(s.roadEdgeIds)&&s.roadEdgeIds.every(id=>ROAD_EDGES.some(edge=>edge.id===id))&&Array.isArray(s.roadDirections)&&s.roadDirections.length===s.roadEdgeIds.length&&Number.isFinite(s.roadDistance)&&s.roadDistance>=0&&(shipmentIds.add(s.id),true)))return false;
 if(!w.roadCondition||ROAD_EDGES.some(edge=>!Number.isFinite(w.roadCondition[edge.id])||w.roadCondition[edge.id]<0||w.roadCondition[edge.id]>100))return false;
 const eventIds=new Set<number>();
 if(!w.events.every(e=>Number.isInteger(e.id)&&e.id>0&&!eventIds.has(e.id)&&Number.isInteger(e.day)&&e.day>=1&&Number.isInteger(e.hour)&&e.hour>=0&&e.hour<=23&&typeof e.text==='string'&&['work','trade','need','social','build'].includes(e.kind)&&(eventIds.add(e.id),true)))return false;
 const counters=[w.nextEventId,w.nextShipmentId,w.totalRoadMaintenance,w.totalRoadWear,w.totalHarvest,w.totalFiber,w.totalCloth,w.totalClothing,w.totalBlocks,w.totalHandles,w.totalMeals,w.totalLime,w.totalMendicantMeals,w.totalMendicantWater,w.totalMendicantPurchases,w.totalCharityDonations,w.totalSecondHandRecovered??0,w.totalSecondHandDonations??0,w.totalSecondHandSales??0,w.totalClothingDiscarded??0,w.regionalTreasury,w.totalExports,w.totalExportRevenue,w.totalWagesPaid,w.totalInterVillageTradeValue,w.nextCreditId,w.totalCreditIssued,w.totalCreditRepaid,w.shortages];
 const creditOutstanding=w.tradeCredits.reduce((sum,credit)=>sum+credit.amount,0);
 const creditLedgerValid=w.totalCreditIssued+0.009>=w.totalCreditRepaid&&Math.abs(creditOutstanding-(w.totalCreditIssued-w.totalCreditRepaid))<0.02;
 const nextCreditValid=w.nextCreditId>Math.max(0,...w.tradeCredits.map(credit=>credit.id));
 const nextShipmentValid=w.nextShipmentId>Math.max(0,...w.shipments.map(shipment=>shipment.id));
 const nextEventValid=w.nextEventId>Math.max(0,...w.events.map(event=>event.id));
 const activeOrderCounts=new Map<string,string[]>();
 for(const resident of w.residents){const orderId=resident.workTask?.orderId;const taskId=resident.workTask?.id;if(orderId&&taskId){const taskIds=activeOrderCounts.get(orderId)??[];taskIds.push(taskId);activeOrderCounts.set(orderId,taskIds);}}
 const reservationsMatch=w.workshopOrders.every(order=>order.reservedBatches===order.reservedTaskIds.length
  &&order.reservedBatches===(activeOrderCounts.get(order.id)??[]).length
  &&order.reservedTaskIds.every(taskId=>(activeOrderCounts.get(order.id)??[]).includes(taskId)));
 const nextOrderValid=w.nextWorkshopOrderId>Math.max(0,...w.workshopOrders.map(order=>{const match=/^work-order-(\d+)$/.exec(order.id);return match?Number(match[1]):0;}));
 return reservationsMatch&&nextOrderValid&&counters.every(n=>Number.isFinite(n)&&n>=0)&&w.nextEventId>=1&&w.nextShipmentId>=1&&w.nextCreditId>=1&&nextCreditValid&&nextShipmentValid&&nextEventValid&&creditLedgerValid;
}
