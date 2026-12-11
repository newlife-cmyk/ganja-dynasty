#!/usr/bin/env python3
"""Generate deterministic GLB showcase assets for the PlayCanvas migration lab.

These are temporary prototype assets, not replacements for authored production art.
They are intentionally grouped by material to keep the preview draw-call count low.
"""
from __future__ import annotations

import math
from pathlib import Path
import random

import numpy as np
import trimesh
from trimesh.visual.material import PBRMaterial
from trimesh.visual.texture import TextureVisuals

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "models" / "engine-preview"
OUT.mkdir(parents=True, exist_ok=True)


def material(name: str, rgba: tuple[int, int, int, int], roughness: float, metallic: float = 0.0) -> PBRMaterial:
    return PBRMaterial(
        name=name,
        baseColorFactor=rgba,
        metallicFactor=metallic,
        roughnessFactor=roughness,
        doubleSided=True,
    )


def with_material(mesh: trimesh.Trimesh, mat: PBRMaterial) -> trimesh.Trimesh:
    mesh.visual = TextureVisuals(material=mat)
    return mesh


def cylinder_between(start: np.ndarray, end: np.ndarray, radius: float, sections: int = 10) -> trimesh.Trimesh:
    delta = end - start
    length = float(np.linalg.norm(delta))
    mesh = trimesh.creation.cylinder(radius=radius, height=max(length, 0.001), sections=sections)
    rot = trimesh.geometry.align_vectors([0.0, 0.0, 1.0], delta / max(length, 0.001))
    mesh.apply_transform(rot)
    mesh.apply_translation((start + end) * 0.5)
    return mesh


def tree_asset() -> None:
    rng = random.Random(190721)
    bark_mat = material("Oak bark | weathered umber", (91, 61, 39, 255), 0.91)
    leaf_mats = [
        material("Oak foliage | deep forest", (48, 83, 47, 255), 0.88),
        material("Oak foliage | sunlit", (65, 103, 53, 255), 0.86),
        material("Oak foliage | shadow", (34, 66, 42, 255), 0.92),
    ]
    bark_parts: list[trimesh.Trimesh] = []
    leaf_parts: list[list[trimesh.Trimesh]] = [[], [], []]

    trunk_base = np.array([0.0, 0.0, 0.0])
    trunk_top = np.array([0.08, 7.2, 0.02])
    bark_parts.append(cylinder_between(trunk_base, trunk_top, 0.30, 14))

    # An irregular, tapered crown instead of a single cone. Branches are joined
    # into one bark mesh so the asset remains cheap to draw when instanced.
    branch_tips: list[tuple[np.ndarray, float]] = []
    for i in range(13):
        y = 2.0 + (i % 5) * 0.92 + rng.uniform(-0.15, 0.15)
        angle = i * 2.399963229728653 + rng.uniform(-0.22, 0.22)
        length = rng.uniform(1.7, 3.2) * (1.0 - max(0.0, y - 5.2) * 0.17)
        start = np.array([0.04 * math.sin(y), y, 0.03 * math.cos(y)])
        tip = start + np.array([math.cos(angle) * length, rng.uniform(0.55, 1.25), math.sin(angle) * length])
        bark_parts.append(cylinder_between(start, tip, rng.uniform(0.055, 0.105), 9))
        branch_tips.append((tip, length))
        for twig in range(2):
            twig_angle = angle + (1 if twig else -1) * rng.uniform(0.3, 0.8)
            twig_start = start + (tip - start) * rng.uniform(0.48, 0.78)
            twig_end = twig_start + np.array([math.cos(twig_angle) * length * 0.38, rng.uniform(0.45, 0.85), math.sin(twig_angle) * length * 0.38])
            bark_parts.append(cylinder_between(twig_start, twig_end, 0.035, 7))
            branch_tips.append((twig_end, length * 0.42))

    # 42 overlapping leaf clusters create a broken, natural canopy silhouette.
    for idx, (tip, length) in enumerate(branch_tips):
        offsets = [np.array([0.0, 0.0, 0.0])]
        if idx % 3 == 0:
            offsets += [np.array([0.55, 0.18, 0.12]), np.array([-0.42, 0.10, -0.24])]
        for offset in offsets:
            center = tip + offset + np.array([rng.uniform(-0.28, 0.28), rng.uniform(-0.12, 0.32), rng.uniform(-0.28, 0.28)])
            radius = rng.uniform(0.78, 1.25)
            cluster = trimesh.creation.icosphere(subdivisions=1, radius=1.0)
            cluster.apply_scale([radius * rng.uniform(0.9, 1.25), radius * rng.uniform(0.72, 0.95), radius * rng.uniform(0.9, 1.2)])
            cluster.apply_translation(center)
            shade = rng.choices([0, 1, 2], weights=[0.58, 0.24, 0.18])[0]
            leaf_parts[shade].append(cluster)

    scene = trimesh.Scene()
    scene.add_geometry(with_material(trimesh.util.concatenate(bark_parts), bark_mat), geom_name="Oak bark and branches", node_name="Oak bark")
    for index, parts in enumerate(leaf_parts):
        if parts:
            scene.add_geometry(with_material(trimesh.util.concatenate(parts), leaf_mats[index]), geom_name=f"Oak leaves {index}", node_name=f"Oak leaves {index}")
    scene.export(OUT / "oak-tree.glb", file_type="glb")


def leaf_blade(origin: np.ndarray, direction: np.ndarray, length: float, width: float, thickness: float = 0.012) -> trimesh.Trimesh:
    direction = direction / np.linalg.norm(direction)
    up = np.array([0.0, 1.0, 0.0])
    side = np.cross(direction, up)
    if np.linalg.norm(side) < 0.001:
        side = np.cross(direction, np.array([0.0, 0.0, 1.0]))
    side /= np.linalg.norm(side)
    normal = np.cross(direction, side)
    normal /= np.linalg.norm(normal)
    ts = [0.0, 0.23, 0.50, 0.76, 1.0]
    profile = [0.025, 0.58, 1.0, 0.58, 0.015]
    vertices = []
    for t, factor in zip(ts, profile):
        center = origin + direction * (length * t) + normal * (math.sin(math.pi * t) * thickness * 3.0)
        half = side * (width * factor * 0.5)
        vertices.extend([center - half, center + normal * thickness, center + half])
    faces = []
    for i in range(len(ts) - 1):
        a, b = i * 3, (i + 1) * 3
        faces.extend([[a, a + 1, b + 1], [a, b + 1, b], [a + 1, a + 2, b + 2], [a + 1, b + 2, b + 1]])
    return trimesh.Trimesh(vertices=np.asarray(vertices), faces=np.asarray(faces), process=False)


def hemp_field_asset() -> None:
    rng = random.Random(42073)
    stalk_mat = material("Industrial hemp | stems", (102, 120, 63, 255), 0.82)
    leaf_mat = material("Industrial hemp | leaflets", (49, 91, 47, 255), 0.89)
    stem_parts: list[trimesh.Trimesh] = []
    leaf_parts: list[trimesh.Trimesh] = []

    # Five rows by seven plants. Grouped meshes keep the preview to two material
    # submissions for the complete field rather than one draw call per plant.
    for row in range(5):
        for col in range(7):
            x = -8.3 + col * 2.65 + rng.uniform(-0.22, 0.22)
            z = -5.2 + row * 2.55 + rng.uniform(-0.2, 0.2)
            height = rng.uniform(1.48, 1.86)
            lean = np.array([rng.uniform(-0.10, 0.10), 0.0, rng.uniform(-0.10, 0.10)])
            stem_parts.append(cylinder_between(np.array([x, 0.02, z]), np.array([x + lean[0], height, z + lean[2]]), 0.045, 7))
            levels = [0.42, 0.72, 1.02, 1.30, 1.52]
            for level_index, level in enumerate(levels):
                y = min(height * 0.94, level)
                base = np.array([x + lean[0] * (y / height), y, z + lean[2] * (y / height)])
                count = 5 if level_index < 4 else 4
                phase = (row * 0.77 + col * 1.19 + level_index * 0.53)
                for leaflet in range(count):
                    angle = phase + leaflet * (2 * math.pi / count) + rng.uniform(-0.12, 0.12)
                    radial = np.array([math.cos(angle), 0.0, math.sin(angle)])
                    direction = radial * rng.uniform(0.78, 1.0) + np.array([0.0, rng.uniform(0.20, 0.42), 0.0])
                    petiole_end = base + radial * rng.uniform(0.18, 0.30) + np.array([0.0, 0.04, 0.0])
                    stem_parts.append(cylinder_between(base, petiole_end, 0.018, 5))
                    length = rng.uniform(0.38, 0.64) * (1.12 if level_index == 2 else 1.0)
                    width = length * rng.uniform(0.20, 0.27)
                    leaf_parts.append(leaf_blade(petiole_end, direction, length, width))

    scene = trimesh.Scene()
    scene.add_geometry(with_material(trimesh.util.concatenate(stem_parts), stalk_mat), geom_name="Hemp stems", node_name="Hemp stems")
    scene.add_geometry(with_material(trimesh.util.concatenate(leaf_parts), leaf_mat), geom_name="Hemp leaflets", node_name="Hemp leaflets")
    scene.export(OUT / "hemp-field.glb", file_type="glb")


def cart_asset() -> None:
    wood = material("Cart | aged oak", (105, 70, 43, 255), 0.82)
    edge = material("Cart | worn cut timber", (139, 101, 66, 255), 0.86)
    iron = material("Cart | forged iron", (49, 53, 49, 255), 0.48, 0.62)
    hemp = material("Cart | hemp sacks", (151, 132, 91, 255), 0.94)
    parts: dict[str, list[trimesh.Trimesh]] = {"wood": [], "edge": [], "iron": [], "hemp": []}

    def box(extents, center, group="wood"):
        mesh = trimesh.creation.box(extents=extents)
        mesh.apply_translation(center)
        parts[group].append(mesh)

    # Axle, chassis and deck.
    box((2.05, 0.17, 0.18), (0, 0.76, 0.0), "iron")
    for x in [-0.73, 0.73]:
        box((0.16, 0.18, 2.25), (x, 0.91, -0.10), "wood")
    for z in [-1.12, 0.92]:
        box((1.62, 0.16, 0.16), (0, 0.91, z), "wood")
    for plank in range(6):
        x = -0.68 + plank * 0.272
        box((0.25, 0.11, 1.92), (x, 1.04, -0.08), "edge")

    # Raised sideboards and front/rear boards.
    for side in [-1, 1]:
        for level in range(3):
            box((0.11, 0.23, 1.95), (side * 0.83, 1.20 + level * 0.22, -0.09), "edge")
        for z in [-0.99, 0.80]:
            box((1.65, 0.56, 0.10), (0, 1.39, z), "wood")

    # A-frame shafts extend forward in +Z; collar brackets are forged iron.
    for side in [-1, 1]:
        start = np.array([side * 0.55, 0.91, 0.88])
        end = np.array([side * 0.36, 0.42, 2.55])
        parts["wood"].append(cylinder_between(start, end, 0.075, 10))
        box((0.08, 0.25, 0.13), (side * 0.74, 0.91, 0.88), "iron")

    # Wheels lie in the YZ plane. Annuli and spokes form proper open wheels.
    for side in [-1, 1]:
        x = side * 0.98
        wheel = trimesh.creation.annulus(r_min=0.39, r_max=0.52, height=0.14, sections=24)
        rot = trimesh.transformations.rotation_matrix(math.pi / 2, [0, 1, 0])
        wheel.apply_transform(rot)
        wheel.apply_translation([x, 0.59, -0.02])
        parts["wood"].append(wheel)
        for spoke in range(10):
            angle = spoke * (2 * math.pi / 10)
            end = np.array([x, 0.59 + math.sin(angle) * 0.42, -0.02 + math.cos(angle) * 0.42])
            hub = np.array([x, 0.59, -0.02])
            parts["edge"].append(cylinder_between(hub, end, 0.045, 7))
        hub_cyl = trimesh.creation.cylinder(radius=0.13, height=0.24, sections=16)
        hub_cyl.apply_transform(rot)
        hub_cyl.apply_translation([x, 0.59, -0.02])
        parts["iron"].append(hub_cyl)

    # Cloth-covered hemp bales, deliberately low and secured below the rail.
    for idx, (x, z) in enumerate([(-0.32, -0.38), (0.32, -0.38), (0.0, 0.28)]):
        sack = trimesh.creation.icosphere(subdivisions=2, radius=1)
        sack.apply_scale([0.40, 0.32, 0.54])
        sack.apply_translation([x, 1.43 + (0.05 if idx == 2 else 0), z])
        parts["hemp"].append(sack)

    scene = trimesh.Scene()
    mats = {"wood": wood, "edge": edge, "iron": iron, "hemp": hemp}
    for key, meshes in parts.items():
        if meshes:
            scene.add_geometry(with_material(trimesh.util.concatenate(meshes), mats[key]), geom_name=f"Cart {key}", node_name=f"Cart {key}")
    scene.export(OUT / "medieval-cart.glb", file_type="glb")


if __name__ == "__main__":
    tree_asset()
    hemp_field_asset()
    cart_asset()
    for path in sorted(OUT.glob("*.glb")):
        loaded = trimesh.load(path, force="scene")
        print(f"{path.name}: {path.stat().st_size:,} bytes, {len(loaded.geometry)} meshes")
