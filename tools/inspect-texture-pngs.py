from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageFile
import json
import struct

PNG_SIGNATURE = bytes((137, 80, 78, 71, 13, 10, 26, 10))
ImageFile.LOAD_TRUNCATED_IMAGES = True

root = Path("public/textures/village/roads")
report_dir = Path("reports/texture-decoder")
report_dir.mkdir(parents=True, exist_ok=True)
rows: list[dict[str, object]] = []

for path in sorted(root.glob("*-normal.png")):
    raw = path.read_bytes()
    row: dict[str, object] = {"path": str(path), "bytes": len(raw)}
    try:
        if raw[:8] != PNG_SIGNATURE:
            raise ValueError(f"Invalid PNG signature: {raw[:8].hex()}")

        width, height, depth, color_type, compression, filtering, interlace = struct.unpack(">IIBBBBB", raw[16:29])
        row.update({
            "header_width": width,
            "header_height": height,
            "png_bit_depth": depth,
            "png_color_type": color_type,
            "interlace": interlace,
        })

        # Walk PNG chunks and report truncated chunk payload/CRC lengths.
        offset = 8
        truncated_chunks: list[dict[str, object]] = []
        while offset + 8 <= len(raw):
            chunk_length = int.from_bytes(raw[offset:offset + 4], "big")
            chunk_type = raw[offset + 4:offset + 8].decode("ascii", "replace")
            chunk_end = offset + 12 + chunk_length
            if chunk_end > len(raw):
                truncated_chunks.append({
                    "type": chunk_type,
                    "declared_length": chunk_length,
                    "available_bytes_after_header": max(0, len(raw) - (offset + 8)),
                    "missing_bytes": chunk_end - len(raw),
                })
                break
            offset = chunk_end
            if chunk_type == "IEND":
                break
        row["truncated_chunks"] = truncated_chunks

        try:
            with Image.open(path) as image:
                row.update({
                    "format": image.format,
                    "mode": image.mode,
                    "size": list(image.size),
                    "icc_profile_bytes": len(image.info.get("icc_profile", b"")),
                    "transparency": "transparency" in image.info,
                })
        except Exception as error:
            row["metadata_error"] = f"{type(error).__name__}: {error}"

        try:
            with Image.open(path) as image:
                image.verify()
            row["pillow_verify"] = "PASS"
        except Exception as error:
            row["pillow_verify"] = "FAIL"
            row["verify_error"] = f"{type(error).__name__}: {error}"

        candidate = report_dir / f"{path.stem}-normalized.png"
        try:
            with Image.open(path) as image:
                image.load()
                image.convert("RGB").save(candidate, format="PNG", optimize=True)
            row["candidate_creation"] = "PASS"
            row["candidate"] = str(candidate)
            row["candidate_bytes"] = candidate.stat().st_size
        except Exception as error:
            row["candidate_creation"] = "FAIL"
            row["candidate_error"] = f"{type(error).__name__}: {error}"

    except Exception as error:
        row["inspection_error"] = f"{type(error).__name__}: {error}"

    rows.append(row)

report_path = report_dir / "png-inspection.json"
report_path.write_text(json.dumps(rows, indent=2), encoding="utf-8")
print(json.dumps(rows, indent=2))
