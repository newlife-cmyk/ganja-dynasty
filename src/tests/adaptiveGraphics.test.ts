import { afterEach, describe, expect, it } from 'vitest';
import { selectGraphicsProfile } from '../systems/rendering/graphicsQuality';
import {
  AdaptiveGraphicsGovernor,
  applyAdaptivePixelRatio,
  publishAdaptiveGraphicsState,
  resetAdaptiveGraphicsState,
  shouldEnableAdaptiveShadows,
  needsAdaptivePixelRatioSync,
} from '../systems/rendering/adaptiveGraphics';
import { isWithinWorldLod } from '../systems/diagnostics/worldLod';

afterEach(() => resetAdaptiveGraphicsState());

const highProfile = () => selectGraphicsProfile({
  deviceMemoryGb: 16,
  hardwareConcurrency: 16,
  maxTextureSize: 8192,
  maxAnisotropy: 16,
});

describe('adaptive graphics governor', () => {
  it('suspends dynamic shadows in low mode and restores them above low when hardware allows', () => {
    expect(shouldEnableAdaptiveShadows(true, 'low')).toBe(false);
    expect(shouldEnableAdaptiveShadows(true, 'balanced')).toBe(true);
    expect(shouldEnableAdaptiveShadows(true, 'high')).toBe(true);
    expect(shouldEnableAdaptiveShadows(false, 'high')).toBe(false);
  });

  it('reduces render quality under sustained frame pressure', () => {
    const governor = new AdaptiveGraphicsGovernor(highProfile());
    let state = governor.read();
    for (let frame = 0; frame < 180; frame += 1) state = governor.sample(1 / 30);
    expect(state.adaptiveTier).not.toBe('high');
    expect(state.pixelRatio).toBeLessThanOrEqual(highProfile().maxDpr);
    expect(state.worldLodScale).toBeLessThan(1);
  });

  it('recovers one tier at a time after stable headroom', () => {
    const governor = new AdaptiveGraphicsGovernor(highProfile());
    let state = governor.read();
    for (let frame = 0; frame < 180; frame += 1) state = governor.sample(1 / 30);
    for (let frame = 0; frame < 1200; frame += 1) state = governor.sample(1 / 90);
    expect(state.adaptiveTier).toBe('balanced');
    for (let frame = 0; frame < 900; frame += 1) state = governor.sample(1 / 90);
    expect(state.adaptiveTier).toBe('high');
    expect(state.worldLodScale).toBe(1);
  });

  it('ignores invalid and background-tab frame times', () => {
    const governor = new AdaptiveGraphicsGovernor(highProfile());
    expect(governor.sample(Number.NaN).adaptiveTier).toBe('high');
    expect(governor.sample(0.8).adaptiveTier).toBe('high');
  });

  it('applies adaptive DPR to the R3F store and the live renderer', () => {
    const calls: string[] = [];
    applyAdaptivePixelRatio(
      { setPixelRatio: value => calls.push(`renderer:${value}`) },
      value => calls.push(`store:${value}`),
      1,
    );
    expect(calls).toEqual(['store:1', 'renderer:1']);
  });

  it('detects a renderer that has reverted to the old declarative DPR', () => {
    expect(needsAdaptivePixelRatioSync(1.3, 1)).toBe(true);
    expect(needsAdaptivePixelRatioSync(1, 1)).toBe(false);
    expect(needsAdaptivePixelRatioSync(1.01, 1, 0.02)).toBe(false);
    expect(needsAdaptivePixelRatioSync(Number.NaN, 1)).toBe(false);
  });

  it('ignores an invalid adaptive DPR', () => {
    const calls: number[] = [];
    applyAdaptivePixelRatio({ setPixelRatio: value => calls.push(value) }, value => calls.push(value), Number.NaN);
    expect(calls).toEqual([]);
  });

  it('never exceeds a low hardware ceiling', () => {
    const profile = selectGraphicsProfile({ deviceMemoryGb: 2, hardwareConcurrency: 2, maxTextureSize: 2048, maxAnisotropy: 2 });
    const governor = new AdaptiveGraphicsGovernor(profile);
    let state = governor.read();
    for (let frame = 0; frame < 1200; frame += 1) state = governor.sample(1 / 120);
    expect(state.adaptiveTier).toBe('low');
  });

  it('scales only render visibility and restores it at high quality', () => {
    publishAdaptiveGraphicsState({ hardwareTier: 'high', adaptiveTier: 'low', pixelRatio: 1, worldLodScale: 0.68, shadowRefreshSeconds: 0.9, averageFrameMs: 33 });
    expect(isWithinWorldLod({ x: 90, z: 0 }, { x: 0, z: 0 }, 100)).toBe(false);
    publishAdaptiveGraphicsState({ hardwareTier: 'high', adaptiveTier: 'high', pixelRatio: 1.6, worldLodScale: 1, shadowRefreshSeconds: 0.55, averageFrameMs: 12 });
    expect(isWithinWorldLod({ x: 90, z: 0 }, { x: 0, z: 0 }, 100)).toBe(true);
  });
});
