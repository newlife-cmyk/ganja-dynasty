/**
 * Optional GPU diagnostics vary by backend and browser privacy policy.
 * Keep renderer identification best-effort instead of requiring a property
 * missing from some PlayCanvas GraphicsDevice type declarations.
 */
export function getUnmaskedRenderer(device: object): string | undefined {
  if (!('unmaskedRenderer' in device)) return undefined;
  const candidate = device.unmaskedRenderer;
  if (typeof candidate !== 'string') return undefined;
  const renderer = candidate.trim();
  return renderer.length > 0 ? renderer : undefined;
}
