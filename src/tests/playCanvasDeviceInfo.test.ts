import { describe, expect, it } from 'vitest';
import {
  getUnmaskedRenderer,
  isSoftwareRenderer,
  requiresLowTierProfile,
  resolvePlayCanvasPixelRatio,
} from '../engine/playcanvas/deviceInfo';

describe('PlayCanvas initial graphics profile', () => {
  it('reads a non-empty renderer hint without depending on optional GPU typings', () => {
    expect(getUnmaskedRenderer({ unmaskedRenderer: 'Google SwiftShader' })).toBe('Google SwiftShader');
    expect(getUnmaskedRenderer({ unmaskedRenderer: '   ' })).toBeUndefined();
    expect(getUnmaskedRenderer({})).toBeUndefined();
  });
  it.each([
    'Google SwiftShader',
    'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))',
    'Mesa llvmpipe (LLVM 18.1.0, 256 bits)',
    'Mesa softpipe',
    'Microsoft Basic Render Driver',
    'Microsoft Direct3D 11 (WARP)',
  ])('recognizes software renderers: %s', renderer => {
    expect(isSoftwareRenderer(renderer)).toBe(true);
    expect(requiresLowTierProfile(renderer)).toBe(true);
  });

  it.each([
    'NVIDIA GeForce GTX 980',
    'NVIDIA GeForce GTX 1060',
    'Intel(R) UHD Graphics 620',
    'Intel(R) HD Graphics 530',
  ])('selects the constrained hardware profile for %s', renderer => {
    expect(isSoftwareRenderer(renderer)).toBe(false);
    expect(requiresLowTierProfile(renderer)).toBe(true);
  });

  it.each([
    'NVIDIA GeForce RTX 4070',
    'AMD Radeon RX 7900 XTX',
    'Apple M4 Pro',
    'GPU non exposé par le navigateur',
  ])('keeps capable or unknown devices on the balanced default: %s', renderer => {
    expect(requiresLowTierProfile(renderer)).toBe(false);
  });

  it('caps software rendering at 0.6 DPR', () => {
    expect(resolvePlayCanvasPixelRatio(1, 1, true)).toBe(0.6);
    expect(resolvePlayCanvasPixelRatio(2, 1.5, true)).toBe(0.6);
  });

  it('preserves the physical GPU profile pixel ratio', () => {
    expect(resolvePlayCanvasPixelRatio(1, 1, false)).toBe(1);
    expect(resolvePlayCanvasPixelRatio(2, 1.5, false)).toBe(1.5);
  });

  it('uses a safe DPR when browser hints are invalid', () => {
    expect(resolvePlayCanvasPixelRatio(Number.NaN, Number.POSITIVE_INFINITY, false)).toBe(1);
  });
});
