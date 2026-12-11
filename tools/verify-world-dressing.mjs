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
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, reportDiagnostics: true });
  const errors = (output.diagnostics ?? []).filter(item => item.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `TypeScript syntax: ${filename}`);
  module._compile(output.outputText, filename);
};
const { createWorldGroundCoverLayout, isGroundCoverPlacementSafe } = require(path.join(root, 'src/world/groundCoverLayout.ts'));
const first = createWorldGroundCoverLayout();
const second = createWorldGroundCoverLayout();
assert.deepEqual(first, second, 'ground-cover layout must be deterministic');
assert.ok(first.grass.length > 1000, 'meadow should have a meaningful grass density');
assert.ok(first.shrubs.length > 100, 'world should have shrubs and woodland undergrowth');
assert.ok(first.stones.length > 100, 'world should have scattered natural stones');
for (const [kind, items] of Object.entries(first)) {
  for (const item of items) assert.ok(isGroundCoverPlacementSafe(item), `${kind} placement must avoid roads, structures and plots: ${JSON.stringify(item)}`);
}
console.log(`World dressing check: ${first.grass.length} grass tufts, ${first.shrubs.length} shrubs, ${first.stones.length} stones; deterministic and all placements safe.`);
