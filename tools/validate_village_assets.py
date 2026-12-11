#!/usr/bin/env python3
"""Structural GLB validator and metadata writer for the village cottage prefab."""
from __future__ import annotations
import hashlib
import json
import math
import struct
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
GLB = ROOT / 'public/models/hemp-village-cottage.glb'
MANIFEST = ROOT / 'public/models/hemp-village-cottage.meta.json'


def require(condition: bool, message: str) -> None:
    if not condition:
        raise SystemExit(f'GLB validation failed: {message}')


def main() -> None:
    raw = GLB.read_bytes()
    require(len(raw) >= 20, 'file too short')
    magic, version, declared_length = struct.unpack_from('<III', raw, 0)
    require(magic == 0x46546C67, 'invalid GLB magic')
    require(version == 2, 'expected GLB 2.0')
    require(declared_length == len(raw), 'declared GLB size differs from file size')

    json_length, json_type = struct.unpack_from('<II', raw, 12)
    require(json_type == 0x4E4F534A, 'JSON chunk missing')
    json_start = 20
    json_end = json_start + json_length
    require(json_end + 8 <= len(raw), 'JSON chunk extends beyond file')
    document = json.loads(raw[json_start:json_end].decode('utf-8').rstrip(' \t\r\n\0'))
    bin_length, bin_type = struct.unpack_from('<II', raw, json_end)
    require(bin_type == 0x004E4942, 'BIN chunk missing')
    bin_start = json_end + 8
    binary = memoryview(raw)[bin_start:bin_start + bin_length]
    require(bin_start + bin_length == len(raw), 'BIN chunk length mismatch')
    require(document.get('asset', {}).get('version') == '2.0', 'asset is not glTF 2.0')
    require(document.get('buffers') and document['buffers'][0]['byteLength'] <= len(binary), 'buffer length invalid')

    views = document.get('bufferViews', [])
    accessors = document.get('accessors', [])
    images = document.get('images', [])
    textures = document.get('textures', [])
    materials = document.get('materials', [])
    max_texture_edge_delta = 0
    meshes = document.get('meshes', [])
    require(len(meshes) == 1, 'expected one shared cottage mesh')

    for view_index, view in enumerate(views):
        start = view.get('byteOffset', 0)
        end = start + view['byteLength']
        require(start >= 0 and end <= len(binary), f'bufferView {view_index} out of bounds')

    for image_index, image in enumerate(images):
        require('bufferView' in image, f'image {image_index} must be embedded')
        view = views[image['bufferView']]
        start = view.get('byteOffset', 0)
        encoded = bytes(binary[start:start + view['byteLength']])
        require(image.get('mimeType') == 'image/png' and encoded.startswith(b'\x89PNG\r\n\x1a\n'), f'image {image_index} is not valid embedded PNG')
        try:
            with Image.open(BytesIO(encoded)) as texture_image:
                texture_image.load()
                require(texture_image.width >= 128 and texture_image.height >= 128, f'image {image_index} is unexpectedly small')
                require(texture_image.mode in ('RGB', 'RGBA', 'L'), f'image {image_index} has unsupported mode {texture_image.mode}')
                pixels = texture_image.convert('RGB')
                horizontal_delta = ImageChops.difference(
                    pixels.crop((0, 0, 1, pixels.height)),
                    pixels.crop((pixels.width - 1, 0, pixels.width, pixels.height)),
                )
                vertical_delta = ImageChops.difference(
                    pixels.crop((0, 0, pixels.width, 1)),
                    pixels.crop((0, pixels.height - 1, pixels.width, pixels.height)),
                )
                edge_delta = max(
                    max(channel[1] for channel in horizontal_delta.getextrema()),
                    max(channel[1] for channel in vertical_delta.getextrema()),
                )
                max_texture_edge_delta = max(max_texture_edge_delta, edge_delta)
                require(edge_delta <= 1, f'image {image_index} has a visible UV repeat seam (delta {edge_delta})')
        except Exception as error:
            if isinstance(error, SystemExit):
                raise
            require(False, f'image {image_index} cannot be decoded: {error}')

    for texture_index, texture in enumerate(textures):
        require(0 <= texture.get('source', -1) < len(images), f'texture {texture_index} image index invalid')

    for material in materials:
        pbr = material.get('pbrMetallicRoughness', {})
        for slot in (pbr.get('baseColorTexture'), pbr.get('roughnessTexture'), material.get('normalTexture')):
            if slot is not None:
                require(0 <= slot.get('index', -1) < len(textures), f"material {material.get('name')} texture index invalid")

    min_bounds = [math.inf, math.inf, math.inf]
    max_bounds = [-math.inf, -math.inf, -math.inf]
    triangles = 0
    primitives = 0
    material_batches = set()
    for mesh in meshes:
        for primitive in mesh.get('primitives', []):
            primitives += 1
            material_batches.add(primitive.get('material'))
            attrs = primitive.get('attributes', {})
            require('POSITION' in attrs and 'NORMAL' in attrs and 'TEXCOORD_0' in attrs, 'primitive lacks core vertex attributes')
            pos = accessors[attrs['POSITION']]
            normal = accessors[attrs['NORMAL']]
            uv = accessors[attrs['TEXCOORD_0']]
            require(pos['componentType'] == 5126 and pos['type'] == 'VEC3', 'position accessor must be float VEC3')
            require(normal['componentType'] == 5126 and normal['type'] == 'VEC3', 'normal accessor must be float VEC3')
            require(uv['componentType'] == 5126 and uv['type'] == 'VEC2', 'UV accessor must be float VEC2')
            require(pos['count'] == normal['count'] == uv['count'], 'vertex attribute counts mismatch')
            require(pos['count'] > 0, 'empty primitive')
            position_view = views[pos['bufferView']]
            normal_view = views[normal['bufferView']]
            uv_view = views[uv['bufferView']]
            position_offset = position_view.get('byteOffset', 0) + pos.get('byteOffset', 0)
            normal_offset = normal_view.get('byteOffset', 0) + normal.get('byteOffset', 0)
            uv_offset = uv_view.get('byteOffset', 0) + uv.get('byteOffset', 0)
            positions = struct.unpack_from(f'<{pos["count"] * 3}f', binary, position_offset)
            normals = struct.unpack_from(f'<{normal["count"] * 3}f', binary, normal_offset)
            uvs = struct.unpack_from(f'<{uv["count"] * 2}f', binary, uv_offset)
            require(all(math.isfinite(value) for value in positions + normals + uvs), 'non-finite vertex data')
            for vertex in range(pos['count']):
                normal_vector = normals[vertex * 3:vertex * 3 + 3]
                normal_length = math.sqrt(sum(component * component for component in normal_vector))
                require(0.985 <= normal_length <= 1.015, f'normal {vertex} is not unit length')
            for axis in range(3):
                lo, hi = pos['min'][axis], pos['max'][axis]
                require(math.isfinite(lo) and math.isfinite(hi) and lo <= hi, 'invalid position bounds')
                min_bounds[axis] = min(min_bounds[axis], lo)
                max_bounds[axis] = max(max_bounds[axis], hi)
            index_accessor = accessors[primitive['indices']]
            require(index_accessor['componentType'] in (5121, 5123, 5125) and index_accessor['type'] == 'SCALAR', 'indices accessor invalid')
            index_view = views[index_accessor['bufferView']]
            component_size = {5121: 1, 5123: 2, 5125: 4}[index_accessor['componentType']]
            start = index_view.get('byteOffset', 0) + index_accessor.get('byteOffset', 0)
            count = index_accessor['count']
            fmt = {5121: 'B', 5123: 'H', 5125: 'I'}[index_accessor['componentType']]
            values = struct.unpack_from(f'<{count}{fmt}', binary, start)
            require(all(value < pos['count'] for value in values), 'index exceeds vertex count')
            require(count % 3 == 0, 'triangle index count is not divisible by three')
            for tri in range(0, count, 3):
                ia, ib, ic = values[tri:tri + 3]
                a = positions[ia * 3:ia * 3 + 3]
                b = positions[ib * 3:ib * 3 + 3]
                c = positions[ic * 3:ic * 3 + 3]
                ab = [b[i] - a[i] for i in range(3)]
                ac = [c[i] - a[i] for i in range(3)]
                cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]]
                area = math.sqrt(sum(component * component for component in cross))
                require(area > 1e-8, 'degenerate triangle')
                averaged_normal = [sum(normals[index * 3 + axis] for index in (ia, ib, ic)) / 3 for axis in range(3)]
                dot = sum(cross[axis] * averaged_normal[axis] for axis in range(3))
                require(dot > 1e-9, 'triangle winding disagrees with vertex normals')
            triangles += count // 3

    dimensions = [max_bounds[i] - min_bounds[i] for i in range(3)]
    require(all(math.isfinite(value) and value > 0 for value in dimensions), 'invalid world dimensions')
    require(abs(min_bounds[1]) <= 0.02, f'ground pivot must be at y=0, got {min_bounds[1]:.3f}')
    require(3.8 <= dimensions[1] <= 4.4, f'unexpected cottage height {dimensions[1]:.3f}m')
    require(5.5 <= dimensions[0] <= 5.9, f'unexpected cottage width {dimensions[0]:.3f}m')
    require(len(materials) == 8 and primitives == 8, 'expected 8 shared material batches')
    require(len(images) == 24 and len(textures) == 24, 'expected albedo + roughness + normal textures for each material')

    manifest = {
        'asset': GLB.name,
        'format': 'glTF 2.0 binary (GLB)',
        'generator': 'tools/build_village_assets.py',
        'units': 'metres (1 world unit = 1 m)',
        'axes': {'up': '+Y', 'front': '+Z'},
        'origin': 'ground plane at y=0, centred on footprint',
        'bounds': {'min': [round(v, 4) for v in min_bounds], 'max': [round(v, 4) for v in max_bounds]},
        'dimensionsMetres': [round(v, 4) for v in dimensions],
        'triangles': triangles,
        'materialBatches': len(material_batches),
        'materials': [material['name'] for material in materials],
        'textures': {'embeddedPng': len(images), 'albedo': 8, 'roughness': 8, 'normal': 8},
        'fileBytes': len(raw),
        'textureValidation': {'decodedImages': len(images), 'tileableEdges': True, 'maxBorderChannelDelta': max_texture_edge_delta},
        'sha256': hashlib.sha256(raw).hexdigest(),
        'validation': 'GLB structure, embedded PNG decode, PBR references, geometry and tileable texture borders passed; runtime rendering still requires browser verification',
    }
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(manifest, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
