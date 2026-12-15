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

    const morning = advanceVillageWorld(world, 2, 9);
    const afternoon = advanceVillageWorld(morning, 2, 14);
    const market = afternoon.settlements.basse_rive;

    expect(market.marketStock?.pain).toBe(2);
    expect(market.stock.pain).toBe(3);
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
