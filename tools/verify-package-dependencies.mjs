import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, relative, extname } from 'node:path';
import { builtinModules } from 'node:module';

const root = resolve(new URL('..', import.meta.url).pathname);
const packageJson = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const dependencies = new Set([
  ...Object.keys(packageJson.dependencies ?? {}),
  ...Object.keys(packageJson.devDependencies ?? {}),
  ...Object.keys(packageJson.optionalDependencies ?? {}),
]);
const builtins = new Set(builtinModules.flatMap((name) => [name, `node:${name}`]));
const roots = ['src', 'scripts', 'tools'];
const rootConfigFiles = ['vite.config.ts', 'vitest.config.ts', 'vitest.config.js'];
const sourceExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
const missing = new Map();
let inspectedFiles = 0;
let importCount = 0;

function visit(path) {
  for (const name of readdirSync(path)) {
    const full = resolve(path, name);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      if (name !== 'node_modules' && name !== '.git' && name !== 'dist' && name !== 'reports') visit(full);
      continue;
    }
    if (!sourceExtensions.has(extname(name))) continue;
    inspect(full);
  }
}

function packageName(specifier) {
  if (specifier.startsWith('@')) return specifier.split('/').slice(0, 2).join('/');
  return specifier.split('/')[0];
}

function inspect(file) {
  inspectedFiles += 1;
  const source = readFileSync(file, 'utf8');
  const matchers = [
    /^\s*import(?:\s+type)?\s+(?:[^'\";]*?\s+from\s*)?['\"]([^'\"]+)['\"]/gm,
    /^\s*export\s+[^'\";]*?\s+from\s*['\"]([^'\"]+)['\"]/gm,
    /\bimport\s*\(\s*['\"]([^'\"]+)['\"]\s*\)/g,
    /\brequire\s*\(\s*['\"]([^'\"]+)['\"]\s*\)/g,
  ];
  const uniqueSpecifiers = new Set();
  for (const matcher of matchers) for (const match of source.matchAll(matcher)) uniqueSpecifiers.add(match[1]);
  for (const specifier of uniqueSpecifiers) {
    if (specifier.startsWith('.') || specifier.startsWith('/') || specifier.startsWith('#')
        || specifier.startsWith('http:') || specifier.startsWith('https:') || builtins.has(specifier)) continue;
    const name = packageName(specifier);
    if (!name || builtins.has(name) || name.startsWith('node:')) continue;
    importCount += 1;
    if (!dependencies.has(name)) {
      const locations = missing.get(name) ?? [];
      locations.push(relative(root, file));
      missing.set(name, locations);
    }
  }
}

for (const directory of roots) visit(resolve(root, directory));
for (const file of rootConfigFiles) {
  try { inspect(resolve(root, file)); } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

assert.equal(missing.size, 0, `Undeclared imported packages:\n${[...missing].map(([name, files]) => `- ${name}: ${[...new Set(files)].join(', ')}`).join('\n')}`);
assert.equal(packageJson.dependencies?.['@vitejs/plugin-react'], undefined,
  '@vitejs/plugin-react must be a build-only devDependency, not duplicated in production dependencies');
assert.match(packageJson.devDependencies?.['@vitejs/plugin-react'] ?? '', /^\^5\./,
  'Vite 7 must use the compatible @vitejs/plugin-react 5 line');
assert.match(packageJson.devDependencies?.vite ?? '', /^\^7\./,
  'the checked React plugin major must match the Vite 7 build line');
console.log(`Package dependency audit: ${inspectedFiles} files, ${importCount} external imports, no undeclared packages; Vite 7 / React plugin 5 aligned.`);
