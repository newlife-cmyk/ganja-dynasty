# Agent Skills — Ganja Dynasty

Index des **34 skills canoniques**. Un agent commence par `../MEMORY.md`, `../NEXT_TASK.md`, `../AGENTS.md` et `npm run context`, puis charge les skills spécialisés nécessaires ; pour un flux multi-domaines d’objets, appliquer le trio obligatoire backend + items physiques + automation.

| Skill | Quand le charger |
|---|---|
| [adaptive-world-simulation](./adaptive-world-simulation/SKILL.md) | simulation multi-échelle du monde |
| [autonomous-physical-logistics](./autonomous-physical-logistics/SKILL.md) | dispatch multi-workers, demande automatique des bâtiments, capacité réservée et transports physiques |
| [authoritative-gameplay-backend](./authoritative-gameplay-backend/SKILL.md) | commandes, transactions et simulation métier autoritaire |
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
| [physical-agriculture-and-harvest](./physical-agriculture-and-harvest/SKILL.md) | parcelles, croissance, double récolte tiges/graines et semences physiques |
| [physical-hemp-food-and-market](./physical-hemp-food-and-market/SKILL.md) | étal physique, vente/achat ItemEntity, cuisine et alimentation chanvrière |
| [physical-household-pantries-and-meal-service](./physical-household-pantries-and-meal-service/SKILL.md) | garde-manger 3D, inspection des vrais lots, besoins et repas physiques des foyers |
| [physical-household-wallets-and-market-shopping](./physical-household-wallets-and-market-shopping/SKILL.md) | portefeuilles partagés, achats alimentaires et biens du foyer, prix qualité/saison et courses physiques au marché |
| [physical-organic-compost-and-soil](./physical-organic-compost-and-soil/SKILL.md) | compost physique, maturation, retournement, quarantaine, traçabilité et amendement des parcelles |
| [physical-world-items-and-interactions](./physical-world-items-and-interactions/SKILL.md) | objets identifiés, conteneurs et interactions physiques |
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
| [world-item-automation-and-simulation](./world-item-automation-and-simulation/SKILL.md) | automatisations complètes, demandes d'atelier, chaîne des objets, jobs et simulation du monde |

## Règles

- Skills atomiques : charger seulement ceux nécessaires à la tâche.
- Le code et les tests priment sur les documents anciens.
- Les skills définissent la méthode; ils ne prouvent pas qu’une fonctionnalité existe.
- Toute intégration externe suit `../ai/plugins/PLUGIN_REGISTRY.md`.

## Contrat de contenu

Tout nouvel item, recette, bâtiment, job ou interactable doit respecter [`docs/architecture/content-catalog-and-recipe-contracts.md`](../docs/architecture/content-catalog-and-recipe-contracts.md) : source réelle, usage, unité, profil visuel/interaction et chaîne aval.

## Chargement obligatoire pour le monde interactif

Pour tout changement d'item, inventaire, collecte, interaction, outil, bâtiment, machine, métier, production, cargo, vente ou persistance, charger ensemble `authoritative-gameplay-backend` et `physical-world-items-and-interactions`. Ajouter ensuite au maximum un skill métier ciblé (par exemple `npc-ai-and-navigation`, `hemp-value-chain` ou `global-trade-network`). Ces deux skills définissent la frontière d'autorité et la physicalité ; ils ne déclarent pas les systèmes déjà implémentés.

## Point d’entrée code (prototype isolé)

`../src/simulation/physicalWorldCore.ts` est le premier noyau TypeScript pur pour les transferts d’objets/conteneurs ; le test obligatoire est `npm run check:physical-world-core`. Il ne remplace pas encore le runtime legacy ni le save v14.

## Validation

```bash
npm run check:skills
```
