import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const pkg = JSON.parse(read('package.json'));
const netlify = read('netlify.toml');
const wrapper = read('scripts/netlify-build.mjs');
const vite = read('vite.config.ts');
const ignore = read('.gitignore');
let assertions = 0;
const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };

const nodeVersion = read('.nvmrc').trim();
const netlifyNodeVersion = netlify.match(/NODE_VERSION\s*=\s*"([^"]+)"/)?.[1];
const netlifyNpmVersion = netlify.match(/NPM_VERSION\s*=\s*"([^"]+)"/)?.[1];

check(/^0\.12\.3-preview\.\d+$/.test(pkg.version), 'package.json declares a valid 0.12.3 preview release');
check(nodeVersion === netlifyNodeVersion, '.nvmrc and Netlify use the same exact Node.js version');
const requiredNode = pkg.engines?.node?.match(/>=([0-9.]+)/)?.[1]?.split('.').map(Number) ?? [];
const pinnedNode = nodeVersion.split('.').map(Number);
const acceptsPinnedNode = requiredNode.length === 3 && pinnedNode.length === 3
  && (pinnedNode[0] > requiredNode[0] || (pinnedNode[0] === requiredNode[0]
    && (pinnedNode[1] > requiredNode[1] || (pinnedNode[1] === requiredNode[1] && pinnedNode[2] >= requiredNode[2]))));
check(acceptsPinnedNode, 'package.json engines accepts the pinned Node.js version');
check(netlifyNpmVersion === '10.9.2' && pkg.packageManager === 'npm@10.9.2', 'Netlify and packageManager pin the npm toolchain');
check(/NPM_FLAGS\s*=\s*"[^"]*--include=dev/.test(netlify), 'Netlify always installs devDependencies required by the TypeScript/Vite build');
check(Boolean(pkg.devDependencies?.['@vitejs/plugin-react']), 'the Vite configuration React plugin is declared as a build dependency');
check(Boolean(pkg.devDependencies?.['@types/node']), 'Node.js types used by the Vite config are declared as a build dependency');
check(wrapper.includes('node_modules/@vitejs/plugin-react/package.json') && wrapper.includes('node_modules/@types/node/package.json'), 'the Netlify preflight checks all config-time build dependencies');
check(netlify.includes('command = "npm run build:netlify"') && netlify.includes('publish = "dist"'), 'Netlify builds with the checked wrapper and publishes Vite dist');
check(netlify.includes('for = "/assets/*"') && netlify.includes('immutable'), 'content-hashed Vite assets receive immutable edge caching');
check(netlify.includes('for = "/index.html"') && netlify.includes('must-revalidate'), 'the HTML entry revalidates on deploy');
check(netlify.includes('from = "/*"') && netlify.includes('to = "/index.html"') && netlify.includes('status = 200'), 'SPA history routes fall back to index.html');
check(pkg.scripts['build:netlify']?.includes('check:netlify-pipeline'), 'the Netlify build checks its own deployment contract before building');
check(wrapper.includes("JSON.parse(readFileSync(resolve('package.json'), 'utf8'))") && wrapper.includes('version: packageJson.version'), 'the Netlify report reads the application version instead of hardcoding one');
check(!wrapper.includes('0.12.3-preview.12'), 'the obsolete preview.12 version is absent from the Netlify build reporter');
check(wrapper.includes("existsSync(resolve('dist/index.html'))"), 'the wrapper fails when the publish entry point is missing');
check(wrapper.includes('lockfileExists') && wrapper.includes('package-lock.json absent'), 'the wrapper reports the lockfile state honestly');
check(vite.includes("normalized.includes('/node_modules/playcanvas/')") && vite.includes("return 'vendor-playcanvas'"), 'PlayCanvas remains in its own opt-in vendor chunk');
check(vite.includes("normalized.includes('/node_modules/three/')") && vite.includes("return 'vendor-three'"), 'the production Three renderer remains in its own vendor chunk');
check(vite.includes('sourcemap: command === \'serve\' || mode !== \'production\''), 'production builds do not publish source maps');
check(ignore.split(/\r?\n/).includes('reports/'), 'generated Netlify and audit reports are ignored as a directory');

console.log(`Netlify pipeline contract: ${assertions} assertions passed.`);
