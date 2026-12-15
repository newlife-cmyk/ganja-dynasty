import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const playwrightModule = process.env.PLAYWRIGHT_MODULE;
if (!playwrightModule) throw new Error('PLAYWRIGHT_MODULE must point to the installed Playwright module.');
const { chromium } = await import(pathToFileURL(playwrightModule).href);
const baseUrl = process.env.BASE_URL ?? 'http://127.0.0.1:4173';
const outputDirectory = process.env.RENDERER_EVIDENCE_DIR ?? 'artifacts/renderer-react-recovery';
fs.mkdirSync(outputDirectory, { recursive: true });

const launch = () => chromium.launch({
  headless: true,
  args: [
    '--no-sandbox',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-features=Vulkan'
  ]
});

function withTimeout(promise, milliseconds, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${milliseconds}ms`)), milliseconds);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function captureRenderer(name, route, verify) {
  const browser = await launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1
  });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  page.setDefaultNavigationTimeout(45000);
  const evidence = {
    renderer: name,
    route,
    startedAt: new Date().toISOString(),
    consoleErrors: [],
    pageErrors: [],
    failedRequests: [],
    httpErrors: [],
    screenshot: path.join(outputDirectory, `${name}.png`)
  };

  page.on('console', message => {
    if (message.type() === 'error') evidence.consoleErrors.push(message.text());
  });
  page.on('pageerror', error => evidence.pageErrors.push(error.stack || error.message));
  page.on('requestfailed', request => evidence.failedRequests.push({
    url: request.url(),
    error: request.failure()?.errorText ?? 'unknown'
  }));
  page.on('response', response => {
    if (response.status() >= 400) evidence.httpErrors.push({ status: response.status(), url: response.url() });
  });

  try {
    const response = await page.goto(new URL(route, baseUrl).toString(), {
      waitUntil: 'domcontentloaded',
      timeout: 45000
    });
    if (!response || response.status() !== 200) throw new Error(`${name} returned HTTP ${response?.status() ?? 'no response'}`);
    // A renderer that blocks the page must fail with evidence, not hold CI until the job-wide timeout.
    await withTimeout(verify(page, evidence), 300000, `${name} browser verification`);
    try {
      await withTimeout(page.screenshot({ path: evidence.screenshot, fullPage: false }), 8000, `${name} success screenshot`);
    } catch (screenshotError) {
      // Screenshot readback can stall on software GPUs; readiness is determined
      // by the renderer status and completed frames, not screenshot transport.
      evidence.screenshotWarning = screenshotError instanceof Error ? screenshotError.message : String(screenshotError);
    }
    const reactDepthErrors = evidence.consoleErrors.filter(message =>
      /maximum update depth exceeded|react error #185|error #185/i.test(message));
    if (reactDepthErrors.length) throw new Error(`${name}: React #185 detected: ${reactDepthErrors.join(' | ')}`);
    if (evidence.pageErrors.length) throw new Error(`${name}: uncaught page errors: ${evidence.pageErrors.join(' | ')}`);
    if (evidence.failedRequests.length) throw new Error(`${name}: failed requests: ${JSON.stringify(evidence.failedRequests)}`);
    if (evidence.httpErrors.length) throw new Error(`${name}: HTTP errors: ${JSON.stringify(evidence.httpErrors)}`);
    evidence.result = 'PASS';
    evidence.finishedAt = new Date().toISOString();
    return evidence;
  } catch (error) {
    evidence.result = 'FAIL';
    evidence.failure = error instanceof Error ? error.stack || error.message : String(error);
    evidence.finishedAt = new Date().toISOString();
    try {
      evidence.runtimeDiagnostics = await withTimeout(page.evaluate(() => {
        const canvas = document.querySelector('canvas');
        const status = document.querySelector('.pc-preview__state');
        return {
          status: status?.textContent?.trim() ?? null,
          statusClass: status?.getAttribute('class') ?? null,
          warmupFrames: document.querySelector('[data-warmup-frames]')?.getAttribute('data-warmup-frames') ?? null,
          message: document.querySelector('.pc-preview__message')?.textContent?.trim() ?? null,
          assetProgress: document.querySelector('.pc-preview__asset-progress')?.textContent?.trim() ?? null,
          metrics: document.querySelector('.pc-preview__metrics')?.textContent?.trim() ?? null,
          canvas: canvas ? {
            width: canvas.width,
            height: canvas.height,
            clientWidth: canvas.clientWidth,
            clientHeight: canvas.clientHeight
          } : null,
          gameZone: document.querySelector('.game-shell')?.getAttribute('data-world-zone') ?? null
        };
      }), 2500, `${name} runtime diagnostics`);
    } catch (diagnosticError) {
      evidence.diagnosticsFailure = diagnosticError instanceof Error ? diagnosticError.message : String(diagnosticError);
    }
    try { await withTimeout(page.screenshot({ path: evidence.screenshot, fullPage: false }), 4000, `${name} failure screenshot`); }
    catch (screenshotError) {
      evidence.screenshotFailure = screenshotError instanceof Error ? screenshotError.message : String(screenshotError);
    }
    throw Object.assign(new Error(evidence.failure), { evidence });
  } finally {
    try { await withTimeout(context.close(), 3000, `${name} browser context close`); } catch { /* browser.close below is the final release */ }
    try { await withTimeout(browser.close(), 5000, `${name} browser process close`); } catch { /* Playwright reports the bounded timeout in the test evidence */ }
  }
}

const cases = [
  ['playcanvas-default', '/', async (page, evidence) => {
    await page.waitForSelector('canvas.pc-preview__canvas', { timeout: 30000 });
    // Asset and shader counters live in the player's diagnostic panel, which is
    // closed by default. Open it as a real user would before querying progress.
    await page.getByRole('button', { name: 'DIAGNOSTIC' }).click();
    await page.waitForSelector('.pc-preview__asset-progress', { timeout: 15000 });
    // Asset decode/upload and rendered-frame warm-up are distinct gates.
    await page.waitForFunction(() => {
      const progress = document.querySelector('.pc-preview__asset-progress')?.innerText ?? '';
      const match = progress.match(/(\d+)\s*\/\s*(\d+)/);
      return Boolean(match) && Number(match[1]) === 31 && Number(match[2]) === 31;
    }, undefined, { timeout: 90000 });
    evidence.assetsReadyAt = new Date().toISOString();
    evidence.assetProgress = await page.locator('.pc-preview__asset-progress').innerText();
    const assetCounts = evidence.assetProgress.match(/(\d+)\s*\/\s*(\d+)/);
    evidence.loadedAssets = assetCounts ? Number(assetCounts[1]) : null;
    evidence.totalAssets = assetCounts ? Number(assetCounts[2]) : null;
    if (evidence.loadedAssets !== 31 || evidence.totalAssets !== 31) {
      throw new Error(`PlayCanvas preload manifest mismatch: ${evidence.assetProgress}; expected 31/31 (27 PBR textures + 4 GLB).`);
    }
    await page.waitForFunction(() =>
      document.querySelector('canvas.pc-preview__canvas')?.dataset.playcanvasScultaCartAssetStatus === 'loaded',
      undefined,
      { timeout: 30000 },
    );
    evidence.scultaCartAssetStatus = await page.locator('canvas.pc-preview__canvas')
      .evaluate(canvas => canvas.dataset.playcanvasScultaCartAssetStatus ?? null);
    if (evidence.scultaCartAssetStatus !== 'loaded') {
      throw new Error(`PlayCanvas did not load the Sculta courier-cart model: ${evidence.scultaCartAssetStatus}`);
    }
    await page.waitForFunction(() => {
      const status = document.querySelector('.pc-preview__state')?.textContent?.trim() ?? '';
      const frames = Number(document.querySelector('[data-warmup-frames]')?.getAttribute('data-warmup-frames') ?? 0);
      return status === 'ready' && frames >= 45;
    }, undefined, { timeout: 90000 });
    evidence.canvas = await page.locator('canvas.pc-preview__canvas').evaluate(canvas => ({
      width: canvas.width,
      height: canvas.height,
      clientWidth: canvas.clientWidth,
      clientHeight: canvas.clientHeight
    }));
    evidence.status = await page.locator('.pc-preview__state').innerText();
    evidence.warmupFrames = Number(await page.locator('[data-warmup-frames]').getAttribute('data-warmup-frames'));
    evidence.runtimeConstrained = await page.locator('.pc-preview__state').getAttribute('data-runtime-constrained');
    evidence.renderQuality = await page.locator('.pc-preview__state').getAttribute('data-render-quality');
    evidence.gpuRenderer = await page.locator('.pc-preview__state').getAttribute('data-gpu-renderer');
    evidence.targetPixelRatio = Number(await page.locator('.pc-preview__state').getAttribute('data-target-pixel-ratio'));
    evidence.metrics = await page.locator('.pc-preview__metrics').innerText();
    evidence.message = await page.locator('.pc-preview__message').innerText();
    if (evidence.runtimeConstrained !== 'true' || evidence.targetPixelRatio > 0.61) {
      throw new Error(`PlayCanvas did not apply its software-renderer ceiling: constrained=${evidence.runtimeConstrained}, targetDpr=${evidence.targetPixelRatio}, gpu=${evidence.gpuRenderer}`);
    }
    if (evidence.canvas.width < 640 || evidence.canvas.height < 360) {
      throw new Error('PlayCanvas canvas backbuffer is unexpectedly small.');
    }
  }],
  ['three-legacy-rollback', '/?renderer=three-legacy', async (page, evidence) => {
    await page.waitForFunction(() =>
      document.querySelector('.game-shell')?.getAttribute('data-world-zone') === 'serre7',
    undefined, { timeout: 45000 });
    await page.waitForSelector('.game-shell canvas', { timeout: 30000 });
    await page.waitForFunction(() => document.querySelector('.game-shell canvas')?.width >= 640, undefined, { timeout: 30000 });
    await page.waitForTimeout(3000);
    await page.locator('.exit-greenhouse-button').click();
    await page.waitForFunction(() => {
      const shell = document.querySelector('.game-shell');
      return shell?.getAttribute('data-world-zone') === 'zone_verte'
        && shell.getAttribute('data-scene-warm') === 'true';
    }, undefined, { timeout: 120000 });
    evidence.zoneTransitionObservedAt = new Date().toISOString();
    evidence.sceneWarm = await page.locator('.game-shell').getAttribute('data-scene-warm', { timeout: 60000 });
    await page.waitForTimeout(1500);
    evidence.zone = await page.locator('.game-shell').getAttribute('data-world-zone', { timeout: 60000 });
    evidence.canvas = await page.locator('.game-shell canvas').first().evaluate(canvas => ({
      width: canvas.width,
      height: canvas.height,
      clientWidth: canvas.clientWidth,
      clientHeight: canvas.clientHeight
    }));
    evidence.reactDepthErrors = evidence.consoleErrors.filter(message =>
      /maximum update depth exceeded|react error #185|error #185/i.test(message));
    if (evidence.zone !== 'zone_verte') throw new Error('Three.js rollback did not complete the serre7 → zone_verte transition.');
    if (evidence.reactDepthErrors.length) throw new Error('React update-depth regression remains after zone transition.');
  }]
];

const results = [];
for (const [name, route, verify] of cases) {
  try {
    results.push(await captureRenderer(name, route, verify));
  } catch (error) {
    if (error?.evidence) results.push(error.evidence);
    else results.push({
      renderer: name,
      route,
      result: 'FAIL',
      failure: error instanceof Error ? error.stack || error.message : String(error),
      finishedAt: new Date().toISOString()
    });
  }
}

const payload = { generatedAt: new Date().toISOString(), baseUrl, results };
fs.writeFileSync(path.join(outputDirectory, 'evidence.json'), JSON.stringify(payload, null, 2) + '\n');
console.log(JSON.stringify(payload, null, 2));
if (results.some(result => result.result !== 'PASS')) process.exitCode = 1;
