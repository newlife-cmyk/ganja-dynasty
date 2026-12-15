import { describe, expect, it } from 'vitest';
import { CART_VISUAL } from '../simulation/cartVisual';
import {
  getScultaCourierCartCargoLocalPosition,
  resolveScultaCourierCartVisualPose,
} from '../engine/playcanvas/playCanvasScultaProfiles';

describe('PlayCanvas Sculta courier cart visual profile', () => {
  it('scales the authored handcart wheel to the existing physical cart wheel radius', () => {
    const pose = resolveScultaCourierCartVisualPose(
      { x: 4, y: -0.08, z: -3 },
      Math.PI / 2,
    );

    expect(pose.position).toEqual({ x: 4, y: -0.08, z: -3 });
    expect(pose.scale * 0.49).toBeCloseTo(CART_VISUAL.wheelRadius, 8);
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

    expect(first).toEqual([-0.36, 1.15, -0.54]);
    expect(last).toEqual([0.36, 1.15, 0.54]);
    expect(getScultaCourierCartCargoLocalPosition(16)).toBeNull();
    expect(getScultaCourierCartCargoLocalPosition(-1)).toBeNull();
    expect(getScultaCourierCartCargoLocalPosition(1.5)).toBeNull();

    for (let index = 0; index < 16; index += 1) {
      const slot = getScultaCourierCartCargoLocalPosition(index);
      expect(slot).not.toBeNull();
      if (!slot) continue;
      expect(Math.abs(slot[0]) + 0.095).toBeLessThan(0.65);
      expect(Math.abs(slot[2]) + 0.10).toBeLessThan(0.86);
    }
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
