import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let ts;
try { ts = require('typescript'); }
catch { ts = require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js'); }
require.extensions['.ts'] = (module, filename) => {
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(output.outputText, filename);
};
const { createWorldForestLayout, isForestTreePlacementSafe } = require(path.join(root, 'src/world/forestLayout.ts'));
const trees = createWorldForestLayout();
assert.ok(trees.length > 100, `forest should be dense enough, got ${trees.length}`);
assert.deepEqual(trees, createWorldForestLayout(), 'layout must be deterministic');
assert.ok(trees.every(isForestTreePlacementSafe), 'every tree must stay within safe terrain and road clearance');
for (let i = 0; i < trees.length; i += 1) for (let j = i + 1; j < trees.length; j += 1) {
  assert.ok(Math.hypot(trees[i].x - trees[j].x, trees[i].z - trees[j].z) >= 5.2, `trees ${i}/${j} overlap`);
}
console.log(`World forest check: ${trees.length} deterministic trees, all clear of commercial roads and settlement approaches.`);
