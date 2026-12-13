import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useGameStore } from '../core/store';
import { loadGame, migrateSave, SAVE_KEY } from '../systems/save/saveGame';
import { initialEconomy, runEconomyHours } from '../simulation/economy';
import { defaultBonds, chooseNpcResponse, moodFor, npcPersonalities, npcActivityAt, npcReaction } from '../simulation/social';
import { initialVillageWorld, advanceVillageWorld, meetVillageResident, chooseVillageResponse, isVillageWorld, normalizeVillageWorld, updateMarketPrices, getVillageEconomyMetrics } from '../simulation/villages';
import { findVillageRoadPath } from '../simulation/roadRouting';
import { createBasseRivePhysicalWorld, BUD_BACKPACK_ID } from '../simulation/physicalWorldFactory';
import { HEMP_SEED_GALETTE_ID } from '../simulation/physicalHempIndustry';

const runLongEconomySimulations = (globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }).process?.env?.RUN_LONG_ECONOMY_SIMULATIONS === '1';

const initialState = {
  stress: 12,
  satiety: 70,
  currency: 8,
  zone: 'serre7' as const,
  attributes: { densite: 1, aura: 1, vivacite: 1, empathie: 1, debrouillardise: 1 },
  inventory: [] as { id: string; count: number }[],
  physicalWorld: createBasseRivePhysicalWorld().state,
  transactionReceipts: [] as string[],
  quests: { serre7_pompe: 'not_started' as const, premiers_reperes: 'active' as const, district_relay: 'not_started' as const, conquete_chanvriere:'active' as const },
  reputation: { botanistes: 0, reseau: 0, collectif: 0, sanitaire: 0 },
  flags: {},
  conquest:{influence:0,allied:{val_morne:false,basse_rive:false,hautes_tiges:false}},
  activeResident:null,
  economy:initialEconomy(),
  dialogue: null,
  message: '',
};

describe('progression de la première tranche', () => {
  beforeEach(() => useGameStore.setState(initialState));

  it('conserve le comportement historique de l’inventaire pour les matériaux non migrés', () => {
    useGameStore.getState().addItem('fibre');
    useGameStore.getState().addItem('fibre', 2);
    expect(useGameStore.getState().inventory).toEqual([{ id: 'fibre', count: 3 }]);
  });

  it('empêche les anciens helpers de recréer des compteurs pour les objets migrés', () => {
    const before = useGameStore.getState().physicalWorld;
    const scrapBefore = before.items['basse-rive-scrap-pile-01']?.quantity;
    useGameStore.getState().addItem('ferraille', 2);
    useGameStore.getState().addItem('capsule_graines', 1);
    useGameStore.getState().addItem('kit_reparation', 1);
    useGameStore.getState().removeItem('ferraille', 1);
    const after = useGameStore.getState();
    expect(after.inventory).toEqual([]);
    expect(after.physicalWorld.items['basse-rive-scrap-pile-01']?.quantity).toBe(scrapBefore);
    expect(after.message).toContain('objet physique');
  });

  it('consomme un vrai repas chanvrier et augmente la satiété sans recréer de stock', () => {
    const world = useGameStore.getState().physicalWorld;
    const backpack = world.containers[BUD_BACKPACK_ID];
    const itemId = 'test-physical-hemp-galette';
    const preparedWorld = {
      ...world,
      worldVersion: world.worldVersion + 1,
      items: { ...world.items, [itemId]: {
        id: itemId, definitionId: HEMP_SEED_GALETTE_ID, quantity: 1,
        location: { kind: 'container' as const, containerId: BUD_BACKPACK_ID },
        condition: 100, ownerId: 'bud', quality: 82, lotId: 'lot:test-galette',
        provenance: ['crop:test-hemp-crop', 'recipe:hemp-seed-galette-cooking'], version: 0,
      } },
      containers: { ...world.containers, [BUD_BACKPACK_ID]: { ...backpack, itemIds: [...backpack.itemIds, itemId], version: backpack.version + 1 } },
    };
    useGameStore.setState({ physicalWorld: preparedWorld, satiety: 50 });
    expect(useGameStore.getState().eatPhysicalHempFood(itemId)).toBe(true);
    const after = useGameStore.getState();
    expect(after.satiety).toBe(78);
    expect(after.physicalWorld.items[itemId]?.location).toEqual({ kind: 'consumed', reason: 'meal-consumed' });
    expect(after.physicalWorld.containers[BUD_BACKPACK_ID].itemIds).not.toContain(itemId);
    expect(after.physicalWorld.events.some(event => event.type === 'FoodConsumed' && event.itemId === itemId)).toBe(true);
    expect(after.physicalWorld.items[itemId]?.provenance).toContain('crop:test-hemp-crop');
  });

  it('navigue vers un embranchement de dialogue', () => {
    useGameStore.getState().setDialogue('start');
    useGameStore.getState().applyChoice(undefined, 'curious');
    expect(useGameStore.getState().dialogue).toBe('curious');
  });

  it('accepte la quête de la serre depuis un dialogue', () => {
    useGameStore.getState().applyChoice('accept_greenhouse');
    expect(useGameStore.getState().quests.serre7_pompe).toBe('active');
    expect(useGameStore.getState().dialogue).toBe('accepted');
  });

  it('augmente la réputation botaniste après remerciement', () => {
    useGameStore.getState().applyChoice('thank_botanist');
    expect(useGameStore.getState().reputation.botanistes).toBe(1);
  });

  it('récompense une rencontre positive avec Ilyes', () => {
    useGameStore.getState().applyChoice('help_scavenger');
    expect(useGameStore.getState().dialogue).toBe('ilyes_helped');
    useGameStore.getState().applyChoice('thank_scavenger');
    expect(useGameStore.getState().reputation.reseau).toBe(1);
    expect(useGameStore.getState().dialogue).toBeNull();
  });

  it('permet de refuser Ilyes sans modifier la réputation', () => {
    useGameStore.getState().applyChoice('decline_scavenger');
    expect(useGameStore.getState().dialogue).toBe('ilyes_declined');
    expect(useGameStore.getState().reputation.reseau).toBe(0);
  });
});

describe('économie, artisanat et migration', () => {
  beforeEach(() => useGameStore.setState(initialState));

  it('retire les ingrédients sans laisser de pile négative', () => {
    useGameStore.setState({ inventory: [{ id: 'fibre', count: 3 }] });
    useGameStore.getState().removeItem('fibre', 2);
    expect(useGameStore.getState().inventory).toEqual([{ id: 'fibre', count: 1 }]);
  });

  it('migre une sauvegarde v1 jusqu’au schéma actuel sans perdre la progression', () => {
    const migrated = migrateSave({
      version: 1,
      savedAt: '2026-12-04',
      player: { x: 1, y: 1, z: 1, stress: 5, attributes: {} },
      inventory: [{ id: 'capsule_graines', count: 1 }],
      quests: {},
      reputation: { botanistes: 0, reseau: 0, collectif: 0, sanitaire: 0 },
      flags: {},
    });
    expect(migrated?.version).toBe(14);
    expect(migrated?.zone).toBe('serre7');
    expect(migrated?.currency).toBe(8);
    expect(migrated?.inventory).toEqual([]);
    const bag = migrated?.physicalWorld?.containers[BUD_BACKPACK_ID];
    expect(bag?.itemIds.reduce((total, id) => total + (migrated?.physicalWorld?.items[id]?.definitionId === 'capsule_graines' ? migrated.physicalWorld.items[id].quantity : 0), 0)).toBe(1);
  });

  it('migre les ressources ciblées vers le monde physique au lieu de laisser un second compteur', () => {
    const migrated = createBasseRivePhysicalWorld({ legacyInventory: [
      { id: 'ferraille', count: 2 }, { id: 'capsule_graines', count: 1 },
    ] });
    expect(migrated.remainingLegacyInventory).toEqual([]);
    const bag = migrated.state.containers[BUD_BACKPACK_ID];
    expect(bag.itemIds.reduce((total, id) => total + migrated.state.items[id].quantity, 0)).toBe(3);
  });

  it('migre une sauvegarde v2 jusqu’au schéma actuel et conserve la zone et les jetons', () => {
    const migrated = migrateSave({ version: 2, zone: 'zone_verte', currency: 4, player: { x: 0, y: 1, z: 2, stress: 20, attributes: {} }, inventory: [], quests: { district_relay: 'active' }, reputation: {}, flags: {} });
    expect(migrated?.version).toBe(14);
    expect(migrated?.zone).toBe('zone_verte');
    expect(migrated?.currency).toBe(4);
    expect(migrated?.quests.district_relay).toBe('active');
  });

  it('normalise et conserve les attributs lors de la migration', () => {
    const migrated = migrateSave({ version: 3, player: { x: 0, y: 1, z: 2, stress: 10, attributes: { empathie: 4, aura: 150, densite: -2 } }, inventory: [] });
    expect(migrated?.player.attributes.empathie).toBe(4);
    expect(migrated?.player.attributes.aura).toBe(99);
    expect(migrated?.player.attributes.densite).toBe(1);
    expect(migrated?.player.attributes.vivacite).toBe(1);
  });

  it('retombe sur la sauvegarde v2 si la sauvegarde principale est illisible', () => {
    const legacy = JSON.stringify({ version: 2, zone: 'zone_verte', currency: 6, player: { x: 1, y: 1, z: 1, stress: 8 }, inventory: [], quests: {}, reputation: {}, flags: {} });
    vi.stubGlobal('localStorage', { getItem: (key: string) => key === SAVE_KEY ? '{json cassé' : key === 'tdbo-save-v2' ? legacy : null });
    try {
      const loaded = loadGame();
      expect(loaded?.version).toBe(14);
      expect(loaded?.zone).toBe('zone_verte');
      expect(loaded?.currency).toBe(6);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('rejette une sauvegarde corrompue ou une position invalide', () => {
    expect(migrateSave('{bad json}')).toBeNull();
    expect(migrateSave({ version: 3, player: { x: NaN, y: 0, z: 0 }, inventory: [] })).toBeNull();
  });

  it('répare le relais en consommant le kit et donne la récompense une seule fois', () => {
    useGameStore.setState({ physicalWorld: createBasseRivePhysicalWorld({ legacyInventory: [{ id: 'kit_reparation', count: 1 }] }).state, inventory: [], quests: { ...initialState.quests, district_relay: 'active' } });
    expect(useGameStore.getState().repairRelay([9, 0.65, 0])).toBe(true);
    expect(useGameStore.getState().inventory).toEqual([]);
    expect(useGameStore.getState().currency).toBe(13);
    expect(useGameStore.getState().reputation.reseau).toBe(2);
    expect(useGameStore.getState().repairRelay([9, 0.65, 0])).toBe(false);
    expect(useGameStore.getState().currency).toBe(13);
  });


  it('plante une capsule dans la Serre 7 et améliore empathie', () => {
    useGameStore.setState({ physicalWorld: createBasseRivePhysicalWorld({ legacyInventory: [{ id: 'capsule_graines', count: 1 }] }).state, inventory: [] });
    expect(useGameStore.getState().useItem('capsule_graines', [-2.8, 0.65, -2.2])).toBe(true);
    expect(useGameStore.getState().physicalWorld.items['legacy-capsule-graines-stack-1']?.location.kind).toBe('consumed');
    expect(useGameStore.getState().inventory).toEqual([]);
    expect(useGameStore.getState().flags.serre7_seed_planted).toBe(true);
    expect(useGameStore.getState().reputation.botanistes).toBe(1);
    expect(useGameStore.getState().attributes.empathie).toBe(2);
    expect(useGameStore.getState().useItem('capsule_graines', [-2.8, 0.65, -2.2])).toBe(false);
  });

  it('refuse de planter une capsule hors de la Serre 7', () => {
    useGameStore.setState({ zone: 'zone_verte', physicalWorld: createBasseRivePhysicalWorld({ legacyInventory: [{ id: 'capsule_graines', count: 1 }] }).state, inventory: [] });
    expect(useGameStore.getState().useItem('capsule_graines', [-2.8, 0.65, -2.2])).toBe(false);
    expect(useGameStore.getState().inventory).toHaveLength(0);
    expect(useGameStore.getState().physicalWorld.items['legacy-capsule-graines-stack-1']?.location.kind).toBe('container');
  });

  it('déduit les jetons et récompense une transaction', () => {
    useGameStore.getState().applyChoice('district_trade');
    expect(useGameStore.getState().currency).toBe(5);
    expect(useGameStore.getState().reputation.reseau).toBe(1);
  });
});


describe('simulation économique et personnalités',()=>{
  it('transforme le blé en farine puis en pain sans créer de matière première',()=>{
    const start=initialEconomy(); const after=runEconomyHours(start,3);
    expect(after.totalWheatHarvested-start.totalWheatHarvested).toBe(3);
    expect(after.totalFlourMilled-start.totalFlourMilled).toBeGreaterThanOrEqual(0);
    expect(after.totalBreadBaked-start.totalBreadBaked).toBeGreaterThanOrEqual(0);
    expect(after.villages.val_morne.stock.ble).toBe(start.villages.val_morne.stock.ble+1);
  });
  it('fait consommer du pain à la taverne au service du soir',()=>{
    const start=initialEconomy(); const at19=runEconomyHours(start,13);
    expect(at19.hour).toBe(19); expect(at19.eatenBread).toBeGreaterThanOrEqual(1);
    expect(at19.villages.basse_rive.stock.pain).toBeLessThan(start.villages.basse_rive.stock.pain+at19.totalBreadBaked);
  });
  it('fait circuler une caravane entre les villages',()=>{
    const result=runEconomyHours(initialEconomy(),24);
    expect(result.caravan.trips).toBeGreaterThan(0);
    expect(result.events.some(e=>e.kind==='trade')).toBe(true);
  });
  it.skipIf(!runLongEconomySimulations)('maintient le bilan blé-farine-pain et nourrit les deux villages sur 20 jours',()=>{
    const result=runEconomyHours(initialEconomy(),480);
    expect(result.totalFlourMilled*2).toBe(result.totalBreadBaked);
    expect(result.eatenBread).toBe(result.totalBreadBaked);
    expect(result.unfedRations).toBe(0);
  });
  it('conserve économie et relations dans une ancienne sauvegarde v4',()=>{
    const economy=runEconomyHours(initialEconomy(),12); const bonds=defaultBonds(); bonds.mara.trust=7;
    const migrated=migrateSave({version:4,player:{x:1,y:1,z:1,stress:5},inventory:[],economy,npcBonds:bonds});
    expect(migrated?.economy?.hour).toBe(economy.hour); expect(migrated?.npcBonds?.mara.trust).toBe(7);
  });
  it('fait évoluer une relation selon la personnalité et le choix',()=>{
    const bonds=defaultBonds(); const helped=chooseNpcResponse(bonds,'mara','help');
    expect(helped.mara.trust).toBeGreaterThan(bonds.mara.trust);
    expect(moodFor(npcPersonalities.mara,helped.mara)).not.toBe('irritated');
    expect(npcActivityAt(npcPersonalities.sana,12).activity).toContain('sert');
    expect(npcReaction('ilyes','trade')).toContain('apprécie');
    expect(npcReaction('mara','trade')).toContain('se ferme');
    const insulted=chooseNpcResponse(helped,'mara','rude');
    expect(insulted.mara.trust).toBeLessThan(helped.mara.trust);
  });
});


describe('économie chanvrière et vie quotidienne',()=>{
 it.skipIf(!runLongEconomySimulations)('fait tourner trois villages, 37 habitants permanents et trois itinérants sans stocks négatifs',()=>{
  let world=initialVillageWorld();
  for(let day=1;day<=20;day++)for(let hour=0;hour<24;hour++)world=advanceVillageWorld(world,day,hour);
  expect(world.residents.filter(r=>r.residentType!=='itinerant')).toHaveLength(37);
  expect(world.residents.filter(r=>r.residentType==='itinerant')).toHaveLength(3);
  expect(Object.keys(world.settlements)).toHaveLength(3);
  expect(world.totalHarvest).toBeGreaterThan(0);
  expect(world.totalFiber).toBeGreaterThan(0);
  expect(world.totalCloth).toBeGreaterThan(0);
  expect(world.totalClothing).toBeGreaterThan(0);
  expect(world.totalBlocks).toBeGreaterThan(0);
  expect(world.totalLime).toBeGreaterThan(0);
  expect(world.totalHandles).toBeGreaterThan(0);
  expect(world.shortages).toBe(0);
  expect(Object.values(world.settlements).every(v=>Object.values(v.stock).every(n=>n>=0))).toBe(true);
  expect(isVillageWorld(world)).toBe(true);
 });
 it.skipIf(!runLongEconomySimulations)('maintient nourriture, eau et santé pendant 120 jours simulés',()=>{
  let world=initialVillageWorld();
  for(let day=1;day<=120;day++)for(let hour=0;hour<24;hour++)world=advanceVillageWorld(world,day,hour);
  expect(world.residents.filter(r=>r.residentType!=='itinerant')).toHaveLength(37);
  expect(world.residents.filter(r=>r.residentType==='itinerant')).toHaveLength(3);
  expect(world.totalMeals).toBe(37*3*120);
  expect(world.shortages).toBe(0);
  expect(world.residents.filter(r=>r.residentType!=='itinerant').every(r=>r.needs.health>=95&&r.mood==='content')).toBe(true);
  expect(Object.values(world.settlements).every(v=>v.stock.eau>0&&v.stock.pain>0)).toBe(true);
  expect(Math.max(...Object.values(world.settlements).map(v=>v.stock.pain))).toBeLessThan(30);
  expect(world.settlements.basse_rive.stock.fibre).toBeLessThan(40);
  expect(world.settlements.hautes_tiges.stock.fibre).toBeLessThan(20);
  expect(world.settlements.val_morne.stock.ble).toBeLessThan(200);
  expect(isVillageWorld(world)).toBe(true);
 });
 it('corrige le foyer fantôme de v0.10.11 sans perdre un vrai habitant',()=>{
  const legacy=initialVillageWorld();
  legacy.residents.push({...legacy.residents.find(r=>r.id==='alix')!,id:'pierre',name:'Pierre',village:'hautes_tiges',workplace:'Foyer des Terrasses',home:'Maison Haute',lifeStage:'aîné'});
  legacy.settlements.hautes_tiges.population=12;
  const normalized=normalizeVillageWorld(legacy);
  expect(normalized.residents.filter(r=>r.residentType!=='itinerant')).toHaveLength(37);
  expect(normalized.residents.filter(r=>r.residentType==='itinerant')).toHaveLength(3);
  expect(normalized.settlements.hautes_tiges.population).toBe(11);
  expect(normalized.residents.some(r=>r.id==='pierre')).toBe(false);
  expect(isVillageWorld(normalized)).toBe(true);
 });
 it('ne compose pas les prix et respecte la durée complète des livraisons',()=>{
  const world=initialVillageWorld();
  const market=world.settlements.basse_rive;
  updateMarketPrices(market); const first={...market.prices};
  updateMarketPrices(market); expect(market.prices).toEqual(first);
  let tick=world;
  for(let hour=0;hour<=8;hour++)tick=advanceVillageWorld(tick,1,hour);
  const shipment=tick.shipments.find(s=>s.from==='val_morne'&&s.to==='basse_rive'&&s.good==='ble');
  expect(shipment?.progress).toBe(0);
  const deliveryHour=8+(shipment?.duration??0);
  for(let hour=9;hour<deliveryHour;hour++){
   tick=advanceVillageWorld(tick,1,hour);
   expect(tick.shipments.find(s=>s.id===shipment?.id)?.progress).toBe(hour-8);
  }
  const stockBeforeDelivery=tick.settlements.basse_rive.stock.ble;
  tick=advanceVillageWorld(tick,1,deliveryHour);
  const returning=tick.shipments.find(s=>s.id===shipment?.id);
  expect(returning?.returning).toBe(true);
  expect(returning?.progress).toBe(0);
  expect(returning?.duration).toBe(Math.max(2,Math.ceil((returning?.roadDistance??0)/7)));
  expect(tick.settlements.basse_rive.stock.ble).toBe(stockBeforeDelivery+(shipment?.amount??0));
  // Delivery events are rolling telemetry; assert at the delivery tick before later hourly events age them out.
  expect(tick.events.filter(event=>event.text.includes('Livraison à Basse-Rive : 8 ble')).length).toBe(1);
  const returnDuration=returning?.duration??0;
  let day=1; let hour=deliveryHour;
  for(let step=0;step<returnDuration;step++){
   hour+=1;if(hour>=24){day+=1;hour=0;}
   tick=advanceVillageWorld(tick,day,hour);
  }
  expect(tick.shipments.some(s=>s.id===shipment?.id)).toBe(false);
  expect(isVillageWorld(tick)).toBe(true);
 });
 it('expose des indicateurs de réserve et de population exacts',()=>{
  const world=initialVillageWorld(); const metrics=getVillageEconomyMetrics(world,'hautes_tiges');
  expect(metrics.population).toBe(11); expect(metrics.employed).toBe(4);
  expect(metrics.children+metrics.apprentices+metrics.elders).toBe(7);
  expect(metrics.dailyBreadDemand).toBe(8.5); expect(metrics.dailyWaterDemand).toBeGreaterThan(0);
  expect(metrics.averageHealth).toBe(100); expect(metrics.breadReserveDays).toBeGreaterThan(0);
  expect(metrics.waterInStock).toBeGreaterThan(0); expect(metrics.waterReserveDays).toBeGreaterThanOrEqual(1.4);
  expect(metrics.treasury).toBeGreaterThan(0); expect(metrics.weeklyPayroll).toBeGreaterThan(0); expect(metrics.wageArrears).toBe(0);
  expect(metrics.tradeDebt).toBe(0); expect(metrics.tradeReceivable).toBe(0);
 });
 it('paie les contrats de caravanes depuis la caisse acheteuse sans créer de monnaie',()=>{
  let world=initialVillageWorld();
  world.settlements.basse_rive.treasury=1; // Force a partial cash payment plus a recorded trade credit.
  const totalMoney=(w:any)=>w.regionalTreasury+Object.values(w.settlements).reduce((sum:any,s:any)=>sum+s.treasury,0)+w.residents.reduce((sum:any,r:any)=>sum+r.wallet,0);
  const before=totalMoney(world); const originBefore=world.settlements.val_morne.treasury; const buyerBefore=world.settlements.basse_rive.treasury;
  for(let hour=0;hour<=8;hour++)world=advanceVillageWorld(world,1,hour);
  expect(world.shipments.some(s=>s.from==='val_morne'&&s.to==='basse_rive'&&s.good==='ble')).toBe(true);
  expect(world.settlements.val_morne.treasury).toBeGreaterThan(originBefore);
  expect(world.settlements.basse_rive.treasury).toBeLessThan(buyerBefore);
  expect(world.totalInterVillageTradeValue).toBeGreaterThan(0);
  expect(world.tradeCredits.some(c=>c.debtor==='basse_rive'||c.creditor==='basse_rive')).toBe(true);
  expect(totalMoney(world)).toBeCloseTo(before,2);
 });
 it('réconcilie les registres financiers et répare tous les compteurs monotones',()=>{
  const legacy=initialVillageWorld() as any;
  legacy.tradeCredits=[{id:7,creditor:'val_morne',debtor:'basse_rive',amount:12.5,createdDay:3}];
  legacy.totalCreditIssued=999;legacy.totalCreditRepaid=5;legacy.nextCreditId=2;
  const deliveryPath=findVillageRoadPath('val_morne','basse_rive')!;
  legacy.shipments=[{id:9,from:'val_morne',to:'basse_rive',good:'ble',amount:2,progress:0,duration:3,returning:false,roadEdgeIds:[...deliveryPath.edgeIds],roadDirections:deliveryPath.legs.map(leg=>leg.forward),roadDistance:deliveryPath.distance}];
  legacy.nextShipmentId=1;
  legacy.events=[{id:11,day:1,hour:8,text:'ancienne livraison',kind:'trade'}];
  legacy.nextEventId=1;
  expect(isVillageWorld(legacy)).toBe(false);
  const normalized=normalizeVillageWorld(legacy);
  expect(normalized.totalCreditIssued).toBe(17.5);
  expect(normalized.nextCreditId).toBe(8);
  expect(normalized.nextShipmentId).toBe(10);
  expect(normalized.nextEventId).toBe(12);
  expect(isVillageWorld(normalized)).toBe(true);
 });
 it('rejette les compteurs qui pourraient réutiliser un identifiant existant',()=>{
  const world=initialVillageWorld() as any;
  const deliveryPath=findVillageRoadPath('val_morne','basse_rive')!;
  world.shipments=[{id:3,from:'val_morne',to:'basse_rive',good:'ble',amount:1,progress:0,duration:2,returning:false,roadEdgeIds:[...deliveryPath.edgeIds],roadDirections:deliveryPath.legs.map(leg=>leg.forward),roadDistance:deliveryPath.distance}];
  world.events=[{id:4,day:1,hour:8,text:'test',kind:'work'}];
  world.tradeCredits=[{id:5,creditor:'val_morne',debtor:'basse_rive',amount:1,createdDay:1}];
  expect(isVillageWorld(world)).toBe(false);
  world.nextShipmentId=4;world.nextEventId=5;world.nextCreditId=6;
  world.totalCreditIssued=1;
  expect(isVillageWorld(world)).toBe(true);
 });

 it.skipIf(!runLongEconomySimulations)('verse des salaires financés par des exports sans créer de monnaie',()=>{
  let world=initialVillageWorld();
  const money=(w:any)=>w.regionalTreasury+Object.values(w.settlements).reduce((sum:any,s:any)=>sum+s.treasury,0)+w.residents.reduce((sum:any,r:any)=>sum+r.wallet,0);
  const initialMoney=money(world);
  for(let day=1;day<=56;day++)for(let hour=0;hour<24;hour++)world=advanceVillageWorld(world,day,hour);
  expect(world.totalExports).toBeGreaterThan(0);
  expect(world.totalExportRevenue).toBeGreaterThan(0);
  expect(world.totalWagesPaid).toBeGreaterThan(0);
  expect(world.totalCreditIssued).toBeGreaterThanOrEqual(world.totalCreditRepaid);
  expect(Math.abs(world.tradeCredits.reduce((sum,c)=>sum+c.amount,0)-(world.totalCreditIssued-world.totalCreditRepaid))).toBeLessThan(0.02);
  expect(world.residents.reduce((sum,r)=>sum+r.unpaidWages,0)).toBeLessThan(0.02);
  expect(world.tradeCredits.reduce((sum,c)=>sum+c.amount,0)).toBeLessThan(0.02);
  expect(world.residents.some(r=>r.wallet>5)).toBe(true);
  expect(money(world)).toBeCloseTo(initialMoney,2);
  expect(isVillageWorld(world)).toBe(true);
 });
 it('fait évoluer les relations individuelles selon les traits',()=>{
  const start=initialVillageWorld();const met=meetVillageResident(start,'nora');
  expect(met.world.residents.find(r=>r.id==='nora')?.playerBond.meetings).toBe(1);
  const helped=chooseVillageResponse(met.world,'nora','help');
  const rude=chooseVillageResponse(met.world,'ilyes','rude');
  expect(helped.world.residents.find(r=>r.id==='nora')?.playerBond.trust).toBeGreaterThan(0);
  expect(rude.world.residents.find(r=>r.id==='ilyes')?.playerBond.trust).toBeLessThan(0);
 });

 it('conserve les anciens stocks v4 et ajoute la communauté chanvrière à la migration',()=>{
  const oldEconomy:any={...initialEconomy()};delete oldEconomy.community;
  const migrated=migrateSave({version:4,player:{x:0,y:1,z:0},inventory:[],economy:oldEconomy});
  expect(migrated?.version).toBe(14);
  expect(migrated?.economy?.villages.val_morne.stock.ble).toBe(oldEconomy.villages.val_morne.stock.ble);
  expect(migrated?.economy?.community.residents.filter((r:any)=>r.residentType!=='itinerant')).toHaveLength(37);
  expect(migrated?.economy?.community.residents.filter((r:any)=>r.residentType==='itinerant')).toHaveLength(3);
 });

 it('migre le schéma économique v9 en ajoutant la pierre calcaire sans perdre les stocks',()=>{
  const legacy=initialVillageWorld() as any;
  for(const settlement of Object.values(legacy.settlements) as any[]) delete settlement.stock.pierre_calcaire;
  delete legacy.totalLime;
  const migrated=migrateSave({version:9,player:{x:0,y:1,z:0},inventory:[],economy:{...initialEconomy(),community:legacy}});
  expect(migrated?.version).toBe(14);
  expect(migrated?.economy?.community.residents.filter((r:any)=>r.residentType!=='itinerant')).toHaveLength(37);
  expect(migrated?.economy?.community.residents.filter((r:any)=>r.residentType==='itinerant')).toHaveLength(3);
  expect(migrated?.economy?.community.settlements.val_morne.stock.pierre_calcaire).toBe(0);
  expect(migrated?.economy?.community.totalLime).toBe(0);
 });
 it('migre les sauvegardes v10 vers des caisses et bourses sans créer de stock',()=>{
  const legacy=initialVillageWorld() as any;
  delete legacy.regionalTreasury;delete legacy.totalExports;delete legacy.totalExportRevenue;delete legacy.totalWagesPaid;
  for(const settlement of Object.values(legacy.settlements) as any[]) delete settlement.treasury;
  for(const resident of legacy.residents){delete resident.wallet;delete resident.unpaidWages;}
  const before=legacy.settlements.basse_rive.stock.pain;
  const migrated=migrateSave({version:10,player:{x:0,y:1,z:0},inventory:[],economy:{...initialEconomy(),community:legacy}});
  expect(migrated?.version).toBe(14);
  expect(migrated?.economy?.community.settlements.basse_rive.stock.pain).toBe(before);
  expect(migrated?.economy?.community.settlements.basse_rive.treasury).toBeGreaterThan(0);
  expect(migrated?.economy?.community.residents.every((r:any)=>Number.isFinite(r.wallet)&&r.unpaidWages===0)).toBe(true);
  expect(migrated?.economy?.community.regionalTreasury).toBe(250000);
 });
 it('permet de rallier les trois villages par pacte et termine la quête du Bud',()=>{
  useGameStore.setState({currency:15,quests:{...initialState.quests,conquete_chanvriere:'active'}});
  const state=useGameStore.getState();
  expect(state.signVillagePact('val_morne')).toBe(true);
  expect(useGameStore.getState().conquest.influence).toBe(10);
  useGameStore.getState().signVillagePact('basse_rive');
  useGameStore.getState().signVillagePact('hautes_tiges');
  expect(useGameStore.getState().conquest.influence).toBe(30);
  expect(useGameStore.getState().quests.conquete_chanvriere).toBe('complete');
  expect(Object.values(useGameStore.getState().conquest.allied).every(Boolean)).toBe(true);
 });

});


describe('comptoir des villages 0.7.0', () => {
  beforeEach(() => useGameStore.setState(initialState));
  it('achète une marchandise depuis l’étal sans décrémenter le stock communal réservé', () => {
    const state=useGameStore.getState();
    const settlement=state.economy.community.settlements.basse_rive;
    const communalBreadBefore=settlement.stock.pain;
    useGameStore.setState({economy:{...state.economy,community:{...state.economy.community,settlements:{...state.economy.community.settlements,basse_rive:{...settlement,marketStock:{...settlement.marketStock,pain:1}}}}}});
    expect(useGameStore.getState().tradeVillage('progression-test-buy-001','basse_rive','pain','buy')).toBe(true);
    expect(useGameStore.getState().currency).toBe(4);
    expect(useGameStore.getState().economy.community.settlements.basse_rive.marketStock?.pain ?? 0).toBe(0);
    expect(useGameStore.getState().economy.community.settlements.basse_rive.stock.pain).toBe(communalBreadBefore);
    expect(useGameStore.getState().inventory).toContainEqual({id:'pain',count:1});
  });
  it('revend une marchandise et crédite le stock du village', () => {
    useGameStore.setState({inventory:[{id:'pain',count:1}]});
    expect(useGameStore.getState().tradeVillage('progression-test-sell-001','basse_rive','pain','sell')).toBe(true);
    expect(useGameStore.getState().currency).toBe(10);
    expect(useGameStore.getState().economy.community.settlements.basse_rive.stock.pain).toBe(13);
    expect(useGameStore.getState().inventory).toEqual([]);
  });
  it('refuse un achat sans fonds ou une vente sans marchandise', () => {
    useGameStore.setState({currency:0});
    expect(useGameStore.getState().tradeVillage('progression-test-buy-002','basse_rive','pain','buy')).toBe(false);
    expect(useGameStore.getState().tradeVillage('progression-test-sell-002','basse_rive','pain','sell')).toBe(false);
    expect(useGameStore.getState().economy.community.settlements.basse_rive.stock.pain).toBe(12);
  });
});

describe('économie circulaire 0.7.0', () => {
  it('valorise les résidus en compost et entretient les sols', () => {
    const world=initialVillageWorld();
    const village=world.settlements.val_morne;
    village.stock.fumier=8; village.stock.chenevotte=4; village.stock.compost=0;
    const next=advanceVillageWorld(world,1,9);
    expect(next.settlements.val_morne.stock.compost).toBeGreaterThan(village.stock.compost);
    expect(next.settlements.val_morne.ecology.wasteRecovered).toBe(3);
  });
  it('conserve les stocks non négatifs sur une semaine simulée', () => {
    let result=initialVillageWorld(); for(let day=1;day<=7;day++) for(let hour=0;hour<24;hour++) result=advanceVillageWorld(result,day,hour);
    for(const settlement of Object.values(result.settlements)) for(const amount of Object.values(settlement.stock)) expect(amount).toBeGreaterThanOrEqual(0);
  });
});
