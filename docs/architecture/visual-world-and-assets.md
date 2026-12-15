# Architecture — Monde visuel, bâtiments et pipeline d'assets

**État observé au 15 décembre 2026 :** `main@bf810bee` (base de la tranche d'intégration Sculta), jeu `0.12.3-preview.49`, React 19, TypeScript/Zustand, PlayCanvas Engine 2.24.4 par défaut. Three.js/R3F/Rapier ne restent accessibles que par rollback explicite `?renderer=three-legacy`.

Ce document décrit l'architecture et les ressources réellement présentes. Les intentions artistiques restent des objectifs, pas des preuves de qualité déjà atteinte.

## 1. Renderer et frontières d'autorité

- `src/engine/playcanvas/PlayCanvasWorldRuntime.ts` construit la scène 3D de production. WebGPU est tenté d'abord ; WebGL2 sert de fallback. Les diagnostics doivent rapporter le backend réellement créé.
- React possède le HUD et les interactions d'interface. TypeScript/Zustand et les commandes de simulation possèdent les stocks, ItemEntity, travailleurs, jobs, navigation, économie et sauvegardes.
- PlayCanvas projette les snapshots autoritaires : les meshes, collisions visuelles, animations et LOD ne fabriquent ni objets, ni positions métier, ni production.
- Le rollback Three garde son code et ses assets tant que la matrice de parité ADR 0004 n'est pas complètement validée.

## 2. État concret des ressources

Le catalogue complet, avec chemins, tailles, empreintes Git, générateurs, usages runtime et statut de licence, est dans [`docs/art/ASSET_CATALOG.md`](../art/ASSET_CATALOG.md) et [`docs/art/asset-catalog.json`](../art/asset-catalog.json).

Inventaire vérifié du dépôt :
- 9 GLB : cottage, chêne, charrette d'expédition, champ prototype et kit Sculta de cinq modèles ; quatre modèles du kit restent hors runtime.
- 36 PNG : 8 familles de matériaux pour le cottage et 4 surfaces routières, chacune avec cartes appropriées.
- 2 images WebP de référence Bud, non intégrées au runtime ; provenance/licence à confirmer avant redistribution.
- aucun fichier source Blender `.blend` ni modèle GLB Bud hero n'a été trouvé dans les fichiers suivis.

Le runtime PlayCanvas charge actuellement :
- `/models/hemp-village-cottage.glb` pour les maisons ;
- `/models/engine-preview/oak-tree.glb` pour les arbres instanciés ;
- `/models/engine-preview/medieval-cart.glb` pour les convois scénarisés ;
- `/models/sculta/courier-handcart.glb` pour le visuel des `ContainerEntity(kind=cart)` physiques ; racine, collider cinématique et cargo `ItemEntity` restent des projections séparées ;
- 27 textures PNG PBR pour routes, pierre, bois vieilli, chaume, enduit chanvre et fer.

`hemp-field.glb` existe comme prototype 5 × 7, mais n'est pas chargé par le runtime PlayCanvas courant. Le répertoire `engine-preview/` est un nom historique : le chêne et la charrette y sont, eux, consommés par le runtime de production.

## 3. État de la zone pilote

Basse-Rive est la première verticale régionale PlayCanvas réellement branchée au monde de simulation ; Serre 7 est aussi projetée dans le runtime. L'environnement comporte le cottage, des arbres et charrettes procéduraux, des textures PBR routières et architecturales, des résidents et entités physiques.

Limites constatées :
- le terrain PlayCanvas est actuellement une surface plane couvrant les limites authorées, pas encore un heightfield réaliste ;
- le cottage est le seul bâtiment GLB listé dans le catalogue ; d'autres volumes sont assemblés procéduralement ;
- le modèle de chêne et la charrette d'expédition restent des prototypes procéduraux ; la charrette de coursier Sculta est intégrée comme visuel de runtime, sans certification artistique finale ;
- aucun asset hero Bud GLB/rig complet n'est enregistré ;
- le catalogue ne revendique pas une validation visuelle AAA. Une compilation, un GLB valide ou des tests Chromium SwiftShader ne prouvent pas une fidélité artistique ou un benchmark GPU matériel.

## 4. Cohérence de civilisation

La progression médiévale → manufacturière → scientifique → cyberpunk botanique doit conserver une identité reconnaissable. Chaque époque réinterprète les mêmes fonctions (culture, stockage, transformation, vente, recherche) avec des matériaux et des langages architecturaux distincts.

- **Médiéval agricole :** pierre, bois, torchis, chaux, fibres, toiles, charrettes, ateliers ouverts et outils réparables.
- **Proto-industriel :** briques, charpentes, courroies, mécanismes visibles, conduites, entrepôts et zones de manutention.
- **Scientifique :** verre, céramique, métal, espaces propres, instrumentation et zones d'échantillonnage.
- **Cyberpunk botanique :** infrastructures de serre, éclairage horticole stylisé, réseaux de capteurs et bioprocédés abstraits.

La technologie apparaît dans la silhouette, l'organisation, la signalétique, la lumière et les animations. Ne pas plaquer des néons sur des bâtiments médiévaux pour simuler une progression.

## 5. Contrat des bâtiments et simulation

Chaque bâtiment jouable décrit emprise, fondations, hauteur, ouvertures, entrée/sortie, zone de chargement, capacité, collision, navigation PNJ, points d'interaction, sockets de marchandises et LOD. Un mesh décoratif ne vaut pas une installation de production intégrée.

La simulation est autoritaire. Les piles de sacs, balles de fibres, rouleaux, caisses et produits affichés sont des projections bornées du stock réel. Elles ne créent ni ne déplacent de ressources. Les animations de manutention suivent des jobs existants ; aucune production fictive n'est affichée en l'absence de tâche réelle.

## 6. Pipeline source → GLB → runtime

1. Conserver la source Blender ou l'outil procédural et l'export runtime séparés.
2. Documenter unités, axes, pivots, bornes, UV, noms de matériaux, collision et sockets.
3. Préparer metallic-roughness glTF : base color en sRGB ; normal, roughness, metallic, AO et masks en données linéaires.
4. Exporter GLB, valider hiérarchie, accessors, matériaux, textures embarquées et extensions.
5. Pinner générateurs/outils et conserver un manifeste avec ID, source, URL si externe, licence, auteur, date de catalogue, chemin, format, tailles, triangles, dépendances et état de validation.
6. N'activer Draco, Meshopt ou KTX2/Basis que si le décodeur est configuré sur PlayCanvas 2.24.4 et si un test visuel/mémoire démontre le bénéfice.
7. Capturer dans le vrai runtime avec caméra, viewport, backend et qualité identiques avant/après.

Le catalogue est validé en CI par `npm run assets:validate` : tests du parseur, structure GLB, référence buffer/accessor, triangles, textures PNG embarquées, fichiers autonomes, empreinte Git et concordance avec les URLs réellement chargées. Ce contrôle structurel ne remplace pas les captures visuelles.

## 7. Budget et stratégie navigateur

- Mesurer draw calls, triangles, matériaux, textures, mémoire GPU estimée et frame times sur un scénario comparable.
- Favoriser géométries/matériaux partagés, instancing, culling et LOD uniquement quand les mesures le justifient.
- Éviter allocations dans la boucle frame et mises à jour React continues.
- Garder colliders gameplay indépendants du LOD visuel.
- Réduire d'abord densité décorative, distance et qualité des ombres lointaines ; ne pas ralentir la simulation pour améliorer le FPS.
- Les budgets chiffrés sont définis sur appareils de référence, pas inventés à partir de SwiftShader.

## 8. Qualité visuelle avant revendication AAA

Un concept art, une géométrie détaillée ou un GLB valide ne prouvent pas une qualité AAA. Il faut inspection visuelle sur le runtime, captures comparatives reproductibles, cohérence des animations/collisions, tests d'échelle, mesures de performance et stabilité sur profils bas et élevés.

Sources : [Bible de production visuelle](../art-direction/visual-production-bible.md), [Catalogue des assets](../art/ASSET_CATALOG.md), [ADR 0004](../adr/0004-playcanvas-renderer-migration.md), [références de recherche](../research/RESEARCH_REFERENCES.md).


## 11. Sources paramétriques Sculta et modèles hard-surface

Le dépôt utilise désormais Sculta `sculta-3d@0.4.6` comme outil de conception externe pour les assemblages mécaniques et paramétriques. Les sources sont conservées dans `assets/sculta/models/`; le catalogue définit unités, pivots, axes et limites; les exports GLB vont dans `public/models/sculta/`. Les previews PNG et plans SVG restent des artefacts de fabrication sous `artifacts/sculta/`.

- Sculta travaille en Z-up et en mètres; son export glTF/GLB convertit le repère vertical en Y-up.
- Le pipeline utilise `eval --strict --scene` et refuse une géométrie non watertight ou non-manifold. Les pièces nommées restent distinctes dans la scène.
- La charrette, le pressoir, la décortiqueuse, la claie et la caisse forment un premier kit de contenu hard-surface; ils ne constituent pas encore l'intégralité des modèles du monde.
- `src/systems/assets/scultaModelManifest.ts` expose des URLs stables pour le futur chargement PlayCanvas.
- Aucun asset généré ne crée d'entité, inventaire, stock, recette, job, collider physique ou production. Une intégration dans le monde requiert le mapping visuel vers un vrai entityId, des colliders séparés, un contrôle d'accès/navigation et un playtest navigateur.
- Sculta est déclaré GPL-3.0-or-later par son paquet upstream; le moteur reste un outil de développement hors du bundle runtime. Voir `docs/ai/SCULTA_INTEGRATION.md`.

Ce pipeline ne remplace ni Meshy/Blender pour les formes organiques et les personnages riggés, ni PlayCanvas comme moteur d'exécution.
