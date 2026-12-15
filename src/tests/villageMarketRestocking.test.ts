import { describe, expect, it } from 'vitest';
import { advanceVillageWorld, initialVillageWorld } from '../simulation/villages';

describe('réapprovisionnement des étals villageois', () => {
  it('transfère la demande active depuis la réserve au passage du marchand', () => {
    const world = initialVillageWorld();
    const settlement = world.settlements.basse_rive;
    settlement.marketDemand = { pain: 2 };
    settlement.marketDemandVersion = 1;
    settlement.stock.pain = 5;

    const result = advanceVillageWorld(world, 2, 9);
    const market = result.settlements.basse_rive;

    expect(market.marketStock?.pain).toBe(2);
    expect(market.stock.pain).toBe(3);
    expect((market.marketStock?.pain ?? 0) + market.stock.pain).toBe(5);
    expect(market.marketDemand?.pain).toBe(2);
    expect(result.events.some(event => /réapprovisionne.*pain/i.test(event.text))).toBe(true);
  });

  it('ne réapprovisionne pas deux fois une demande déjà présente en rayon', () => {
    const world = initialVillageWorld();
    const settlement = world.settlements.basse_rive;
    settlement.marketDemand = { pain: 2 };
    settlement.marketDemandVersion = 1;
    settlement.stock.pain = 5;
    const merchant = world.residents.find(resident => resident.id === 'nora')!;
    merchant.needs.hunger = 100;
    merchant.needs.health = 20;

    const morning = advanceVillageWorld(world, 2, 9);
    const afternoon = advanceVillageWorld(morning, 2, 14);
    const market = afternoon.settlements.basse_rive;

    expect(market.marketStock?.pain).toBe(2);
    expect(market.stock.pain).toBe(3);
  });

  it('crédite la caisse uniquement après un achat réel financé par le portefeuille d’un habitant', () => {
    const world = initialVillageWorld();
    const settlement = world.settlements.basse_rive;
    settlement.marketDemand = { pain: 2 };
    settlement.marketDemandVersion = 1;
    settlement.stock.pain = 5;
    const customer = world.residents.find(resident => resident.id === 'abel')!;
    customer.needs.hunger = 70;
    customer.wallet = 5;
    customer.unpaidWages = 0;
    const initialTreasury = settlement.treasury;
    const initialMarketRevenue = settlement.marketRevenue ?? 0;

    const stocked = advanceVillageWorld(world, 2, 9);
    const treasuryBeforePurchaseTick = stocked.settlements.basse_rive.treasury;
    const traded = advanceVillageWorld(stocked, 2, 18);
    const market = traded.settlements.basse_rive;
    const updatedCustomer = traded.residents.find(resident => resident.id === 'abel')!;

    expect(market.marketSales).toBe(1);
    expect((market.marketRevenue ?? 0) - initialMarketRevenue).toBe(4);
    expect(market.treasury).toBeGreaterThanOrEqual(treasuryBeforePurchaseTick + 4);
    expect(market.treasury).toBeGreaterThanOrEqual(initialTreasury + 4);
    expect(market.marketStock?.pain).toBe(1);
    expect(market.stock.pain).toBe(3);
    expect(updatedCustomer.wallet).toBe(1);
    expect(updatedCustomer.needs.hunger).toBeLessThan(73);
  });

  it('ne réapprovisionne pas un marché sans marchand, tavernier ni herboriste', () => {
    const world = initialVillageWorld();
    const settlement = world.settlements.basse_rive;
    settlement.marketDemand = { pain: 2 };
    settlement.marketDemandVersion = 1;
    settlement.stock.pain = 5;
    for (const resident of world.residents) {
      if (resident.village === 'basse_rive'
          && ['marchand', 'tavernier', 'herboriste'].includes(resident.profession)) {
        resident.profession = 'habitant';
      }
    }

    const result = advanceVillageWorld(world, 2, 9);
    const market = result.settlements.basse_rive;

    expect(market.marketStock?.pain ?? 0).toBe(0);
    expect(market.stock.pain).toBe(5);
    expect(market.marketDemand?.pain).toBe(2);
  });

  it('ne crée aucune marchandise lorsque la réserve est vide', () => {
    const world = initialVillageWorld();
    const settlement = world.settlements.basse_rive;
    settlement.marketDemand = { pain: 2 };
    settlement.marketDemandVersion = 1;
    settlement.stock.pain = 0;

    const result = advanceVillageWorld(world, 2, 9);
    const market = result.settlements.basse_rive;

    expect(market.marketStock?.pain ?? 0).toBe(0);
    expect(market.stock.pain).toBe(0);
    expect(market.marketDemand?.pain).toBe(2);
  });
});
