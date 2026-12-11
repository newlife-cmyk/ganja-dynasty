# Architecture vivante — Ganja Dynasty

**Version documentée :** `0.12.3-preview.12` (candidate source; build complet non validé). Source détaillée : `docs/architecture/current-system-map.md`.

## Stack
- Application : React 19, TypeScript strict, Vite 7.
- Monde 3D : Three.js 0.186, React Three Fiber 9.4, Drei 10.7.
- Physique : Rapier 2.2 ; état/UI : Zustand 5.
- Tests : Vitest 3 + scripts Node d'acceptation et d'audit.

## Couches
1. **Core / UI :** `src/core`, `src/ui`. HUD, dialogues, commandes, boards, overlay F3/F8.
2. **Entités :** `src/entities` ; joueur, Bud, PNJ, routines visuelles et animation.
3. **Simulation pure :** `src/simulation` ; économie, emplois, routines, ateliers, ledger, commandes, routes, trajets, incidents.
4. **Monde :** `src/world` ; Serre 7, Basse-Rive, villages régionaux, routes, végétation, architecture.
5. **Systèmes :** `src/systems` ; assets, camera, diagnostics, input, inventory, rendering, save.

## Flux runtime
- `main.tsx` initialise diagnostics puis précharge modules/assets/DOM avant de monter React.
- `App.tsx` affiche le sas d'attente ; le Canvas n'est monté qu'après l'état ready, ou après choix explicite de secours.
- `WorldSceneBoundary` isole les scènes ; transitions différées hors pas physique.
- `Physics` utilise un pas fixe (`PHYSICS_STEP_SECONDS`). Les boucles d'économie et d'IA ne doivent pas dépendre du FPS.
- `PerformanceProbe` mesure `renderer.info`, frames, DPR réel, tier et PNJ ; il ne mesure pas directement le temps GPU.

## Monde et navigation
- Zones runtime `serre7` et `zone_verte`.
- Réseau routier : 40 nœuds, 49 segments, 22 tabliers de jonction fusionnés (état validé par le contrôle géométrique actuel).
- Déplacements piétons locaux : A* 8 directions, obstacles, prévention du corner-cutting, cache et lissage. Ce n'est pas encore un navmesh local Recast/Detour, ni un crowd solver complet.
- A* reste le fallback jusqu'à benchmark comparatif et ADR de migration.

## Simulation / communauté
- Emplois, profils métiers, bâtiments, recrutements, horaires et affectations ; test autonome couvre recommandation, emploi, trajets domicile-travail, tâche, manutention, attente et récupération.
- Commandes d'atelier persistantes : 19 recettes référencées dans l'état audité.
- Économie de plusieurs villages, commerce, caravanes/expéditions, incidents d'atelier.
- Stock physique : ledger autoritaire pour un sous-ensemble des matières et recettes ; la généralisation des lots, réservations, pertes et coproducts reste une priorité.

## Assets et préchargement
- Manifest unique `src/systems/assets/worldAssetManifest.ts` (24 textures externes, 5 groupes).
- Cottage GLB unique courant avec 24 images incorporées.
- Cache Drei/Three utilisé par les consommateurs et préchargeur.
- Logo SVG décodé en mémoire ; Manrope et DM Mono demandées explicitement via `document.fonts.load()` puis attendues avec timeout.
- Shader warm-up `compileAsync` puis quatre frames avant input.
- Cache mémoire de session != cache hors-ligne. Service worker/CacheStorage pas ajouté.
- Chaque zone sortante doit libérer les ressources qu'elle possède, mais ne jamais disposer les ressources partagées du cache global.

## Persistance
`SAVE_VERSION=14`. Sauvegarde et migration testées ; toute nouvelle donnée persistée exige version/migration explicite et tests d'anciens formats.

## Limites d'implémentation
Aucune preuve actuelle de : chaîne laboratoire cannabinoïdes complète, licences, conformité par territoire, navmesh foule final, économie régionale totalement déterministe hors écran, pipeline audio final, cache offline, profiling GPU timer.
