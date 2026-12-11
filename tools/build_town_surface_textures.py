#!/usr/bin/env python3
"""Generate deterministic, seamless PBR road surfaces for the regional villages.

Outputs albedo, tangent-space normal and roughness maps. The 3x tiling canvas
makes the edge crop periodic; the maps are authored for real-world UV scaling.
"""
from __future__ import annotations

import math
from pathlib import Path
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "textures" / "village" / "roads"
SIZE = 1024
LARGE = SIZE * 3


def periodic_noise(seed: int, strength: float = 1.0) -> np.ndarray:
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:SIZE, 0:SIZE]
    x = x / SIZE
    y = y / SIZE
    field = np.zeros((SIZE, SIZE), dtype=np.float32)
    for octave, amplitude in ((1, 0.40), (2, 0.25), (4, 0.16), (8, 0.10), (16, 0.06), (32, 0.03)):
        for _ in range(7):
            fx = int(rng.integers(1, octave + 2))
            fy = int(rng.integers(1, octave + 2))
            phase = float(rng.random() * math.tau)
            angle = float(rng.random() * math.tau)
            frequency = math.cos(angle) * fx * x + math.sin(angle) * fy * y
            field += amplitude * np.sin(math.tau * frequency + phase)
    return field * strength


def make_normal(height: np.ndarray, strength: float = 2.8) -> Image.Image:
    left = np.roll(height, 1, axis=1)
    right = np.roll(height, -1, axis=1)
    up = np.roll(height, 1, axis=0)
    down = np.roll(height, -1, axis=0)
    dx = (left - right) * strength
    dy = (up - down) * strength
    nx = -dx
    ny = -dy
    nz = np.full_like(nx, 1.0)
    length = np.sqrt(nx * nx + ny * ny + nz * nz)
    rgb = np.stack(((nx / length * .5 + .5) * 255,
                    (ny / length * .5 + .5) * 255,
                    (nz / length * .5 + .5) * 255), axis=-1)
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB")


def make_earth(seed: int, palette: tuple[int, int, int], track: bool = False) -> tuple[Image.Image, Image.Image, Image.Image]:
    rng = np.random.default_rng(seed)
    noise = periodic_noise(seed, 1.0)
    yy, xx = np.mgrid[0:SIZE, 0:SIZE]
    value = 0.5 + noise * 0.18
    if track:
        # Two shallow wheel compressions, deliberately subtle and longitudinal.
        across = xx / SIZE
        ruts = np.exp(-((across - .23) / .055) ** 2) + np.exp(-((across - .77) / .055) ** 2)
        value -= ruts * .075
    grain = np.sin((xx * 0.67 + yy * 0.31) * math.tau / 17.0) * .012
    value += grain
    base = np.array(palette, dtype=np.float32)
    rgb = base[None, None, :] + (value - .5)[:, :, None] * np.array([78, 70, 58], dtype=np.float32)
    height = 128 + (noise * 24) + grain * 800
    if track:
        height -= (np.exp(-((xx / SIZE - .23) / .055) ** 2) + np.exp(-((xx / SIZE - .77) / .055) ** 2)) * 18
    # Scattered fine gravel flecks; modulo coordinates preserve the tile boundary.
    for _ in range(4500):
        x = int(rng.integers(0, SIZE)); y = int(rng.integers(0, SIZE))
        rgb[y, x] += rng.choice([-1, 1]) * rng.uniform(8, 24)
        height[y, x] += rng.uniform(-12, 14)
    albedo = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB")
    h = np.clip(height, 0, 255).astype(np.float32)
    normal = make_normal(h, 3.2 if track else 2.6)
    rough = np.clip(226 + noise * 22 + grain * 550, 170, 255).astype(np.uint8)
    roughness = Image.fromarray(np.stack((rough, rough, rough), axis=-1), "RGB")
    return albedo, normal, roughness


def make_cobble(seed: int = 93) -> tuple[Image.Image, Image.Image, Image.Image]:
    rng = random.Random(seed)
    canvas = Image.new("RGB", (LARGE, LARGE), (63, 61, 54))
    height = Image.new("L", (LARGE, LARGE), 72)
    draw = ImageDraw.Draw(canvas)
    hdraw = ImageDraw.Draw(height)
    row_h = 64
    cell_w = 128
    for row in range(-2, 3 * SIZE // row_h + 3):
        y = row * row_h
        offset = (row % 2) * (cell_w // 2)
        for col in range(-2, 3 * SIZE // cell_w + 3):
            x = col * cell_w + offset
            pad_x = rng.randint(4, 9); pad_y = rng.randint(4, 8)
            box = (x + pad_x, y + pad_y, x + cell_w - pad_x, y + row_h - pad_y)
            tone = rng.randint(104, 151)
            warm = rng.randint(-7, 7)
            color = (tone + warm, tone + warm // 2, tone - warm // 2)
            draw.rounded_rectangle(box, radius=rng.randint(9, 15), fill=color, outline=(76, 73, 65), width=2)
            top = tone + rng.randint(12, 28)
            hdraw.rounded_rectangle((box[0] + 3, box[1] + 3, box[2] - 3, box[3] - 3), radius=9, fill=top)
    albedo = canvas.crop((SIZE, SIZE, 2 * SIZE, 2 * SIZE)).filter(ImageFilter.GaussianBlur(.35))
    h = np.asarray(height.crop((SIZE, SIZE, 2 * SIZE, 2 * SIZE)), dtype=np.float32)
    # Tiny surface grain over the block shapes.
    noise = periodic_noise(seed + 1, .7)
    arr = np.asarray(albedo, dtype=np.float32)
    arr += noise[:, :, None] * 8
    albedo = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")
    normal = make_normal(h + noise * 5, 3.8)
    rough_base = np.clip(222 + noise * 18 + (h - 128) * .07, 185, 255).astype(np.uint8)
    rough = Image.fromarray(np.stack((rough_base, rough_base, rough_base), axis=-1), "RGB")
    return albedo, normal, rough


def make_gravel(seed: int = 217) -> tuple[Image.Image, Image.Image, Image.Image]:
    rng = random.Random(seed)
    canvas = Image.new("RGB", (SIZE, SIZE), (99, 91, 73))
    height = Image.new("L", (SIZE, SIZE), 122)
    draw = ImageDraw.Draw(canvas)
    hdraw = ImageDraw.Draw(height)
    for _ in range(11000):
        x = rng.randrange(SIZE); y = rng.randrange(SIZE)
        radius = rng.uniform(1.0, 4.8)
        tone = rng.randint(75, 156)
        c = (tone + rng.randint(-8, 8), tone + rng.randint(-10, 7), tone - rng.randint(0, 12))
        box = (x - radius, y - radius * .7, x + radius, y + radius * .7)
        # Duplicate the grain across tile boundaries before clipping.
        for ox in (-SIZE, 0, SIZE):
            for oy in (-SIZE, 0, SIZE):
                shifted = (box[0] + ox, box[1] + oy, box[2] + ox, box[3] + oy)
                if shifted[2] >= 0 and shifted[0] < SIZE and shifted[3] >= 0 and shifted[1] < SIZE:
                    draw.ellipse(shifted, fill=c)
                    hdraw.ellipse(shifted, fill=rng.randint(95, 188))
    albedo = canvas.filter(ImageFilter.GaussianBlur(.2))
    h = np.asarray(height, dtype=np.float32)
    noise = periodic_noise(seed, .6)
    normal = make_normal(h + noise * 5, 4.2)
    rough_base = np.clip(226 + noise * 20, 185, 255).astype(np.uint8)
    rough = Image.fromarray(np.stack((rough_base, rough_base, rough_base), axis=-1), "RGB")
    return albedo, normal, rough


def save_set(name: str, maps: tuple[Image.Image, Image.Image, Image.Image]) -> None:
    albedo, normal, roughness = maps
    albedo.save(OUT / f"{name}-color.png", optimize=True)
    normal.save(OUT / f"{name}-normal.png", optimize=True)
    roughness.save(OUT / f"{name}-roughness.png", optimize=True)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    save_set("packed-earth", make_earth(131, (113, 101, 80), track=True))
    save_set("service-track", make_earth(271, (91, 86, 66), track=True))
    save_set("cobble", make_cobble())
    save_set("gravel", make_gravel())
    for path in sorted(OUT.glob("*.png")):
        image = Image.open(path)
        if image.size != (SIZE, SIZE):
            raise RuntimeError(f"Invalid texture size: {path.name} {image.size}")
        # Seam checks are deliberately tolerant of normal/albedo compression noise.
        if path.name.endswith(("-color.png", "-roughness.png")):
            pixels = np.asarray(image, dtype=np.int16)
            if np.abs(pixels[:, 0] - pixels[:, -1]).mean() > 28:
                raise RuntimeError(f"Texture edge is not sufficiently periodic: {path.name}")
    print(f"Generated {len(list(OUT.glob('*.png')))} seamless PBR maps at {SIZE}x{SIZE} in {OUT}")


if __name__ == "__main__":
    main()
