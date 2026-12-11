# Registre des skills canoniques

**32 Agent Skills** sous `skills/<nom>/SKILL.md`. `skills/README.md` donne l’index complet. Lire `MEMORY.md`, `NEXT_TASK.md`, `AGENTS.md`; pour tout changement backend ou item, charger obligatoirement `authoritative-gameplay-backend` et `physical-world-items-and-interactions`, puis `world-item-automation-and-simulation` pour les chaînes multi-domaines et le skill métier concerné.

| Domaine | Skills |
|---|---|
| Onboarding et reprise | `project-onboarding` |
| Backend métier et identité des objets | `authoritative-gameplay-backend`, `physical-world-items-and-interactions` |
| Foyers et repas physiques | `physical-household-pantries-and-meal-service`, `physical-hemp-food-and-market` |
| Conception plaisir / progression | `gameplay-fun-and-loop-design`, `gameplay-ui-and-progression`, `survival-gameplay-and-progression`, `open-world-quest-and-faction-design` |
| Simulation économique | `simulation-economy`, `global-trade-network` |
| Persistance / transactions | `persistence-and-transactions` |
| IA PNJ et navigation | `npc-ai-and-navigation`, `recruitment-and-village-employment`, `adaptive-world-simulation`, `world-item-automation-and-simulation` |
| Rendu / performance / moteur | `world-rendering-and-performance`, `threejs-webgl-art-direction`, `playcanvas-engine-migration` |
| Assets et cache | `asset-pipeline`, `browser-startup-cache-pipeline` |
| Personnage et UI | `bud-character-art`, `bud-character-and-narrative`, `immersion-audio-and-game-feel` |
| Chanvre et CBD fictif | `hemp-value-chain`, `science-regulation-biotech` |
| Monde et village | `open-world-settlement-design`, `worldbuilding-and-systemic-events` |
| Plugins IA | `ai-tooling-and-plugin-integrations` |
| QA et livraison | `quality-engineering-and-release` |

Valider : `npm run check:skills`.

- `physical-hemp-food-and-market` — comptoir physique, annonces, transactions à objets réels, cuisine, nourriture et satiété.
