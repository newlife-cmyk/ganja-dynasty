/**
 * Best-effort renderer classification and bounded pixel-ratio policy.
 * GPU strings are advisory: the runtime also detects sustained slow frames
 * because browsers often hide UNMASKED_RENDERER_WEBGL.
 */
export function getUnmaskedRenderer(device: object): string | undefined {
  if (!('unmaskedRenderer' in device)) return undefined;
  const candidate = device.unmaskedRenderer;
  if (typeof candidate !== 'string') return undefined;
  const renderer = candidate.trim();
  return renderer.length > 0 ? renderer : undefined;
}

export function isSoftwareRenderer(renderer: string): boolean {
  return /(?:SwiftShader|llvmpipe|softpipe|software rasterizer|microsoft basic render driver|direct3d.*warp)/i.test(renderer);
}

export function requiresLowTierProfile(renderer: string): boolean {
  return isSoftwareRenderer(renderer)
    || /(?:GTX\s*9\d\d|GTX\s*10\d\d|Intel\(R\).*?(?:HD|UHD)\s*Graphics|UHD Graphics)/i.test(renderer);
}

/** Software rasterizers stay at or below 0.6 DPR; physical GPUs keep quality presets. */
export function resolvePlayCanvasPixelRatio(
  devicePixelRatio: number,
  qualityPixelRatio: number,
  runtimeConstrained: boolean,
): number {
  const device = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const quality = Number.isFinite(qualityPixelRatio) && qualityPixelRatio > 0 ? qualityPixelRatio : 1;
  return Math.min(device, quality, runtimeConstrained ? 0.6 : Number.POSITIVE_INFINITY);
}
