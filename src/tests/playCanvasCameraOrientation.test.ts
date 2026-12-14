import { describe, expect, it } from 'vitest';
import { getVillageArrival } from '../world/travelRoutes';
import { getPlayCanvasCameraYawForLocation } from '../engine/playcanvas/playCanvasCameraOrientation';

describe('PlayCanvas saved-location camera orientation', () => {
  it('restores the greenhouse camera orientation for Serre 7', () => {
    expect(getPlayCanvasCameraYawForLocation('serre7', { x: 31, z: -15 })).toBe(Math.PI);
  });

  it('uses each authored arrival yaw for regional saves', () => {
    const destinations = ['basse_rive', 'val_morne', 'hautes_tiges'] as const;
    for (const destination of destinations) {
      const arrival = getVillageArrival(destination);
      expect(getPlayCanvasCameraYawForLocation('zone_verte', {
        x: arrival.position[0],
        z: arrival.position[2],
      })).toBe(arrival.cameraYaw);
    }
  });

  it('selects the nearest authored arrival for an arbitrary saved position', () => {
    const valMorne = getVillageArrival('val_morne');
    const hautesTiges = getVillageArrival('hautes_tiges');
    expect(getPlayCanvasCameraYawForLocation('zone_verte', {
      x: valMorne.position[0] + 1.5,
      z: valMorne.position[2] + 0.5,
    })).toBe(valMorne.cameraYaw);
    expect(getPlayCanvasCameraYawForLocation('zone_verte', {
      x: hautesTiges.position[0] - 0.5,
      z: hautesTiges.position[2] + 1.5,
    })).toBe(hautesTiges.cameraYaw);
  });

  it('falls back deterministically to Basse-Rive for invalid coordinates', () => {
    expect(getPlayCanvasCameraYawForLocation('zone_verte', {
      x: Number.NaN,
      z: Number.POSITIVE_INFINITY,
    })).toBe(getVillageArrival('basse_rive').cameraYaw);
  });
});
