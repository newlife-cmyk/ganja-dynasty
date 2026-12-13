# PlayCanvas renderer migration preview assets

These three GLB files are deterministic procedural stand-ins used only by the PlayCanvas migration lab (`?renderer=playcanvas-preview`). They do not replace the authored production asset library.

| Asset | Approx. size | Mesh groups | Triangles | Purpose |
|---|---:|---:|---:|---|
| `oak-tree.glb` | 120 KiB | 4 | 6,452 | Repeated static tree prototype; reduced foliage mesh for the low-tier target |
| `hemp-field.glb` | 640 KiB | 2 | 31,220 | One complete 5 × 7 hemp crop test plot grouped by material |
| `medieval-cart.glb` | 47 KiB | 4 | 2,388 | Non-animated cart model for visual/material/pivot review |

## Regeneration

From the project root, with Python packages `numpy` and `trimesh` installed:

```bash
python tools/generate_playcanvas_preview_assets.py
```

The generator uses fixed random seeds. Re-running it should reproduce the same shapes and materially equivalent GLB output. Review axes, scale, pivots, normals and material groups before replacing any authored game asset.
