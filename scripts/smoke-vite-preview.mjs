import assert from 'node:assert/strict';
import { preview } from 'vite';

const server = await preview({
  configFile: 'vite.config.ts',
  logLevel: 'error',
  preview: {
    host: '127.0.0.1',
    port: 0,
    strictPort: false,
  },
});

try {
  const address = server.httpServer.address();
  assert.ok(address && typeof address === 'object', 'Vite preview exposes a listening TCP address');
  const origin = `http://127.0.0.1:${address.port}`;

  const response = await fetch(`${origin}/`, { signal: AbortSignal.timeout(8000) });
  assert.equal(response.status, 200, 'the deployed root route returns HTTP 200');
  const html = await response.text();
  assert.match(html, /<div\s+id=["']root["']\s*>/i, 'the app root exists in the built HTML');
  assert.match(html, /<title>Ganja Dynasty/i, 'the built page has the expected title');

  const localAssets = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/gi)]
    .map((match) => match[1])
    .filter((asset) => asset.startsWith('/') || asset.startsWith('./'))
    .filter((asset) => !asset.startsWith('//'));
  const bundleAssets = localAssets.filter((asset) => /\.(?:m?js|css)(?:[?#]|$)/i.test(asset));
  assert.ok(bundleAssets.some((asset) => /\.m?js(?:[?#]|$)/i.test(asset)), 'built HTML references a JavaScript entry bundle');

  for (const asset of bundleAssets) {
    const assetResponse = await fetch(new URL(asset, origin), { signal: AbortSignal.timeout(8000) });
    assert.equal(assetResponse.status, 200, `built asset is served: ${asset}`);
    const body = await assetResponse.arrayBuffer();
    assert.ok(body.byteLength > 0, `built asset is not empty: ${asset}`);
  }

  const deepRoute = await fetch(`${origin}/__netlify-smoke__/route`, { signal: AbortSignal.timeout(8000) });
  assert.equal(deepRoute.status, 200, 'Vite preview serves the SPA entry for a nested route');
  const deepHtml = await deepRoute.text();
  assert.match(deepHtml, /id=["']root["']/i, 'nested route resolves to the game entry HTML');

  console.log(`Vite preview smoke: PASS (${bundleAssets.length} bundles/assets, root + nested route).`);
} finally {
  await new Promise((resolve, reject) => {
    server.httpServer.close((error) => error ? reject(error) : resolve());
  });
}
