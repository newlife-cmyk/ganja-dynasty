import { describe, expect, it } from 'vitest';
import { isPlayerInsideHouse } from '../world/architecture/houseCutaway';

describe('cottage roof cutaway', () => {
  it('reveals the interior when the player is inside the footprint', () => {
    expect(isPlayerInsideHouse([0, 0.65, 0], [0, 0, 0], 1)).toBe(true);
  });

  it('uses the house scale for the interior bounds', () => {
    expect(isPlayerInsideHouse([2.5, 0.65, 0], [0, 0, 0], 1.2)).toBe(true);
    expect(isPlayerInsideHouse([2.5, 0.65, 0], [0, 0, 0], 1)).toBe(false);
  });

  it('does not reveal the roof when the player is outside the footprint', () => {
    expect(isPlayerInsideHouse([2.2, 0.65, 0], [0, 0, 0], 1)).toBe(false);
    expect(isPlayerInsideHouse([0, 0.65, 2.0], [0, 0, 0], 1)).toBe(false);
  });

  it('does not reveal the roof when the player is above the interior ceiling', () => {
    expect(isPlayerInsideHouse([0, 3.0, 0], [0, 0, 0], 1)).toBe(false);
  });

  it('rejects invalid scales and coordinates safely', () => {
    expect(isPlayerInsideHouse([0, 0.65, 0], [0, 0, 0], 0)).toBe(false);
    expect(isPlayerInsideHouse([Number.NaN, 0.65, 0], [0, 0, 0], 1)).toBe(false);
  });
});
