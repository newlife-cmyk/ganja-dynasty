import { describe, expect, it } from 'vitest';
import { requiresLowTierProfile } from '../engine/playcanvas/deviceInfo';

describe('PlayCanvas initial graphics profile', () => {
  it.each([
    'Google SwiftShader',
    'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))',
    'Mesa llvmpipe (LLVM 18.1.0, 256 bits)',
    'Mesa softpipe',
    'Microsoft Basic Render Driver',
    'NVIDIA GeForce GTX 980',
    'NVIDIA GeForce GTX 1060',
    'Intel(R) UHD Graphics 620',
    'Intel(R) HD Graphics 530',
  ])('selects the constrained profile for %s', renderer => {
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
});
