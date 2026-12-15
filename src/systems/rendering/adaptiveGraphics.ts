import type { GraphicsProfile, GraphicsTier } from './graphicsQuality';

export interface AdaptiveGraphicsState {
  /** Hardware ceiling selected once when the WebGL renderer is created. */
  hardwareTier: GraphicsTier;
  /** Runtime tier can move down under load and recover gradually. */
  adaptiveTier: GraphicsTier;
  pixelRatio: number;
  worldLodScale: number;
  shadowRefreshSeconds: number;
  averageFrameMs: number;
}

const TIER_ORDER: Record<GraphicsTier, number> = { low: 0, balanced: 1, high: 2 };

/** Shadows are a render-only budget and may be suspended by the runtime tier. */
export function shouldEnableAdaptiveShadows(hardwareSupportsShadows: boolean, tier: GraphicsTier): boolean {
  return hardwareSupportsShadows && tier !== 'low';
}

// The low tier must remove a meaningful amount of distant scene work. The old
// 0.82 radius still left almost every resident and building active in Basse-Rive.
const WORLD_LOD_SCALE: Record<GraphicsTier, number> = { low: 0.68, balanced: 0.88, high: 1 };
const SHADOW_REFRESH_SECONDS: Record<GraphicsTier, number> = { low: 0.9, balanced: 0.7, high: 0.55 };

function pixelRatioFor(profile: GraphicsProfile, tier: GraphicsTier): number {
  const cap = tier === 'high' ? profile.maxDpr : tier === 'balanced' ? 1.2 : 1;
  const floor = profile.softwareRenderer ? 0.5 : 0.75;
  return Math.max(floor, Math.min(profile.maxDpr, cap));
}

export function initialAdaptivePixelRatio(profile: GraphicsProfile): number {
  return pixelRatioFor(profile, profile.tier);
}

function createState(profile: GraphicsProfile, tier: GraphicsTier, averageFrameMs: number): AdaptiveGraphicsState {
  return {
    hardwareTier: profile.tier,
    adaptiveTier: tier,
    pixelRatio: pixelRatioFor(profile, tier),
    worldLodScale: WORLD_LOD_SCALE[tier],
    shadowRefreshSeconds: SHADOW_REFRESH_SECONDS[tier],
    averageFrameMs,
  };
}

/**
 * Apply the adaptive DPR to both R3F's declarative store and the live renderer.
 * Updating only the store can leave Three's drawing-buffer ratio at the Canvas
 * startup value until a later root reconfiguration; the explicit renderer call
 * makes the measured pixel ratio follow the governor immediately.
 */
export function needsAdaptivePixelRatioSync(actualPixelRatio: number, expectedPixelRatio: number, tolerance = 0.02): boolean {
  if (!Number.isFinite(actualPixelRatio) || !Number.isFinite(expectedPixelRatio) || expectedPixelRatio <= 0) return false;
  return Math.abs(actualPixelRatio - expectedPixelRatio) > tolerance;
}

export function applyAdaptivePixelRatio(
  renderer: { setPixelRatio: (value: number) => void },
  setDpr: (value: number) => void,
  pixelRatio: number,
): void {
  if (!Number.isFinite(pixelRatio) || pixelRatio <= 0) return;
  setDpr(pixelRatio);
  renderer.setPixelRatio(pixelRatio);
}

/**
 * Adaptive quality governor inspired by Aholo Viewer's screen-space LOD and
 * bounded resource budgets. It never changes gameplay/simulation state.
 * Downshifts are deliberately faster than recovery to avoid visible oscillation.
 */
export class AdaptiveGraphicsGovernor {
  private readonly profile: GraphicsProfile;
  private tier: GraphicsTier;
  private averageFrameMs = 1000 / 60;
  private overloadSeconds = 0;
  private recoverySeconds = 0;

  constructor(profile: GraphicsProfile) {
    this.profile = profile;
    this.tier = profile.tier;
  }

  read(): AdaptiveGraphicsState {
    return createState(this.profile, this.tier, this.averageFrameMs);
  }

  sample(deltaSeconds: number): AdaptiveGraphicsState {
    // Ignore invalid pauses/background-tab gaps. They are not representative of
    // steady-state rendering and must not force the game into permanent low mode.
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0 || deltaSeconds > 0.25) return this.read();

    const frameMs = deltaSeconds * 1000;
    const smoothing = 1 - Math.exp(-deltaSeconds * 2.4);
    this.averageFrameMs += (frameMs - this.averageFrameMs) * smoothing;

    if (this.averageFrameMs > 30) {
      this.overloadSeconds += deltaSeconds * 1.5;
    } else if (this.averageFrameMs > 21.5) {
      this.overloadSeconds += deltaSeconds;
    } else {
      this.overloadSeconds = Math.max(0, this.overloadSeconds - deltaSeconds * 1.6);
    }

    if (this.averageFrameMs < 15.5) {
      this.recoverySeconds += deltaSeconds;
    } else {
      this.recoverySeconds = Math.max(0, this.recoverySeconds - deltaSeconds * 2);
    }

    const canDecrease = TIER_ORDER[this.tier] > 0;
    const severeLoad = this.averageFrameMs > 30;
    if (canDecrease && this.overloadSeconds >= (severeLoad ? 0.8 : 2.2)) {
      this.tier = this.tier === 'high' ? 'balanced' : 'low';
      this.overloadSeconds = 0;
      this.recoverySeconds = 0;
      return this.read();
    }

    const canIncrease = TIER_ORDER[this.tier] < TIER_ORDER[this.profile.tier];
    if (canIncrease && this.recoverySeconds >= 8) {
      this.tier = this.tier === 'low' ? 'balanced' : 'high';
      this.overloadSeconds = 0;
      this.recoverySeconds = 0;
      return this.read();
    }

    return this.read();
  }
}

const DEFAULT_ADAPTIVE_STATE: AdaptiveGraphicsState = {
  hardwareTier: 'balanced',
  adaptiveTier: 'balanced',
  pixelRatio: 1,
  worldLodScale: 1,
  shadowRefreshSeconds: 0.55,
  averageFrameMs: 1000 / 60,
};

let activeAdaptiveState = DEFAULT_ADAPTIVE_STATE;

/** Runtime read model. It is diagnostic/render-only and is never persisted. */
export function readAdaptiveGraphicsState(): AdaptiveGraphicsState {
  return activeAdaptiveState;
}

export function publishAdaptiveGraphicsState(state: AdaptiveGraphicsState): void {
  activeAdaptiveState = state;
}

export function resetAdaptiveGraphicsState(): void {
  activeAdaptiveState = DEFAULT_ADAPTIVE_STATE;
}
