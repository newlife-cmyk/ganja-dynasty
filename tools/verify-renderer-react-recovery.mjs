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

async function captureRenderer(name, route, verify) {
  const browser = await launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1
  });
  const page = await context.newPage();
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
    await verify(page, evidence);
    await page.screenshot({ path: evidence.screenshot, fullPage: false });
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
    throw Object.assign(new Error(evidence.failure), { evidence });
  } finally {
    await context.close();
    await browser.close();
  }
}

const results = [];
try {
  results.push(await captureRenderer('playcanvas', '/?renderer=playcanvas-preview', async (page, evidence) => {
    await page.waitForSelector('canvas.pc-preview__canvas', { timeout: 30000 });
    await page.waitForFunction(() => {
      const progress = document.querySelector('.pc-preview__asset-progress')?.innerText ?? '';
      const status = document.querySelector('.pc-preview__state')?.textContent?.trim() ?? '';
      return /31\s*\/\s*31/.test(progress) && status === 'ready';
    }, undefined, { timeout: 90000 });
    evidence.canvas = await page.locator('canvas.pc-preview__canvas').evaluate(canvas => ({
      width: canvas.width,
      height: canvas.height,
      clientWidth: canvas.clientWidth,
      clientHeight: canvas.clientHeight
    }));
    evidence.status = await page.locator('.pc-preview__state').innerText();
    evidence.metrics = await page.locator('.pc-preview__metrics').innerText();
    evidence.assetProgress = await page.locator('.pc-preview__asset-progress').innerText();
    if (evidence.canvas.width < 640 || evidence.canvas.height < 360) {
      throw new Error('PlayCanvas canvas backbuffer is unexpectedly small.');
    }
  }));

  results.push(await captureRenderer('three-zone-transition', '/', async (page, evidence) => {
    await page.waitForFunction(() =>
      document.querySelector('.game-shell')?.getAttribute('data-world-zone') === 'serre7',
    undefined, { timeout: 45000 });
    await page.waitForSelector('.game-shell canvas', { timeout: 30000 });
    await page.waitForTimeout(3000);
    // This is the actual player-facing exit action exposed by the game. Using
    // it avoids keyboard-layout differences (AZERTY/Z vs QWERTY/W) in CI.
    await page.locator('.exit-greenhouse-button').click();
    await page.waitForFunction(() =>
      document.querySelector('.game-shell')?.getAttribute('data-world-zone') === 'zone_verte',
    undefined, { timeout: 30000 });
    await page.waitForTimeout(6000);
    evidence.zone = await page.locator('.game-shell').getAttribute('data-world-zone');
    evidence.canvas = await page.locator('.game-shell canvas').first().evaluate(canvas => ({
      width: canvas.width,
      height: canvas.height,
      clientWidth: canvas.clientWidth,
      clientHeight: canvas.clientHeight
    }));
    evidence.reactDepthErrors = evidence.consoleErrors.filter(message =>
      /maximum update depth exceeded|react error #185|error #185/i.test(message));
    if (evidence.zone !== 'zone_verte') throw new Error('Three.js did not complete the serre7 → zone_verte transition.');
    if (evidence.reactDepthErrors.length) throw new Error('React update-depth regression remains after zone transition.');
  }));
} catch (error) {
  if (error?.evidence) results.push(error.evidence);
  const payload = { generatedAt: new Date().toISOString(), baseUrl, results, failure: error instanceof Error ? error.message : String(error) };
  fs.writeFileSync(path.join(outputDirectory, 'evidence.json'), JSON.stringify(payload, null, 2) + '\\n');
  console.error(JSON.stringify(payload, null, 2));
  process.exitCode = 1;
}

if (process.exitCode !== 1) {
  const payload = { generatedAt: new Date().toISOString(), baseUrl, results };
  fs.writeFileSync(path.join(outputDirectory, 'evidence.json'), JSON.stringify(payload, null, 2) + '\\n');
  console.log(JSON.stringify(payload, null, 2));
}
