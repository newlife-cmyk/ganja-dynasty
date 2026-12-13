import { describe, expect, it } from 'vitest';
import { getBudFacePose } from '../entities/player/budExpression';

describe('expressions de Bud', () => {
  it('garde le regard dans une plage discrète', () => {
    for (let frame = 0; frame < 600; frame += 1) {
      const pose = getBudFacePose(frame / 30, (frame % 120) / 120);
      expect(Math.abs(pose.gazeX)).toBeLessThan(0.02);
      expect(Math.abs(pose.gazeY)).toBeLessThan(0.009);
      expect(Math.abs(pose.headTilt)).toBeLessThan(0.023);
    }
  });

  it('conserve une bouche légèrement souriante au repos et l’ouvre davantage en mouvement', () => {
    const idle = getBudFacePose(1.7, 0);
    const moving = getBudFacePose(1.7, 1);
    expect(idle.mouthOpen).toBeGreaterThan(0.1);
    expect(moving.mouthOpen).toBeGreaterThan(idle.mouthOpen);
    expect(moving.mouthOpen).toBeLessThanOrEqual(0.32);
  });

  it('produit un clignement borné et des valeurs finies pour une entrée invalide', () => {
    expect(getBudFacePose(0.11, 0).blink).toBeCloseTo(1);
    const invalid = getBudFacePose(Number.NaN, Number.NaN);
    expect(invalid.gazeX).toBe(0);
    expect(invalid.blink).toBe(0);
    expect(Number.isFinite(invalid.mouthOpen)).toBe(true);
  });
});
