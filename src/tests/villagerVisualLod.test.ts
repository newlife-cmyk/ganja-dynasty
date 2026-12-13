import { describe, expect, it } from 'vitest';
import { selectVillagerVisualDetail } from '../systems/rendering/villagerVisualLod';

describe('villager visual LOD', () => {
  it('keeps detailed faces and equipment for nearby residents', () => {
    expect(selectVillagerVisualDetail(4, 'low')).toBe('full');
    expect(selectVillagerVisualDetail(12, 'high')).toBe('full');
  });

  it('switches distant residents to the shared low-cost silhouette', () => {
    expect(selectVillagerVisualDetail(10, 'low')).toBe('far');
    expect(selectVillagerVisualDetail(14, 'balanced')).toBe('far');
    expect(selectVillagerVisualDetail(18, 'high')).toBe('far');
  });

  it('uses larger detail radii on stronger runtime tiers', () => {
    expect(selectVillagerVisualDetail(10, 'low')).toBe('far');
    expect(selectVillagerVisualDetail(10, 'balanced')).toBe('full');
    expect(selectVillagerVisualDetail(16, 'high')).toBe('full');
  });

  it('fails safely for invalid distances', () => {
    expect(selectVillagerVisualDetail(Number.NaN, 'low')).toBe('full');
    expect(selectVillagerVisualDetail(-1, 'balanced')).toBe('full');
  });
});