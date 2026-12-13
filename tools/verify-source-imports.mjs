import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, readFileSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let ts;
try { ts = require('typescript'); }
catch { ts = require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); }

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const roots = ['src', 'scripts', 'tools'];
const configFiles = ['vite.config.ts', 'vitest.config.ts', 'vitest.config.js'];
const sourceExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
const candidates = ['', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.css', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.glb', '.mp3', '.ogg', '.woff', '.woff2'];
const missing = [];
let inspectedFiles = 0;
let relativeReferences = 0;

function visit(directory) {
  for (const entry of readdirSync(directory)) {
    const fullPath = resolve(directory, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      if (!['node_modules', '.git', 'dist', 'reports'].includes(entry)) visit(fullPath);
      continue;
    }
    if (sourceExtensions.has(extname(entry))) inspect(fullPath);
  }
}

function existsAsModule(basePath) {
  if (candidates.some((extension) => existsSync(`${basePath}${extension}`))) return true;
  return candidates.some((extension) => existsSync(resolve(basePath, `index${extension}`)));
}

function inspect(filePath) {
  inspectedFiles += 1;
  const source = readFileSync(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true,
    filePath.endsWith('.tsx') || filePath.endsWith('.jsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const specifiers = new Set();
  function collect(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node))
        && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      specifiers.add(node.moduleSpecifier.text);
    } else if (ts.isCallExpression(node) && node.arguments.length > 0 && ts.isStringLiteral(node.arguments[0])) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword
          || (ts.isIdentifier(node.expression) && node.expression.text === 'require')) {
        specifiers.add(node.arguments[0].text);
      }
    }
    ts.forEachChild(node, collect);
  }
  collect(sourceFile);
  for (const specifier of specifiers) {
    if (!specifier.startsWith('.')) continue;
    relativeReferences += 1;
    const resolvedPath = resolve(dirname(filePath), specifier);
    if (!existsAsModule(resolvedPath)) missing.push({ file: filePath.slice(root.length + 1), specifier });
  }
}

for (const directory of roots) visit(resolve(root, directory));
for (const file of configFiles) {
  const fullPath = resolve(root, file);
  if (existsSync(fullPath)) inspect(fullPath);
}

assert.equal(missing.length, 0, `Unresolved relative imports:\n${missing.map(({ file, specifier }) => `- ${file}: ${specifier}`).join('\n')}`);
console.log(`Source import resolution: ${inspectedFiles} source/config files, ${relativeReferences} relative imports, none unresolved (case-sensitive filesystem).`);
