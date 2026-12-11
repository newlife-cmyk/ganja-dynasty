import { describe, expect, it } from 'vitest';
import {
  BUD_ARM_MOTION,
  BUD_HOODIE_CHEST,
  getHoodiePocketBounds,
  getHoodiePocketSeamPoints,
  getShoulderEmbedDepth,
  getUpperArmElbowPivot,
  getUpperSleeveDimensions,
} from '../entities/player/budClothing';

describe('Bud hoodie proportions', () => {
  it('keeps the single front pocket small and attached to the chest surface', () => {
    const bounds = getHoodiePocketBounds();
    expect(bounds.width).toBeLessThan(0.24);
    expect(bounds.height).toBeLessThan(0.12);
    const seams = getHoodiePocketSeamPoints();
    expect(seams.length).toBeGreaterThan(4);
    expect(seams.every((point) => point.every(Number.isFinite))).toBe(true);
    expect(seams.every(([, , z]) => z > 0)).toBe(true);
  });

  it('uses narrow sleeves instead of oversized shoulder pods', () => {
    const dimensions = getUpperSleeveDimensions();
    expect(dimensions.diameter).toBeLessThan(0.11);
    expect(dimensions.totalLength).toBeLessThan(0.24);
    expect(BUD_HOODIE_CHEST.upperSleeveScale).toEqual([1, 1, 1]);
  });

  it('embeds the inner sleeve edge into the chest to avoid a shoulder seam gap', () => {
    expect(getShoulderEmbedDepth()).toBeGreaterThanOrEqual(0.06);
    expect(BUD_HOODIE_CHEST.forearmScale[0]).toBeLessThan(1);
    expect(BUD_HOODIE_CHEST.forearmScale[2]).toBeLessThan(1);
  });

  it('keeps procedural arm motion inside a conservative range', () => {
    expect(BUD_ARM_MOTION.shoulderSwing).toBeLessThanOrEqual(0.32);
    expect(BUD_ARM_MOTION.elbowFlex).toBeLessThanOrEqual(0.18);
    expect(BUD_ARM_MOTION.elbowRest).toBeGreaterThanOrEqual(0);
  });

  it('derives mirrored elbow pivots from the sleeve axis to prevent shoulder gaps', () => {
    const left = getUpperArmElbowPivot(-1);
    const right = getUpperArmElbowPivot(1);
    const halfAxis = (BUD_HOODIE_CHEST.upperSleeveLength / 2 + BUD_HOODIE_CHEST.upperSleeveRadius)
      * BUD_HOODIE_CHEST.upperSleeveScale[1];
    const expectedX = BUD_HOODIE_CHEST.upperSleeveCenterX + Math.sin(BUD_HOODIE_CHEST.upperSleeveLean) * halfAxis;
    const expectedY = BUD_HOODIE_CHEST.upperSleeveCenterY - Math.cos(BUD_HOODIE_CHEST.upperSleeveLean) * halfAxis;
    expect(right.x).toBeCloseTo(expectedX, 8);
    expect(left.x).toBeCloseTo(-expectedX, 8);
    expect(left.y).toBeCloseTo(expectedY, 8);
    expect(right.y).toBeCloseTo(expectedY, 8);
  });
});
