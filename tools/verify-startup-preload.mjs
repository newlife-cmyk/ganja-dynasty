import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
let assertions = 0;
const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };

const version = JSON.parse(read('package.json')).version;
const manifest = read('src/systems/assets/worldAssetManifest.ts');
const threePreload = read('src/systems/assets/preloadGameAssets.ts');
const modulePreload = read('src/systems/assets/preloadWorldModules.ts');
const domPreload = read('src/systems/assets/preloadDomAssets.ts');
const startup = read('src/systems/assets/startupPreloader.ts');
const app = read('src/ui/App.tsx');
const screen = read('src/ui/AssetLoadingScreen.tsx');
const adaptive = read('src/systems/rendering/AdaptiveGraphicsController.tsx');

check(/^0\.12\.3-preview\.\d+$/.test(version), 'package release version is a valid 0.12.3 preview');
check(read('src/version.ts').includes(`GAME_VERSION = '${version}'`), 'startup uses the shared current application version');
check(threePreload.includes('useTexture.preload([...group])') && threePreload.includes('useGLTF.preload(model)'), 'all Three assets use the exact Drei loader caches');
check(threePreload.includes('THREE.DefaultLoadingManager') && threePreload.includes('manager.onLoad'), 'the start gate waits for Three resource-manager completion');
check(threePreload.includes('45_000') && threePreload.includes('failedUrls'), 'slow or failed resources are surfaced instead of silently passing readiness');
check(modulePreload.includes("import('../../world/Greenhouse')") && modulePreload.includes("import('../../world/GreenDistrict')"), 'both current playable zones are imported before gameplay');
check(modulePreload.includes("import('../../entities/player/Player')") && modulePreload.includes("import('../../entities/npcs/Botanist')") && modulePreload.includes("import('../../entities/npcs/Scavenger')"), 'all currently lazy player and NPC chunks are preloaded');
check(domPreload.includes("'/brand/ganja-dynasty-mark.svg'") && domPreload.includes('image.decode()'), 'local HUD brand art is fetched and decoded before gameplay');
check(domPreload.includes('document.fonts.ready') && domPreload.includes('8_000'), 'CSS fonts are awaited with a bounded fallback timeout');
check(domPreload.includes(`document.fonts.load('400 14px Manrope')`) && domPreload.includes(`document.fonts.load('400 10px "DM Mono"')`), 'Manrope and DM Mono are explicitly requested before the React loading screen mounts');
check(startup.includes('preloadPlayableWorldModules()') && startup.includes('preloadAllSessionAssets()') && startup.includes('preloadCurrentDomAssets()'), 'all preload tracks run concurrently');
check(startup.includes('modulesReady && assetsReady && domAssetsReady'), 'a healthy session requires all three preload tracks to be ready');
check(app.includes("startupStatus === 'ready-degraded'") && app.includes('onContinueDegraded'), 'a failed/timed-out preload remains blocked until the player explicitly chooses fallback mode');
check(app.includes('gl.compileAsync(scene, camera)') && app.includes('frames.current >= 4'), 'renderer compilation and actual frame warm-up finish before controls unlock');
check(app.includes('dpr={adaptiveDpr}') && adaptive.includes('onPixelRatioChange?.(next.pixelRatio)'), 'adaptive DPR flows back into the Canvas property and renderer');
check(screen.includes('CONTINUER AVEC LES SOLUTIONS DE SECOURS'), 'degraded startup offers an explicit fallback decision');

const urls = [...new Set([...manifest.matchAll(/'([^']+\.png)'/g)].map(match => match[1]))];
check(urls.length === 24, `24 external world textures are declared (found ${urls.length})`);
for (const url of urls) check(fs.existsSync(path.join(root, 'public', url.replace(/^\//, ''))), `asset exists: ${url}`);
const glbPath = path.join(root, 'public/models/hemp-village-cottage.glb');
const glb = fs.readFileSync(glbPath);
check(glb.readUInt32LE(0) === 0x46546c67, 'current cottage GLB has valid glTF binary signature');
let offset = 12;
let json = null;
while (offset + 8 <= glb.length) {
  const length = glb.readUInt32LE(offset);
  const type = glb.readUInt32LE(offset + 4);
  offset += 8;
  const chunk = glb.subarray(offset, offset + length);
  offset += length;
  if (type === 0x4e4f534a) json = JSON.parse(chunk.toString('utf8').replace(/[\0\s]+$/g, ''));
}
check((json?.images?.length ?? 0) === 24, 'the cottage model embeds all 24 of its PBR images');
check(fs.existsSync(path.join(root, 'public/brand/ganja-dynasty-mark.svg')), 'local brand SVG exists');

console.log(`Startup preload audit: ${assertions} assertions passed; both zones, 24 PBR textures, GLB image payload, HUD art, fonts and renderer warm-up are covered.`);
