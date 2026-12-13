import { afterEach, describe, expect, it } from 'vitest';
import {
  clearRegisteredNpcAnimations,
  readRegisteredNpcAnimationCount,
  registerNpcAnimation,
  updateRegisteredNpcAnimations,
} from '../systems/rendering/npcAnimationRegistry';
import { getVisualAnimationRate, VisualAnimationScheduler } from '../systems/rendering/visualAnimationScheduler';

afterEach(() => clearRegisteredNpcAnimations());

describe('cosmetic NPC animation scheduler', () => {
  it('caps visual updates to the selected quality tier', () => {
    const expected = { low: 30, balanced: 36, high: 45 } as const;
    for (const tier of Object.keys(expected) as Array<keyof typeof expected>) {
      const scheduler = new VisualAnimationScheduler();
      let updates = 0;
      for (let frame = 0; frame < 600; frame += 1) {
        if (scheduler.shouldUpdate(1 / 60, tier)) updates += 1;
      }
      expect(updates).toBeGreaterThanOrEqual(expected[tier] * 10 - 1);
      expect(updates).toBeLessThanOrEqual(expected[tier] * 10 + 1);
      expect(getVisualAnimationRate(tier)).toBe(expected[tier]);
    }
  });

  it('ignores invalid or background-tab gaps and does not replay missed frames', () => {
    const scheduler = new VisualAnimationScheduler();
    expect(scheduler.shouldUpdate(Number.NaN, 'high')).toBe(false);
    expect(scheduler.shouldUpdate(0.8, 'high')).toBe(false);
    expect(scheduler.shouldUpdate(1 / 60, 'high')).toBe(false);
  });

  it('batches registered NPC updaters and disposes each one exactly once', () => {
    const seen: number[] = [];
    const disposeA = registerNpcAnimation(time => seen.push(time));
    registerNpcAnimation(time => seen.push(time * 2));
    expect(readRegisteredNpcAnimationCount()).toBe(2);
    expect(updateRegisteredNpcAnimations(3)).toBe(2);
    expect(seen).toEqual([3, 6]);
    disposeA();
    disposeA();
    expect(readRegisteredNpcAnimationCount()).toBe(1);
  });
});
