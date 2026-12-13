import type { GraphicsTier } from './graphicsQuality';

const UPDATE_INTERVAL_SECONDS: Record<GraphicsTier, number> = {
  low: 1 / 30,
  balanced: 1 / 36,
  high: 1 / 45,
};

/**
 * Rate limiter for cosmetic animation only. It never drives gameplay, movement,
 * physics, or the economy. Long tab-suspension gaps are ignored instead of
 * accumulating a burst of catch-up work on resume.
 */
export class VisualAnimationScheduler {
  private accumulatedSeconds = 0;

  shouldUpdate(deltaSeconds: number, tier: GraphicsTier): boolean {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0 || deltaSeconds > 0.25) {
      this.accumulatedSeconds = 0;
      return false;
    }

    this.accumulatedSeconds += Math.min(deltaSeconds, 0.1);
    const interval = UPDATE_INTERVAL_SECONDS[tier];
    if (this.accumulatedSeconds < interval) return false;

    // Keep only the fractional remainder. At most one visual update is issued
    // per rendered frame; missed frames are not replayed in a burst.
    this.accumulatedSeconds %= interval;
    return true;
  }

  reset(): void {
    this.accumulatedSeconds = 0;
  }
}

export function getVisualAnimationRate(tier: GraphicsTier): number {
  return 1 / UPDATE_INTERVAL_SECONDS[tier];
}
