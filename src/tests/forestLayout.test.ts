import { describe, expect, it } from 'vitest';
import { createWorldForestLayout, isForestTreePlacementSafe } from '../world/forestLayout';

describe('lisière forestière du monde ouvert', () => {
  it('génère une forêt déterministe, dense et entièrement sûre', () => {
    const first = createWorldForestLayout();
    const second = createWorldForestLayout();
    expect(first.length).toBeGreaterThan(100);
    expect(first).toEqual(second);
    expect(first.every(isForestTreePlacementSafe)).toBe(true);
  });

  it('évite les implantations trop proches les unes des autres', () => {
    const trees = createWorldForestLayout();
    let minimumDistance = Number.POSITIVE_INFINITY;
    for (let i = 0; i < trees.length; i += 1) for (let j = i + 1; j < trees.length; j += 1) {
      minimumDistance = Math.min(minimumDistance, Math.hypot(trees[i].x - trees[j].x, trees[i].z - trees[j].z));
    }
    expect(minimumDistance).toBeGreaterThanOrEqual(5.2);
  });
});
