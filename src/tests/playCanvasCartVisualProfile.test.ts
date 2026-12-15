import { describe, expect, it } from 'vitest';
import { SCULTA_MODEL_ASSETS } from '../systems/assets/scultaModelManifest';
import {
  getPlayCanvasCartCargoVisual,
  PLAYCANVAS_CART_VISUAL_PROFILES,
} from '../engine/playcanvas/playCanvasCartVisualProfile';

describe('PlayCanvas physical cart visual profiles', () => {
  it('uses the Sculta model profile without changing gameplay authority', () => {
    const profile = PLAYCANVAS_CART_VISUAL_PROFILES.sculta;

    expect(profile.id).toBe(SCULTA_MODEL_ASSETS.courierHandcart.visualProfileId);
    expect(profile.modelScale).toBe(0.82);
    expect(profile.rootVerticalOffset).toBe(0);
    expect(profile.cargoScale).toBe(0.82);
  });

  it('places cargo on the Sculta deck and within its two visual layers', () => {
    const profile = PLAYCANVAS_CART_VISUAL_PROFILES.sculta;

    expect(getPlayCanvasCartCargoVisual(0, profile)).toEqual({
      position: [-0.36, 1.16, -0.26],
      scale: [0.19, 0.18, 0.2],
    });
    expect(getPlayCanvasCartCargoVisual(7, profile).position).toEqual([0.36, 1.16, 0.26]);
    expect(getPlayCanvasCartCargoVisual(8, profile).position).toEqual([-0.36, 1.38, -0.26]);
    expect(getPlayCanvasCartCargoVisual(15, profile).position).toEqual([0.36, 1.38, 0.26]);
  });

  it('preserves the former procedural-cart cargo coordinates as a safe asset fallback', () => {
    const profile = PLAYCANVAS_CART_VISUAL_PROFILES.legacy;
    const legacyCargo = getPlayCanvasCartCargoVisual(0, profile);

    expect(legacyCargo.position[0]).toBeCloseTo(-0.285, 12);
    expect(legacyCargo.position.slice(1)).toEqual([0.58, -0.11]);
    expect(legacyCargo.scale).toEqual([0.19, 0.18, 0.2]);
    expect(profile.rootVerticalOffset).toBe(0.1);
    expect(profile.cargoScale).toBe(1);
  });

  it('rejects invalid cargo indices instead of projecting ambiguous item slots', () => {
    expect(() => getPlayCanvasCartCargoVisual(-1, PLAYCANVAS_CART_VISUAL_PROFILES.sculta)).toThrow(RangeError);
    expect(() => getPlayCanvasCartCargoVisual(1.5, PLAYCANVAS_CART_VISUAL_PROFILES.sculta)).toThrow(RangeError);
    expect(() => getPlayCanvasCartCargoVisual(16, PLAYCANVAS_CART_VISUAL_PROFILES.sculta)).toThrow(RangeError);
  });
});
