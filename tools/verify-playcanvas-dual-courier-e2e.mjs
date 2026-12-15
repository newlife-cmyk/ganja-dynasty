import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { chromium } from '/tmp/ganja-playcanvas-browser/node_modules/playwright/index.mjs';

const baseUrl = process.env.GD_PREVIEW_URL || 'http://127.0.0.1:4174';
const reportDirectory = 'reports/playcanvas-dual-courier-e2e';
const evidencePath = reportDirectory + '/browser-evidence.json';
const timeoutMs = 90000;

fs.mkdirSync(reportDirectory, { recursive: true });

const evidence = {
  status: 'running',
  startedAt: new Date().toISOString(),
  baseUrl,
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
  responseErrors: [],
  stages: {},
  screenshots: [],
  error: null,
};

let server;
let browser;
let page;

function assert(condition, message, details) {
  if (condition) return;
  const suffix = details === undefined ? '' : '\n' + JSON.stringify(details, null, 2);
  throw new Error(message + suffix);
}

async function startPreview() {
  server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4174', '--strictPort'], {
    stdio: 'ignore',
    env: { ...process.env },
  });
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error('Vite preview exited with code ' + server.exitCode + '.');
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {
      // Preview server is still starting.
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error('Vite preview did not become available at ' + baseUrl + '.');
}

async function capture(pageInstance, name) {
  const path = reportDirectory + '/' + name + '.png';
  await pageInstance.screenshot({ path, fullPage: false, animations: 'disabled', timeout: 10000 });
  evidence.screenshots.push(path);
}

async function refreshSnapshot(pageInstance) {
  return pageInstance.evaluate(() => {
    window.dispatchEvent(new CustomEvent('gd:dual-courier-refresh'));
    return window.__gdDualCourierSnapshot || null;
  });
}

async function advanceHours(pageInstance, hours) {
  await pageInstance.evaluate(value => {
    window.dispatchEvent(new CustomEvent('gd:dual-courier-advance', { detail: { hours: value } }));
  }, hours);
  const result = await pageInstance.evaluate(() => window.__gdDualCourierAdvance || null);
  assert(result && result.success === true, 'Authoritative advanceWorldHour batch failed.', result);
  return refreshSnapshot(pageInstance);
}

async function saveAndRead(pageInstance, stage) {
  const previous = await pageInstance.evaluate(() => {
    const raw = localStorage.getItem('tdbo-save-v14');
    if (!raw) return null;
    try { return JSON.parse(raw).savedAt || null; } catch { return null; }
  });
  await pageInstance.getByRole('button', { name: 'SAUVER' }).click();
  await pageInstance.waitForFunction(previousTimestamp => {
    const raw = localStorage.getItem('tdbo-save-v14');
    if (!raw) return false;
    try {
      const save = JSON.parse(raw);
      return save.version === 14 && save.savedAt !== previousTimestamp;
    } catch { return false; }
  }, previous, { polling: 100, timeout: 15000 });
  const save = await pageInstance.evaluate(() => {
    const raw = localStorage.getItem('tdbo-save-v14');
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  });
  assert(save && save.version === 14 && save.physicalWorld && save.physicalWorld.schemaVersion === 1,
    stage + ': a v14 physical-world save was not written.',
    save && { version: save.version, schemaVersion: save.physicalWorld && save.physicalWorld.schemaVersion });
  return save;
}

async function loadSavedDocument(pageInstance, stage) {
  await pageInstance.reload({ waitUntil: 'domcontentloaded' });
  const root = pageInstance.getByTestId('playcanvas-preview');
  await root.waitFor({ state: 'visible', timeout: timeoutMs });
  await pageInstance.waitForFunction(() =>
    document.querySelector('[data-testid="playcanvas-preview"]') &&
    document.querySelector('[data-testid="playcanvas-preview"]').getAttribute('data-renderer-status') === 'ready',
  null, { polling: 100, timeout: timeoutMs });
  await pageInstance.getByRole('button', { name: 'CHARGER' }).click();
  await pageInstance.waitForFunction(() => {
    const snapshot = window.__gdDualCourierSnapshot;
    return snapshot && snapshot.couriers && snapshot.couriers.length === 2
      && snapshot.carts && snapshot.carts.length === 2
      && snapshot.schemaVersion === 1;
  }, null, { polling: 100, timeout: timeoutMs });
  const snapshot = await refreshSnapshot(pageInstance);
  assert(snapshot.zone === 'zone_verte', stage + ': Basse-Rive was not restored.', snapshot);
  return snapshot;
}

function verifySavedCouriers(save, expected, stage) {
  const world = save.physicalWorld;
  const jobs = expected.jobIds.map(id => world.haulingJobs && world.haulingJobs[id]).filter(Boolean);
  const carts = expected.cartIds.map(id => world.containers && world.containers[id]).filter(Boolean);
  assert(jobs.length === 2, stage + ': save does not contain both courier jobs.', jobs);
  assert(carts.length === 2, stage + ': save does not contain both physical carts.', carts);
  assert(new Set(carts.map(cart => cart.access && cart.access.ownerId)).size === 2,
    stage + ': saved carts do not have distinct owners.',
    carts.map(cart => ({ id: cart.id, owner: cart.access && cart.access.ownerId })));
  assert(jobs.every(job => expected.courierActorIds.includes(job.workerActorId)),
    stage + ': a saved job is assigned to an unexpected worker.', jobs);
  if (expected.phase) {
    assert(jobs.every(job => job.phase === expected.phase),
      stage + ': saved jobs were not in phase ' + expected.phase,
      jobs.map(job => ({ id: job.id, phase: job.phase })));
  }
  if (expected.cargoItemIds) {
    const savedCargoIds = carts.flatMap(cart => cart.itemIds);
    assert(savedCargoIds.length === 2 && expected.cargoItemIds.every(id => savedCargoIds.includes(id)),
      stage + ': the exact two cargo ItemEntity IDs were not saved on the carts.', savedCargoIds);
  }
  return { jobs, carts };
}

async function run() {
  await startPreview();
  browser = await chromium.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--disable-webgpu',
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  page = await context.newPage();
  page.setDefaultTimeout(timeoutMs);
  page.on('console', message => {
    if (message.type() === 'error') evidence.consoleErrors.push(message.text());
  });
  page.on('pageerror', error => evidence.pageErrors.push(error.stack || error.message));
  page.on('requestfailed', request => evidence.failedRequests.push({
    url: request.url(),
    error: request.failure() && request.failure().errorText || 'unknown',
  }));
  page.on('response', response => {
    if (response.status() >= 400) evidence.responseErrors.push({ status: response.status(), url: response.url() });
  });

  await page.goto(baseUrl + '/?gd-e2e=playcanvas-dual-courier', { waitUntil: 'domcontentloaded' });
  const root = page.getByTestId('playcanvas-preview');
  await root.waitFor({ state: 'visible', timeout: timeoutMs });
  await page.waitForFunction(() => {
    const element = document.querySelector('[data-testid="playcanvas-preview"]');
    return element && element.getAttribute('data-renderer-status') === 'ready';
  }, null, { polling: 100, timeout: timeoutMs });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas.pc-preview__canvas');
    return canvas && canvas.dataset.playcanvasScultaCartAssetStatus === 'loaded';
  }, null, { polling: 100, timeout: timeoutMs });

  const startup = await refreshSnapshot(page);
  evidence.stages.startup = {
    zone: startup && startup.zone,
    rendererStatus: await root.getAttribute('data-renderer-status'),
    scultaAssetStatus: await page.locator('canvas.pc-preview__canvas').getAttribute('data-playcanvas-sculta-cart-asset-status'),
    webgl2: await page.locator('canvas.pc-preview__canvas').evaluate(canvas => !!canvas.getContext('webgl2')),
  };
  if (startup.zone === 'serre7') {
    await page.getByRole('button', { name: 'RETOUR BASSE-RIVE' }).click();
    await page.waitForFunction(() => document.querySelector('[data-testid="playcanvas-preview"]')?.getAttribute('data-zone') === 'zone_verte',
      null, { polling: 100, timeout: timeoutMs });
  }
  await page.getByRole('button', { name: 'Ouvrir les villages' }).click();

  const basseRive = page.locator('.employment-village').filter({ hasText: 'Basse-Rive' }).first();
  await basseRive.waitFor({ state: 'visible', timeout: 15000 });
  const officeBuildButton = basseRive.locator('button.employment-build');
  assert(await officeBuildButton.isEnabled(), 'Basse-Rive recruitment office could not be built.');
  await officeBuildButton.click();
  let snapshot = await refreshSnapshot(page);
  assert(snapshot.economy.officeLevel === 1, 'The public office-construction action did not build level one.', snapshot.economy);
  const initialCandidate = await basseRive.locator('.employment-candidate b').innerText();
  assert(initialCandidate.trim().length > 0 && !initialCandidate.includes('Aucun voyageur'),
    'Basse-Rive did not expose its initial itinerant candidate.', { initialCandidate });

  const courierPost = () => basseRive.locator('.employment-post').filter({ hasText: 'Coursier' });
  const firstHire = courierPost().getByRole('button', { name: /RECRUTER/ });
  assert(await firstHire.isEnabled(), 'The real courier-post hire button is not enabled for the first candidate.');
  await firstHire.click();
  await page.waitForFunction(() => window.__gdDualCourierSnapshot?.couriers?.length === 1,
    null, { polling: 100, timeout: 15000 });
  snapshot = await refreshSnapshot(page);
  assert(snapshot.couriers[0].id === 'mireille-mendiante',
    'The first public UI recruitment did not hire Mireille.', snapshot.couriers);
  evidence.stages.firstRecruitment = {
    candidateName: initialCandidate,
    couriers: snapshot.couriers,
    cartIds: snapshot.carts.map(cart => cart.id),
  };

  let secondCandidate = null;
  let advancedForCaravan = 0;
  // Poll each actual in-game hour around the caravan arrival. Twelve-hour
  // batches could skip the short, legitimate signing-bonus window between
  // the candidate's arrival and the evening payroll/import settlements.
  for (let attempt = 0; attempt < 192 && !secondCandidate; attempt += 1) {
    snapshot = await advanceHours(page, 1);
    advancedForCaravan += 1;
    secondCandidate = snapshot.itinerants.find(resident => resident.id.startsWith('voyageur-basse_rive-')) || null;
  }
  assert(secondCandidate, 'No second itinerant arrived through the seven-day caravan schedule.', {
    advancedForCaravan,
    economy: snapshot.economy,
    itinerants: snapshot.itinerants,
  });
  await page.waitForFunction(() => {
    const village = Array.from(document.querySelectorAll('.employment-village'))
      .find(element => (element.textContent || '').includes('Basse-Rive'));
    const candidate = village?.querySelector('.employment-candidate b')?.textContent?.trim() || '';
    return candidate.length > 0 && !candidate.includes('Aucun voyageur');
  }, null, { polling: 100, timeout: 15000 });
  const visibleSecondCandidate = await basseRive.locator('.employment-candidate b').innerText();
  assert(visibleSecondCandidate.includes(secondCandidate.name),
    'The caravan resident was not exposed in the real employment UI.',
    { visibleSecondCandidate, secondCandidate });
  evidence.stages.secondHireLiquidity = {
    candidate: secondCandidate,
    treasuryAtArrival: snapshot.economy.treasury,
    population: snapshot.economy.population,
    housing: snapshot.economy.housing,
    marketRevenue: snapshot.economy.marketRevenue,
    totalExportRevenue: snapshot.economy.totalExportRevenue,
    totalWagesPaid: snapshot.economy.totalWagesPaid,
    outstandingTradeCredit: snapshot.economy.outstandingTradeCredit,
  };
  const secondHire = courierPost().getByRole('button', { name: /RECRUTER/ });
  assert(snapshot.economy.treasury >= 3 && await secondHire.isEnabled(),
    'The real second-courier hiring action was not affordable at the instant the caravan candidate arrived.',
    {
      economy: snapshot.economy,
      population: snapshot.economy.population,
      housing: snapshot.economy.housing,
    });
  await secondHire.click();
  await page.waitForFunction(() =>
    window.__gdDualCourierSnapshot?.couriers?.length === 2
      && window.__gdDualCourierSnapshot?.carts?.length === 2,
  null, { polling: 100, timeout: 15000 });
  snapshot = await refreshSnapshot(page);
  const courierActorIds = snapshot.couriers.map(courier => courier.actorId).sort();
  const cartIds = snapshot.carts.map(cart => cart.id).sort();
  const cartOwners = snapshot.carts.map(cart => cart.ownerActorId).sort();
  assert(snapshot.couriers.length === 2
      && new Set(courierActorIds).size === 2
      && snapshot.carts.length === 2
      && new Set(cartIds).size === 2
      && JSON.stringify(courierActorIds) === JSON.stringify(cartOwners),
    'Normal recruitment did not provision two unique owner-controlled physical carts.',
    { couriers: snapshot.couriers, carts: snapshot.carts });
  evidence.stages.secondRecruitment = {
    advancedForCaravan,
    secondCandidate,
    visibleSecondCandidate,
    couriers: snapshot.couriers,
    carts: snapshot.carts,
  };
  await capture(page, 'playcanvas-two-couriers-recruited');

  let dispatch = null;
  for (let attempt = 0; attempt < 24; attempt += 1) {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('gd:dual-courier-dispatch')));
    dispatch = await page.evaluate(() => window.__gdDualCourierLastDispatch || null);
    if (dispatch && dispatch.success === true) break;
    await advanceHours(page, 1);
  }
  assert(dispatch && dispatch.success === true, 'The official physical-hauling dispatcher did not assign two simultaneous requests.', dispatch);
  snapshot = await refreshSnapshot(page);
  const assigned = dispatch.assigned;
  assert(assigned.length === 2
      && new Set(assigned.map(entry => entry.workerActorId)).size === 2
      && dispatch.failures.some(failure => failure.requestId === 'basse-rive-playwright-dual-courier-overbook'
        && failure.code === 'ITEM_UNAVAILABLE'),
    'The dispatcher did not reserve two disjoint portions and reject overbooking.', dispatch);
  assert(snapshot.reservations.length === 2 && snapshot.jobs.length === 2,
    'Two source reservations and hauling jobs were not committed together.',
    { reservations: snapshot.reservations, jobs: snapshot.jobs });
  evidence.stages.dispatch = { dispatch, snapshot };

  let loadedSnapshot = null;
  for (let tick = 0; tick < 120; tick += 1) {
    snapshot = await refreshSnapshot(page);
    const cartsLoaded = snapshot.carts.length === 2
      && snapshot.carts.every(cart => cart.items.length === 1 && cart.items[0].quantity === 1);
    const jobsOutbound = snapshot.jobs.length === 2
      && snapshot.jobs.every(job => job.phase === 'to-destination');
    if (cartsLoaded && jobsOutbound) {
      loadedSnapshot = snapshot;
      break;
    }
    await advanceHours(page, 1);
  }
  assert(loadedSnapshot, 'Both courier jobs did not reach outbound phase with a real ItemEntity in each cart.', snapshot);
  const cargoItemIds = loadedSnapshot.carts.flatMap(cart => cart.items.map(item => item.id));
  const jobIds = loadedSnapshot.jobs.map(job => job.id).sort();
  assert(cargoItemIds.length === 2 && new Set(cargoItemIds).size === 2
      && loadedSnapshot.carts.every(cart => cart.ownerActorId && cart.itemIds.length === 1),
    'Two distinct physical cargo IDs were not attached to the two owner-controlled carts.',
    loadedSnapshot.carts);

  const cartCanvas = page.locator('canvas.pc-preview__canvas');
  const cartRenderDetails = await cartCanvas.evaluate(canvas => ({
    cartCount: Number(canvas.dataset.playcanvasPhysicalCartCount || 0),
    cartIds: JSON.parse(canvas.dataset.playcanvasPhysicalCartIds || '[]'),
    visualProfile: canvas.dataset.playcanvasPhysicalCartVisualProfile || null,
    scultaAssetStatus: canvas.dataset.playcanvasScultaCartAssetStatus || null,
    cargoItemCount: Number(canvas.dataset.playcanvasPhysicalCartCargoItemCount || 0),
    cargoQuantity: Number(canvas.dataset.playcanvasPhysicalCartCargoQuantity || 0),
    collisionCount: Number(canvas.dataset.playcanvasPhysicalCartCollisionCount || 0),
    details: JSON.parse(canvas.dataset.playcanvasPhysicalCartDetails || '[]'),
  }));
  assert(cartRenderDetails.cartCount === 2
      && cartRenderDetails.collisionCount === 2
      && cartRenderDetails.visualProfile === 'sculta-courier-handcart-v1'
      && cartRenderDetails.scultaAssetStatus === 'loaded'
      && cartRenderDetails.details.length === 2
      && cartRenderDetails.details.every(cart => cart.hasCollision
        && cart.rigidbodyType === 'kinematic'
        && cart.visualProfile === 'sculta-courier-handcart-v1')
      && cartRenderDetails.details.flatMap(cart => cart.itemIds).length === 2,
    'PlayCanvas did not project two Sculta cart roots with independent colliders and their physical cargo.',
    cartRenderDetails);
  evidence.stages.twoLoadedCarts = {
    snapshot: loadedSnapshot,
    renderDetails: cartRenderDetails,
    cargoItemIds,
    jobIds,
  };
  await capture(page, 'playcanvas-two-couriers-loaded-cargo');

  const midRouteSave = await saveAndRead(page, 'mid-route');
  const midSaved = verifySavedCouriers(midRouteSave, {
    jobIds,
    cartIds,
    courierActorIds,
    cargoItemIds,
    phase: 'to-destination',
  }, 'mid-route');
  evidence.stages.midRouteSave = {
    savedAt: midRouteSave.savedAt,
    version: midRouteSave.version,
    schemaVersion: midRouteSave.physicalWorld.schemaVersion,
    jobs: midSaved.jobs.map(job => ({
      id: job.id,
      workerActorId: job.workerActorId,
      phase: job.phase,
      itemId: job.itemId,
    })),
    carts: midSaved.carts.map(cart => ({
      id: cart.id,
      ownerId: cart.access.ownerId,
      itemIds: cart.itemIds,
    })),
  };

  snapshot = await loadSavedDocument(page, 'mid-route reload');
  assert(snapshot.jobs.map(job => ({ id: job.id, phase: job.phase, itemId: job.itemId }))
      .sort((left, right) => left.id.localeCompare(right.id, 'en'))
      .every(job => job.phase === 'to-destination')
      && cargoItemIds.every(id => snapshot.carts.some(cart => cart.itemIds.includes(id))),
    'Fresh-page v14 reload did not restore both jobs and cargo IDs.', snapshot);
  evidence.stages.midRouteReload = snapshot;
  await capture(page, 'playcanvas-two-couriers-after-reload');

  let deliveredSnapshot = null;
  for (let tick = 0; tick < 120; tick += 1) {
    snapshot = await refreshSnapshot(page);
    const completed = snapshot.jobs.length === 2 && snapshot.jobs.every(job => job.phase === 'completed');
    const emptyCarts = snapshot.carts.length === 2 && snapshot.carts.every(cart => cart.items.length === 0);
    const arrivedIds = snapshot.destinationItems.map(item => item.id);
    const deliveredIds = cargoItemIds.every(id => arrivedIds.includes(id));
    const deliveredQuantity = snapshot.destinationItems
      .filter(item => cargoItemIds.includes(item.id))
      .reduce((total, item) => total + item.quantity, 0);
    if (completed && emptyCarts && deliveredIds && deliveredQuantity === 2) {
      deliveredSnapshot = snapshot;
      break;
    }
    await advanceHours(page, 1);
  }
  assert(deliveredSnapshot, 'Both cargo portions were not delivered once to the real repair-bench input.', snapshot);
  snapshot = await advanceHours(page, 1);
  assert(snapshot.couriers.length === 2
      && snapshot.couriers.every(courier => courier.workforceState === 'off_shift'),
    'Both couriers did not leave hauling after delivery.', snapshot.couriers);
  assert(snapshot.reservations.length === 0
      && snapshot.carts.every(cart => cart.items.length === 0)
      && snapshot.destinationItems.filter(item => cargoItemIds.includes(item.id))
        .reduce((total, item) => total + item.quantity, 0) === 2,
    'Final delivery did not conserve both original units or clear reservations/carts.', snapshot);
  evidence.stages.delivery = snapshot;
  await capture(page, 'playcanvas-two-couriers-delivered');

  const completedSave = await saveAndRead(page, 'after-delivery');
  const completedSaved = verifySavedCouriers(completedSave, {
    jobIds,
    cartIds,
    courierActorIds,
    phase: 'completed',
  }, 'after-delivery');
  assert(completedSaved.carts.every(cart => cart.itemIds.length === 0),
    'Completed v14 save retained cargo in a courier cart.', completedSaved.carts);
  evidence.stages.completedSave = {
    savedAt: completedSave.savedAt,
    version: completedSave.version,
    schemaVersion: completedSave.physicalWorld.schemaVersion,
    courierWorkforceStates: snapshot.couriers.map(courier => ({
      id: courier.id,
      state: courier.workforceState,
    })),
    destinationItemIds: snapshot.destinationItems.map(item => item.id),
    cargoItemIds,
  };

  const finalReload = await loadSavedDocument(page, 'completed reload');
  assert(finalReload.jobs.length === 2
      && finalReload.jobs.every(job => job.phase === 'completed')
      && finalReload.couriers.length === 2
      && finalReload.couriers.every(courier => courier.workforceState === 'off_shift')
      && finalReload.carts.every(cart => cart.items.length === 0)
      && cargoItemIds.every(id => finalReload.destinationItems.some(item => item.id === id && item.quantity === 1)),
    'Fresh-page post-delivery v14 reload changed courier state, cargo identity or quantity.',
    finalReload);
  evidence.stages.completedReload = finalReload;
  await capture(page, 'playcanvas-two-couriers-after-completed-reload');

  assert(evidence.consoleErrors.length === 0, 'Browser console reported errors.', evidence.consoleErrors);
  assert(evidence.pageErrors.length === 0, 'Browser reported uncaught errors.', evidence.pageErrors);
  assert(evidence.failedRequests.length === 0, 'Browser requests failed.', evidence.failedRequests);
  assert(evidence.responseErrors.length === 0, 'Browser returned HTTP errors.', evidence.responseErrors);
  evidence.status = 'PASS';
  evidence.finishedAt = new Date().toISOString();
  fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2));
  console.log('PlayCanvas dual-courier browser E2E: PASS');
  console.log(JSON.stringify({
    courierIds: finalReload.couriers.map(courier => courier.id),
    cartIds,
    cargoItemIds,
    deliveredQuantity: 2,
    saveVersion: 14,
    consoleErrors: evidence.consoleErrors.length,
    pageErrors: evidence.pageErrors.length,
    failedRequests: evidence.failedRequests.length,
    responseErrors: evidence.responseErrors.length,
  }, null, 2));
}

try {
  await run();
} catch (error) {
  evidence.status = 'FAIL';
  evidence.error = error instanceof Error ? error.stack || error.message : String(error);
  evidence.finishedAt = new Date().toISOString();
  if (page) {
    try { await capture(page, 'playcanvas-dual-courier-failure'); } catch { /* Preserve primary failure. */ }
  }
  fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2));
  console.error('PlayCanvas dual-courier browser E2E: FAIL');
  console.error(evidence.error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => undefined);
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
    await new Promise(resolve => {
      const timer = setTimeout(resolve, 3000);
      server.once('exit', () => { clearTimeout(timer); resolve(); });
    });
  }
}
