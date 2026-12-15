import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const catalog = JSON.parse(readFileSync(path.join(root, "assets/sculta/catalog.json"), "utf8"));

assert.equal(catalog.schemaVersion, 1, "unsupported Sculta catalog schema");
assert.equal(catalog.generator, "sculta-3d");
assert.equal(catalog.toolVersion, "0.4.6", "Sculta version must stay pinned");
assert.equal(catalog.units, "m", "runtime models must be authored in metres");
assert.match(catalog.sourceCoordinates, /Z-up/);
assert.match(catalog.glbCoordinates, /Y-up/);
assert.equal(catalog.gameplayAuthority, "visual-only");
assert.ok(Array.isArray(catalog.assets) && catalog.assets.length >= 5, "expected the initial five-model kit");

const ids = new Set();
const outputs = new Set();
for (const asset of catalog.assets) {
  assert.match(asset.id, /^[a-z0-9-]+$/);
  assert.ok(!ids.has(asset.id), `duplicate asset id: ${asset.id}`);
  ids.add(asset.id);
  assert.equal(asset.gameplayAuthority, "visual-only", `${asset.id} must not own gameplay state`);
  assert.ok(asset.visualProfileId, `${asset.id} needs a visualProfileId`);
  assert.ok(Array.isArray(asset.suggestedBoundsMeters) && asset.suggestedBoundsMeters.length === 3);
  assert.ok(asset.suggestedBoundsMeters.every(value => Number.isFinite(value) && value > 0));
  assert.ok(asset.source.startsWith("assets/sculta/models/") && asset.source.endsWith(".sculta"));
  assert.ok(asset.output.startsWith("public/models/sculta/") && asset.output.endsWith(".glb"));
  assert.ok(!outputs.has(asset.output), `duplicate model output: ${asset.output}`);
  outputs.add(asset.output);
  const sourcePath = path.resolve(root, asset.source);
  assert.ok(sourcePath.startsWith(path.join(root, "assets", "sculta", "models") + path.sep), "source path escaped model directory");
  assert.ok(statSync(sourcePath).isFile(), `missing source: ${asset.source}`);
  const source = readFileSync(sourcePath, "utf8");
  assert.match(source, /units\("m"\)/, `${asset.id} must declare metres`);
  assert.match(source, /\bmat\(/, `${asset.id} must define PBR materials`);
  assert.ok(source.split("\n").filter(line => line.trim() && !line.trim().startsWith("#")).length >= 5);
}

const sourceFiles = readdirSync(path.join(root, "assets/sculta/models")).filter(name => name.endsWith(".sculta"));
assert.equal(sourceFiles.length, catalog.assets.length, "each source file must have exactly one catalog entry");
assert.equal(ids.size, 5, "update review/tests when the starter kit size changes");

const integration = readFileSync(path.join(root, "docs/ai/SCULTA_INTEGRATION.md"), "utf8");
assert.match(integration, /sculta-3d@0\.4\.6/);
assert.match(integration, /Proxima/);
assert.match(integration, /GPL-3\.0-or-later/);

console.log(`Sculta sources PASS: ${ids.size} catalogued models, metre scale, Z-up source, Y-up GLB, visual-only contract.`);
