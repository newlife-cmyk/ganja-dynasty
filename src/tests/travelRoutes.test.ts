import { describe, expect, it } from 'vitest';
import { getVillageArrival } from '../world/travelRoutes';
import { isSafeSavedPosition } from '../world/worldNavigation';

describe('village caravan arrivals', () => {
  it('places every destination inside the traversable regional map', () => {
    for (const destination of ['basse_rive', 'val_morne', 'hautes_tiges'] as const) {
      const arrival = getVillageArrival(destination);
      expect(isSafeSavedPosition('zone_verte', arrival.position)).toBe(true);
      expect(arrival.position[1]).toBeCloseTo(0.65);
    }
  });

  it('spawns outside the house footprints and near each settlement entrance', () => {
    const basse = getVillageArrival('basse_rive');
    const val = getVillageArrival('val_morne');
    const hautes = getVillageArrival('hautes_tiges');
    expect(basse.position).toEqual([0, 0.65, 2]);
    expect(Math.hypot(val.position[0] + 32, val.position[2] - 20)).toBeLessThan(9);
    expect(Math.hypot(hautes.position[0] - 33, hautes.position[2] + 22)).toBeLessThan(8);
  });

  it('returns a fresh coordinate tuple so a caller cannot mutate the route registry', () => {
    const first = getVillageArrival('val_morne');
    first.position[0] = 999;
    expect(getVillageArrival('val_morne').position[0]).toBe(-31);
  });
});
