#!/usr/bin/env python3
"""Focused stdlib tests for tools/validate_playcanvas_asset_validator.py."""
from __future__ import annotations

import json
import struct
import unittest
import zlib

from validate_playcanvas_assets import AssetValidationError, collect_runtime_asset_urls, parse_glb, parse_png, parse_webp, _safe_repo_path


def png_chunk(kind: bytes, payload: bytes) -> bytes:
    return struct.pack(">I", len(payload)) + kind + payload + struct.pack(">I", zlib.crc32(kind + payload) & 0xFFFFFFFF)


def one_pixel_png() -> bytes:
    ihdr = struct.pack(">IIBBBBB", 1, 1, 8, 6, 0, 0, 0)
    scanline = b"\x00\x22\x44\x66\xff"
    return (
        b"\x89PNG\r\n\x1a\n"
        + png_chunk(b"IHDR", ihdr)
        + png_chunk(b"IDAT", zlib.compress(scanline))
        + png_chunk(b"IEND", b"")
    )


def minimal_triangle_glb() -> bytes:
    positions = struct.pack("<9f", 0, 0, 0, 1, 0, 0, 0, 1, 0)
    indices = struct.pack("<3H", 0, 1, 2)
    binary = positions + indices + b"\0\0"
    document = {
        "asset": {"version": "2.0", "generator": "unit-test"},
        "buffers": [{"byteLength": len(binary)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": 0, "byteLength": len(positions)},
            {"buffer": 0, "byteOffset": len(positions), "byteLength": len(indices)},
        ],
        "accessors": [
            {"bufferView": 0, "componentType": 5126, "count": 3, "type": "VEC3",
             "min": [0, 0, 0], "max": [1, 1, 0]},
            {"bufferView": 1, "componentType": 5123, "count": 3, "type": "SCALAR"},
        ],
        "meshes": [{"primitives": [{"attributes": {"POSITION": 0}, "indices": 1}]}],
        "nodes": [{"mesh": 0}],
        "scenes": [{"nodes": [0]}],
        "scene": 0,
    }
    json_bytes = json.dumps(document, separators=(",", ":")).encode("utf-8")
    json_bytes += b" " * ((4 - len(json_bytes) % 4) % 4)
    binary += b"\0" * ((4 - len(binary) % 4) % 4)
    chunks = (
        struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
        + struct.pack("<II", len(binary), 0x004E4942) + binary
    )
    total = 12 + len(chunks)
    return struct.pack("<III", 0x46546C67, 2, total) + chunks


class AssetValidatorTests(unittest.TestCase):
    def test_png_decodes_its_idat_stream_and_dimensions(self) -> None:
        result = parse_png(one_pixel_png(), "fixture.png")
        self.assertEqual((result["width"], result["height"]), (1, 1))
        self.assertEqual(result["decodedBytes"], 5)

    def test_png_rejects_a_crc_mismatch(self) -> None:
        data = bytearray(one_pixel_png())
        data[29] ^= 0x01
        with self.assertRaises(AssetValidationError):
            parse_png(bytes(data), "corrupt.png")

    def test_glb_reads_triangle_count_and_bounds(self) -> None:
        result = parse_glb(minimal_triangle_glb(), "triangle.glb")
        self.assertEqual(result["triangles"], 1)
        self.assertEqual(result["dimensionsMetres"], [1, 1, 0])

    def test_glb_rejects_a_truncated_container(self) -> None:
        with self.assertRaises(AssetValidationError):
            parse_glb(minimal_triangle_glb()[:-1], "truncated.glb")

    def test_webp_requires_a_consistent_riff_length(self) -> None:
        payload = b"\0" * 8
        data = b"RIFF" + struct.pack("<I", len(payload) + 12) + b"WEBPVP8 " + struct.pack("<I", len(payload)) + payload
        self.assertEqual(parse_webp(data)["riffBytes"], len(data))
        with self.assertRaises(AssetValidationError):
            parse_webp(data[:-1], "truncated.webp")


    def test_sculta_manifest_url_is_counted_only_when_runtime_references_it(self) -> None:
        runtime = "loadContainer(app, SCULTA_MODEL_ASSETS.courierHandcart.url, 'courier-cart.glb')"
        manifest = """
        export const SCULTA_MODEL_ASSETS = {
          courierHandcart: { url: "/models/sculta/courier-handcart.glb" },
          hempSeedOilPress: { url: "/models/sculta/hemp-seed-oil-press.glb" },
        } as const;
        """
        urls = collect_runtime_asset_urls(runtime, manifest)
        self.assertIn("/models/sculta/courier-handcart.glb", urls)
        self.assertNotIn("/models/sculta/hemp-seed-oil-press.glb", urls)

    def test_sculta_runtime_reference_requires_manifest_entry(self) -> None:
        runtime = "loadContainer(app, SCULTA_MODEL_ASSETS.courierHandcart.url, 'courier-cart.glb')"
        with self.assertRaises(AssetValidationError):
            collect_runtime_asset_urls(runtime, "export const SCULTA_MODEL_ASSETS = {}")

    def test_repo_path_rejects_parent_traversal(self) -> None:
        with self.assertRaises(AssetValidationError):
            _safe_repo_path("../outside.txt")


if __name__ == "__main__":
    unittest.main(verbosity=2)
