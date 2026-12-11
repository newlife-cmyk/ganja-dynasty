# Ganja Dynasty — preview.14

## Migration du renderer web

- Ajout d'un laboratoire PlayCanvas Engine 2.24.4 sous `?renderer=playcanvas-preview`.
- Séparation des imports pour que la route candidate ne charge pas le renderer historique Three/R3F/Rapier.
- WebGPU prioritaire, WebGL2 fallback géré par PlayCanvas.
- Pipeline PBR 36 cartes, quatre GLB, ciel/IBL dynamique, soleil, ombres cascades, CameraFrame/AGX/TAA/SSAO/bloom.
- Batching statique spatial, profils adaptatifs et télémétrie renderer.
- DPR plafonné après `AppBase.init`; DPR cible et réel distincts.
- Warm-up après 45 images `frameend` complétées.

## Documentation et workflow

- Ajout de l'ADR 0004, veille moteurs et bible de production visuelle.
- 17 Agent Skills référencés; MEMORY/NEXT_TASK/AGENTS actualisés.
- Contrats de version centralisés et tests statiques associés.
- Historique documentaire conservé dans `docs/archive/`.

## État

**Expérimental :** le jeu historique reste le renderer par défaut. Le laboratoire ne contient pas encore le monde gameplay complet. Les validations statiques et d'assets passent, mais build Vite, Vitest, Netlify et runtime navigateur restent à exécuter avec les dépendances installées.
