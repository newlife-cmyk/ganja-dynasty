import type { GraphicsTier } from './graphicsQuality';

/** Full facial/tool detail is reserved for residents close to the camera. */
const FULL_DETAIL_RADIUS: Record<GraphicsTier, number> = {
  low: 9,
  balanced: 13,
  high: 17,
};

export type VillagerVisualDetail = 'full' | 'far';

export function selectVillagerVisualDetail(distance: number, tier: GraphicsTier): VillagerVisualDetail {
  if (!Number.isFinite(distance) || distance < 0) return 'full';
  return distance <= FULL_DETAIL_RADIUS[tier] ? 'full' : 'far';
}
