# Intégration du pack GANJA DYNASTY GPT Skills 1.0.0

## Inventaire vérifié

Source utilisateur : `GANJA_DYNASTY_GPT_SKILLS_PACK.zip`, version 1.0, datée du 15 décembre 2026. Le pack contient **31 compétences** : **16 adaptations PlayCanvas** et **15 compétences spécifiques au jeu**. Le README source dit « 10 » compétences spécifiques, mais le manifeste, l'index et le document de connaissance en décrivent 15.

Ce pack contient des procédures originales adaptées au projet, pas le contenu verbatim de dépôts tiers. Il n'ajoute aucun package runtime.

## Couche PlayCanvas officielle

La PR #21 a intégré les **16 Skills PlayCanvas officiels** depuis le dépôt upstream `playcanvas/skills`, commit `252866cbe3b0ce5061e62f8292c84e73a17c2560`, package `@playcanvas/skills 0.7.1`, licence MIT. Sources et références restent dans `.agents/skills/` avec leur provenance.

Les 16 noms sont : `build-app`, `apply-conventions`, `find-examples`, `reuse-scripts`, `inspect-glb`, `inspect-runtime`, `load-assets`, `calibrate-model`, `configure-animation`, `assemble-scene`, `light-scene`, `add-effects`, `verify-pixels`, `reduce-draw-calls`, `override-shader-chunks`, `bake-lighting`.

Le projet utilise React 19 pour l'UI et PlayCanvas Engine direct 2.24.4. Les références Direct Engine et React sont choisies en fonction du fichier modifié ; les références Web Components restent des références amont et ne justifient pas de changer la surface du projet. Les sources officielles ont priorité pour les détails spécifiques au moteur ; les Skills GANJA DYNASTY ont priorité pour les invariants de gameplay et les données.

## Fusion des 15 compétences spécifiques

Les compétences métier du ZIP sont fusionnées dans les Skills canoniques déjà routés. Il n'existe pas de répertoire parallèle de Skills métier. Le document complet du pack reste disponible dans [GPT_SKILLS_KNOWLEDGE.md](./GPT_SKILLS_KNOWLEDGE.md) pour le Projet ChatGPT.

| Skill source | Destination canonique |
|---|---|
| `npc-ai-simulation` | `npc-ai-and-navigation`, `npc-social-relations-and-emergent-behavior`, `adaptive-world-simulation`, `recruitment-and-village-employment` |
| `behavior-trees-utility-ai` | `npc-ai-and-navigation`, `adaptive-world-simulation`, `world-item-automation-and-simulation` |
| `navigation-pathfinding` | `npc-ai-and-navigation`, `autonomous-physical-logistics`, `open-world-settlement-design` |
| `economy-production-logistics` | `authoritative-gameplay-backend`, `world-item-automation-and-simulation`, `simulation-economy`, `autonomous-physical-logistics`, `global-trade-network`, `hemp-value-chain`, `physical-world-items-and-interactions` |
| `rpg-systems-progression` | `rpg-combat-and-character-progression`, `survival-gameplay-and-progression`, `gameplay-ui-and-progression`, `open-world-quest-and-faction-design` |
| `save-systems` | `persistence-and-transactions`, `authoritative-gameplay-backend` |
| `procedural-world-design` | `open-world-settlement-design`, `weather-biomes-and-ecosystems`, `adaptive-world-simulation`, `open-world-streaming-and-lod` |
| `web-game-playtesting` | `.agents/skills/ganja-dynasty-browser-playtest`, `quality-engineering-and-release` |
| `github-only-engineering` | `.agents/skills/ganja-dynasty-production-orchestrator`, `project-onboarding`, `quality-engineering-and-release` |
| `performance-optimization` | `world-rendering-and-performance`, `adaptive-world-simulation`, `open-world-streaming-and-lod`, `engine-runtime-device-and-renderer-parity` |
| `gameplay-test-design` | `quality-engineering-and-release` et le ou les Skills du domaine testé |
| `asset-pipeline-quality` | `asset-pipeline`, complété par `inspect-glb` et `load-assets` |
| `architecture-integration` | `authoritative-gameplay-backend`, `project-onboarding`, `playcanvas-engine-migration` |
| `world-building-roads` | `open-world-settlement-design`, `npc-ai-and-navigation` |
| `webgl-shader-debugging` | nouveau `playcanvas-shader-debugging`, `world-rendering-and-performance`, complété par `override-shader-chunks`, `apply-conventions`, `inspect-runtime` |

Les règles spécifiques effectivement intégrées couvrent : vie persistante des PNJ et simulation multi-échelle ; choix mesuré FSM/Utility AI/Behavior Tree/GOAP ; navigation stratégique/local/steering, réservations et récupération ; transactions de production et de transport ; progression data-driven ; save/migrations résilientes ; génération seeded et layout road-first ; preuves de playtest ; capacité réelle GitHub-only ; mesure CPU/GPU/draw calls/streaming ; tests gameplay ciblés ; provenance/hash/versions d'assets ; intégration sans propriétaires concurrents ; contrôle spatial des routes/bâtiments ; et diagnostic shader versionné.

## Routage et chargement

1. Lire `AGENTS.md`, `MEMORY.md`, `NEXT_TASK.md`.
2. Choisir un identifiant exact dans `skills/TASK_ROUTING.json`, exécuter `npm run skills:resolve -- --task=<profile> --json`, charger intégralement tous les Skills et sources retournés.
3. Ajouter les Skills officiels PlayCanvas correspondant à la modification réelle ; ne pas charger les 16 à chaque tâche.
4. Pour une tâche shader, charger `skills/playcanvas-shader-debugging/SKILL.md`, `.agents/skills/apply-conventions/SKILL.md` et `.agents/skills/inspect-runtime/SKILL.md`. Ajouter `override-shader-chunks` seulement si un chunk change.
5. Pour une modification visible, charger `.agents/skills/ganja-dynasty-browser-playtest/SKILL.md`.
6. Enregistrer uniquement les lectures effectives dans `skills/ACTIVE_TASK.json`, puis exécuter `npm run check:skills` et les contrôles du profil.

`skills/TASK_ROUTING.json` reste l'unique routeur exécutable. Ce document est une carte de provenance/fusion, pas une deuxième table de routage.

## ChatGPT Projects

Les fichiers de projet ChatGPT ne garantissent pas la découverte ou l'exécution automatique des répertoires `.agents/skills/`. Les instructions du Projet et la bibliothèque consolidée donnent un accès consultable ; l'assistant doit toujours lire explicitement les Skills ciblés et les sources GitHub. Voir [GPT_PROJECT_INSTRUCTIONS.md](./GPT_PROJECT_INSTRUCTIONS.md).

## Provenance

- PlayCanvas : https://github.com/playcanvas/skills
- Documentation PlayCanvas Skills : https://developer.playcanvas.com/user-manual/getting-started/use-playcanvas-skills/
- Agent Skills specification : https://agentskills.io/specification
- Sources gameplay originales du ZIP : pack utilisateur GPT Skills 1.0.0.
- Autres références du pack : https://github.com/gamedev-skills/awesome-gamedev-agent-skills, glTF Transform, Khronos glTF Validator et Recast Navigation JS. Ces références ne sont pas des dépendances obligatoires et tout nouvel usage nécessite une revue de licence, maintenance, compatibilité, footprint et preuve de besoin.


## Compléments PlayCanvas propres au jeu

Les 16 fiches PlayCanvas du ZIP n'ont pas écrasé les 16 sources officielles. Leurs adaptations GANJA DYNASTY ont été réconciliées dans [PLAYCANVAS_PROJECT_ADAPTATIONS.md](./PLAYCANVAS_PROJECT_ADAPTATIONS.md), organisé par nom de Skill officiel : bootstrap/surface, conventions et ownership, exemples versionnés, reuse, GLB/BUD, inspection runtime, chargement, calibration, animation BUD, assembly monde, direction artistique, VFX, pixels, draw calls, shader et lightmapping. Pour une tâche moteur, lire le Skill officiel correspondant et sa section locale ; ne pas charger les 16 sections sans nécessité.
