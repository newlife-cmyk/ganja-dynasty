# Prochaine tranche — Ganja Dynasty

## Base active

- Version applicative encore étiquetée : 0.12.3-preview.47. Ne pas incrémenter preview.48 avant certification.
- Branche de travail : feat/preview48-engine-audit-react-recovery.
- Parent : 8c290bdcd65289a0fd08934e51b01a0672b0a804 (hotfix PlayCanvas documenté).
- Renderer de production : Three.js / React Three Fiber / Rapier. PlayCanvas reste opt-in ; Babylon.js est un challenger de benchmark, pas encore intégré.
- Sauvegarde : SAVE_VERSION=14 et physicalWorld.schemaVersion=1 inchangées.
- Autorité : les systèmes métier TypeScript possèdent stocks/ItemEntitys, jobs, transactions, réservations, besoins, économie et sauvegardes. Aucun renderer, adaptateur physique ou navmesh ne crée ou détruit de stock.

## Changements en cours

1. Diagnostic 14/12 : première session Three refusée par Firefox/WebGL, seconde session charge 42/42 ressources ; serre7 ~31 FPS (P50 32 ms/P95 62 ms/141 draws/~180k triangles) ; zone_verte ~7 FPS/P95 jusqu'à 250 ms et React #185. Les erreurs sont distinctes.
2. Réparation React : cinq sélecteurs dérivés d'AnimatedVillager stabilisés par useShallow ; fonctions pures dans src/world/residentVisualSelectors.ts, tests dans src/tests/residentVisualSelectors.test.ts. Premier essai CI : fixture mal indexé ; corrigé par indexation via les IDs physiques.
3. Smoke navigateur : tools/verify-renderer-react-recovery.mjs charge PlayCanvas, attend les assets 31/31 et le statut ready, traverse serre7 → zone_verte sur Three et surveille les erreurs navigateur.
4. Direction artistique : première fondation Three ajoutée, ciel atmosphérique équirectangulaire PBR 1024×512 et éclairage fill. Il faut mesurer et capturer avant toute affirmation de gain.
5. ADR moteur : docs/adr/0005-browser-engine-selection-and-visual-reset.md. PlayCanvas ne peut pas être élu sur sa scène de démo face à Three gameplay. Babylon/Havok/Recast doit être mesuré sur scène identique.

## État CI

- Run 49360481436 : échec du test de fixture (items indexés sous le nom de variable et non sous leur ID physique). 51 fichiers passés, 319 tests passés / 4 ignorés ; build non démarré. Cause connue et corrigée.
- Run 49360988903 sur HEAD a93899eb0dc4381e12982bd0fdfd3e2380ae0032 : validation complète en cours. Ne pas considérer #185, build Netlify, smoke navigateur ou le nouveau ciel comme certifiés avant le résultat.
- Hotfix PlayCanvas preview.47 antérieur : run 49350914107 réussi (validator 45/45, strict sim types, 317 tests passés/4 ignorés, build Netlify/Vite et Chromium WebGL2 31/31 assets). La capture était encore au warm-up shader 1/45, sans certification GPU matériel.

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
