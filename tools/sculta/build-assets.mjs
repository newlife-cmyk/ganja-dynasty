import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const catalog = JSON.parse(readFileSync(path.join(root, "assets/sculta/catalog.json"), "utf8"));
const toolVersion = "0.4.6";
const glbRoot = path.join(root, "public/models/sculta");
const previewRoot = path.join(root, "artifacts/sculta/previews");
const blueprintRoot = path.join(root, "artifacts/sculta/blueprints");

for (const directory of [glbRoot, previewRoot, blueprintRoot]) mkdirSync(directory, { recursive: true });

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function runSculta(asset, sourcePath, outputPath, previewPath, blueprintPath) {
  const args = [
    "exec", "--yes", `--package=sculta-3d@${toolVersion}`, "--",
    "sculta", "eval", "--strict", "--scene",
    "--out", outputPath,
    "--render", previewPath,
    "--draw", blueprintPath,
    sourcePath,
  ];
  const command = process.platform === "win32" ? "npm.cmd" : "npm";
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      NO_COLOR: "1",
      npm_config_audit: "false",
      npm_config_fund: "false",
    },
    maxBuffer: 16 * 1024 * 1024,
  });
  const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
  if (result.error) throw result.error;
  assert.equal(result.status, 0, `Sculta failed for ${asset.id}:\n${output}`);
  assert.match(output, /WT=ok/, `Sculta strict report did not confirm watertightness for ${asset.id}:\n${output}`);
  assert.match(output, /NM=0/, `Sculta strict report did not confirm zero non-manifold edges for ${asset.id}:\n${output}`);
}

const generated = [];
for (const asset of catalog.assets) {
  const sourcePath = path.join(root, asset.source);
  const outputPath = path.join(root, asset.output);
  const previewPath = path.join(root, asset.preview);
  const blueprintPath = path.join(root, asset.blueprint);
  runSculta(asset, sourcePath, outputPath, previewPath, blueprintPath);

  for (const candidate of [outputPath, previewPath, blueprintPath]) {
    assert.ok(existsSync(candidate), `missing Sculta output: ${path.relative(root, candidate)}`);
    assert.ok(readFileSync(candidate).byteLength > 256, `empty Sculta output: ${path.relative(root, candidate)}`);
  }

  const sourceBytes = readFileSync(sourcePath);
  const glbBytes = readFileSync(outputPath);
  generated.push({
    id: asset.id,
    title: asset.title,
    category: asset.category,
    source: asset.source,
    output: asset.output,
    preview: asset.preview,
    blueprint: asset.blueprint,
    visualProfileId: asset.visualProfileId,
    units: "m",
    sourceCoordinates: "Z-up",
    outputCoordinates: "Y-up",
    pivot: asset.pivot,
    sourceFrontAxis: asset.sourceFrontAxis,
    gameFrontAxis: asset.gameFrontAxis,
    suggestedBoundsMeters: asset.suggestedBoundsMeters,
    suggestedCollider: asset.suggestedCollider,
    gameplayAuthority: "visual-only",
    strict: true,
    watertight: true,
    nonManifoldEdges: 0,
    sourceSha256: sha256(sourceBytes),
    glbSha256: sha256(glbBytes),
    glbBytes: glbBytes.byteLength,
  });
  console.log(`Generated ${asset.id}: ${glbBytes.byteLength} bytes, WT=ok NM=0.`);
}

const manifest = {
  schemaVersion: 1,
  generator: "sculta-3d",
  scultaVersion: toolVersion,
  units: "m",
  sourceCoordinates: "right-handed Z-up",
  outputCoordinates: "glTF Y-up",
  glbConversion: "Sculta automatic Z-up to Y-up conversion",
  strictMode: true,
  gameplayAuthority: "visual-only",
  assets: generated,
};
writeFileSync(path.join(glbRoot, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Sculta asset build PASS: ${generated.length} GLB models.`);
