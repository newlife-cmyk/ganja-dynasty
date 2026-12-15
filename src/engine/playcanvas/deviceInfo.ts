/**
 * Classifies renderers that cannot sustain the full real-time post-process
 * profile. Browser software renderers are common in CI and remote desktops,
 * and must not be mistaken for an unknown desktop GPU.
 */
export function requiresLowTierProfile(renderer: string): boolean {
  return /(?:GTX\s*9\d\d|GTX\s*10\d\d|Intel\(R\).*?(?:HD|UHD)\s*Graphics|UHD Graphics|SwiftShader|llvmpipe|softpipe|software rasterizer|microsoft basic render driver)/i.test(renderer);
}
