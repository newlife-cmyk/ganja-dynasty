import { describe, expect, it } from 'vitest';
import { BUD_LEG_RIG, getBudGaitPose } from '../entities/player/budRig';

describe('Bud articulation envelope', () => {
  it('uses overlapping tapered segments instead of spherical knee and ankle caps', () => {
    expect(BUD_LEG_RIG.jointOverlap).toBeGreaterThan(0);
    expect(BUD_LEG_RIG.jointOverlap).toBeLessThan(0.02);
    expect(BUD_LEG_RIG.upperRadiusBottom).toBeCloseTo(BUD_LEG_RIG.lowerRadiusTop, 8);
  });

  it('keeps mirrored gait values finite and bounded', () => {
    for (const time of [0, 0.2, 1, 4.5, 20]) {
      for (const intensity of [0, 0.2, 0.65, 1]) {
        const left = getBudGaitPose(time, intensity, -1);
        const right = getBudGaitPose(time, intensity, 1);
        for (const pose of [left, right]) {
          expect(Number.isFinite(pose.hip)).toBe(true);
          expect(Number.isFinite(pose.knee)).toBe(true);
          expect(Number.isFinite(pose.foot)).toBe(true);
          expect(Math.abs(pose.hip)).toBeLessThanOrEqual(0.43);
          expect(pose.knee).toBeGreaterThanOrEqual(0);
          expect(pose.knee).toBeLessThanOrEqual(0.63);
        }
      }
    }
  });
});
