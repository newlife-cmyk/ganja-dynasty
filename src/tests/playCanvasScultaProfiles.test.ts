import { describe, expect, it } from 'vitest';
import { CART_VISUAL } from '../simulation/cartVisual';
import {
  getScultaCourierCartCargoLocalPosition,
  getScultaCourierCartCargoMarkerLocalScale,
  resolveScultaCourierCartVisualPose,
  SCULTA_COURIER_CART_AUTHORED_DECK_SURFACE_Y_METRES,
} from '../engine/playcanvas/playCanvasScultaProfiles';

describe('PlayCanvas Sculta courier cart visual profile', () => {
  it('scales the authored handcart wheel to the existing physical cart wheel radius', () => {
    const pose = resolveScultaCourierCartVisualPose(
      { x: 4, y: -0.08, z: -3 },
      Math.PI / 2,
    );

    expect(pose.position).toEqual({ x: 4, y: -0.08, z: -3 });
    expect(pose.scale * 0.56).toBeCloseTo(CART_VISUAL.wheelRadius, 8);
    expect(pose.yawRadians).toBeCloseTo(Math.PI * 1.5, 8);
    expect(pose.localGroundOffsetY).toBe(0);
  });

  it('keeps the handle end facing the owning courier when the cart trails the actor', () => {
    const forward = resolveScultaCourierCartVisualPose(
      { x: 0, y: -0.08, z: -0.85 },
      0,
    );
    const turned = resolveScultaCourierCartVisualPose(
      { x: -0.85, y: -0.08, z: 0 },
      Math.PI / 2,
    );

    expect(forward.yawRadians).toBeCloseTo(Math.PI, 8);
    expect(turned.yawRadians).toBeCloseTo(Math.PI * 1.5, 8);
  });

  it('places cargo inside the authored deck and rejects slots beyond physical capacity', () => {
    const first = getScultaCourierCartCargoLocalPosition(0);
    const last = getScultaCourierCartCargoLocalPosition(15);

    expect(first).not.toBeNull();
    expect(last).not.toBeNull();
    expect(first?.[0]).toBeCloseTo(-0.36, 8);
    expect(first?.[2]).toBeCloseTo(-0.54, 8);
    expect(last?.[0]).toBeCloseTo(0.36, 8);
    expect(last?.[2]).toBeCloseTo(0.54, 8);
    expect(getScultaCourierCartCargoLocalPosition(16)).toBeNull();
    expect(getScultaCourierCartCargoLocalPosition(-1)).toBeNull();
    expect(getScultaCourierCartCargoLocalPosition(1.5)).toBeNull();

    for (let index = 0; index < 16; index += 1) {
      const slot = getScultaCourierCartCargoLocalPosition(index);
      expect(slot).not.toBeNull();
      if (!slot) continue;
      expect(Math.abs(slot[0]) + 0.095).toBeLessThan(0.65);
      expect(Math.abs(slot[2]) + 0.10).toBeLessThan(0.86);
      const [, markerLocalY] = getScultaCourierCartCargoMarkerLocalScale(
        resolveScultaCourierCartVisualPose({ x: 0, y: 0, z: 0 }, 0).scale,
      );
      expect(slot[1] - markerLocalY / 2).toBeCloseTo(
        SCULTA_COURIER_CART_AUTHORED_DECK_SURFACE_Y_METRES,
        8,
      );
    }
  });

  it('keeps physical cargo marker dimensions in metres despite the inherited GLB scale', () => {
    const modelScale = resolveScultaCourierCartVisualPose({ x: 0, y: 0, z: 0 }, 0).scale;
    const [localX, localY, localZ] = getScultaCourierCartCargoMarkerLocalScale(modelScale);

    expect(localX * modelScale).toBeCloseTo(0.19, 8);
    expect(localY * modelScale).toBeCloseTo(0.18, 8);
    expect(localZ * modelScale).toBeCloseTo(0.20, 8);
    expect(() => getScultaCourierCartCargoMarkerLocalScale(0)).toThrow(RangeError);
    expect(() => getScultaCourierCartCargoMarkerLocalScale(Number.NaN)).toThrow(RangeError);
  });

  it('rejects invalid world positions or headings rather than propagating NaN into the scene', () => {
    expect(() => resolveScultaCourierCartVisualPose(
      { x: Number.NaN, y: 0, z: 0 },
      0,
    )).toThrow(RangeError);
    expect(() => resolveScultaCourierCartVisualPose(
      { x: 0, y: 0, z: 0 },
      Number.POSITIVE_INFINITY,
    )).toThrow(RangeError);
  });
});
