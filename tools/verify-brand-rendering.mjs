import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
let assertions = 0;
const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };

const pkg = JSON.parse(read('package.json'));
const html = read('index.html');
const app = read('src/ui/App.tsx');
const hud = read('src/ui/HUD.tsx');
const field = read('src/world/GreenDistrict.tsx');
const terrain = read('src/world/RegionalVillages.tsx');
const lighting = read('src/world/WorldLightingRig.tsx');
const quality = read('src/systems/rendering/graphicsQuality.ts');
const procedural = read('src/systems/assets/proceduralMaterials.ts');
const greenhouse = read('src/world/Greenhouse.tsx');
const performanceProbe = read('src/systems/diagnostics/PerformanceProbe.tsx');
const performanceOverlay = read('src/ui/PerformanceOverlay.tsx');
const npcAvatar = read('src/entities/npcs/VillagerAvatar.tsx');
const npcAnimationSystem = read('src/systems/rendering/NpcAnimationSystem.tsx');
const npcRegistry = read('src/systems/rendering/npcAnimationRegistry.ts');
const animationScheduler = read('src/systems/rendering/visualAnimationScheduler.ts');
const skill = read('skills/threejs-webgl-art-direction/SKILL.md');
const brand = 'public/brand/ganja-dynasty-mark.svg';

check(pkg.name === 'ganja-dynasty', 'package has canonical Ganja Dynasty slug');
check(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(pkg.version), 'package has a semantic release or prerelease version');
check(html.includes(`<title>Ganja Dynasty — Build ${pkg.version}</title>`), 'document title and build version match package.json');
check(html.includes('name="description"') && html.includes('Ganja Dynasty'), 'SEO description uses canonical brand');
check(html.includes('/brand/ganja-dynasty-mark.svg') && fs.existsSync(path.join(root, brand)), 'favicon brand mark exists');
check(hud.includes('GANJA DYNASTY') && hud.includes('BUILD {GAME_VERSION}') && hud.includes("import { GAME_VERSION } from '../version'"), 'HUD brand and build use the shared package version constant');
check(app.includes('useMemo') && /from 'react'/.test(app.split('\n').slice(0,3).join('\n')), 'App imports its useMemo hook');
check(app.includes('new THREE.WebGLRenderer({') && app.includes('...defaults'), 'R3F gl factory constructs a WebGLRenderer instance from the supplied defaults');
check(app.includes('return renderer;') && !app.includes('return defaults;'), 'R3F gl factory returns the renderer, not config defaults');
check(app.includes('const createRenderer = useCallback(') && app.includes('gl={createRenderer}'), 'renderer factory identity remains stable across unrelated App rerenders');
check(app.includes("antialias: graphicsProfile.tier !== 'low'"), 'low graphics profile disables hardware antialiasing while retaining gameplay');
check(app.includes('THREE.SRGBColorSpace') && app.includes('THREE.ACESFilmicToneMapping'), 'renderer color output and tone mapping are explicit');
check(app.includes('dpr={adaptiveDpr}') && app.includes('<AdaptiveGraphicsController onPixelRatioChange={setAdaptiveDpr} />'), 'adaptive DPR is applied through the live graphics controller');
check(app.includes('<WorldLightingRig />'), 'shared world lighting is mounted once above zones');
check(lighting.includes('<sphereGeometry args={[170, 32, 16]}') && lighting.includes('<meshBasicMaterial') && !lighting.includes('<Sky') && lighting.includes('shadow.needsUpdate = true'), 'world rig uses a native shader-free sky dome and bounded shadow refresh');
check(lighting.includes('applyProceduralTextureCapabilities(gl.capabilities.getMaxAnisotropy())') && procedural.includes('export function applyProceduralTextureCapabilities'), 'shared procedural textures are clamped to real GPU anisotropy limits');
check(!/<(?:ambient|hemisphere|directional)Light/.test(field) && !/<(?:ambient|hemisphere|directional)Light/.test(greenhouse), 'village and greenhouse no longer duplicate global lighting');
check(field.includes('<PlantField plants={plants}') && !/plants\.map\([^\n]*<mesh/.test(field), 'hemp field uses instanced plant batching');
check(terrain.includes('texture.colorSpace = key === \'map\' ? THREE.SRGBColorSpace : THREE.NoColorSpace'), 'terrain color and data maps use correct color spaces');
check(terrain.includes('renderer.capabilities.getMaxAnisotropy()'), 'terrain anisotropy reads actual GPU capability');
check(quality.includes('maxDpr') && quality.includes('shadowMapSize') && quality.includes('maxAnisotropy'), 'adaptive graphics profile declares device budgets');
check(performanceProbe.includes('gl.getPixelRatio()') && performanceProbe.includes('maxTextureSize: gl.capabilities.maxTextureSize'), 'performance probe records actual DPR and GPU limits');
check(performanceProbe.includes('graphicsTier: graphicsProfile.tier') && !performanceProbe.includes('setState('), 'performance probe reports quality without React state updates in frame loop');
check(performanceOverlay.includes('Profil / DPR') && performanceOverlay.includes('Limites GPU'), 'F3 overlay exposes actual graphics tier and hardware limits');
check(performanceProbe.includes('readRegisteredNpcAnimationCount') && performanceOverlay.includes('PNJ animés / ordonnanceur'), 'F3 overlay exposes registered cosmetic NPC animators');
check(app.includes('<NpcAnimationSystem />'), 'central NPC animation scheduler is mounted once in the Canvas');
check(!npcAvatar.includes('useFrame') && npcAvatar.includes('registerNpcAnimation(updateAnimation)'), 'villager avatars register their poses instead of creating per-avatar frame subscribers');
check(npcAnimationSystem.includes('updateRegisteredNpcAnimations(clock.elapsedTime)') && npcRegistry.includes('new Set<NpcAnimationUpdater>()'), 'one system dispatches the registered avatar update callbacks');
check(animationScheduler.includes('low: 1 / 30') && animationScheduler.includes('balanced: 1 / 36') && animationScheduler.includes('high: 1 / 45'), 'cosmetic pose rate follows low/balanced/high quality tiers');
check(lighting.includes('shouldEnableAdaptiveShadows(profile.foliageShadows, adaptiveTier)') && lighting.includes('light.castShadow = shouldCastShadow'), 'adaptive low tier can suspend and later restore directional shadow rendering');
check(pkg.scripts['check:visual-animation-budget'] === 'node tools/verify-visual-animation-budget.cjs', 'NPC visual animation budget check is registered');
check(skill.includes('## Validation visuelle') && skill.includes('perte/restauration WebGL') && skill.includes('Captures avant/après'), 'art-direction skill defines visual validation and WebGL lifecycle requirements');
check(pkg.scripts['check:graphics-quality'] === 'node tools/verify-graphics-quality.cjs', 'graphics quality test is registered in npm scripts');
check(pkg.scripts['check:brand-rendering'] === 'node tools/verify-brand-rendering.mjs', 'brand/rendering check is registered');

const activeRoots = ['src', 'skills', 'docs', 'README.md', 'AGENTS.md', 'AI_HANDOFF.md', 'ARCHITECTURE.md', 'NEXT_TASK.md', 'package.json', 'index.html'];
const stalePattern = /tête de beuh|tete de beuh|tete-de-beuh-origines/i;
for (const entry of activeRoots) {
  const full = path.join(root, entry);
  if (!fs.existsSync(full)) continue;
  const files = fs.statSync(full).isDirectory()
    ? walk(full).filter(file => /\.(tsx?|md|json|html)$/.test(file))
    : [full];
  for (const file of files) {
    const relative = path.relative(root, file).replaceAll('\\', '/');
    if (relative.startsWith('docs/history/') || relative.startsWith('docs/archive/') || relative.startsWith('skills/archive/')) continue;
    check(!stalePattern.test(fs.readFileSync(file, 'utf8')), `active identity is not stale in ${relative}`);
  }
}
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(item => item.isDirectory() ? walk(path.join(dir, item.name)) : [path.join(dir, item.name)]);
}

console.log(`Brand and rendering contract: ${assertions} assertions passed; identity, renderer factory, color pipeline, instancing, GPU limits, and active-doc migration verified.`);
