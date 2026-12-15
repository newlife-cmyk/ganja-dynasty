#!/usr/bin/env python3
"""Validate the complete PlayCanvas runtime asset set using only Python stdlib.

The catalogue is the single inventory. Runtime URLs are cross-checked against the
actual PlayCanvas loader source, and files are pinned by their Git blob SHA-1.
This does not replace a browser render or a visual licence review.
"""
from __future__ import annotations

import hashlib
import json
import math
import re
import struct
import sys
import zlib
from pathlib import Path, PurePosixPath
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "docs" / "art" / "asset-catalog.json"
RUNTIME_SOURCE = ROOT / "src" / "engine" / "playcanvas" / "PlayCanvasWorldRuntime.ts"
SCULTA_ASSET_MANIFEST = ROOT / "src" / "systems" / "assets" / "scultaModelManifest.ts"
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
GLB_MAGIC = 0x46546C67
GLB_JSON = 0x4E4F534A
GLB_BIN = 0x004E4942


class AssetValidationError(RuntimeError):
    """A tracked asset or its manifest entry failed validation."""


def _fail(message: str) -> None:
    raise AssetValidationError(message)


def _safe_repo_path(value: str) -> Path:
    posix = PurePosixPath(value)
    if not value or posix.is_absolute() or any(part in ("", ".", "..") for part in posix.parts):
        _fail(f"Unsafe repository path: {value!r}")
    target = (ROOT / Path(*posix.parts)).resolve()
    if target != ROOT and ROOT not in target.parents:
        _fail(f"Repository path escapes the checkout: {value!r}")
    return target


def parse_png(data: bytes, label: str = "<bytes>") -> dict[str, Any]:
    if not data.startswith(PNG_SIGNATURE):
        _fail(f"{label}: invalid PNG signature")
    offset = len(PNG_SIGNATURE)
    width = height = bit_depth = color_type = interlace = None
    idat = bytearray()
    saw_ihdr = saw_iend = False
    channels_by_type = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}
    valid_depths = {
        0: {1, 2, 4, 8, 16},
        2: {8, 16},
        3: {1, 2, 4, 8},
        4: {8, 16},
        6: {8, 16},
    }

    while offset + 12 <= len(data):
        length = struct.unpack_from(">I", data, offset)[0]
        chunk_type = data[offset + 4:offset + 8]
        start = offset + 8
        end = start + length
        crc_end = end + 4
        if crc_end > len(data):
            _fail(f"{label}: truncated PNG chunk {chunk_type!r}")
        payload = data[start:end]
        expected_crc = struct.unpack_from(">I", data, end)[0]
        actual_crc = zlib.crc32(chunk_type + payload) & 0xFFFFFFFF
        if actual_crc != expected_crc:
            _fail(f"{label}: CRC mismatch in {chunk_type.decode('ascii', 'replace')}")
        if not saw_ihdr:
            if chunk_type != b"IHDR" or length != 13:
                _fail(f"{label}: IHDR must be the first 13-byte chunk")
            width, height, bit_depth, color_type, compression, filtering, interlace = struct.unpack(">IIBBBBB", payload)
            if width < 1 or height < 1:
                _fail(f"{label}: invalid PNG dimensions")
            if color_type not in channels_by_type or bit_depth not in valid_depths[color_type]:
                _fail(f"{label}: unsupported PNG colour type/bit depth")
            if compression != 0 or filtering != 0 or interlace not in (0, 1):
                _fail(f"{label}: unsupported PNG compression/filter/interlace method")
            saw_ihdr = True
        elif chunk_type == b"IDAT":
            if saw_iend:
                _fail(f"{label}: IDAT occurs after IEND")
            idat.extend(payload)
        elif chunk_type == b"IEND":
            if length != 0:
                _fail(f"{label}: IEND must be empty")
            saw_iend = True
            offset = crc_end
            break
        offset = crc_end

    if not saw_ihdr or not saw_iend or not idat:
        _fail(f"{label}: missing IHDR, IDAT or IEND")
    try:
        decoded = zlib.decompress(bytes(idat))
    except zlib.error as error:
        _fail(f"{label}: IDAT decompression failed: {error}")
    if interlace == 0:
        row_bytes = (width * channels_by_type[color_type] * bit_depth + 7) // 8
        expected = (row_bytes + 1) * height
        if len(decoded) != expected:
            _fail(f"{label}: decoded scanline size {len(decoded)} != expected {expected}")
    return {
        "width": width,
        "height": height,
        "bitDepth": bit_depth,
        "colorType": color_type,
        "interlaced": bool(interlace),
        "decodedBytes": len(decoded),
    }


def parse_webp(data: bytes, label: str = "<bytes>") -> dict[str, Any]:
    if len(data) < 20 or data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        _fail(f"{label}: invalid WebP RIFF header")
    declared = struct.unpack_from("<I", data, 4)[0] + 8
    if declared != len(data):
        _fail(f"{label}: RIFF length {declared} != file length {len(data)}")
    chunk_type = data[12:16]
    if chunk_type not in (b"VP8 ", b"VP8L", b"VP8X"):
        _fail(f"{label}: missing recognised WebP image chunk")
    return {"riffBytes": len(data), "firstChunk": chunk_type.decode("ascii").strip()}


def _glb_chunks(data: bytes, label: str) -> tuple[dict[str, Any], bytes]:
    if len(data) < 20:
        _fail(f"{label}: GLB file is too short")
    magic, version, declared_length = struct.unpack_from("<III", data, 0)
    if magic != GLB_MAGIC or version != 2 or declared_length != len(data):
        _fail(f"{label}: invalid GLB header/version/declared length")
    offset = 12
    chunks: list[tuple[int, bytes]] = []
    while offset < len(data):
        if offset + 8 > len(data):
            _fail(f"{label}: truncated GLB chunk header")
        chunk_length, chunk_type = struct.unpack_from("<II", data, offset)
        start = offset + 8
        end = start + chunk_length
        if end > len(data):
            _fail(f"{label}: GLB chunk extends beyond file")
        chunks.append((chunk_type, data[start:end]))
        offset = end
    if offset != len(data) or not chunks or chunks[0][0] != GLB_JSON:
        _fail(f"{label}: JSON chunk missing or chunk layout invalid")
    json_payload = chunks[0][1].rstrip(b" \t\r\n\0")
    try:
        document = json.loads(json_payload.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        _fail(f"{label}: invalid GLB JSON chunk: {error}")
    if document.get("asset", {}).get("version") != "2.0":
        _fail(f"{label}: expected glTF asset version 2.0")
    bin_chunks = [payload for chunk_type, payload in chunks[1:] if chunk_type == GLB_BIN]
    if len(bin_chunks) > 1:
        _fail(f"{label}: multiple BIN chunks are not supported by the validator")
    binary = bin_chunks[0] if bin_chunks else b""
    buffers = document.get("buffers", [])
    if buffers:
        if len(buffers) != 1 or "uri" in buffers[0]:
            _fail(f"{label}: GLB must use one embedded buffer")
        if int(buffers[0].get("byteLength", -1)) > len(binary):
            _fail(f"{label}: buffer byteLength exceeds BIN chunk")
    return document, binary


def parse_glb(data: bytes, label: str = "<bytes>") -> dict[str, Any]:
    document, binary = _glb_chunks(data, label)
    views = document.get("bufferViews", [])
    accessors = document.get("accessors", [])
    component_sizes = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
    type_components = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT2": 4, "MAT3": 9, "MAT4": 16}

    for index, view in enumerate(views):
        if view.get("buffer", 0) != 0:
            _fail(f"{label}: bufferView {index} references an unsupported buffer")
        start = int(view.get("byteOffset", 0))
        length = int(view.get("byteLength", -1))
        if start < 0 or length < 0 or start + length > len(binary):
            _fail(f"{label}: bufferView {index} is outside the BIN chunk")

    for index, accessor in enumerate(accessors):
        if "sparse" in accessor:
            _fail(f"{label}: sparse accessor {index} needs a dedicated decode path")
        view_index = accessor.get("bufferView")
        if view_index is None:
            _fail(f"{label}: accessor {index} has no bufferView")
        if not isinstance(view_index, int) or view_index < 0 or view_index >= len(views):
            _fail(f"{label}: accessor {index} references an invalid bufferView")
        component_type = accessor.get("componentType")
        accessor_type = accessor.get("type")
        if component_type not in component_sizes or accessor_type not in type_components:
            _fail(f"{label}: accessor {index} has unsupported component/type")
        count = int(accessor.get("count", 0))
        if count <= 0:
            _fail(f"{label}: accessor {index} has an empty count")
        element_bytes = component_sizes[component_type] * type_components[accessor_type]
        stride = int(views[view_index].get("byteStride", element_bytes))
        offset = int(accessor.get("byteOffset", 0))
        required = 0 if count == 0 else stride * (count - 1) + element_bytes
        if offset < 0 or stride < element_bytes or offset + required > int(views[view_index]["byteLength"]):
            _fail(f"{label}: accessor {index} is outside its bufferView")
        if "min" in accessor and "max" in accessor:
            if len(accessor["min"]) != len(accessor["max"]):
                _fail(f"{label}: accessor {index} min/max dimensionality differs")
            if any(not math.isfinite(float(v)) for v in accessor["min"] + accessor["max"]):
                _fail(f"{label}: accessor {index} has non-finite bounds")

    triangle_count = 0
    material_indices: set[int] = set()
    position_bounds: list[tuple[list[float], list[float]]] = []
    primitive_count = 0
    for mesh_index, mesh in enumerate(document.get("meshes", [])):
        for primitive_index, primitive in enumerate(mesh.get("primitives", [])):
            primitive_count += 1
            attributes = primitive.get("attributes", {})
            position_index = attributes.get("POSITION")
            if not isinstance(position_index, int) or position_index < 0 or position_index >= len(accessors):
                _fail(f"{label}: mesh {mesh_index} primitive {primitive_index} lacks POSITION")
            positions = accessors[position_index]
            if positions.get("type") != "VEC3" or positions.get("componentType") != 5126:
                _fail(f"{label}: mesh {mesh_index} primitive {primitive_index} POSITION must be float VEC3")
            if "min" in positions and "max" in positions:
                position_bounds.append((positions["min"], positions["max"]))
            index_accessor = primitive.get("indices")
            count = int(accessors[index_accessor]["count"]) if isinstance(index_accessor, int) and 0 <= index_accessor < len(accessors) else int(positions["count"])
            if isinstance(index_accessor, int) and not (0 <= index_accessor < len(accessors)):
                _fail(f"{label}: primitive references invalid indices accessor")
            mode = int(primitive.get("mode", 4))
            if mode == 4:
                if count % 3:
                    _fail(f"{label}: triangle primitive index/vertex count is not divisible by three")
                triangle_count += count // 3
            elif mode in (5, 6):
                triangle_count += max(0, count - 2)
            if "material" in primitive:
                material = primitive["material"]
                if not isinstance(material, int) or material < 0 or material >= len(document.get("materials", [])):
                    _fail(f"{label}: primitive references invalid material")
                material_indices.add(material)

    for image_index, image in enumerate(document.get("images", [])):
        if "bufferView" not in image or "uri" in image:
            _fail(f"{label}: image {image_index} is not embedded in the GLB")
        view_index = image["bufferView"]
        if not isinstance(view_index, int) or view_index < 0 or view_index >= len(views):
            _fail(f"{label}: image {image_index} references invalid bufferView")
        view = views[view_index]
        start = int(view.get("byteOffset", 0))
        encoded = binary[start:start + int(view["byteLength"])]
        mime = image.get("mimeType")
        if mime == "image/png":
            parse_png(encoded, f"{label}: embedded image {image_index}")
        elif mime == "image/jpeg":
            if not encoded.startswith(b"\xff\xd8"):
                _fail(f"{label}: embedded JPEG {image_index} has an invalid signature")
        else:
            _fail(f"{label}: image {image_index} has unsupported/absent mimeType {mime!r}")

    for texture_index, texture in enumerate(document.get("textures", [])):
        source = texture.get("source")
        if not isinstance(source, int) or source < 0 or source >= len(document.get("images", [])):
            _fail(f"{label}: texture {texture_index} references invalid image source")

    dimensions = None
    if position_bounds:
        low = [min(float(bounds[0][axis]) for bounds in position_bounds) for axis in range(3)]
        high = [max(float(bounds[1][axis]) for bounds in position_bounds) for axis in range(3)]
        dimensions = [round(high[i] - low[i], 4) for i in range(3)]
    return {
        "meshes": len(document.get("meshes", [])),
        "primitives": primitive_count,
        "triangles": triangle_count,
        "materials": len(document.get("materials", [])),
        "textures": len(document.get("textures", [])),
        "embeddedImages": len(document.get("images", [])),
        "dimensionsMetres": dimensions,
        "extensionsUsed": document.get("extensionsUsed", []),
        "extensionsRequired": document.get("extensionsRequired", []),
    }


def git_blob_sha1(data: bytes) -> str:
    header = f"blob {len(data)}\0".encode("ascii")
    return hashlib.sha1(header + data).hexdigest()


def collect_runtime_asset_urls(runtime_text: str, sculta_manifest_text: str | None = None) -> set[str]:
    """Collect literal runtime URLs and explicitly referenced generated-model URLs."""
    urls = set(re.findall(
        r"""['"]((?:/models|/textures)/[^'"]+\.(?:glb|png))['"]""",
        runtime_text,
    ))
    if "SCULTA_MODEL_ASSETS.courierHandcart.url" in runtime_text:
        manifest_text = sculta_manifest_text
        if manifest_text is None:
            if not SCULTA_ASSET_MANIFEST.is_file():
                _fail(f"Sculta model URL manifest not found: {SCULTA_ASSET_MANIFEST.relative_to(ROOT)}")
            manifest_text = SCULTA_ASSET_MANIFEST.read_text(encoding="utf-8")
        courier_entry = re.search(r"\\bcourierHandcart\\s*:\\s*\\{([^}]*)\\}", manifest_text, re.DOTALL)
        if not courier_entry:
            _fail("PlayCanvas runtime references SCULTA_MODEL_ASSETS.courierHandcart.url but the manifest entry is missing")
        url_match = re.search(r"""\\burl\\s*:\\s*['"]([^'"]+)['"]""", courier_entry.group(1))
        if not url_match:
            _fail("Sculta courierHandcart manifest entry must declare a literal URL")
        urls.add(url_match.group(1))
    return urls


def validate_catalog() -> dict[str, Any]:
    if not CATALOG.is_file():
        _fail(f"Asset catalogue not found: {CATALOG.relative_to(ROOT)}")
    catalogue = json.loads(CATALOG.read_text(encoding="utf-8"))
    if catalogue.get("schemaVersion") != 1 or not isinstance(catalogue.get("assets"), list):
        _fail("Asset catalogue must declare schemaVersion=1 and an assets array")
    runtime_text = RUNTIME_SOURCE.read_text(encoding="utf-8")
    runtime_urls = collect_runtime_asset_urls(runtime_text)
    declared_runtime_urls: set[str] = set()
    seen_ids: set[str] = set()
    seen_paths: set[str] = set()
    output_assets: list[dict[str, Any]] = []
    totals = {"glb": 0, "png": 0, "webp": 0, "runtime": 0}
    for entry in catalogue["assets"]:
        asset_id = entry.get("id")
        relative = entry.get("path")
        if not isinstance(asset_id, str) or not asset_id or asset_id in seen_ids:
            _fail(f"Duplicate or missing asset id: {asset_id!r}")
        if not isinstance(relative, str) or relative in seen_paths:
            _fail(f"Duplicate or missing asset path: {relative!r}")
        seen_ids.add(asset_id)
        seen_paths.add(relative)
        path = _safe_repo_path(relative)
        if not path.is_file():
            _fail(f"{asset_id}: tracked asset file missing: {relative}")
        data = path.read_bytes()
        actual_blob_sha1 = git_blob_sha1(data)
        expected_blob_sha1 = entry.get("gitBlobSha1")
        if expected_blob_sha1 and actual_blob_sha1 != expected_blob_sha1:
            _fail(f"{asset_id}: Git blob SHA-1 differs from catalogue; update only after reviewing the asset change")
        if entry.get("fileBytes") is not None and len(data) != int(entry["fileBytes"]):
            _fail(f"{asset_id}: file size differs from catalogue")
        format_name = entry.get("format")
        measurements: dict[str, Any]
        if format_name == "glb":
            measurements = parse_glb(data, relative)
            totals["glb"] += 1
            expected_triangles = entry.get("expectedTriangles")
            if expected_triangles is not None and measurements["triangles"] != expected_triangles:
                _fail(f"{asset_id}: triangle count {measurements['triangles']} != expected {expected_triangles}")
        elif format_name == "png":
            measurements = parse_png(data, relative)
            totals["png"] += 1
            expected_dimensions = entry.get("expectedDimensions")
            actual_dimensions = [measurements["width"], measurements["height"]]
            if expected_dimensions and actual_dimensions != expected_dimensions:
                _fail(f"{asset_id}: PNG dimensions {actual_dimensions} != expected {expected_dimensions}")
        elif format_name == "webp":
            measurements = parse_webp(data, relative)
            totals["webp"] += 1
        else:
            _fail(f"{asset_id}: unsupported catalogue format {format_name!r}")

        runtime_url = entry.get("runtimeUrl")
        is_runtime = bool(entry.get("runtime"))
        if is_runtime:
            if not isinstance(runtime_url, str) or not runtime_url.startswith("/"):
                _fail(f"{asset_id}: runtime asset must declare a root-relative runtimeUrl")
            if runtime_url not in runtime_urls:
                _fail(f"{asset_id}: runtimeUrl is not referenced by PlayCanvasWorldRuntime.ts: {runtime_url}")
            declared_runtime_urls.add(runtime_url)
            totals["runtime"] += 1
        elif runtime_url:
            _fail(f"{asset_id}: non-runtime asset must not declare a runtimeUrl")
        output_assets.append({
            "id": asset_id,
            "path": relative,
            "format": format_name,
            "fileBytes": len(data),
            "gitBlobSha1": actual_blob_sha1,
            "sha256": hashlib.sha256(data).hexdigest(),
            "runtime": is_runtime,
            "measurements": measurements,
            "licenceStatus": entry.get("licence", {}).get("status", "not recorded"),
            "validation": "PASS",
        })

    missing_catalog_entries = sorted(runtime_urls - declared_runtime_urls)
    if missing_catalog_entries:
        _fail("PlayCanvas runtime references assets absent from the catalogue: " + ", ".join(missing_catalog_entries))
    if not output_assets:
        _fail("Asset catalogue is empty")
    return {
        "schemaVersion": 1,
        "catalogue": CATALOG.relative_to(ROOT).as_posix(),
        "runtimeSource": RUNTIME_SOURCE.relative_to(ROOT).as_posix(),
        "assetCount": len(output_assets),
        "runtimeAssetCount": totals["runtime"],
        "formats": totals,
        "assets": output_assets,
        "browserRenderingVerified": False,
        "note": "Structural validation only. It does not certify visual quality, GPU upload, browser rendering, performance, or unrecorded external licences.",
    }


def main() -> int:
    try:
        report = validate_catalog()
    except (AssetValidationError, OSError, ValueError, KeyError, TypeError) as error:
        print(f"PlayCanvas asset validation FAILED: {error}", file=sys.stderr)
        return 1
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
