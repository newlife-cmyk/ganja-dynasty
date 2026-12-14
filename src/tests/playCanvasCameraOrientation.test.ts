import { describe, expect, it } from 'vitest';
import { getVillageArrival } from '../world/travelRoutes';
import { getPlayCanvasCameraYawForLocation } from '../engine/playcanvas/playCanvasCameraOrientation';

describe('PlayCanvas saved-location camera orientation', () => {
  it('always restores the greenhouse camera orientation for Serre 7', () => {
    expect(getPlayCanvasCameraYawForLocation('serre7', { x: 31, z: -15 })).toBe(Math.PI);
  });

  it('chooses the nearest authored village arrival for a saved regional position', () => {
    const destinations = ['basse_rive', 'val_morne', 'hautes_tiges'] as const;

    for (const destination of destinations) {
      const arrival = getVillageArrival(destination);
      expect(getPlayCanvasCameraYawForLocation('zone_verte', {
        x: arrival.position[0],
        z: arrival.position[2],
      })).toBe(arrival.cameraYaw);
    }
  });

  it('falls back deterministically to Basse-Rive when saved coordinates are invalid', () => {
    expect(getPlayCanvasCameraYawForLocation('zone_verte', {
      x: Number.NaN,
      z: Number.POSITIVE_INFINITY,
    })).toBe(getVillageArrival('basse_rive').cameraYaw);
  });

  it('uses the nearest arrival rather than assuming every regional save starts in Basse-Rive', () => {
    const valMorne = getVillageArrival('val_morne');
    const highStems = getVillageArrival('hautes_tiges');

    expect(getPlayCanvasCameraYawForLocation('zone_verte', {
      x: valMorne.position[0] + 1.5,
      z: valMorne.position[2] + 0.5,
    })).toBe(valMorne.cameraYaw);
    expect(getPlayCanvasCameraYawForLocation('zone_verte', {
      x: highStems.position[0] - 0.5,
      z: highStems.position[2] + 1.5,
    })).toBe(highStems.cameraYaw);
  });
});
