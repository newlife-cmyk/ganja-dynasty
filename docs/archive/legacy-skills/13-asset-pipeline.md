# SKILL 13 — Pipeline d'assets

## Unités et axes
- Exporter les scènes en mètres : 1 unité = 1 mètre.
- Convention glTF : repère droit, +Y vers le haut, +Z vers l'avant ; le devant du personnage doit donc être orienté +Z.
- Appliquer les transformations avant export lorsque c'est pertinent ; garder des pivots propres et documentés.
- Mesurer la bounding box monde après import et comparer la hauteur attendue via `inspectAssetScale` dans `src/systems/assets/scaleContract.ts`.
- Valider également `minY` : point de contact au sol à 0 m pour un asset indépendant, ou à la hauteur du plan local de la scène (actuellement -0,08 m dans Serre 7 et Basse-Rive). La tolérance de contact par défaut est de 3 cm.

## Format web
- GLB pour les modèles ; un asset livré ne dépend pas de chemins externes fragiles.
- Draco ou Meshopt pour les géométries, KTX2/Basis pour les textures GPU.
- WebP accepté pour les références et les images d'interface, pas comme remplacement automatique des textures de données GPU.
- `GLTFLoader` + `DRACOLoader`, `KTX2Loader` ou `MeshoptDecoder` selon les extensions réellement utilisées.

## Matériaux
- Base color : espace sRGB.
- Normal, roughness, metalness, AO : données linéaires, pas de conversion sRGB.
- Vérifier les UV, tangentes, normales, mipmaps, répétition et texel density.
- Le bois, la pierre, le chanvre, le tissu et le métal doivent avoir des roughness et micro-reliefs distincts.

## Contrôle d'import
Pour chaque modèle : dimensions X/Y/Z, hauteur attendue, pivot, axe avant, échelle des parents, normales, collider, poids GPU, résolution et mémoire texture. Une transformation de parent ne doit pas masquer une mauvaise taille native sans note explicite.

## Acceptation
- [ ] Le modèle est orienté +Z et debout sur +Y.
- [ ] La bounding box correspond à sa fiche de dimensions.
- [ ] Le bas de la bounding box est au plan de contact attendu, sans flottement ni pénétration excessive.
- [ ] Le pivot et les colliders coïncident avec la fonction de l'objet.
- [ ] Les normal maps et textures de données gardent un espace colorimétrique linéaire.
- [ ] Les extensions de compression sont décodées par le loader correspondant.
