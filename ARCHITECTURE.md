# Architecture active — Ganja Dynasty

**Application :** `0.12.3-preview.47`
**Renderer cible :** PlayCanvas Engine 2.24.4
**Renderer de repli/comparaison temporaire :** Three.js / React Three Fiber / Drei / Rapier
**Sauvegarde :** `SAVE_VERSION=14` · `physicalWorld.schemaVersion=1`

## Décision moteur

PlayCanvas est désormais la cible officielle du renderer de production. La migration est progressive et active sur `feature/playcanvas-production-migration`. Three.js/R3F reste présent temporairement pour la comparaison visuelle, le rollback et les systèmes pas encore portés. Le renderer par défaut de `main` ne bascule qu'après validation de toute la matrice de parité ; ne pas retirer les dépendances R3F/Rapier auparavant.

Voir `docs/adr/0004-playcanvas-renderer-migration.md` et `NEXT_TASK.md`.

## Couches et autorité

- **Interface :** `src/ui` (React 19, HUD, menus et dialogues). Elle reste au-dessus du canvas et projette l’état métier.
- **Simulation :** `src/simulation` (TypeScript pur + Zustand). Autorité pour commandes, transactions, jobs, réservations, stocks, économie, navigation et sauvegardes.
- **Entités et animation :** `src/entities`; leurs modèles, rigs et poses doivent être portés en PlayCanvas.
- **Monde et placements :** `src/world` et `src/simulation/villageLayout.ts`; données de référence pour les placements, régions, obstacles et routes.
- **Renderer cible :** `src/engine/playcanvas`; doit rester une projection read-only du backend.
- **Renderer de comparaison :** `src/world/*.tsx`, `src/entities/*.tsx`, `src/systems/camera`, R3F/Three, maintenus jusqu'à parité.
- **Physique :** Rapier est actuellement couplé à R3F via `@react-three/rapier`. Étudier le port standalone avant de choisir une autre physique ; aucune bascule arbitraire.

Les changements d'inventaire, paiements, production, transport, embauche, récolte et progression passent par les commandes transactionnelles existantes. Les meshes et animations ne créent jamais un stock, item, job ou résultat métier. Chaque `ItemEntity` garde une identité et une localisation uniques.

## Frontière de snapshot PlayCanvas

`playCanvasWorldSnapshot.ts` construit un snapshot déterministe depuis le `GameState` courant :
- acteurs physiques, items de monde, conteneurs et buffers tirés des vrais ItemEntity/ContainerEntity ;
- workstations et leur état/condition ;
- PNJ et leurs placements dérivés des affectations de travail/foyer réelles ;
- cultures physiques liées à leurs PhysicalCropPlot persistés ;
- transports régionaux et chemins routiers réels ;
- tick, version du monde, zone et métriques.

Le snapshot n'invente pas de position pour un item en container, ni de récolte, stock, position de PNJ ou transport. Le renderer lit les snapshots et ne les écrit jamais dans le backend.

`playCanvasWorldLayout.ts` adapte les sources de vérité existantes :
- `ROAD_EDGES` et leurs points/surfaces/largeurs ;
- `VILLAGE_BUILDINGS` et frontages validés ;
- `BASSE_RIVE_WORKSHOPS`, `VILLAGE_PLOTS` ;
- `WORLD_REGIONS` et `OPEN_WORLD_BOUNDS`.
La forêt réutilise `createWorldForestLayout()`, y compris ses exclusions de routes et noyaux habités.

## État de la migration

Porté partiellement : AppBase/BatchManager, device WebGPU->WebGL2, CameraFrame, DynamicSky/IBL, PBR, soleil/ombres, TAA/SSAO/Bloom, DPR adaptatif, niveaux qualité, chargement d'assets, layout régional et projections des acteurs, objets, conteneurs, ateliers, cultures et résidents.

Encore à porter/valider : contrôles et caméra de Bud, avatars/rigs/animations PNJ complètes, interpolations A*/crowd, colliders et portes, picking et commandes interactives, charrettes/Rapier, HUD/dialogues, transitions, save/load, streaming/HLOD, terrain heightfield, végétation finale, audio spatial et tests GPU matériels.

Les marqueurs actuels de PNJ/cultures/workstations sont des proxies lisibles, pas des modèles finaux ni des preuves de parité.

## Simulation et monde

- Graphe routier et A* restent l'oracle du déplacement ; le renderer ne recalculera pas de routes métier dans une boucle graphique.
- Systèmes actifs à préserver : agriculture/chanvre, graines/huile/beurre/farine/protéines, tiges/fibres/fil/cordage/papier, compost/eau, foyers/marchés/besoins, emplois/routines PNJ, ateliers, transports physiques, chanvre-chaux, carrière, concassage, combustible qualifié, calcination, extinction, broyage, instrumentation et maintenance.
- Les positions des bâtiments, routes, parcelles, obstacles et stations sont détenues par les modules de simulation/layout existants, pas par des coordonnées copiées dans le moteur.

## Sauvegardes et compatibilité

`SAVE_VERSION=14` est préservé. Aucun changement de schéma gameplay n'est nécessaire pour la migration renderer. Tout état renderer persistant doit être reconstruit depuis la sauvegarde et la simulation ; ne jamais reseeder les items consommés/perdus après changement de moteur.

## Build et qualité

Node `22.16.0`, npm `10.9.2`. Le lockfile npm v3 est commité. `npm run build:netlify` exécute TypeScript, Vite, vérification de `dist/index.html` et smoke test du serveur preview. La workflow migration est `.github/workflows/playcanvas-production-migration.yml`.

Tests essentiels :
- `npm run check:playcanvas-world-snapshot`
- `npm run check:playcanvas-world-layout`
- `npm test`
- `npx tsc -b --pretty false`
- `npm run build:netlify`

## Documentation qui fait foi

- `MEMORY.md` : contexte et état courant.
- `NEXT_TASK.md` : tranche suivante et critères d'acceptation.
- `AGENTS.md` : règles de travail.
- `GIT_HISTORY.md` : historique Git source.
- `PROJECT_AUDIT.md`, `CHECKS.md` : audits et preuves de validation.
- `skills/TASK_ROUTING.json`, `skills/ACTIVE_TASK.json` : routeur et reçu de lecture des skills.
- `docs/adr/`, `docs/architecture/`, `docs/research/` : décisions, contrats et recherche.
