# NEXT TASK — Migration complète du renderer vers PlayCanvas

## Décision actuelle

- Version applicative : `0.12.3-preview.47`.
- Branche dédiée : `feature/playcanvas-production-migration`.
- Moteur cible de production : **PlayCanvas Engine 2.24.4**.
- Three.js/R3F/Drei/Rapier restent temporairement intégrés comme référence visuelle et solution de repli ; aucune nouvelle fonctionnalité graphique ne doit être développée uniquement pour Three pendant cette migration.
- Le renderer par défaut reste Three sur `main` jusqu'à la matrice de parité complète. Ne pas fusionner ni basculer le démarrage public avant acceptation.
- Sauvegardes : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`, inchangées.

## État réel de la migration

<badge>Partielle — non certifiée production</badge>

Déjà porté dans la branche :
- Runtime PlayCanvas autonome, WebGPU puis fallback WebGL2, AppBase, BatchManager, CameraFrame, DynamicSky/IBL, PBR, ombres, TAA/SSAO/Bloom, DPR adaptatif, qualité Low/Balanced/High et métriques.
- Pont de snapshots read-only depuis Zustand et `PhysicalWorldState`, sans création de stocks, jobs, résidents ou positions fictives.
- Projection des vrais acteurs physiques, objets au sol, conteneurs, workstations et réservations.
- Projection du roster PNJ depuis les mêmes postes et affectations validés que le monde R3F ; positions de foyer/travail dérivées de `residentTravel`.
- Projection des cultures depuis leurs `PhysicalCropEntity` et les vraies positions `PhysicalCropPlot`.
- Layout régional repris depuis `ROAD_EDGES`, `VILLAGE_BUILDINGS`, `BASSE_RIVE_WORKSHOPS`, `VILLAGE_PLOTS`, `OPEN_WORLD_BOUNDS` et `WORLD_REGIONS`.
- Forêt régionale déterministe reprise de `createWorldForestLayout`, qui respecte le graphe de routes et les noyaux de villages.
- Tests de parité des snapshots et du layout régional ; CI dédiée.

Pas encore reproduit ou pas encore certifié :
- Contrôles du joueur, déplacement, saut, sprint, gamepad et caméra follow/collision.
- Rigs PNJ complets, animations de locomotion/travail, IK, poses d'outils, interactions de conversation et crowd avoidance animée.
- Colliders monde, portes, charrettes et physique Rapier standalone ; les marqueurs actuels sont des proxies, pas des corps physiques.
- Picking/raycast fiable et conversion des interactions PlayCanvas en commandes métier autoritaires.
- HUD et UI complète, inventaires, dialogues, menus, transitions de zones et portails.
- Synchronisation des positions de travail, voyages A*, transports et animations de charrette au tick logique.
- Save/load, hydratation, reprise après perte de device et transitions de scènes.
- Terrain heightfield, chunks/HLOD/streaming, végétation haute fidélité, intérieurs, météo, VFX et audio spatial.
- Tests Firefox/Chrome sur GPU matériels, WebGPU matériel, WebGL2 matériel, pertes/restaurations de contexte et comparatifs de performance avec la scène identique.

## Prochaine priorité — tranche A : contrôles et caméra du joueur

Objectif :
- Le joueur Bud doit être piloté dans PlayCanvas avec les mêmes touches, gamepad, accélération, sprint, saut, limites monde, collision et orientation que le contrôleur actuel.
- La caméra suit Bud, garde le comportement d'orbit/zoom et les règles d'occlusion.
- Les inputs ne changent jamais directement l'inventaire, les stocks, le temps ou les jobs : ils appellent les commandes existantes.
- Les positions utilisées par les commandes et sauvegardes restent dans le modèle autoritaire ; le moteur ne devient pas une seconde source de vérité.

Fichiers à examiner :
- `src/entities/player/Player.tsx`
- `src/systems/camera/FollowCamera.tsx`
- `src/systems/input/`
- `src/simulation/physicalWorldCore.ts`
- `src/core/store.ts`
- `src/engine/playcanvas/PlayCanvasWorldRuntime.ts`
- `src/engine/playcanvas/PlayCanvasMigrationPreview.tsx`

Skills nécessaires :
- `playcanvas-engine-migration`
- `world-rendering-and-performance`
- `authoritative-gameplay-backend`
- `physical-world-items-and-interactions`
- `npc-ai-and-navigation`
- `quality-engineering-and-release`
- source modules `architecture_jeu`, `tests_et_debug`, `animation_et_feedback`, `navmesh_et_pathfinding`, `pathfinding_crowds`.

Critères d'acceptation :
1. Bud est le même acteur persistant `bud`, pas une entité visuelle dupliquée.
2. Déplacement clavier/gamepad, sprint et caméra testés dans Chromium.
3. Collisions contre les mêmes obstacles/layouts que la navigation ; aucune traversée de mur/route.
4. Une interaction déclenche une commande métier existante et son identifiant d'événement, sans mutation locale du renderer.
5. Vitest, TypeScript strict, `npm run build:netlify`, tests PlayCanvas runtime et smoke navigateur PASS.
6. Test de save/reload et transitions de zones sans perte de position/inventaire.

## Tranches suivantes

B. PNJ, itinéraires et animations :
- importer le roster complet et les routines; interpolation visuelle du trajet A* persisté; crowd/LOD; poses de travail.
- garder jobs, destinations, rendez-vous et horaires dans la simulation.

C. Monde et interactivité :
- colliders bâtiments/portes/obstacles, picking d'entités par `entityId`, raycast d'interaction, fenêtres HUD/dialogues.

D. Logistique et physique :
- Rapier standalone après étude des APIs; charrettes, roues, cargo/ItemEntity et collision, sans réutiliser `@react-three/rapier` via R3F.

E. UI, transitions et persistance :
- overlay HUD, menus, interactions, sauvegardes v14, transitions et récupération device.

F. Performance et contenu final :
- terrain/chunks/HLOD, végétation, intérieur, PBR, animation, lumière, audio, profiling matériel, comparaison frame time/VRAM/draws.

## Commandes de validation

```bash
npm ci --include=dev
npm run context
npm run check:skills
npm run check:playcanvas-world-snapshot
npm run check:playcanvas-world-layout
npm test -- --reporter=dot
npx tsc -b --pretty false
npm run build:netlify
```

CI : `.github/workflows/playcanvas-production-migration.yml`.

## Règles strictes

- Aucun switch par défaut, suppression de Three/R3F ou merge sur `main` sans parité de toutes les fonctions essentielles.
- Ne jamais déplacer un bâtiment ou un objet gameplay pour arranger uniquement le rendu.
- Ne jamais inventer de positions de résidents, stocks, états de cultures ou véhicules.
- Toute transaction, récolte, transport, interaction et progression reste portée par les commandes métier.
- Garder `SAVE_VERSION=14`, tests et migration de sauvegarde compatibles.
- Une preview Chromium/SwiftShader n'est pas une certification sur GPU matériel.
