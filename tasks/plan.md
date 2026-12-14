# Plan de migration complète — PlayCanvas production

## Objectif

Faire de PlayCanvas Engine 2.24.4 le renderer de production de Ganja Dynasty v0.12.3-preview.47, puis supprimer Three.js / React Three Fiber uniquement après la parité fonctionnelle et visuelle documentée.

Le jeu doit conserver un seul backend de gameplay local et autoritaire : Zustand/TypeScript, commandes transactionnelles, A*, ItemEntity, ContainerEntity, work orders, économie, sauvegardes. PlayCanvas est responsable du canvas, de la représentation 3D, des entrées, de la caméra, des colliders/physique temps réel, du picking et des projections visuelles. Il ne devient jamais une deuxième simulation métier.

## Décisions architecturales

- PlayCanvas 2.24.4 reste la version épinglée pendant la migration.
- WebGPU est demandé en priorité ; WebGL2 est le fallback. Les résultats sont étiquetés avec le backend réellement initialisé.
- AppBase et les systèmes/handlers nécessaires restent enregistrés explicitement afin de conserver le tree-shaking.
- React conserve le HUD, dialogues, menus, overlays et accessibilité ; le canvas PlayCanvas est une surface de rendu, non une application parallèle.
- Un mapping stable `renderEntity/instance → entityId` relie toute représentation sélectionnable à la simulation.
- Les contrôles utilisent les commandes et contrats de mouvement existants ; les positions persistées restent sur le même acteur `bud`.
- SAVE_VERSION=14 et physicalWorld.schemaVersion=1 restent inchangés.
- Three/R3F/Rapier restent une référence de comparaison et un rollback jusqu'au gate final.

## Matrice de parité / tâches

### Phase A — Stabiliser le bootstrap, device et Bud

- [ ] A1. Corriger la CI de migration : route/ACTIVE_TASK cohérents, preuve Browser JSON persistée avant la capture, capture facultative non bloquante.
- [ ] A2. Certifier le backend WebGL2 logiciel de fallback dans Chromium ; garder WebGPU hardware comme validation séparée.
- [ ] A3. Certifier contrôles clavier, gamepad, sprint, saut, atterrissage, caméra orbitale, collisions sol/limites/obstacles et synchronisation actor `bud`.
- [ ] A4. Portage du rig Bud réel : silhouette, tête botanique, yeux/bouche, hoodie/casque, sockets, matériaux et expressions ; supprimer les primitives proxy.
- [ ] A5. Animation Bud : idle, walk/run, jump/fall/land, turn, tool-use et interactions ; synchroniser sur le contrôleur réel, pas sur un oscillateur cosmétique.

**Checkpoint A :** Chromium PlayCanvas WebGL2 et WebGPU lorsque matériel disponible ; aucun JS error ; movement/jump/collision testés ; position sauvegardée et rechargée identique ; capture visuelle validée.

### Phase B — PNJ, routines et animation

- [ ] B1. Importer tous les résidents depuis les snapshots autoritaires avec mapping ID stable, homes/workplaces et destination.
- [ ] B2. Remplacer les sphères/proxies par les rigs/avatars réels ; profils visuels par profession/life stage.
- [ ] B3. Porter le système d'animation : idle, marche, course, portage, conversation, travail atelier, agriculture, repas, outils, fatigue/mood.
- [ ] B4. Interpoler les chemins A* et les trajectoires `residentTravel` sans recalcul métier dans la frame loop.
- [ ] B5. Ajouter LOD animation/crowd et pooling ; décharger un mesh ne doit jamais supprimer acteur, job, cargo, réservation ou échéance.

**Checkpoint B :** roster complet, mêmes IDs et mêmes destinations que Three; animations conditionnées par l'activité réelle; aucun PNJ statique ou téléporté pour simuler le travail; A* inchangé.

### Phase C — Géométrie du monde et physique

- [ ] C1. Terrain heightfield / chunks issus des données du monde ; hauteur, normales, matériaux et surfaces physiques concordants.
- [ ] C2. Remplacer les shells de maisons/ateliers par les modèles finaux existants ; préserver transforms, scale, yaw, portes, toits, intérieurs.
- [ ] C3. Colliders dédiés pour bâtiments, murs, ouvertures, portes, meubles, ateliers, routes, ponts et obstacles ; valider les accès façades.
- [ ] C4. Végétation/arbres/cultures en instancing et LOD ; vents, ombres et interactions de récolte depuis le snapshot.
- [ ] C5. Carrières, fours, slaker, broyeurs, serres, fermes, machines, buffers, ItemEntity et stocks visuels exacts.

**Checkpoint C :** pas d'intersection route-bâtiment, accès utilisables, collisions identiques au layout authoré, aucun collider dérivé des LOD, tests géométrie et navigation verts.

### Phase D — Interaction physique et commandes

- [ ] D1. Picking/raycast depuis PlayCanvas ; résultat converti vers un target/entityId déterministe.
- [ ] D2. Raycast interactif pour ItemEntity au sol, ContainerEntity, ateliers, portes, récoltes, PNJ et panneaux.
- [ ] D3. Connecter chaque action à la commande existante (ramasser, déposer, utiliser, ouvrir, démarrer, récolter, construire, parler, acheter/vendre).
- [ ] D4. Affordances contextuelles et feedback de refus ; aucune action visuelle ne modifie localement la simulation.
- [ ] D5. Mapping des instances/meshes vers plusieurs IDs d'items lorsqu'un stockage est instancié ou agrégé.

**Checkpoint D :** tests success/fail/range/LOS/duplicate/replay/save ; transactions et stocks identiques avec renderer actif ou arrêté.

### Phase E — UI, transitions et persistance

- [ ] E1. Raccorder HUD, inventaire, hotbar, dialogues, quêtes, craft, marché, cartes, tableaux d'atelier, diagnostics et menus.
- [ ] E2. Rendre le HUD réactif aux snapshots Zustand, sans deuxième source d'inventaire ou de progression.
- [ ] E3. Porter les transitions Serre 7 ↔ Basse-Rive ↔ Val-Morne ↔ Hautes-Tiges, portails, téléportation logique et streaming.
- [ ] E4. Save/load v14, reprise du joueur, inventaire, items au sol, PNJ, work orders, réservations, véhicules et destinations.
- [ ] E5. Device lost/restored, rechargement d'assets, shader warm-up et recovery ; une panne du renderer ne détruit pas la sauvegarde.

**Checkpoint E :** parcours joueur complet, transitions, save/reload, reprise après perte GPU, aucun item dupliqué/perdu et aucun job annulé.

### Phase F — Monde ouvert, présentation et audio

- [ ] F1. Cell streaming et HLOD par région/chunk ; conserver les agents distants dans la simulation.
- [ ] F2. Intérieurs de bâtiments, cutaways, fenêtres, lumière intérieure, mobilier et props.
- [ ] F3. Météo, cycle jour/nuit, ciel, nuages, pluie, eau, vent, particules et feedback visuel.
- [ ] F4. Audio spatial par biome/heure/atelier/outil, déclenché par eventId et libéré sur transition.
- [ ] F5. Compression/streaming GLB et textures (KTX2/Basis/Draco/Meshopt) seulement après vérification du decoder, de la qualité et de la VRAM.

**Checkpoint F :** entrées/sorties répétées de cellules, aucune perte d'état, captures de référence, audio/VFX et ressources GPU sous budget.

### Phase G — Comparaison et bascule de production

- [ ] G1. Matrice de parité signée par domaine : World, Player, NPC, Physics, Interaction, UI, Save/Load, Streaming, Audio, Visuals.
- [ ] G2. Exécuter les mêmes seeds/scénarios/caméras/durée sur Three et PlayCanvas.
- [ ] G3. Comparer FPS moyen, frame p50/p95, CPU, GPU si exposé, draw calls, triangles, textures, VRAM, mémoire et temps d'initialisation.
- [ ] G4. Tester Chrome/Firefox, WebGPU matériel et WebGL2 matériel, contexte refusé/perdu/restauré.
- [ ] G5. Basculer le renderer par défaut vers PlayCanvas via un commit dédié et un rollback documenté.
- [ ] G6. Après une période de validation seulement, retirer Three/R3F/Drei/Rapier si aucune fonctionnalité métier/visuelle ne les référence encore.

**Gate final :** tous les systèmes essentiels PASS ; aucun NOT RUN/BLOCKED dans le parcours critique ; aucune migration save ; tests, Netlify, runtime GPU matériel, comparaison et rollback démontrés.

## Risques et protections

| Risque | Protection |
|---|---|
| Le renderer écrit dans la simulation | snapshot read-only, commandes typées et tests renderer off/on |
| Identifiants perdus avec instancing/LOD | mapping instance → entityId ; snapshots stables |
| Collision différente du layout | contrats collider indépendants des meshes/LOD, tests routage/façades |
| Rendu haut de gamme trop coûteux | profiles Low/Balanced/High, mesures CPU/GPU/VRAM |
| WebGPU pilote fragile | fallback WebGL2 testé et backend rapporté |
| Bascule prématurée | Three conservé tant que tous les gates ne passent pas |
| Perte de save | SAVE_VERSION=14, tests JSON round-trip et backup; aucune migration graphique |

## Validation à chaque tranche

`npm run context`, `npm run check:skills`, tests Vitest ciblés, `npx tsc -b --pretty false`, `npm run build:netlify`, test Chromium PlayCanvas (WebGL2), puis capture et console/runtime. Pour les phases UI/interaction/persistance, ajouter tests d'intégration de commandes et de save/load.

