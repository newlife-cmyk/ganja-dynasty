# GANJA DYNASTY — GPT Skills Knowledge

Version 1.0.0 réconciliée avec le dépôt — 15 décembre 2026.

Cette bibliothèque explique le routage des 31 compétences du pack utilisateur. Elle ne remplace pas les procédures détaillées des Skills canoniques de `skills/` ni les sources amont PlayCanvas de `.agents/skills/`.

## Comment l'utiliser

1. Identifier le travail réel et le renderer/surface concernés.
2. Lire `AGENTS.md`, `MEMORY.md`, `NEXT_TASK.md`.
3. Résoudre un profil de `skills/TASK_ROUTING.json` ; lire toutes les compétences et références du profil.
4. Charger ensuite uniquement les Skills officielles PlayCanvas qui correspondent à l'opération.
5. Lire le code et les tests réels ; les Skills sont des procédures, pas une preuve d'implémentation.
6. Exécuter uniquement les validations permises par l'environnement et rapporter précisément les preuves.

## 16 compétences PlayCanvas officielles

Les sources officielles, leur licence et les références sont conservées sous `.agents/skills/`. Elles sont autoritaires pour les API et techniques du moteur, dans la limite de la version `playcanvas@2.24.4` du dépôt :

| Skill | Usage |
|---|---|
| `build-app` | bootstrap, surface d'application, dépendances, build |
| `apply-conventions` | conventions vérifiées, transforms, coordonnées, lifecycle |
| `find-examples` | exemples officiels correspondant à la version installée |
| `reuse-scripts` | fonctions et scripts existants avant d'écrire un nouveau système |
| `inspect-glb` | inspecter GLB, pivots, dimensions, joints, animation |
| `inspect-runtime` | diagnostiquer le runtime et les statistiques réellement observables |
| `load-assets` | chargement, décodage, streaming, erreurs et cleanup |
| `calibrate-model` | dimensions, yaw, sol et pivots mesurés |
| `configure-animation` | clips, états, blend, transitions, root motion et morphs |
| `assemble-scene` | séparer identité, visuel, collider, nav, anchors et effets |
| `light-scene` | lumière, ombre, environnement, fog, exposition |
| `add-effects` | VFX plafonnés, lifecycle et feedback |
| `verify-pixels` | captures et comparaison reproductibles |
| `reduce-draw-calls` | mesurer et réduire coût de rendu |
| `override-shader-chunks` | overrides isolés, versionnés et compilés réellement |
| `bake-lighting` | lightmaps statiques et validation des transitions/runtime |

## 15 compétences propres à GANJA DYNASTY et leur routage

| Source | Où appliquer les procédures |
|---|---|
| `npc-ai-simulation` | `npc-ai-and-navigation`, `npc-social-relations-and-emergent-behavior`, `adaptive-world-simulation`, `recruitment-and-village-employment` |
| `behavior-trees-utility-ai` | `npc-ai-and-navigation`, `adaptive-world-simulation`, `world-item-automation-and-simulation` |
| `navigation-pathfinding` | `npc-ai-and-navigation`, `autonomous-physical-logistics`, `open-world-settlement-design` |
| `economy-production-logistics` | `authoritative-gameplay-backend`, `simulation-economy`, `world-item-automation-and-simulation`, `autonomous-physical-logistics`, `global-trade-network`, `hemp-value-chain` |
| `rpg-systems-progression` | `rpg-combat-and-character-progression`, `survival-gameplay-and-progression`, `gameplay-ui-and-progression`, `open-world-quest-and-faction-design` |
| `save-systems` | `persistence-and-transactions`, `authoritative-gameplay-backend` |
| `procedural-world-design` | `open-world-settlement-design`, `weather-biomes-and-ecosystems`, `adaptive-world-simulation`, `open-world-streaming-and-lod` |
| `web-game-playtesting` | `.agents/skills/ganja-dynasty-browser-playtest`, `quality-engineering-and-release` |
| `github-only-engineering` | `.agents/skills/ganja-dynasty-production-orchestrator`, `project-onboarding`, `quality-engineering-and-release` |
| `performance-optimization` | `world-rendering-and-performance`, `adaptive-world-simulation`, `open-world-streaming-and-lod`, `engine-runtime-device-and-renderer-parity` |
| `gameplay-test-design` | `quality-engineering-and-release` + les Skills du domaine effectivement testé |
| `asset-pipeline-quality` | `asset-pipeline` + PlayCanvas `inspect-glb`, `load-assets` |
| `architecture-integration` | `authoritative-gameplay-backend`, `project-onboarding`, `playcanvas-engine-migration` |
| `world-building-roads` | `open-world-settlement-design`, `npc-ai-and-navigation` |
| `webgl-shader-debugging` | `playcanvas-shader-debugging`, `world-rendering-and-performance` + PlayCanvas `apply-conventions`, `inspect-runtime`, `override-shader-chunks` |

## Architecture IA recommandée par problème

- FSM : états exclusifs locaux (locomotion, interaction, animations).
- Utility AI : plusieurs objectifs concurrents issus des besoins et du contexte ; score déterministe et hystérésis.
- Behavior Tree : procédure hiérarchique, réutilisable et interruptible.
- GOAP / planning : objectifs multi-étapes seulement lorsque préconditions/effets justifient le coût.
- Éviter de tout cumuler : couches explicites possibles (Utility AI choisit le but, tâche/BT l'exécute, FSM pilote locomotion/animation).

## Contrats incontournables

- Les PNJ ont des IDs stables, foyers, horaires, besoins, inventaires, relations, tâches et destinations ; séparer données persistantes et objets runtime PlayCanvas.
- Simulation multi-échelle : proche = détail, village actif = tâches simplifiées, villages distants = agrégats déterministes ; le LOD ne modifie pas les résultats ni identités.
- Navigation en trois couches : graphe stratégique, navigation locale marchable, steering/évitement. Réserver portes, postes, files et zones de chargement. Recalculer sur changements significatifs, pas chaque frame. Pas de téléportation silencieuse.
- Recettes : unités, intrants, sorties, coproduits, durée, poste, compétence, main-d'œuvre, capacité et préconditions. Réserver avant traitement, consommer/créer une seule fois, libérer proprement en échec.
- Toute marchandise a une source, une destination, une quantité et un identifiant de transaction/événement ; transports avec capacité et réservation.
- Prix et commerce déterministes/explicables ; offre/demande évoluent progressivement et ne créent jamais stock ou monnaie.
- Sauvegardes : persister les données et IDs, pas Entities, handles GPU, callbacks ou physiques runtime ; schema versionné, validation, migration explicite, restauration runtime dérivée, gestion de corruption.
- Monde procédural : seed + version de générateur ; terrain, routes, noyaux de village, parcelles/bâtiments, ressources, végétation ; valider portes, accès ressources, routes et collisions avant de montrer le monde.
- Optimisation : mesurer frame time, CPU/GPU, draw calls, triangles, mémoire, GC, réseau et simulation ; comparer même scène/workload. Centraliser décisions PNJ et ticks, éviter un arbre de décision par frame. En absence de profiler, garder l'optimisation comme hypothèse.
- Tests : petite fixture déterministe, seed fixe, état initial/action/état attendu/timeout ; tester stock zéro, capacité pleine, destination invalide, interruption, réservations simultanées, asset absent et reload ; réserver les simulations mondiales aux jalons.
- Assets : source inchangée, origine/licence/hash ; outil/versions/options enregistrés ; optimiser une copie et préserver skinning/morphs/animations ; vérifier extensions et décodeurs, apparence runtime.
- Architecture : un propriétaire par état, IDs stables, APIs explicites, événements métier, données et runtime séparés, init/teardown propres, pas de managers doublés/cycles d'import.
- Shader : moteur/backend/appareil exacts, logs de compilation, isolation minimale, API/chunks de la version installée, WebGL2 fallback ; jamais deviner un nom interne ni annoncer succès sans compilation/rendu réel.

## Limites de preuve

GitHub code review, un fichier workflow ou un build vert ne prouvent pas à eux seuls la qualité visuelle, le runtime navigateur sur matériel réel, WebGPU opérationnel, ou le benchmark de performance. Lier chaque résultat au SHA, au workflow et aux étapes réellement terminées.


## Adaptations PlayCanvas GANJA DYNASTY

Les 16 fiches PlayCanvas du pack contiennent des contraintes propres à BUD, aux assets, à Basse-Rive, au chargement/streaming, à la lisibilité, aux effets, au profiling et au lightmapping. Elles sont conservées sous forme de compléments versionnés dans [PLAYCANVAS_PROJECT_ADAPTATIONS.md](./PLAYCANVAS_PROJECT_ADAPTATIONS.md). Pour chaque opération, charger le Skill officiel de même nom sous `.agents/skills/` et uniquement la section projet correspondante. Le Skill officiel est la référence API ; le complément local est la référence gameplay/artistique du projet.
