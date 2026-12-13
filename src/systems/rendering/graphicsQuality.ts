export type GraphicsTier = 'low' | 'balanced' | 'high';

export interface BrowserGraphicsHints {
  deviceMemoryGb?: number;
  hardwareConcurrency?: number;
  maxTextureSize?: number;
  maxAnisotropy?: number;
}

export interface GraphicsProfile {
  tier: GraphicsTier;
  maxDpr: number;
  shadowMapSize: number;
  anisotropy: number;
  foliageShadows: boolean;
}

const finitePositive = (value: number | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

/**
 * Conservative browser tier selection. Missing hardware hints never force the
 * lowest tier; the balanced profile is the safe default for unknown devices.
 */
export function selectGraphicsProfile(hints: BrowserGraphicsHints): GraphicsProfile {
  const memory = finitePositive(hints.deviceMemoryGb) ? hints.deviceMemoryGb : undefined;
  const cores = finitePositive(hints.hardwareConcurrency) ? hints.hardwareConcurrency : undefined;
  const maxTexture = finitePositive(hints.maxTextureSize) ? hints.maxTextureSize : undefined;
  const maxAnisotropy = finitePositive(hints.maxAnisotropy) ? hints.maxAnisotropy : 1;

  const constrained = (memory !== undefined && memory <= 4)
    || (cores !== undefined && cores <= 4)
    || (maxTexture !== undefined && maxTexture <= 4096);
  // Before a WebGL context exists, maxTextureSize / anisotropy are unknown.
  // Do not force every capable desktop into balanced solely because those
  // context-only hints are unavailable. Runtime users (shadows/textures) still
  // clamp to the actual renderer capabilities when they become available.
  const capable = memory !== undefined && memory >= 8
    && cores !== undefined && cores >= 8
    && (maxTexture === undefined || maxTexture >= 8192)
    && (hints.maxAnisotropy === undefined || maxAnisotropy >= 8);

  const tier: GraphicsTier = constrained ? 'low' : capable ? 'high' : 'balanced';
  const requestedAnisotropy = tier === 'high' ? 8 : tier === 'balanced' ? 4 : 2;

  return {
    tier,
    maxDpr: tier === 'high' ? 1.6 : tier === 'balanced' ? 1.3 : 1.05,
    shadowMapSize: tier === 'high' ? 2048 : tier === 'balanced' ? 1536 : 1024,
    anisotropy: Math.max(1, Math.min(requestedAnisotropy, maxAnisotropy)),
    foliageShadows: tier !== 'low',
  };
}

export function readBrowserGraphicsHints(): BrowserGraphicsHints {
  if (typeof navigator === 'undefined') return {};
  const extendedNavigator = navigator as Navigator & { deviceMemory?: number };
  return {
    deviceMemoryGb: extendedNavigator.deviceMemory,
    hardwareConcurrency: navigator.hardwareConcurrency,
  };
}
