import { describe, expect, it, vi } from 'vitest';
import {
  isSoftwareRenderer,
  readWebGLRendererName,
  selectGraphicsProfile,
} from '../systems/rendering/graphicsQuality';

describe('browser graphics hardware classification', () => {
  it.each([
    'Google SwiftShader',
    'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))',
    'Mesa llvmpipe (LLVM 18.1.0, 256 bits)',
    'Mesa softpipe',
    'Microsoft Basic Render Driver',
    'Microsoft Direct3D 11 (WARP)',
  ])('recognizes software renderers: %s', renderer => {
    expect(isSoftwareRenderer(renderer)).toBe(true);
    expect(selectGraphicsProfile({
      hardwareConcurrency: 8,
      maxTextureSize: 16384,
      maxAnisotropy: 16,
      renderer,
    })).toMatchObject({
      tier: 'low',
      maxDpr: 0.6,
      shadowMapSize: 512,
      anisotropy: 1,
      foliageShadows: false,
      softwareRenderer: true,
    });
  });

  it.each([
    'NVIDIA GeForce RTX 4070',
    'AMD Radeon RX 7900 XTX',
    'Apple M4 Pro',
    'GPU non exposé par le navigateur',
    undefined,
  ])('does not mistake hardware or an unknown renderer for a software device: %s', renderer => {
    expect(isSoftwareRenderer(renderer)).toBe(false);
  });

  it('keeps a capable hardware device on the high profile', () => {
    expect(selectGraphicsProfile({
      deviceMemoryGb: 16,
      hardwareConcurrency: 16,
      maxTextureSize: 16384,
      maxAnisotropy: 16,
      renderer: 'NVIDIA GeForce RTX 4070',
    })).toMatchObject({ tier: 'high', softwareRenderer: false, foliageShadows: true });
  });

  it('reads the unmasked WebGL renderer when the debug extension is available', () => {
    const getExtension = vi.fn(() => ({ UNMASKED_RENDERER_WEBGL: 0x9246 }));
    const getParameter = vi.fn(() => 'Google SwiftShader');
    expect(readWebGLRendererName({ getExtension, getParameter, RENDERER: 0x1f01 })).toBe('Google SwiftShader');
    expect(getParameter).toHaveBeenCalledWith(0x9246);
  });

  it('falls back to the WebGL renderer string when the debug extension is unavailable', () => {
    const getExtension = vi.fn(() => null);
    const getParameter = vi.fn(() => 'NVIDIA GeForce RTX 4070');
    expect(readWebGLRendererName({ getExtension, getParameter, RENDERER: 0x1f01 })).toBe('NVIDIA GeForce RTX 4070');
    expect(getParameter).toHaveBeenCalledWith(0x1f01);
  });

  it('returns an unknown label rather than crashing if the driver query fails', () => {
    const getExtension = vi.fn(() => { throw new Error('blocked by browser'); });
    const getParameter = vi.fn(() => null);
    expect(readWebGLRendererName({ getExtension, getParameter, RENDERER: 0x1f01 })).toBe('unknown');
  });
});
