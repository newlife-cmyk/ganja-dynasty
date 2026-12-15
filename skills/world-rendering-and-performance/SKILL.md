---
name: world-rendering-and-performance
description: "Guide le rendu 3D PlayCanvas de production, le monde, les matériaux, la caméra, collisions, LOD, éclairage, végétation et profilage. À utiliser pour une modification de rendu, monde visible ou performance temps réel ; Three/R3F/Rapier ne concerne que le rollback explicite."
metadata:
  project: ganja-dynasty
  skill_version: "1.0"
---

# World Rendering and Performance

## Quand activer ce skill

Active-le pour une scène PlayCanvas, une géométrie 3D, un matériau, une caméra, des collisions, le streaming de zones, le LOD, l'éclairage ou une optimisation CPU/GPU. Les systèmes R3F/Three/Rapier ne sont concernés que par le rollback explicite.

## Stack et runtime de production

- Renderer de production par défaut : PlayCanvas Engine 2.24.4, WebGPU tenté en premier puis WebGL2 fallback. Vérifier le backend réellement créé dans les diagnostics.
- Three.js 0.186 / React Three Fiber 9 / Rapier 2.2 / Drei 10 restent uniquement accessibles via le rollback explicite `?renderer=three-legacy`; aucune nouvelle fonctionnalité ne doit être développée sur cette voie.
- React 19 conserve l'UI; TypeScript/Zustand conserve l'autorité sur économie, emplois, navigation, stocks, ItemEntity, commandes et sauvegardes.
- PlayCanvas projette les snapshots et les transforms; ne jamais supposer une parité complète des animations, charrettes, collisions, zones ou restauration device sans preuve de test.
- Pour toute modification du runtime, lire `../playcanvas-engine-migration/SKILL.md`, `../engine-runtime-device-and-renderer-parity/SKILL.md` et l'ADR 0004.
- Vérifier les versions installées et les signatures de l'API du pin exact avant toute modification.

## Frontière simulation / rendu

- La simulation décide des états, stocks, tâches et événements.
- Les composants 3D affichent/interpolent ces états.
- Une animation de chargement ne débite pas de stock; une caisse visuelle n'est pas une marchandise possédée.
- Le rendu peut s'agréger selon le LOD, mais ne détruit pas les engagements ni les objets persistants.

## Modules à lire

- `../../src/ui/App.tsx`, `WorldSceneBoundary.tsx`.
- `../../src/world/` pour les quartiers, villages, routes, terrains, végétation, architecture et transitions.
- `../../src/entities/player/` et `../../src/entities/npcs/` pour personnages.
- `../../src/systems/camera/` pour suivi et occlusion.
- `../../src/systems/diagnostics/` et `PerformanceOverlay.tsx` pour diagnostics.
- `../../src/systems/assets/scaleContract.ts` pour l'échelle.
- `../../public/models/` et `../../public/textures/` pour les assets intégrés.

## Contrats de rendu

1. Conserver 1 unité monde = 1 mètre, Y up, pivots documentés.
2. Partager géométries/matériaux et utiliser instancing/batching selon mesures; ne pas créer un système complet de PNJ par habitant.
3. Les colliders, pivots, portes et sols sont séparés des meshes visuels et alignés sur les vrais repères d'échelle.
4. L'accès aux bâtiments et les mouvements restent validés par tests spatiaux; un mesh plausible peut bloquer le joueur.
5. Les transitions de zone préparent et valident la destination avant de rendre le contrôle.
6. La scène récupère d'un asset absent ou d'une sous-scène en erreur sans cacher le diagnostic.
7. Les objets affichant un stock lisent le lieu/lot correspondant dans le modèle métier.
8. Les textures albedo sont sRGB; normal/roughness/AO sont data linéaires. Dans PlayCanvas, les maps roughness utilisent `glossMap` avec `glossInvert=true`.
9. Le renderer ne change jamais les tâches, transactions, stocks, emplois ou sauvegardes.

## Performance

Mesurer avant d'optimiser : FPS, CPU, GPU si disponible, draw calls, triangles, textures, mémoire, nombre de PNJ, LOD, navigation et simulation. Utiliser instancing, batching, culling, pooling et LOD seulement lorsque la mesure justifie le changement.

Ne pas déclarer une optimisation gagnante avec une simple inspection du code. Comparer une scène de référence, un même scénario et des conditions reproductibles.

## Qualité adaptative et backends

- Runtime historique : `src/systems/rendering/adaptiveGraphics.ts` et `AdaptiveGraphicsController` pilotent le DPR/LOD R3F. L'ancien comportement peut couper les ombres directionnelles en tier low; ne pas transposer ce choix au renderer PlayCanvas.
- Runtime PlayCanvas de migration : le DPR est plafonné au démarrage puis réconcilié; le statut doit publier DPR cible et DPR réellement appliqué.
- PlayCanvas conserve l'ombre solaire dans les trois profils compatibles : Low 1 cascade/1024, Balanced 2/2048, High 4/2048. Adapter le profil après benchmark réel, pas en supprimant simplement la lumière.
- Les paliers automatiques ne changent jamais simulation ni collisions. Toute règle de culling reste visuelle et restaure les détails quand le budget le permet.
- Dans PlayCanvas, les trajets résidentiels sont calculés/cachés hors de la boucle frame et la boucle centrale ne fait qu'interpoler les poses visuelles. Ne pas ajouter un callback moteur par avatar. Les états de portage/travail/repos viennent des snapshots persistés et n'exécutent aucune recette. Le rollback Three conserve son implémentation historique par avatar; ne pas la recopier.
- Le ciel PlayCanvas est assuré par `DynamicSkyEffect` et son IBL; il ne doit pas être combiné avec le volumetricFog CameraFrame sans décision/validation dédiée.
- Lire `docs/research/aholo-viewer-performance-review.md` avant toute dépendance `@manycore/aholo-viewer`. Aholo est un renderer 3DGS/mesh distinct; ne pas l’imbriquer comme s’il partageait automatiquement le renderer, la scène ou les ressources.

## Vérifications utiles

- `node tools/verify-playcanvas-migration.mjs`
- `node tools/verify-visual-animation-budget.cjs`
- `node tools/verify-adaptive-graphics.cjs`
- `node tools/verify-project-regressions.mjs` (transpilation syntaxique, pas build)
- `node tools/verify-road-geometry.mjs`
- `node tools/verify-logistics-layout.mjs`
- `node tools/verify-world-dressing.mjs`
- `node tools/verify-world-forest.mjs`
- `npm run assets:validate`
- navigateur/WebGL réel pour les changements de rendu lorsque l'environnement le permet.

## Références

- [Setup moteur](../../docs/archive/legacy-skills/00-engine-setup.md)
- [Caméra](../../docs/archive/legacy-skills/01-camera.md)
- [Animation](../../docs/archive/legacy-skills/02-animation.md)
- [Contrôleur joueur](../../docs/archive/legacy-skills/03-player-controller.md)
- [Conception du monde](../../docs/archive/legacy-skills/11-world-design.md)
- [Optimisation](../../docs/archive/legacy-skills/12-performance-optimization.md)
- [Échelle du monde](../../docs/archive/legacy-skills/20-world-scale-audit.md)
- [Architecture de village](../../docs/archive/legacy-skills/22-village-architecture.md)
- [LOD et collisions de terrain](../../docs/archive/legacy-skills/29-town-lod-ground-collisions.md)
- [Rendu ville et proxys](../../docs/archive/legacy-skills/30-city-render-and-workshop-proxies.md)
- [Récupération runtime](../../docs/archive/legacy-skills/31-startup-resilience-and-asset-fallback.md), [démarrage runtime](../../docs/archive/legacy-skills/32-runtime-startup-and-recovery.md)

## Le renderer n'est qu'une projection

Chaque mesh interactif est associé à un `entityId`. Le rendu, l'instancing et le LOD peuvent changer la représentation, jamais le parent, le stock, la possession, le job ou le cargo. Un objet porté suit un socket et un conteneur métier ; un stockage peut être représenté par une pile instanciée avec mapping d'IDs. Aucun `useFrame` ne décide de consommation/production. Lire [authoritative-gameplay-backend](../authoritative-gameplay-backend/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Séparer simulation LOD et render LOD ; les représentations groupées des stacks gardent leur mapping ID et le world state reste correct si une zone est déchargée.


## Profilage et optimisation end-to-end — fusion du pack GPT

La surface de production est PlayCanvas. Le renderer Three/R3F n'est qu'un rollback explicite, pas la cible des nouvelles fonctionnalités. Le front matter et les déclencheurs de ce Skill couvrent désormais PlayCanvas autant que les systèmes legacy.

Mesurer, avant modification, frame time, CPU/GPU si disponibles, draw calls, triangles, instances actives, mémoire textures/meshes, GC, réseau, nombre d'Entities visibles et durée des ticks de simulation. Identifier le goulot avant de choisir une technique.

- Rendu : instancing, réutilisation matériaux, LOD, frustum culling, chunking, compression texture et budget ombres ; préserver culling et frontières d'interaction.
- Simulation : scheduler central, tick contrôlé, détails par distance, décisions event-driven, batch et villages lointains agrégés ; jamais une IA complète par NPC à chaque frame.
- Streaming : charger le gameplay essentiel, puis cellules proches et détails distants ; définir unload/cleanup et éviter redécodage ou ressources GPU dupliquées.
- Qualité : profils mesurables, effets explicités sur résolution, ombres, végétation, distance, VFX et détail NPC.

Comparer même scène, save/seed, caméra, parcours, viewport, DPR, backend et durée avant/après. Consigner compromis visuels. Sans profiler ou GPU matériel, marquer une idée comme hypothèse et non comme optimisation prouvée.

Pour shader/material, charger [playcanvas-shader-debugging](../playcanvas-shader-debugging/SKILL.md), puis les Skills officiels adaptés. Pour optimisation draw calls, charger `.agents/skills/reduce-draw-calls/SKILL.md` ; pour captures, `.agents/skills/verify-pixels/SKILL.md`.
