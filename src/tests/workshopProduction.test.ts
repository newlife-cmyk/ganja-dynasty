import { describe, expect, it } from 'vitest';
import { advanceEconomyHour, initialEconomy } from '../simulation/economy';
import { advanceVillageWorld, initialVillageWorld, isVillageWorld, normalizeVillageWorld } from '../simulation/villages';
import { chooseWorkshopRecipe, isPhysicalWorkshopOutput } from '../simulation/workshopProduction';

function advanceEconomyTo(state: ReturnType<typeof initialEconomy>, day: number, hour: number) {
  let current = state;
  while (current.day < day || (current.day === day && current.hour < hour)) current = advanceEconomyHour(current);
  return current;
}

describe('chaînes de production et commerce des villages', () => {
  it('garde la fibre et la poussière en lots physiques, sans retirer la chènevotte du compostage agrégé', () => {
    expect(isPhysicalWorkshopOutput('hemp_breaking', 'fibre')).toBe(true);
    expect(isPhysicalWorkshopOutput('hemp_breaking', 'chenevotte')).toBe(false);
    expect(isPhysicalWorkshopOutput('hemp_breaking', 'poussiere_chanvre')).toBe(true);
    expect(isPhysicalWorkshopOutput('hemp_breaking', 'fibre', 'market')).toBe(false);
    expect(isPhysicalWorkshopOutput('paper_pulp', 'papier')).toBe(false);
    expect(isPhysicalWorkshopOutput('spinning', 'fil')).toBe(true);
    expect(isPhysicalWorkshopOutput('weaving', 'toile')).toBe(true);
  });
  it('sépare la culture vivrière de la récolte de chanvre et protège la semence', () => {
    const world=initialVillageWorld();
    const toma=world.residents.find(resident=>resident.id==='toma')!;
    const mara=world.residents.find(resident=>resident.id==='mara')!;
    const food=chooseWorkshopRecipe(toma,world.settlements.val_morne,world,6);
    const hemp=chooseWorkshopRecipe(mara,world.settlements.val_morne,world,6);
    expect(food?.id).toBe('food_grain_harvest');
    expect(food?.inputs).toEqual({ble:1,compost:1,eau:2});
    expect(food?.outputs.ble).toBe(10);
    expect(hemp?.id).toBe('hemp_harvest');
    expect(hemp?.outputs.ble).toBeUndefined();
  });

  it('fabrique un compost de secours avec du fumier lorsque la chènevotte manque', () => {
    const world=initialVillageWorld();
    const val=world.settlements.val_morne;
    val.stock.chenevotte=0;
    val.stock.fumier=2;
    const next=advanceVillageWorld(world,1,9);
    expect(next.settlements.val_morne.stock.fumier).toBe(0);
    expect(next.settlements.val_morne.stock.compost).toBe(val.stock.compost+1);
    expect(isVillageWorld(next)).toBe(true);
  });
  it('fait progresser le teillage sans créditer les sorties avant le pont du registre physique', () => {
    let world=initialVillageWorld();
    world=advanceVillageWorld(world,1,8);
    const oren=world.residents.find(resident=>resident.id==='oren')!;
    expect(oren.workTask?.recipeId).toBe('hemp_breaking');
    expect(oren.workTask?.stage).toBe('collecting');
    expect(oren.workTask?.inputs.tige_chanvre).toBe(2);
    expect(world.settlements.val_morne.stock.tige_chanvre).toBe(26);
    world=advanceVillageWorld(world,1,9);
    expect(world.residents.find(resident=>resident.id==='oren')?.workTask?.stage).toBe('hauling_in');
    world=advanceVillageWorld(world,1,10);
    expect(world.residents.find(resident=>resident.id==='oren')?.workTask?.stage).toBe('operating');
    world=advanceVillageWorld(world,1,13);
    expect(world.residents.find(resident=>resident.id==='oren')?.workTask?.stage).toBe('hauling_out');
    world=advanceVillageWorld(world,1,14);
    expect(world.residents.find(resident=>resident.id==='oren')?.workTask).toBeNull();
    expect(world.settlements.val_morne.stock.fibre).toBe(0);
    expect(world.settlements.val_morne.stock.chenevotte).toBe(0);
    expect(world.settlements.val_morne.stock.poussiere_chanvre).toBe(0);
    expect(world.totalFiber).toBe(2);
    expect(isVillageWorld(world)).toBe(true);
  });

  it('expédie les coproduits réellement validés du teillage entre les villages', () => {
    const economy=advanceEconomyTo(initialEconomy(),2,17);
    const world=economy.community;
    expect(world.shipments.some(shipment=>shipment.good==='poussiere_chanvre'||shipment.good==='chenevotte')).toBe(true);
    expect(world.totalFiber).toBeGreaterThan(0); // The validated operation is hemp breaking, not field harvesting.
    expect(isVillageWorld(world)).toBe(true);
  });

  it('approvisionne l’étal depuis la réserve sans créer de marchandises, puis vend le pain au foyer', () => {
    let economy=advanceEconomyTo(initialEconomy(),1,9);
    let world=economy.community;
    const nora=world.residents.find(resident=>resident.id==='nora')!;
    expect(nora.workTask?.recipeId).toBe('market_restock_pain');
    expect(world.settlements.basse_rive.marketStock?.pain??0).toBe(0);
    economy=advanceEconomyTo(economy,1,14);
    world=economy.community;
    expect(world.residents.find(resident=>resident.id==='nora')?.workTask).toBeNull();
    expect(world.settlements.basse_rive.marketStock?.pain).toBe(3);

    const customer=world.residents.find(resident=>resident.id==='yuna')!;
    customer.needs.hunger=90;
    customer.needs.clothing=100;
    customer.needs.health=100;
    customer.wallet=20;
    for(const resident of world.residents.filter(item=>item.village==='basse_rive'&&item.profession!=='marchand'&&item.id!=='yuna')){
      resident.needs.hunger=10;resident.needs.clothing=100;resident.needs.health=100;
    }
    world.regionalTreasury=0;
    world.tradeCredits=[];
    world.totalCreditIssued=world.totalCreditRepaid;
    economy=advanceEconomyTo(economy,1,17);
    world=economy.community;
    const buyerBefore=world.residents.find(resident=>resident.id==='yuna')!;
    const moneyBefore=buyerBefore.wallet+world.settlements.basse_rive.treasury;
    const treasuryBefore=world.settlements.basse_rive.treasury;
    const shelfBefore=world.settlements.basse_rive.marketStock?.pain??0;
    const price=world.settlements.basse_rive.prices.pain??4;
    economy=advanceEconomyTo(economy,1,18);
    world=economy.community;
    const after=world.residents.find(resident=>resident.id==='yuna')!;
    expect(world.settlements.basse_rive.marketStock?.pain).toBe(shelfBefore-1);
    expect(after.wallet).toBeCloseTo(buyerBefore.wallet-price,6);
    expect(after.needs.hunger).toBeLessThan(90);
    expect(after.lastEvent).toContain('acheté pain');
    expect(world.settlements.basse_rive.treasury).toBeCloseTo(treasuryBefore+price,6);
    expect(after.wallet+world.settlements.basse_rive.treasury).toBeCloseTo(moneyBefore,6);
    expect(isVillageWorld(world)).toBe(true);
  });

  it('préserve une unité de chènevotte pour la papeterie avant le compostage', () => {
    let economy=initialEconomy();
    let paperProduced=false;
    let paperContract=false;
    while(economy.day<6||(economy.day===6&&economy.hour<22)){
      economy=advanceEconomyHour(economy);
      paperProduced ||= economy.community.events.some(event=>event.text.includes('June termine pressage des feuilles de papier'));
      paperContract ||= economy.community.events.some(event=>event.text.includes('Contrat de gros : 2 papier de Basse-Rive vers Hautes-Tiges'));
    }
    const world=economy.community;
    expect(paperProduced).toBe(true);
    expect(world.settlements.basse_rive.stock.papier).toBe(1);
    expect(world.shipments.some(shipment=>!shipment.returning&&shipment.from==='basse_rive'&&shipment.to==='hautes_tiges'&&shipment.good==='papier'&&shipment.amount===2)).toBe(true);
    expect(paperContract).toBe(true);
    expect(isVillageWorld(world)).toBe(true);
  });

  it('ne lance pas une récolte qui consommerait des intrants sans produire de tiges', () => {
    const world=initialVillageWorld();
    const settlement=world.settlements.val_morne;
    settlement.stock.tige_chanvre=34;
    expect(chooseWorkshopRecipe(world.residents[0],settlement,world,6)).toBeNull();
  });

  it('préserve les ordres actifs et les étals lors d’une sauvegarde/reprise', () => {
    let world=advanceVillageWorld(initialVillageWorld(),1,8);
    const serialized=JSON.parse(JSON.stringify(world));
    const restored=normalizeVillageWorld(serialized);
    expect(restored.residents.find(resident=>resident.id==='oren')?.workTask?.stage).toBe('collecting');
    expect(restored.settlements.basse_rive.marketStock).toBeDefined();
    expect(isVillageWorld(restored)).toBe(true);
    const legacy=JSON.parse(JSON.stringify(world)) as any;
    for(const settlement of Object.values(legacy.settlements) as any[])delete settlement.marketStock;
    for(const resident of legacy.residents as any[])delete resident.workTask;
    const migrated=normalizeVillageWorld(legacy);
    expect(Object.values(migrated.settlements).every(settlement=>Boolean(settlement.marketStock))).toBe(true);
    expect(isVillageWorld(migrated)).toBe(true);
  });
});
