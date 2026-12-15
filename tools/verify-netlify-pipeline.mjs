import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateNpmLockfile } from '../scripts/netlify-lockfile.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const pkg = JSON.parse(read('package.json'));
const netlify = read('netlify.toml');
const wrapper = read('scripts/netlify-build.mjs');
const vite = read('vite.config.ts');
const ignore = read('.gitignore');
const npmrc = read('.npmrc');
const smoke = read('scripts/smoke-vite-preview.mjs');
const harness = read('tools/test-netlify-build-wrapper.mjs');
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
check(/NPM_FLAGS\s*=\s*"[^"]*--package-lock=true/.test(netlify) && /NPM_CONFIG_PACKAGE_LOCK\s*=\s*"true"/.test(netlify), 'Netlify explicitly enables package-lock generation during its install phase');
check(/NPM_CONFIG_INCLUDE\s*=\s*"dev"/.test(netlify) && npmrc.includes('include=dev'), 'npm include=dev is explicit in Netlify and .npmrc');
check(npmrc.includes('package-lock=true') && npmrc.includes('engine-strict=true') && npmrc.includes('save-exact=true'), '.npmrc requires an official lockfile, exact saves and supported Node engines');
check(netlify.includes('base = "."'), 'Netlify explicitly builds from the repository root');
check(Boolean(pkg.devDependencies?.['@vitejs/plugin-react']), 'the Vite configuration React plugin is declared as a build dependency');
check(Boolean(pkg.devDependencies?.['@types/node']), 'Node.js types used by the Vite config are declared as a build dependency');
check(wrapper.includes('node_modules/typescript/bin/tsc') && wrapper.includes('node_modules/vite/bin/vite.js') && wrapper.includes('packageJson.dependencies'), 'the Netlify preflight checks every declared dependency and both build executables');
check(netlify.includes('command = "npm run build:netlify"') && netlify.includes('publish = "dist"'), 'Netlify builds with the checked wrapper and publishes Vite dist');
check(netlify.includes('for = "/assets/*"') && netlify.includes('immutable'), 'content-hashed Vite assets receive immutable edge caching');
check(netlify.includes('for = "/index.html"') && netlify.includes('must-revalidate'), 'the HTML entry revalidates on deploy');
check(netlify.includes('from = "/*"') && netlify.includes('to = "/index.html"') && netlify.includes('status = 200'), 'SPA history routes fall back to index.html');
check(pkg.scripts['build:netlify']?.includes('check:netlify-pipeline'), 'the Netlify build checks its own deployment contract before building');
check(wrapper.includes("JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))") && wrapper.includes('version: packageJson.version'), 'the Netlify report reads the application version from its explicit root');
check(!wrapper.includes('0.12.3-preview.12'), 'the obsolete preview.12 version is absent from the Netlify build reporter');
check(wrapper.includes("existsSync(resolve(root, 'dist/index.html'))"), 'the wrapper fails when the publish entry point is missing');
check(wrapper.includes('validateNpmLockfile') && wrapper.includes('currentLockfile()'), 'the wrapper validates the npm lockfile against the manifest');
check(wrapper.includes('package-lock.json absent') && wrapper.includes("'--package-lock=true'") && wrapper.includes("? 'ci' : 'install'"), 'the Netlify wrapper generates an official lockfile if it is missing');
check(wrapper.includes('lockInvalid') && wrapper.includes('initialLockValidation') && harness.includes('stale lockfile'), 'an invalid or stale lockfile is repaired with npm install before compilation');
check(wrapper.includes('180_000') && wrapper.includes('fetch-timeout=120000'), 'dependency repair has a bounded timeout and bounded registry retries');
check(wrapper.includes("NETLIFY === 'true'") && wrapper.includes("NETLIFY === '1'"), 'repair mode only runs inside an actual Netlify environment');
check(wrapper.includes("NPM_CONFIG_INCLUDE: 'dev'"), 'repair install explicitly retains development dependencies');
check(wrapper.includes('npmVersion !== expectedNpmVersion'), 'the wrapper enforces packageManager npm version');
check(smoke.includes('await preview(') && smoke.includes('bundleAssets') && smoke.includes('deepRoute'), 'the real Vite preview smoke test checks bundles and a nested SPA route');
check(harness.includes('npm install bootstrap') && harness.includes('npm ci reproducibility') && harness.includes('lockfile.valid') && harness.includes('smokeTest.passed'), 'a deterministic wrapper integration harness verifies fallback install, lockfile and preview smoke');
check(pkg.devDependencies?.vite === '7.3.8' && pkg.devDependencies?.vitest === '5.1.2' && pkg.devDependencies?.['@vitejs/plugin-react'] === '5.2.0', 'Vite, patched Vitest 5 and the React plugin are exact compatible build versions');
check(Object.values(pkg.dependencies ?? {}).every((version) => !String(version).startsWith('^') && !String(version).startsWith('~')) && Object.values(pkg.devDependencies ?? {}).every((version) => !String(version).startsWith('^') && !String(version).startsWith('~')), 'all direct dependencies are pinned to exact versions');
check(vite.includes("normalized.includes('/node_modules/playcanvas/')") && vite.includes("return 'vendor-playcanvas'"), 'PlayCanvas remains in its own opt-in vendor chunk');
check(vite.includes("normalized.includes('/node_modules/three/')") && vite.includes("return 'vendor-three'"), 'legacy Three rollback remains isolated in its own lazy vendor chunk');
check(vite.includes('sourcemap: command === \'serve\' || mode !== \'production\''), 'production builds do not publish source maps');
check(ignore.split(/\r?\n/).includes('reports/'), 'generated Netlify and audit reports are ignored as a directory');

const directRuntime = pkg.dependencies ?? {};
const directDev = pkg.devDependencies ?? {};
const rootPackage = {
  name: pkg.name,
  version: pkg.version,
  dependencies: directRuntime,
  devDependencies: directDev,
  optionalDependencies: {},
};
const lockPackages = { '': rootPackage };
for (const [name, version] of Object.entries({ ...directRuntime, ...directDev })) {
  lockPackages[`node_modules/${name}`] = { version };
}
const validFixture = { name: pkg.name, version: pkg.version, lockfileVersion: 3, packages: lockPackages };
check(validateNpmLockfile(validFixture, pkg).valid, 'a realistic npm v3 lockfile validates separate runtime and development dependencies');
const wrongDevFixture = structuredClone(validFixture);
wrongDevFixture.packages[''].devDependencies['@vitejs/plugin-react'] = '0.0.1';
check(!validateNpmLockfile(wrongDevFixture, pkg).valid, 'a lockfile with a mismatched development dependency is rejected');
const missingPackageFixture = structuredClone(validFixture);
delete missingPackageFixture.packages[`node_modules/vite`];
check(!validateNpmLockfile(missingPackageFixture, pkg).valid, 'a lockfile missing a direct package entry is rejected');
const staleVersionFixture = structuredClone(validFixture);
staleVersionFixture.version = '0.12.3-preview.46';
check(!validateNpmLockfile(staleVersionFixture, pkg).valid, 'a lockfile from an older preview is rejected');
console.log(`Netlify pipeline contract: ${assertions} assertions passed.`);
