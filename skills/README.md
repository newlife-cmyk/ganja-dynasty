# Agent Skills — Ganja Dynasty

Index des **25 skills canoniques**. Un agent commence par `../MEMORY.md`, `../NEXT_TASK.md`, `../AGENTS.md` et `npm run context`, puis charge un ou deux skills spécialisés au maximum.

| Skill | Quand le charger |
|---|---|
| [adaptive-world-simulation](./adaptive-world-simulation/SKILL.md) | simulation multi-échelle du monde |
| [ai-tooling-and-plugin-integrations](./ai-tooling-and-plugin-integrations/SKILL.md) | plugins et outils externes pour agents |
| [asset-pipeline](./asset-pipeline/SKILL.md) | modèles, textures, GLB et export |
| [browser-startup-cache-pipeline](./browser-startup-cache-pipeline/SKILL.md) | préchargement, cache et démarrage navigateur |
| [bud-character-and-narrative](./bud-character-and-narrative/SKILL.md) | voix, dialogue et narration de Bud |
| [bud-character-art](./bud-character-art/SKILL.md) | modèle et animation visuelle de Bud |
| [gameplay-fun-and-loop-design](./gameplay-fun-and-loop-design/SKILL.md) | boucles fun, rythme, délégation et anti-corvée |
| [gameplay-ui-and-progression](./gameplay-ui-and-progression/SKILL.md) | HUD, UI et progression |
| [global-trade-network](./global-trade-network/SKILL.md) | commerce interrégional, contrats et transport |
| [hemp-value-chain](./hemp-value-chain/SKILL.md) | filières du chanvre et coproduits |
| [immersion-audio-and-game-feel](./immersion-audio-and-game-feel/SKILL.md) | audio spatial, feedback et ambiance |
| [npc-ai-and-navigation](./npc-ai-and-navigation/SKILL.md) | PNJ, jobs, routes et pathfinding |
| [open-world-quest-and-faction-design](./open-world-quest-and-faction-design/SKILL.md) | régions, quêtes, factions et relations |
| [open-world-settlement-design](./open-world-settlement-design/SKILL.md) | bâtiments, parcelles et logistique |
| [persistence-and-transactions](./persistence-and-transactions/SKILL.md) | ledger, lots, transactions et sauvegardes |
| [playcanvas-engine-migration](./playcanvas-engine-migration/SKILL.md) | migration renderer PlayCanvas |
| [project-onboarding](./project-onboarding/SKILL.md) | reprise, audit et transfert |
| [quality-engineering-and-release](./quality-engineering-and-release/SKILL.md) | tests, audit et livraison |
| [recruitment-and-village-employment](./recruitment-and-village-employment/SKILL.md) | recrutement et emplois villageois |
| [science-regulation-biotech](./science-regulation-biotech/SKILL.md) | science, conformité et biotech simulée |
| [simulation-economy](./simulation-economy/SKILL.md) | recettes, métiers, stocks, marchés et prix |
| [survival-gameplay-and-progression](./survival-gameplay-and-progression/SKILL.md) | survie, besoins et progression de Bud |
| [threejs-webgl-art-direction](./threejs-webgl-art-direction/SKILL.md) | direction visuelle Three/WebGL |
| [world-rendering-and-performance](./world-rendering-and-performance/SKILL.md) | rendu 3D et optimisation |
| [worldbuilding-and-systemic-events](./worldbuilding-and-systemic-events/SKILL.md) | univers, écologie et événements systémiques |

## Règles

- Skills atomiques : charger seulement ceux nécessaires à la tâche.
- Le code et les tests priment sur les documents anciens.
- Les skills définissent la méthode; ils ne prouvent pas qu’une fonctionnalité existe.
- Toute intégration externe suit `../ai/plugins/PLUGIN_REGISTRY.md`.

## Validation

```bash
npm run check:skills
```
