import { readFile, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const read = (file) => readFile(resolve(root, file), 'utf8');
const checks = [];
const ok = (name, condition, detail = '') => {
  checks.push({ name, passed: Boolean(condition), detail });
};
const exists = async (file) => {
  try { await access(resolve(root, file), constants.R_OK); return true; } catch { return false; }
};

const [pkg, app, main, runtime, preview, vite, adr, smokeSource, scultaManifest, scultaProfile] = await Promise.all([
  read('package.json'),
  read('src/ui/App.tsx'),
  read('src/main.tsx'),
  read('src/engine/playcanvas/PlayCanvasWorldRuntime.ts'),
  read('src/engine/playcanvas/PlayCanvasMigrationPreview.tsx'),
  read('vite.config.ts'),
  read('docs/adr/0004-playcanvas-renderer-migration.md'),
  read('tools/verify-renderer-react-recovery.mjs'),
  read('src/systems/assets/scultaModelManifest.ts'),
  read('src/engine/playcanvas/playCanvasScultaProfiles.ts'),
]);

const pkgJson = JSON.parse(pkg);
ok('PlayCanvas exact dependency pin 2.24.4', pkgJson.dependencies?.playcanvas === '2.24.4', pkgJson.dependencies?.playcanvas ?? 'missing');
ok('PlayCanvas is the default production renderer', main.includes("requestedRenderer === 'three-legacy'") && main.includes('if (!useLegacyThreeRollback) {'));
ok('Three/R3F runtime is an explicit rollback only', main.includes("requestedRenderer === 'three-legacy'") && main.includes("import('./ui/App')") && app.includes('return <LegacyGameApp />;'));
ok('PlayCanvas preview is dynamically loaded from the entry point', main.includes("import('./engine/playcanvas/PlayCanvasMigrationPreview')"));
ok('legacy component is rendered through a capitalized dynamic component binding', main.includes('const LegacyApp = appModule.default;') && main.includes('renderApplication(<LegacyApp />)'));
ok('legacy diagnostics initialize before parallel imports can fail', main.indexOf("diagnostics = await import('./systems/diagnostics/gameDiagnostics')") < main.indexOf('const [three, startup, appModule] = await Promise.all(['));
ok('PlayCanvas-only entry has no static Three/R3F imports', !/^import .* from ['"](?:three|@react-three\/)/m.test(main));
ok('PlayCanvas-only entry does not statically import the legacy App', !/^import App from ['"]\.\/ui\/App['"]/m.test(main));
ok('legacy Three diagnostics are loaded only in the legacy branch', main.includes("import('three')") && main.includes("import('./systems/assets/startupPreloader')"));
ok('PlayCanvas runtime has no Three/R3F/Rapier imports', !/from\s+['"](?:three|@react-three\/[^'"]*|@dimforge\/[^'"]*)['"]/.test(runtime));
ok('Vite splits PlayCanvas into its own vendor chunk', vite.includes("normalized.includes('/node_modules/playcanvas/')") && vite.includes("'vendor-playcanvas'"));
ok('PlayCanvas default is isolated from legacy renderer imports in the entry graph', main.indexOf("import('./engine/playcanvas/PlayCanvasMigrationPreview')") < main.indexOf("import('./ui/App')") && main.includes('if (!useLegacyThreeRollback) {'));
ok('PlayCanvas manages WebGPU to WebGL2 fallback on the same canvas', /deviceTypes:\s*\[pc\.DEVICETYPE_WEBGPU\]/.test(runtime) && !/deviceTypes:\s*\[pc\.DEVICETYPE_WEBGL2\]/.test(runtime) && runtime.includes('making a manual WebGL retry unsafe'));
ok('real backend is reported from GraphicsDevice.deviceType', runtime.includes("device.deviceType === pc.DEVICETYPE_WEBGPU ? 'WebGPU' : 'WebGL 2'"));
ok('AGX tone mapping is applied through CameraFrame', runtime.includes('cameraFrame.rendering.toneMapping = pc.TONEMAP_AGX'));
ok('dynamic sky is mandatory, not silently optional', runtime.includes('if (!SkyEffectCtor)') && runtime.includes('DynamicSkyEffect absent du package'));
ok('dynamic sky generates environment lighting and haze', runtime.includes('activeDynamicSky.lighting = true') && runtime.includes('activeDynamicSky.haze = true'));
ok('DynamicSkyEffect is owned and explicitly destroyed', runtime.includes('dynamicSky?.destroy()'));
ok('scene fog API is configured through FogParams.type', runtime.includes('app.scene.fog.type = pc.FOG_NONE') && !/app\.scene\.fog\s*=/.test(runtime));
ok('solar shadows remain active on compatible hardware and disable only for constrained renderers', runtime.includes('qualityLight.castShadows = !runtimeConstrained') && runtime.includes('let runtimeConstrained = isSoftwareRenderer(gpu)') && runtime.includes('runtimeConstrained = true;'));
ok('solar shadow depth tuning uses the documented shadowBias property', runtime.includes('shadowBias: 0.00035') && !/\\bbias\\s*:/.test(runtime));
ok('SSAO uses the documented SSAO type switch instead of a nonexistent enabled flag', runtime.includes('cameraFrame!.ssao.type = preset.ssao ? pc.SSAOTYPE_COMBINE : pc.SSAOTYPE_NONE') && !runtime.includes('cameraFrame!.ssao.enabled'));
ok('quality profiles use 1/2/4 cascades', /cascades:\s*1/.test(runtime) && /cascades:\s*2/.test(runtime) && /cascades:\s*4/.test(runtime));
ok('shadow maps respect the documented 2048 maximum', /shadowResolution:\s*1024/.test(runtime) && /shadowResolution:\s*2048/.test(runtime) && runtime.match(/shadowResolution:\s*2048/g)?.length >= 2);
ok('adaptive DPR is applied after AppBase initialization with a software-renderer ceiling', runtime.indexOf('app.init(options)') < runtime.indexOf('device.maxPixelRatio = resolvePlayCanvasPixelRatio(window.devicePixelRatio || 1, preset.pixelRatio, runtimeConstrained)') && runtime.includes('resolvePlayCanvasPixelRatio(window.devicePixelRatio || 1, preset.pixelRatio, runtimeConstrained)'));
ok(
  'Standalone AppBase validates and initializes BatchManager before spatial groups are added',
  runtime.includes("typeof pc.BatchManager !== 'function'")
    && runtime.includes('options.batchManager = pc.BatchManager;')
    && runtime.includes('if (!app.batcher)')
    && runtime.indexOf('options.batchManager = pc.BatchManager;') < runtime.indexOf('app.init(options)')
    && runtime.indexOf('app.init(options)') < runtime.indexOf('if (!app.batcher)')
    && runtime.indexOf('if (!app.batcher)') < runtime.indexOf("app.batcher.addGroup('Ganja Dynasty · static regional chunks'")
);
ok('unknown software renderers are constrained after two slow completed-frame windows', runtime.includes('slowFrameWindows >= 2') && runtime.includes('warmupFrames >= 8') && runtime.includes('frameP95Ms ?? 1000 / Math.max(1, fps)'));
ok('software profile disables costly shadows, TAA, sky lighting and bloom but leaves physical GPU shadows on', runtime.includes('qualityLight.castShadows = !runtimeConstrained') && runtime.includes('cameraFrame!.taa.enabled = preset.taa && !runtimeConstrained') && runtime.includes('dynamicSky.lighting = !runtimeConstrained') && runtime.includes('cameraFrame!.bloom.intensity = runtimeConstrained ? 0 : preset.bloom'));
ok('renderer diagnostics expose actual GPU, warmup frames and constrained profile', preview.includes('data-runtime-constrained={status.runtimeConstrained ? "true" : "false"}') && preview.includes('data-warmup-frames={status.warmupFrames ?? 0}') && runtime.includes('warmupFrames,') && runtime.includes('runtimeConstrained,'));
ok('actual and target pixel ratios are both reported from the graphics back buffer', runtime.includes('pixelRatio: actualPixelRatio') && runtime.includes('targetPixelRatio: device.maxPixelRatio') && runtime.includes('device.width / canvas.clientWidth'));
ok('warm-up gate counts completed frameend renders, not update callbacks', runtime.includes("app.on('frameend', onFrameEnd)") && /warmupFrames\s*>=\s*45/.test(runtime) && runtime.includes('images réellement terminées'));
ok('PBR roughness maps are interpreted with glossInvert', runtime.includes('material.glossMap = roughnessMap') && runtime.includes('material.glossInvert = true'));
ok('preview reports renderer capabilities and preloaded asset progress', preview.includes('DYNAMIC SKY / IBL / PBR / SHADOWS') && preview.includes('status.loadedAssets') && preview.includes('status.totalAssets'));
ok('production Chromium smoke opens the real diagnostics panel before requiring 35/35 assets and warmup evidence', smokeSource.includes('getByRole(\'button\', { name: \'DIAGNOSTIC\' }).click()') && smokeSource.includes('expected 35/35 (27 PBR textures + 3 legacy GLB + 5 Sculta GLB)') && smokeSource.includes('evidence.totalAssets !== 35'));
ok('save schema stays at v14', (await read('src/systems/save/saveGame.ts')).includes('export const SAVE_VERSION = 14'));
ok('Netlify build uses the existing bootstrap', Boolean(pkgJson.scripts?.['build:netlify']));
ok('Static environment uses separate spatial regional and greenhouse batch groups', runtime.includes("app.batcher.addGroup('Ganja Dynasty · static regional chunks', false, 128)") && runtime.includes("app.batcher.addGroup('Ganja Dynasty · Serre 7 static geometry', false, 64)") && runtime.includes('app.batcher.generate([staticBatchGroup.id, greenhouseBatchGroup.id])'));
ok('Imported static GLB render components join the batch group', runtime.includes("entity.findComponents('render')") && runtime.includes('render.batchGroupId = batchGroupId'));
ok('Renderer telemetry uses native draw, CPU, GPU and VRAM counters', runtime.includes('stats.drawCallCount') && runtime.includes('stats.cpuRenderTime') && runtime.includes('stats.gpuFrameTime') && runtime.includes('stats.vramTotalBytes'));
ok('GPU profiler is enabled when exposed by the backend', runtime.includes('device.gpuProfiler.enabled = true'));
ok('GPU device loss and restore are handled and reported', runtime.includes("device.on('devicelost'") && runtime.includes("device.on('devicerestored'") && runtime.includes("device.on('devicerestorefailed'"));
ok('WebGL contexts are released when the preview route is destroyed', runtime.includes("getExtension('WEBGL_lose_context')?.loseContext()"));

const manifest = [...runtime.matchAll(/\['[A-Za-z0-9]+',\s*'[^']+',\s*'(\/textures\/[^']+\.png)'/g)].map((match) => match[1]);
ok('PBR texture manifest contains 27 referenced entries', manifest.length === 27, `${manifest.length} entries`);
const textureResults = await Promise.all(manifest.map(async (url) => ({ url, exists: await exists(`public${url}`) })));
const missingTextures = textureResults.filter((item) => !item.exists).map((item) => item.url);
ok('all 27 referenced PBR texture files exist', missingTextures.length === 0, missingTextures.length ? missingTextures.join(', ') : '27/27');

const modelUrls = [
  '/models/hemp-village-cottage.glb',
  '/models/engine-preview/oak-tree.glb',
  '/models/engine-preview/hemp-field.glb',
  '/models/engine-preview/medieval-cart.glb',
];
const modelResults = await Promise.all(modelUrls.map(async (url) => ({ url, exists: await exists(`public${url}`) })));
const missingModels = modelResults.filter((item) => !item.exists).map((item) => item.url);
ok('all four GLB containers exist', missingModels.length === 0, missingModels.length ? missingModels.join(', ') : '4/4');
ok('procedural preview GLB provenance and regeneration are documented', await exists('public/models/engine-preview/README.md') && (await read('public/models/engine-preview/README.md')).includes('tools/generate_playcanvas_preview_assets.py'));
ok('preload budget is 35 assets (27 used PBR textures + 3 legacy GLBs + 5 Sculta GLBs)', runtime.includes('const totalAssets = 35') && runtime.includes('27 used PBR texture maps') && runtime.includes('3 legacy GLBs + 5 Sculta GLBs'));
ok('unused glass, dark-wood and linen-clay maps are not preloaded', !/\['(?:darkWood|glass|linenClay)[A-Za-z]+',/.test(runtime));
ok('migration ADR records PlayCanvas as production default and legacy as explicit rollback', adr.includes('renderer par défaut activée en preview.49') && adr.includes('`?renderer=three-legacy`'));

const scultaModelUrls = [
  '/models/sculta/courier-handcart.glb',
  '/models/sculta/hemp-seed-oil-press.glb',
  '/models/sculta/hemp-fiber-decorticator.glb',
  '/models/sculta/hemp-drying-rack.glb',
  '/models/sculta/hemp-storage-crate.glb',
];
const scultaModelResults = await Promise.all(scultaModelUrls.map(async (url) => ({ url, exists: await exists(`public${url}`) })));
const missingScultaModels = scultaModelResults.filter((item) => !item.exists).map((item) => item.url);
ok('all five Sculta GLBs exist and remain visual-only in the runtime manifest', missingScultaModels.length === 0 && scultaModelUrls.every(url => scultaManifest.includes(url)) && scultaManifest.includes('gameplayAuthority: "visual-only"'), missingScultaModels.length ? missingScultaModels.join(', ') : '5/5');
ok('PlayCanvas loads the Sculta cart before app start with explicit deterministic legacy fallback', runtime.includes('loadOptionalScultaModel(\'courierHandcart\')') && runtime.includes('loadOptionalScultaModel(\'hempSeedOilPress\')') && runtime.includes('loadOptionalScultaModel(\'hempFiberDecorticator\')') && runtime.includes('loadOptionalScultaModel(\'hempDryingRack\')') && runtime.includes('loadOptionalScultaModel(\'hempStorageCrate\')') && runtime.includes("canvas.dataset[dataKey] = 'fallback'") && runtime.includes('scultaCourierCartModel = loadedScultaCartModel'));
ok('Sculta handcart profile is wheel-radius scaled, ground-pivoted and owner-facing', scultaProfile.includes('SCULTA_COURIER_CART_AUTHORED_WHEEL_RADIUS_METRES = 0.56') && scultaProfile.includes('CART_VISUAL.wheelRadius / SCULTA_COURIER_CART_AUTHORED_WHEEL_RADIUS_METRES') && scultaProfile.includes('localGroundOffsetY: 0') && scultaProfile.includes('headingRadians + SCULTA_COURIER_CART_HANDLE_YAW_OFFSET_RADIANS'));
ok('physical cart collider and ContainerEntity identity stay on a model-independent root', runtime.includes("root.addComponent('collision'") && runtime.includes("worldEntityTargets.set(root, { kind: 'container', id: cart.id })") && runtime.includes('instantiateContainer(') && runtime.includes('undefined,\n            root,'));
ok('Sculta cargo is projected by existing ItemEntity ID and bounded to 16 cart slots', runtime.includes('`entityId:cargo:${cart.id}:${item.id}`') && scultaProfile.includes('SCULTA_COURIER_CART_SLOT_CAPACITY = 16') && scultaProfile.includes('index >= SCULTA_COURIER_CART_SLOT_CAPACITY'));
ok('Sculta cargo markers compensate inherited model scale and retain 19 × 18 × 20 cm world dimensions', runtime.includes('getScultaCourierCartCargoMarkerLocalScale(scultaPose!.scale)') && runtime.includes('visual!.cargoMarkerLocalScale') && scultaProfile.includes('SCULTA_COURIER_CART_CARGO_MARKER_SIZE_METRES'));
ok('cart diagnostic projection retains off-screen entities with world coordinates and Sculta visual state', runtime.includes('worldX: Number(rootPosition.x.toFixed(3))') && runtime.includes('inViewport') && runtime.includes('usesSculta: visual.usesSculta'));
ok('industrial Sculta props bind by real workstation tags and existing output-container IDs', scultaProfile.includes('resolveScultaWorkstationModelKey') && scultaProfile.includes('getScultaIndustryOutputContainerIds') && runtime.includes('scultaOutputContainerIds.has(container.id)') && runtime.includes('resolveScultaWorkstationModelKey(station.tags)'));
ok('industrial model visuals upgrade in place after preload without replacing physical roots', runtime.includes('containerScultaVisualAttached.has(entity)') && runtime.includes('workstationScultaVisualAttached.has(entity)') && runtime.includes('containerScultaFallbackNodes.get(entity)?.destroy()') && runtime.includes('workstationScultaFallbackNodes.get(entity)?.destroy()') && runtime.includes("worldEntityTargets.set(root, { kind: 'workstation', id: station.id })") && runtime.includes("worldEntityTargets.set(root, { kind: 'container', id: container.id })"));

const failed = checks.filter((check) => !check.passed);
for (const check of checks) {
  process.stdout.write(`${check.passed ? 'PASS' : 'FAIL'} ${check.name}${check.detail ? ` — ${check.detail}` : ''}\n`);
}
process.stdout.write(`\nPlayCanvas migration validation: ${checks.length - failed.length}/${checks.length} passed.\n`);
if (failed.length) process.exitCode = 1;
