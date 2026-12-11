# Agent Skills — Ganja Dynasty

Index des **17 skills canoniques**. Un agent commence par `../MEMORY.md`, `../NEXT_TASK.md`, `../AGENTS.md` et `npm run context`, puis charge un ou deux skills spécialisés au maximum.

| Skill | Quand le charger |
|---|---|
| [project-onboarding](project-onboarding/SKILL.md) | reprise, audit, transfert |
| [simulation-economy](simulation-economy/SKILL.md) | marchés, stocks, prix, commerce |
| [persistence-and-transactions](persistence-and-transactions/SKILL.md) | ledger, lots, transactions, sauvegardes |
| [npc-ai-and-navigation](npc-ai-and-navigation/SKILL.md) | routines PNJ, routes, pathfinding |
| [world-rendering-and-performance](world-rendering-and-performance/SKILL.md) | scène, LOD, renderer, performance |
| [threejs-webgl-art-direction](threejs-webgl-art-direction/SKILL.md) | direction visuelle, shaders, PBR, WebGL |
| [bud-character-art](bud-character-art/SKILL.md) | Bud, rig, visage, vêtements |
| [gameplay-ui-and-progression](gameplay-ui-and-progression/SKILL.md) | HUD, inventaire, dialogues, quêtes |
| [asset-pipeline](asset-pipeline/SKILL.md) | Blender, GLB, textures, export |
| [quality-engineering-and-release](quality-engineering-and-release/SKILL.md) | tests, audits, build, livraison |
| [hemp-value-chain](hemp-value-chain/SKILL.md) | cultures et filières chanvre |
| [science-regulation-biotech](science-regulation-biotech/SKILL.md) | analyse, réglementation et biotech fictive |
| [adaptive-world-simulation](adaptive-world-simulation/SKILL.md) | fidélité multi-échelle et monde vivant |
| [recruitment-and-village-employment](recruitment-and-village-employment/SKILL.md) | recrutement, métiers, affectation |
| [open-world-settlement-design](open-world-settlement-design/SKILL.md) | colonie, champs, bâtiments et logistique |
| [browser-startup-cache-pipeline](browser-startup-cache-pipeline/SKILL.md) | préchargement, cache mémoire, warm-up, offline |
| [playcanvas-engine-migration](playcanvas-engine-migration/SKILL.md) | moteur cible, WebGPU/WebGL2, PBR, ciel, ombres, migration |

## Références historiques
Les anciens skills plats sont conservés dans `../docs/archive/legacy-skills/`. Ils ne constituent pas des instructions prioritaires. Le code courant et `MEMORY.md` priment toujours sur un prompt ancien.

## Validation
```bash
node tools/validate-agent-skills.mjs
```
