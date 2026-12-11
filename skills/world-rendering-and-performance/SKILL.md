---
name: world-rendering-and-performance
description: "Guide la scène 3D, les composants React Three Fiber, Three.js, Rapier, caméra, collisions, LOD, matériaux, éclairage, végétation et profilage. À utiliser pour toute modification de rendu, monde visible, contrôleur physique ou performance temps réel."
metadata:
  project: ganja-dynasty
  skill_version: "1.0"
---

# World Rendering and Performance

## Quand activer ce skill

Active-le pour une scène, un composant R3F, une géométrie 3D, un matériau, une caméra, des collisions, le streaming de zones, le LOD, l'éclairage ou une optimisation CPU/GPU.

## Stack actuelle à vérifier

`package.json` déclare React 19, React Three Fiber 9, Three.js 0.186, Rapier 2.2, Drei 10 et Vite 7. Vérifier les versions réellement installées avant toute utilisation d'API; ne pas baser une migration sur une version non présente.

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

1. Conserver 1 unité monde = 1 mètre.
2. Partager géométries/matériaux quand pertinent; ne pas instancier au hasard un système complet de PNJ.
3. Les colliders, pivots, portes et sols doivent être alignés sur les vrais meshes et repères d'échelle.
4. L'accès aux bâtiments et les mouvements doivent être validés par les tests spatiaux; une géométrie visuellement plausible peut bloquer le joueur.
5. Les transitions de zone doivent préparer et valider la destination avant de rendre le contrôle.
6. La scène doit récupérer d'un asset absent ou d'une sous-scène en erreur sans masquer tous les défauts.
7. Les objets affichant un stock doivent lire le lieu/lot correspondant dans le modèle métier.

## Performance

Mesurer avant d'optimiser : FPS, CPU, GPU si disponible, draw calls, triangles, textures, mémoire, nombre de PNJ, LOD, navigation et simulation. Utiliser instancing, batching, culling, pooling et LOD seulement lorsque la mesure justifie le changement.

Ne pas déclarer une optimisation gagnante avec une simple inspection du code. Comparer une scène de référence, un même scénario et des conditions reproductibles.

## Qualité adaptative et Aholo Viewer

- `src/systems/rendering/adaptiveGraphics.ts` est l’autorité runtime des paliers automatiques; le composant R3F `AdaptiveGraphicsController` applique le DPR via l’état R3F et publie l’échelle LOD visuelle.
- Les paliers automatiques ne changent jamais la simulation ni les collisions. Toute nouvelle culling rule doit rester visuelle et restaurer les détails quand le budget le permet.
- Les poses cosmétiques des villageois passent par `NpcAnimationSystem` / `npcAnimationRegistry`; ne pas réintroduire un `useFrame` par avatar. Le rate limiter 30/36/45 Hz est réservé aux poses; ne pas y brancher déplacement, routines, économies ou physique.
- Le tier low désactive le shadow mapping directionnel via `shouldEnableAdaptiveShadows`; lors d'une réactivation, forcer une actualisation de la shadow map. Ne pas confondre l'arrêt des ombres avec une suppression des meshes/colliders.
- Lire `docs/research/aholo-viewer-performance-review.md` avant toute dépendance `@manycore/aholo-viewer`. Aholo est un renderer 3DGS/mesh distinct; ne pas l’imbriquer comme s’il partageait automatiquement le renderer, la scène ou les ressources R3F.

## Vérifications utiles

- `node tools/verify-visual-animation-budget.cjs`
- `node tools/verify-adaptive-graphics.cjs`
- `node tools/verify-026-rebuild.mjs` (transpilation syntaxique, pas build)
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
