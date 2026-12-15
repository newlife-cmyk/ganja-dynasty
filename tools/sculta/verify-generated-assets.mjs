import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const catalog = JSON.parse(readFileSync(path.join(root, "assets/sculta/catalog.json"), "utf8"));
const manifestPath = path.join(root, "public/models/sculta/manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function parseGlb(bytes, id) {
  assert.ok(bytes.byteLength >= 20, `${id}: GLB is too small`);
  assert.equal(bytes.toString("ascii", 0, 4), "glTF", `${id}: invalid GLB magic`);
  assert.equal(bytes.readUInt32LE(4), 2, `${id}: expected glTF binary version 2`);
  assert.equal(bytes.readUInt32LE(8), bytes.byteLength, `${id}: GLB header length mismatch`);

  let offset = 12;
  let json = null;
  let binaryChunks = 0;
  while (offset + 8 <= bytes.byteLength) {
    const length = bytes.readUInt32LE(offset);
    const type = bytes.readUInt32LE(offset + 4);
    offset += 8;
    assert.ok(length > 0 && offset + length <= bytes.byteLength, `${id}: invalid GLB chunk bounds`);
    if (type === 0x4e4f534a) {
      assert.equal(json, null, `${id}: duplicate JSON chunk`);
      json = JSON.parse(bytes.toString("utf8", offset, offset + length).replace(/[\u0000 ]+$/g, ""));
    } else if (type === 0x004e4942) {
      binaryChunks += 1;
    }
    offset += length;
  }
  assert.equal(offset, bytes.byteLength, `${id}: malformed GLB chunk alignment`);
  assert.ok(json && json.asset?.version === "2.0", `${id}: missing glTF 2.0 JSON chunk`);
  assert.ok(binaryChunks >= 1, `${id}: embedded binary payload required`);
  assert.ok(Array.isArray(json.nodes) && json.nodes.length > 0, `${id}: no scene nodes`);
  assert.ok(Array.isArray(json.meshes) && json.meshes.length > 0, `${id}: no mesh data`);
  assert.ok(Array.isArray(json.materials) && json.materials.length > 0, `${id}: PBR materials required`);
  assert.ok(Array.isArray(json.accessors) && json.accessors.length > 0, `${id}: mesh accessors required`);
  assert.ok(Array.isArray(json.bufferViews) && json.bufferViews.length > 0, `${id}: bufferViews required`);
  assert.ok(Array.isArray(json.buffers) && json.buffers.length > 0, `${id}: embedded glTF buffer required`);
  assert.ok(!json.buffers.some(buffer => typeof buffer.uri === "string"), `${id}: external buffer URI is not allowed`);

  let primitives = 0;
  let triangleCount = 0;
  for (const mesh of json.meshes) {
    assert.ok(Array.isArray(mesh.primitives) && mesh.primitives.length > 0, `${id}: empty mesh node`);
    for (const primitive of mesh.primitives) {
      primitives += 1;
      assert.ok(primitive.attributes?.POSITION !== undefined, `${id}: POSITION accessor missing`);
      assert.ok(Number.isInteger(primitive.attributes.POSITION), `${id}: invalid POSITION accessor`);
      const position = json.accessors[primitive.attributes.POSITION];
      assert.equal(position.type, "VEC3", `${id}: POSITION must be VEC3`);
      assert.ok(position.count >= 3, `${id}: too few position vertices`);
      assert.ok(Array.isArray(position.min) && Array.isArray(position.max), `${id}: position bounds are missing`);
      assert.ok([...position.min, ...position.max].every(Number.isFinite), `${id}: non-finite position bounds`);
      assert.ok(position.max.some((value, axis) => value > position.min[axis]), `${id}: degenerate bounds`);
      if (primitive.indices !== undefined) {
        const indices = json.accessors[primitive.indices];
        assert.equal(indices.type, "SCALAR", `${id}: indices must be scalar`);
        assert.equal(indices.count % 3, 0, `${id}: triangle indices are not divisible by three`);
        triangleCount += indices.count / 3;
      }
    }
  }
  assert.ok(primitives >= 1 && triangleCount > 0, `${id}: no triangle primitives`);
  for (const node of json.nodes) {
    if (node.mesh !== undefined) assert.ok(node.mesh < json.meshes.length, `${id}: node mesh index out of range`);
  }
  return { nodes: json.nodes.length, meshes: json.meshes.length, materials: json.materials.length, primitives, triangles: triangleCount };
}

assert.equal(manifest.schemaVersion, 1);
assert.equal(manifest.generator, "sculta-3d");
assert.equal(manifest.scultaVersion, "0.4.6");
assert.equal(manifest.units, "m");
assert.equal(manifest.sourceCoordinates, "right-handed Z-up");
assert.equal(manifest.outputCoordinates, "glTF Y-up");
assert.equal(manifest.strictMode, true);
assert.equal(manifest.gameplayAuthority, "visual-only");
assert.equal(manifest.assets.length, catalog.assets.length);

for (const catalogAsset of catalog.assets) {
  const asset = manifest.assets.find(entry => entry.id === catalogAsset.id);
  assert.ok(asset, `missing generated manifest record: ${catalogAsset.id}`);
  assert.equal(asset.output, catalogAsset.output);
  assert.equal(asset.source, catalogAsset.source);
  assert.equal(asset.visualProfileId, catalogAsset.visualProfileId);
  assert.equal(asset.strict, true);
  assert.equal(asset.watertight, true);
  assert.equal(asset.nonManifoldEdges, 0);
  assert.equal(asset.gameplayAuthority, "visual-only");

  const source = readFileSync(path.join(root, asset.source));
  const glbPath = path.join(root, asset.output);
  const glb = readFileSync(glbPath);
  assert.equal(sha256(source), asset.sourceSha256, `${asset.id}: source SHA-256 mismatch`);
  assert.equal(sha256(glb), asset.glbSha256, `${asset.id}: GLB SHA-256 mismatch`);
  assert.equal(statSync(glbPath).size, asset.glbBytes, `${asset.id}: size mismatch`);
  const metrics = parseGlb(glb, asset.id);
  console.log(`${asset.id}: PASS ${metrics.meshes} meshes / ${metrics.materials} materials / ${metrics.triangles} triangles.`);
}

console.log(`Sculta GLB validation PASS: ${manifest.assets.length} generated assets, embedded buffers, PBR materials and stable hashes.`);
