import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const monitor = read('src/systems/diagnostics/WebGLContextMonitor.tsx');
const app = read('src/ui/App.tsx');
const materials = read('src/systems/assets/proceduralMaterials.ts');
const css = read('src/ui/styles.css');
let assertions = 0;
const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };

check(monitor.includes("addEventListener('webglcontextlost'"), 'monitor subscribes to WebGL context loss');
check(monitor.includes('event.preventDefault()'), 'context loss is cancellable so browser restoration can proceed');
check(monitor.includes("addEventListener('webglcontextrestored'"), 'monitor reports context restoration');
check(monitor.includes("removeEventListener('webglcontextlost'"), 'context-loss listener is removed on unmount');
check(monitor.includes("removeEventListener('webglcontextrestored'"), 'context-restored listener is removed on unmount');
check(app.includes('<WebGLContextMonitor onStatusChange={handleWebGLContextStatus} />'), 'monitor is mounted in the live canvas');
check(app.includes('webgl-context-overlay') && app.includes('RECHARGER LE MONDE'), 'lost context exposes a visible recovery action');
check(app.includes('webgl-context-restored'), 'successful restoration is acknowledged in the HUD layer');
check(materials.includes('function neutralMaps()'), 'procedural materials have a neutral DataTexture fallback');
check(materials.includes('catch (error)') && materials.includes('Canvas 2D indisponible'), '2D canvas failure cannot abort the module import');
check(css.includes('.webgl-context-overlay{') && css.includes('.webgl-context-restored{'), 'both context states have explicit overlay styling');

console.log(`Graphics lifecycle safety: ${assertions} assertions passed; WebGL context loss/restoration, listener cleanup, visible recovery, and procedural texture fallback verified statically.`);
