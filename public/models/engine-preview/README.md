# Assets GLB de la scène régionale PlayCanvas

Le dossier `engine-preview/` conserve un nom historique. Certains modèles qu'il contient sont aujourd'hui chargés par le renderer PlayCanvas de production ; d'autres restent uniquement des prototypes de test.

| Asset | Taille suivie | Groupes de mesh | Triangles attendus | Usage actuel |
|---|---:|---:|---:|---|
| `oak-tree.glb` | 121 KiB | 4 | 6 452 | **Chargé par PlayCanvas de production** pour les arbres répétées de la forêt ; prototype procédural à remplacer après validation d'un arbre final |
| `medieval-cart.glb` | 47 KiB | 4 | 2 388 | **Chargé par PlayCanvas de production** pour les charrettes physiques et les convois ; prototype de véhicule non animé |
| `hemp-field.glb` | 640 KiB | 2 | 31 220 | Prototype de parcelle de chanvre 5 × 7 ; **non chargé** par `PlayCanvasWorldRuntime` à ce jour |

Le cottage `public/models/hemp-village-cottage.glb` est hors de ce répertoire et est lui aussi chargé par le runtime. L'inventaire exhaustif et les validations sont suivis dans [`docs/art/ASSET_CATALOG.md`](../../../docs/art/ASSET_CATALOG.md).

## Régénération

Depuis la racine du projet, avec Python, NumPy et trimesh installés :

```bash
python tools/generate_playcanvas_preview_assets.py
```

Le générateur utilise des seeds fixes. La régénération doit être comparée au hash/GLB existant avant de remplacer une ressource utilisée par la production. Vérifier axes, échelle, pivots, normales, matériaux et aspect visuel sur le runtime avant validation.
