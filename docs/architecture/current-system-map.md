# Cartographie système — état courant

**Version :** `0.12.3-preview.11` (candidat source, build non vérifié). Les descriptions indiquent le code présent, pas la cible à terme.

## Arbre des responsabilités

| Dossier | Responsabilité | Fichiers d'entrée |
|---|---|---|
| `src/core/` | modèle d'état et types globaux | `store.ts`, `types.ts` |
| `src/data/` | données de dialogues/quêtes | `dialogues.ts`, `quests.ts` |
| `src/entities/` | joueur, Bud, PNJ, rigs et mouvements | `Player.tsx`, `Botanist.tsx`, `Scavenger.tsx`, `VillagerAvatar.tsx` |
| `src/simulation/` | économie, emploi, routes, ordres, ledger et logistique | `villageEmployment.ts`, `npcRoutines.ts`, `workshopOrders.ts`, `materialLedger.ts`, `roadRouting.ts` |
| `src/systems/assets/` | manifeste, chargement, matériaux et préchargement | `worldAssetManifest.ts`, `startupPreloader.ts` |
| `src/systems/rendering/` | qualité adaptive, LOD, animation et renderer | `AdaptiveGraphicsController.tsx`, `NpcAnimationSystem.tsx` |
| `src/systems/diagnostics/` | F3/F8, rapport, audit géométrique et WebGL | `PerformanceProbe.tsx`, `gameDiagnostics.ts` |
| `src/systems/save/` | persistance locale et migrations | `saveGame.ts` |
| `src/world/` | zones, routes, champs, végétation et bâtiments | `Greenhouse.tsx`, `GreenDistrict.tsx`, `RegionalVillages.tsx` |
| `src/ui/` | application, HUD, loading, boards et diagnostics | `App.tsx`, `AssetLoadingScreen.tsx`, `HUD.tsx` |

## Zones et flux
- `serre7` : première zone, serre/transition d'introduction.
- `zone_verte` : Basse-Rive et environnement régional ; points et villages accessibles par le réseau de caravanes/arrivées.
- Le joueur reste dans un `Canvas` R3F ; les interfaces HTML sont superposées.
- Les transitions changent de zone via un gate différant la mutation hors du pas physique.

## Préchargement avant jeu
`main.tsx` appelle `preloadGameSession()` avant le montage de React. Le sas observe les modules code, les assets Three/Drei et les assets DOM. Le manifeste comprend cinq groupes (24 textures externes) et le GLB de cottage, dont le GLB embarque 24 images. Les modules des deux zones et les composants lazy joueur/PNJ/caméra sont importés avant le Canvas. Le logo SVG est décodé et les polices sont attendues avec délai borné. À l'état ready, le Canvas compile les shaders avec `compileAsync` puis attend quatre frames.

Le cache Drei est mémoire de page. Les fichiers peuvent aussi être dans le cache HTTP navigateur, mais aucune stratégie CacheStorage/service worker n'est déclarée. L'upload GPU est distinct du téléchargement/décodage et se produit avec le renderer.

## Navigation
- Routage régional par graphe routier.
- A* piéton local à 8 directions avec solides, entrée, cache et lissage.
- Tests existants valident les chemins de 40 résidents et les segments de route.
- Navmesh et crowd avoidance Recast/Detour ne sont pas encore intégrés.

## Résident et production
Les systèmes emploi/routine/commande/production/logistique sont présents et validés par scripts spécialisés. La généralisation de tous les bâtiments en producteurs de tâches, tous les matériaux en lots physiques et la simulation d'économie lointaine à faible fréquence restent des chantiers.

## Filière chanvre
Les sources actuelles représentent déjà les fibres, textiles, papier, matériaux, graines/huiles et certains produits artisanaux. Le ledger physique est partiel : certaines sorties fibre/fil/toile sont autoritaires. La traçabilité universelle, la chaîne CBD/laboratoire et la conformité territoriale restent à concevoir.

## Diagnostic et performance
F3 échantillonne les compteurs renderer (`calls`, triangles, géométries, textures), frames et DPR réel. `controllerMs` ne mesure que le callback enregistré du contrôleur physique ; pas le coût JS total ni GPU. Le rapport preview.10 montre ~49.9 FPS moyens et DPR 1.3 persistant avec tier low : voir `../../MEMORY.md`.

## Préchargement de session — preview.11

`main.tsx` déclenche le préchargement avant `createRoot`. Les deux zones jouables et leurs chunks lazy, les 24 textures PBR externes, le cottage GLB et ses textures intégrées, le logo SVG, Manrope et DM Mono sont préparés avant le Canvas. Le démarrage attend `compileAsync` et quatre frames avant les contrôles. Les détails et limites figurent dans `MEMORY.md` et `docs/adr/0002-preload-entire-playable-session.md`.
