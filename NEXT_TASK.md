# Prochaine tranche — Ganja Dynasty

## Base active

- Version applicative : `0.12.3-preview.48`, code/constant runtime/titre HTML synchronisés au commit `4b07682`.
- Branche de travail : feat/preview48-engine-audit-react-recovery.
- Build source vérifié : `9f8bba7282096bbf2d92513e881779cdf7bb60f8` (run 49433322583 SUCCESS) ; version preview.48 : `4b07682b7065d08591ed91dba6451c490d41debd`.
- Renderer de production : Three.js / React Three Fiber / Rapier. PlayCanvas reste opt-in ; Babylon.js est un challenger de benchmark, pas encore intégré.
- Sauvegarde : SAVE_VERSION=14 et physicalWorld.schemaVersion=1 inchangées.
- Autorité : les systèmes métier TypeScript possèdent stocks/ItemEntitys, jobs, transactions, réservations, besoins, économie et sauvegardes. Aucun renderer, adaptateur physique ou navmesh ne crée ou détruit de stock.

## Changements en cours

1. Diagnostic 14/12 : première session Three refusée par Firefox/WebGL, seconde session charge 42/42 ressources ; serre7 ~31 FPS (P50 32 ms/P95 62 ms/141 draws/~180k triangles) ; zone_verte ~7 FPS/P95 jusqu'à 250 ms et React #185. Les erreurs sont distinctes.
2. Réparation React : cinq sélecteurs dérivés d'AnimatedVillager stabilisés par useShallow ; fonctions pures dans src/world/residentVisualSelectors.ts, tests dans src/tests/residentVisualSelectors.test.ts. Premier essai CI : fixture mal indexé ; corrigé par indexation via les IDs physiques.
3. Smoke navigateur : tools/verify-renderer-react-recovery.mjs charge PlayCanvas, attend les assets 31/31 et le statut ready, traverse serre7 → zone_verte sur Three et surveille les erreurs navigateur.
4. Direction artistique : fondation équirectangulaire PBR conservée pour l'IBL ; la scène visible utilise maintenant le skydome analytique `Sky` (Preetham) avec nuages par profil. Les canopées passent à 20×14 segments par lobe, bruit organique multi-échelle et variations vertex colors. Profil logiciel sans raymarching clouds. Test de géométrie dédié. Aucune capture Three post-changement n'a encore certifié le résultat visuel.
5. ADR moteur : docs/adr/0005-browser-engine-selection-and-visual-reset.md. PlayCanvas ne peut pas être élu sur sa scène de démo face à Three gameplay. Babylon/Havok/Recast doit être mesuré sur scène identique.

## État CI — certification courante

- Run `49431652958` : PASS, 355 tests / 55 fichiers, 4 skipped ; TypeScript/Vite/Netlify Preview PASS ; parcours Three serre7 → zone_verte PASS, zéro React #185, exception page ou requête échouée ; PlayCanvas ready 51 frames / 31 assets / 45 assertions.
- Limite des mesures PlayCanvas de CI : Chromium headless + SwiftShader, GPU logiciel, 10 FPS, P95 183,3 ms, DPR 0,60, 35 draws. Ce chiffre ne décrit pas une carte graphique matérielle et ne permet pas de classer les moteurs.
- Changements après le premier run : qualité de canopée Three + test, ciel atmosphérique analytique avec clouds tierés, palette de brume ; workflow étendu pour auditer navigation/workforce/chaînes physiques/économie 120 jours et zipper les deux Netlify Drops.
- Run `49433322583` : déclenché sur HEAD `9f8bba7282096bbf2d92513e881779cdf7bb60f8`; résultat à consigner. C'est cette CI qui doit valider les nouveaux changements. Ne pas réutiliser les anciens ZIP preview.47 comme livrables.
- Paquetage attendu après build : `artifacts/GANJA_DYNASTY_PLAYCANVAS_NETLIFY.zip`, `artifacts/GANJA_DYNASTY_THREEJS_NETLIFY.zip`, `artifacts/BUILD_COMPARISON.json` et `artifacts/SHA256SUMS.txt`.
## Étapes obligatoires

### A — Stabilisation
- Faire passer la CI : skills/docs/imports/dependencies/validator PlayCanvas/types simulation, Vitest, build Netlify, smoke Three et PlayCanvas.
- Confirmer ou invalider React #185 sur le passage réel serre7 → zone_verte ; lire logs et captures avant de conclure.
- Tester création WebGL, fallback device et contexte perdu/restauré des renderers.
- Mesurer le warm-up PlayCanvas jusqu'à ready/45 images ; ne pas confondre 31/31 téléchargements et readiness GPU.

### B — Benchmark équitable
- Définition partagée de scène/snapshot : même terrain, bâtiments, routes, végétation, lots d'items, nombre de PNJ/animations/tâches, deux transports, caméra, lumière, résolution, DPR et qualité.
- Même scénario Three, PlayCanvas et Babylon ; 10 s warmup, 60 s mesure, cinq répétitions, navigateurs redémarrés entre moteurs.
- Collecter FPS médian/1% low, P50/P95/P99, CPU/GPU frame, draws, triangles, VRAM/heap, startup/assets, CPU simulation, pas physique, A*/navmesh/crowd.
- Aucun moteur élu tant qu'il n'a pas la parité des zones, collisions, sauvegardes, commandes métier, items physiques et navigation.

### C — Refaire le graphisme
- Stabiliser 30 FPS minimum (P95 <33,3 ms) sur le profil minimum ; viser P95 <16,7 ms sur matériel de référence pour High.
- Le ciel atmosphérique n'est que la première passe. Ensuite : éclairage jour/soir/brouillard, terrain heightfield/biomes, routes affleurantes, matériaux calibrés, cottage/grange/atelier/serre GLB haute fidélité, arbres/haies/champs par stades, personnages rig/animations, LOD/HLOD/instancing et collisions.
- Ne pas empiler SSAO/bloom/DoF coûteux sur une scène à 7 FPS. Remplacer géométrie placeholder et réduire les coûts structurels d'abord.
- Intégrer les mêmes assets et captures à PlayCanvas seulement si son pipeline et son échelle le permettent.

### D — Choix et nettoyage
- Retenir un seul renderer après benchmarks, tests et parité gameplay ; archiver/supprimer les adaptateurs non retenus après preuve.
- Garder Three provisoirement pour préserver la scène gameplay ; PlayCanvas reste candidat prioritaire du protocole, Babylon challenger.
- Conserver les modules d'économie/IA/navigation comme simulation indépendante. Utility AI/hystérésis choisit les tâches ; state machines/HTN exécutent ; A* reste oracle jusqu'à validation d'une autre navigation.
- Éviter tout changement de SAVE_VERSION sans migration réelle.

## Documents / skills à lire à chaque reprise

- MEMORY.md, NEXT_TASK.md, CHECKS.md, GIT_HISTORY.md, skills/ACTIVE_TASK.json et skills/TASK_ROUTING.json.
- Profil open-world-rendering : project-onboarding, quality-engineering-and-release, world-rendering-and-performance, threejs-webgl-art-direction, asset-pipeline, adaptive-world-simulation, open-world-streaming-and-lod, weather-biomes-and-ecosystems, world-authoring-and-telemetry, bud-character-art.
- Skills backend additionnelles : authoritative-gameplay-backend, physical-world-items-and-interactions, world-item-automation-and-simulation, persistence-and-transactions et playcanvas-engine-migration. Relire les modules source, references.md et exemples du profil avant chaque nouvelle tranche.


## Prochaine tranche obligatoire — parité réelle

1. Lire le résultat CI `49433322583`, traiter chaque échec jusqu'au vert, télécharger et vérifier les ZIP livrés.
2. Capturer la scène Three post-refonte sur Chromium matériel et comparer visuellement avec le baseline ; la capture SwiftShader ne sert que de preuve de démarrage.
3. Ne pas comparer FPS avant de donner à PlayCanvas le même snapshot de Basse-Rive, assets, population, routes, jobs et caméra. Le PlayCanvas courant est encore un petit village de démo.
4. Brancher la simulation TypeScript autoritaire sur l'adaptateur PlayCanvas. Ajouter le temps simulé, vrais residents/work tasks, ItemEntity/ContainerEntity, stocks/transactions, transports et interactions sans recopier une économie fictive côté moteur.
5. Implémenter et tester les colliders/rigid bodies PlayCanvas (Ammo/Bullet ou adapter Rapier commun) puis mesurer nombre de corps, pas/s, coût CPU et stabilité. Three utilise Rapier ; le prototype PlayCanvas n'a pas encore parité physique.
6. Porter A* / pedestrian path / crowd avoidance comme projections de la navigation autoritaire ; le navmesh ne doit pas décider des métiers ou quantités.
7. Continuer la reconstruction graphique : heightfield/terrain, transitions de textures, cottage/grange/atelier/serre en GLB réels, arbres/haies/fields par stade, rig et animations de travail, LOD/HLOD. Une passe de ciel et de forêt n'est pas une refonte achevée.
8. Quand la scène et la charge sont strictement identiques, utiliser 10 s warmup, 60 s de mesure et cinq répétitions avec la même machine/GPU, navigateur, résolution 1440×900, DPR 1 et profil. Publier raw metrics : FPS médian/1% low, P50/P95/P99, CPU/GPU, draw calls, triangles, VRAM, startup, ticks simulation, jobs, A*, et steps physique.

## Livrables et certification finale — 15/12/2026

- Run GitHub Actions `49433322583` : SUCCESS — [journal de CI](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49433322583), build effectué juste avant l'incrément de version. Nouveau run sur le commit release preview.48 `4b07682` requis pour republier des artefacts versionnés `.48`.
- Deux Netlify Drops présents dans l'artefact `ganja-dynasty-netlify-drops-9f8bba7282096bbf2d92513e881779cdf7bb60f8`, chacun 74 fichiers, intégrité ZIP testée, manifest et SHA-256 publiés. Le bundle reste partagé, seul le renderer par défaut est différent.
- Checks CI verts : unit/regression, A*, workforce autonome, commandes/items physiques, hauling, alimentation, graines de chanvre, maintenance industrielle, audit autoritaire économie 120 jours, Netlify build, packager, Chromium smoke pour les deux renderers.
- PlayCanvas : 31/31 assets, 55 rendered frames, WebGL2/SwiftShader, 12 FPS, 0.60 DPR, 35 draws, P95 100ms. Ne pas comparer cette valeur à Three sur matériel : c'est un GPU logiciel et la scène PlayCanvas n'est pas Basse-Rive.
- Three : serre7 → zone_verte PASS, zéro React #185/page/network errors. Screenshot timed out à 8s ; obtenir une capture GPU matériel avant de juger la refonte esthétique.
- Architecture à conserver : Three est le runtime de production (Rapier + monde/économie/IA physiques réels). PlayCanvas reste un laboratoire visuel et son jeu complet ne peut être considéré comme fini. Pas de bascule moteur avant même scène/charge et parité métier.
