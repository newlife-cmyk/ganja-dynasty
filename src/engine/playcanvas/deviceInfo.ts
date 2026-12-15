/**
 * Classifies renderers that cannot sustain the full real-time post-process
 * profile. Device names are advisory; frame-time adaptation remains the
 * fallback when browsers hide the unmasked renderer string.
 */
export function isSoftwareRenderer(renderer: string): boolean {
  return /(?:SwiftShader|llvmpipe|softpipe|software rasterizer|microsoft basic render driver|direct3d.*warp)/i.test(renderer);
}

export function requiresLowTierProfile(renderer: string): boolean {
  return isSoftwareRenderer(renderer)
    || /(?:GTX\s*9\d\d|GTX\s*10\d\d|Intel\(R\).*?(?:HD|UHD)\s*Graphics|UHD Graphics)/i.test(renderer);
}

/** Applies a hard DPR ceiling to software rasterizers without penalising older physical GPUs. */
export function resolvePlayCanvasPixelRatio(
  devicePixelRatio: number,
  qualityPixelRatio: number,
  runtimeConstrained: boolean,
): number {
  const device = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const quality = Number.isFinite(qualityPixelRatio) && qualityPixelRatio > 0 ? qualityPixelRatio : 1;
  return Math.min(device, quality, runtimeConstrained ? 0.6 : Number.POSITIVE_INFINITY);
}
