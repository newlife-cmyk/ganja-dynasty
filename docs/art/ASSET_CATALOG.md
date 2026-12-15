# Catalogue des assets — GANJA DYNASTY

**Inventaire du dépôt : 15 décembre 2026 · branche de référence au démarrage : `main@5bea3835`**

Ce catalogue décrit les fichiers réellement suivis par Git. Il sépare leur intégration au runtime, leurs prototypes et leurs références visuelles. Il ne constitue ni une validation artistique AAA, ni une preuve de licence externe.

## État observé

| Catégorie | Fichiers | Intégration |
|---|---:|---|
| Modèles GLB | 9 | 4 chargés directement par PlayCanvas ; 5 prototypes/outils non chargés |
| Textures PNG | 36 | 27 chargées par URL par PlayCanvas ; 9 non chargées directement par ce runtime |
| Références personnage WebP | 2 | références seulement, pas d'assets runtime |
| **Total** | **47** | empreintes Git blob conservées dans le manifeste JSON |

Le manifeste exhaustif avec chemins, tailles, SHA Git blob, générateur, usage, dimensions attendues et statut de licence se trouve dans [`asset-catalog.json`](./asset-catalog.json).

## Modèles GLB

| Asset | Taille | Triangles attendus | Usage constaté |
|---|---:|---:|---|
| `public/models/engine-preview/hemp-field.glb` | 639.9 KiB | 31 220 | prototype de test non chargé |
| `public/models/engine-preview/medieval-cart.glb` | 46.4 KiB | 2 388 | chargé par PlayCanvas de production |
| `public/models/engine-preview/oak-tree.glb` | 119.1 KiB | 6 452 | chargé par PlayCanvas de production |
| `public/models/hemp-village-cottage.glb` | 3.53 MiB | 2 418 | chargé par PlayCanvas de production |
| `public/models/sculta/courier-handcart.glb` | 42.2 KiB | 1 368 | visuel des charrettes physiques de coursiers PlayCanvas ; collision et cargo restent sur les racines métier |
| `public/models/sculta/hemp-seed-oil-press.glb` | 169.7 KiB | 6 620 | pressoir Sculta, non chargé |
| `public/models/sculta/hemp-fiber-decorticator.glb` | 65.8 KiB | 2 200 | décortiqueuse Sculta, non chargée |
| `public/models/sculta/hemp-drying-rack.glb` | 19.4 KiB | 408 | claie de séchage Sculta, non chargée |
| `public/models/sculta/hemp-storage-crate.glb` | 12.8 KiB | 96 | caisse Sculta, non chargée |

- Le cottage a des métadonnées dédiées : [5.7778,4.19,5.925] m, 8 groupes de matériaux et 24 PNG embarqués. La fiche indique une validation structurelle historique ; la validation courante passe désormais par le nouveau script CI.
- Le chêne et la charrette d'expédition sont chargés par `PlayCanvasWorldRuntime.ts`, malgré le répertoire historique `engine-preview/`. Le GLB Sculta est désormais chargé séparément pour les charrettes physiques de coursiers ; il reste en attente de revue visuelle navigateur et de calibration matérielle.
- `hemp-field.glb` est un modèle de test 5 × 7 ; il n'est pas chargé par le runtime PlayCanvas courant.
- Le dépôt ne contient pas de fichier source Blender `.blend` ni de modèle GLB dédié à Bud. Les deux WebP listés plus bas sont des références uniquement.

## Textures PBR PNG

Les textures du cottage sont générées par `tools/build_village_assets.py` ; les textures routières le sont par `tools/build_town_surface_textures.py`.

| Famille | Cartes | Résolution attendue | Directement chargée par PlayCanvas |
|---|---:|---:|---|
| Surfaces routières : cobble, gravel, packed-earth, service-track | 12 | 1024 × 1024 | oui, 12 |
| Stone, weathered-wood, thatch, hemp-plaster, iron | 15 | albedo 512 × 512 ; normal/roughness 256 × 256 | oui, 15 |
| Dark-wood, glass, linen-clay | 9 | albedo 512 × 512 ; normal/roughness 256 × 256 | non directement par URL |
| **Total** | **36** | contrôlé par le validateur CI | **27** |

Convention colorimétrique du runtime : albedo/base-color en sRGB ; normal et roughness en données linéaires. Dans le matériau PlayCanvas, la roughness map est affectée à `glossMap` avec `glossInvert=true`.

Le catalogue conserve la liste individuelle des fichiers suivis et leurs empreintes exactes. Les neuf PNG non chargés par URL ne doivent pas être supprimés : ils peuvent encore servir à la voie de rollback Three et aux textures embarquées dans le cottage.

## Références Bud

- `references/character/bud-closeup.webp` — 251.4 KiB ; usage de référence seulement ; auteur, source originale et licence non consignés.
- `references/character/bud-full-body.webp` — 241.9 KiB ; usage de référence seulement ; auteur, source originale et licence non consignés.

Ne pas intégrer ces images dans la distribution comme modèles/textures du jeu tant que les droits et la provenance ne sont pas documentés.

## Validation automatisée

`npm run assets:validate` exécute :

1. tests unitaires du parseur GLB/PNG/WebP en Python standard ;
2. validateur historique du cottage et de ses textures embarquées ;
3. nouveau validateur de l'inventaire complet.

Le validateur vérifie la signature/longueur/chunks GLB v2, bufferViews/accessors, références matériaux/images/textures, triangle counts attendus, CRC et décompression PNG, signature RIFF/WebP, existence des chemins, tailles, Git blob SHA-1 et correspondance entre URLs du runtime PlayCanvas et entrées `runtime=true` du catalogue. Il imprime également le SHA-256 courant de chaque fichier validé.

Cette vérification structurelle ne prouve pas le rendu dans un navigateur, l'apparence, la qualité des animations, les performances GPU, la compression ni la licence d'une source externe. La preuve visuelle reste NOT RUN tant qu'une capture déterministe sur navigateur n'est pas jointe.

## Dettes visuelles identifiées

1. Bud n'a pas encore de modèle hero GLB/squelette de production documenté dans le dépôt.
2. Le chêne et la charrette utilisés par le runtime restent des prototypes procéduraux.
3. La parcelle de chanvre GLB existe comme ressource de test, mais la scène PlayCanvas utilise actuellement ses données de culture/projections et ne charge pas ce modèle.
4. Le terrain du runtime PlayCanvas est actuellement une surface plane couvrant les limites du monde ; le terrain heightfield/relief n'est pas encore intégré.
5. Le cottage reste le seul bâtiment GLB de production listé ici ; d'autres volumes restent construits par géométrie procédurale du runtime.
6. Aucun registre de licence externe ou d'auteur individuel n'est disponible pour les deux références Bud.

## Règles d'intégration

- Les sources/générateurs restent distincts des exports ; ne pas remplacer les GLB actuels sans captures et contrôles de compatibilité.
- Toute nouvelle ressource reçoit un ID stable, une provenance, une licence documentée, un hash Git, un profil de validation et un statut runtime explicite.
- Aucun URL externe ne doit devenir une dépendance de chargement du jeu.
- Les optimiseurs Draco/Meshopt/KTX2 ne sont activés qu'après vérification des décodeurs sur PlayCanvas 2.24.4 et comparaison visuelle/mémoire.


## Kit Sculta paramétrique — hors runtime

Les cinq modèles supplémentaires sous `public/models/sculta/` sont générés depuis les sources modifiables `assets/sculta/models/*.sculta` avec `sculta-3d@0.4.6`. La CI valide la géométrie en mode strict (`WT=ok`, `NM=0`), la structure glTF 2.0, les buffers embarqués, les matériaux PBR et les empreintes.

Ils sont inventoriés comme `runtime=false` : les URLs préparées dans `scultaModelManifest.ts` ne sont pas encore utilisées par `PlayCanvasWorldRuntime.ts`. Cette distinction évite de confondre présence dans le dépôt et chargement réel dans le jeu. Les aperçus et plans SVG sont produits dans les artefacts du workflow Sculta ; une validation visuelle dans la scène PlayCanvas reste à faire.
