from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

def make_normal(source: Path, output: Path, strength: float = 18.0, blur_radius: float = 7.0) -> None:
    with Image.open(source) as image:
        rgb = image.convert("RGB")
        if rgb.size != (1024, 1024):
            raise ValueError(f"Expected 1024x1024 gravel source, got {rgb.size}")
        gray_image = rgb.convert("L")

    gray = np.asarray(gray_image, dtype=np.float32) / 255.0

    # Build the height field from pebble-scale luminance, suppressing broad colour variation.
    pad = max(32, int(np.ceil(blur_radius * 4)))
    tiled = np.pad(gray, ((pad, pad), (pad, pad)), mode="wrap")
    tiled_u8 = np.clip(tiled * 255.0, 0, 255).astype(np.uint8)
    blurred = np.asarray(
        Image.fromarray(tiled_u8, mode="L").filter(ImageFilter.GaussianBlur(radius=blur_radius)),
        dtype=np.float32
    ) / 255.0
    blurred = blurred[pad:-pad, pad:-pad]

    detail = gray - blurred
    # Pebble highlights become raised micro-relief; retain a neutral midpoint for the underlying gravel bed.
    height = np.clip(0.5 + detail * 2.2, 0.22, 0.78)

    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5

    nx = -dx * strength
    ny = -dy * strength
    nz = np.ones_like(height)
    norm = np.sqrt(nx * nx + ny * ny + nz * nz)
    normal = np.stack((nx / norm, ny / norm, nz / norm), axis=-1)
    encoded = np.clip((normal * 0.5 + 0.5) * 255.0 + 0.5, 0, 255).astype(np.uint8)

    output.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(encoded, mode="RGB").save(output, format="PNG", optimize=True)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--strength", type=float, default=18.0)
    parser.add_argument("--blur-radius", type=float, default=7.0)
    args = parser.parse_args()
    make_normal(args.source, args.output, args.strength, args.blur_radius)
    with Image.open(args.output) as result:
        result.verify()
    print({
        "source": str(args.source),
        "output": str(args.output),
        "size": result.size if "result" in locals() else None,
        "bytes": args.output.stat().st_size,
        "strength": args.strength,
        "blur_radius": args.blur_radius,
    })
