export type GraphicsTier = 'low' | 'balanced' | 'high';

export interface BrowserGraphicsHints {
  deviceMemoryGb?: number;
  hardwareConcurrency?: number;
  maxTextureSize?: number;
  maxAnisotropy?: number;
  /** Unmasked WebGL renderer string, read only after the actual context exists. */
  renderer?: string;
}

export interface GraphicsProfile {
  tier: GraphicsTier;
  maxDpr: number;
  shadowMapSize: number;
  anisotropy: number;
  foliageShadows: boolean;
  softwareRenderer: boolean;
}

type WebGLRendererContextInfo = {
  getExtension: (name: string) => unknown;
  getParameter: (parameter: number) => unknown;
  RENDERER: number;
};

const finitePositive = (value: number | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

/** Software rasterizers need a separate ceiling: an unknown GPU is not a GPU. */
export function isSoftwareRenderer(renderer: string | undefined): boolean {
  return typeof renderer === 'string'
    && /swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render driver|direct3d.*warp/i.test(renderer);
}

/** Reads the actual renderer from an already-created WebGL context, without opening a second context. */
export function readWebGLRendererName(context: WebGLRendererContextInfo): string {
  try {
    const debugInfo = context.getExtension('WEBGL_debug_renderer_info') as
      { UNMASKED_RENDERER_WEBGL?: number } | null;
    const parameter = debugInfo?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER;
    return String(context.getParameter(parameter) ?? 'unknown');
  } catch {
    return 'unknown';
  }
}

/**
 * Conservative browser tier selection. Missing hardware hints never force the
 * lowest tier, except when the actual WebGL device identifies as software.
 */
export function selectGraphicsProfile(hints: BrowserGraphicsHints): GraphicsProfile {
  const memory = finitePositive(hints.deviceMemoryGb) ? hints.deviceMemoryGb : undefined;
  const cores = finitePositive(hints.hardwareConcurrency) ? hints.hardwareConcurrency : undefined;
  const maxTexture = finitePositive(hints.maxTextureSize) ? hints.maxTextureSize : undefined;
  const maxAnisotropy = finitePositive(hints.maxAnisotropy) ? hints.maxAnisotropy : 1;
  const softwareRenderer = isSoftwareRenderer(hints.renderer);

  const constrained = softwareRenderer
    || (memory !== undefined && memory <= 4)
    || (cores !== undefined && cores <= 4)
    || (maxTexture !== undefined && maxTexture <= 4096);
  // Before a WebGL context exists, maxTextureSize / anisotropy are unknown.
  // Do not force every capable desktop into balanced solely because those
  // context-only hints are unavailable. Runtime users clamp to live capabilities.
  const capable = memory !== undefined && memory >= 8
    && cores !== undefined && cores >= 8
    && (maxTexture === undefined || maxTexture >= 8192)
    && (hints.maxAnisotropy === undefined || maxAnisotropy >= 8);

  const tier: GraphicsTier = constrained ? 'low' : capable ? 'high' : 'balanced';
  const requestedAnisotropy = softwareRenderer ? 1 : tier === 'high' ? 8 : tier === 'balanced' ? 4 : 2;

  return {
    tier,
    // SwiftShader/llvmpipe are for compatibility, not real-time full-resolution 3D.
    maxDpr: softwareRenderer ? 0.6 : tier === 'high' ? 1.6 : tier === 'balanced' ? 1.3 : 1.05,
    shadowMapSize: softwareRenderer ? 512 : tier === 'high' ? 2048 : tier === 'balanced' ? 1536 : 1024,
    anisotropy: Math.max(1, Math.min(requestedAnisotropy, maxAnisotropy)),
    foliageShadows: tier !== 'low' && !softwareRenderer,
    softwareRenderer,
  };
}

export function readBrowserGraphicsHints(context?: WebGLRendererContextInfo): BrowserGraphicsHints {
  if (typeof navigator === 'undefined') return context ? { renderer: readWebGLRendererName(context) } : {};
  const extendedNavigator = navigator as Navigator & { deviceMemory?: number };
  return {
    deviceMemoryGb: extendedNavigator.deviceMemory,
    hardwareConcurrency: navigator.hardwareConcurrency,
    ...(context ? { renderer: readWebGLRendererName(context) } : {}),
  };
}
