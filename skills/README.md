# Agent Skills — Ganja Dynasty

Index des **41 Skills métier canoniques** : 39 Skills issues de la fusion des 60 modules source + 1 Skill moteur dédiée au projet + 1 Skill de diagnostic shader PlayCanvas. Un agent commence par `../MEMORY.md`, `../NEXT_TASK.md`, `../AGENTS.md` et `npm run context`, puis charge les skills spécialisés nécessaires ; pour un flux multi-domaines d’objets, appliquer le trio obligatoire backend + items physiques + automation.

| Skill | Quand le charger |
|---|---|
| [adaptive-world-simulation](./adaptive-world-simulation/SKILL.md) | simulation multi-échelle du monde |
| [open-world-streaming-and-lod](./open-world-streaming-and-lod/SKILL.md) | streaming cellules, HLOD et LOD de simulation |
| [weather-biomes-and-ecosystems](./weather-biomes-and-ecosystems/SKILL.md) | météo, saisons, biomes et écologie |
| [rpg-combat-and-character-progression](./rpg-combat-and-character-progression/SKILL.md) | combat, stats et progression RPG |
| [npc-social-relations-and-emergent-behavior](./npc-social-relations-and-emergent-behavior/SKILL.md) | relations PNJ et comportements émergents |
| [world-authoring-and-telemetry](./world-authoring-and-telemetry/SKILL.md) | outils d'authoring monde et télémétrie |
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
| [playcanvas-shader-debugging](./playcanvas-shader-debugging/SKILL.md) | diagnostic shader/matériaux WebGL2 et WebGPU sur le pin PlayCanvas |
| [engine-runtime-device-and-renderer-parity](./engine-runtime-device-and-renderer-parity/SKILL.md) | lifecycle device, recovery GPU, fallback et parité renderer |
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

- La sélection est pilotée par `TASK_ROUTING.json`; les 60 Skills source sont fusionnées thématiquement dans 39 Skills canoniques historiques ; une Skill moteur dédiée au projet et une Skill shader PlayCanvas complètent le registre à 41. Le pack original reste archivé sans perte sous `../references/skills-rpg-ganja-cbd/`.
- Charger les skills communs obligatoires et **tous** les domaines touchés. Aucun plafond arbitraire à un seul skill métier.
- Enregistrer les fichiers lus dans `ACTIVE_TASK.json`. `npm run check:skills` valide l'intégrité du pack, la fusion et le profil actif.
- Le code et les tests priment sur les documents anciens. Les skills définissent la méthode; ils ne prouvent pas qu’une fonctionnalité existe.
- Toute intégration externe suit `../ai/plugins/PLUGIN_REGISTRY.md` et les contrôles de licence du pack source.

## Contrat de contenu

Tout nouvel item, recette, bâtiment, job ou interactable doit respecter [`docs/architecture/content-catalog-and-recipe-contracts.md`](../docs/architecture/content-catalog-and-recipe-contracts.md) : source réelle, usage, unité, profil visuel/interaction et chaîne aval.

## Chargement obligatoire pour le monde interactif

Pour tout changement d'item, inventaire, collecte, interaction, outil, bâtiment, machine, métier, production, cargo, vente ou persistance, charger ensemble `authoritative-gameplay-backend`, `physical-world-items-and-interactions`, `world-item-automation-and-simulation`, `persistence-and-transactions` et `quality-engineering-and-release`. Ajouter chaque domaine réellement touché (agriculture, chanvre, économie, PNJ, logistique, construction, compost, monde ouvert ou rendu). Ne pas charger des skills sans rapport. Les skills définissent la méthode ; ils ne déclarent pas les systèmes déjà implémentés.

## Fusion du pack utilisateur

- Pack source : [`../references/skills-rpg-ganja-cbd/`](../references/skills-rpg-ganja-cbd/).
- Carte des 60 modules source fusionnés dans les 39 Skills historiques (la Skill moteur projet est ajoutée hors fusion) : [`PACK_SKILL_FUSION_MAP.md`](./PACK_SKILL_FUSION_MAP.md).
- Profils de sélection : [`TASK_ROUTING.json`](./TASK_ROUTING.json).
- Profil actif et reçu de lecture : [`ACTIVE_TASK.json`](./ACTIVE_TASK.json).

## Point d’entrée code — noyau physique intégré

`../src/simulation/physicalWorldCore.ts` et `physicalWorldCommands.ts` portent les commandes pures pour les transferts ItemEntity/ContainerEntity. La verticale Basse-Rive est reliée au store et au save v14, et les interactions PlayCanvas se projettent depuis les snapshots. Ce n'est pas encore un gateway universel : les domaines historiques restent progressivement migrés. Tests : `npm run check:physical-world-core` et les contrôles de domaine concernés.

## Validation

```bash
npm run check:skills
```


## Skills méta hôte

- [Orchestrateur de production](../.agents/skills/ganja-dynasty-production-orchestrator/SKILL.md) — reprise, capacités, routage et clôture de session.
- [Playtest navigateur](../.agents/skills/ganja-dynasty-browser-playtest/SKILL.md) — validation runtime, interactions, save/load et preuves navigateur.

Elles pilotent les Skills canoniques mais ne remplacent pas le routeur ni les procédures métier.


## Pack GPT Skills 1.0.0

- 16 Skills PlayCanvas officielles conservées sans réécriture sous `.agents/skills/`, avec provenance et licence upstream.
- 15 Skills projet du ZIP fusionnées dans le registre canonique ; pas de doublon `.agents/skills/` pour les mêmes domaines.
- Le README source du ZIP indique « 10 » compétences spécifiques, mais son manifeste et son index détaillé en contiennent 15.
- Carte de fusion, mode d'utilisation et instructions ChatGPT : [GPT_SKILLS_PACK_INTEGRATION.md](../docs/ai/GPT_SKILLS_PACK_INTEGRATION.md), [GPT_SKILLS_KNOWLEDGE.md](../docs/ai/GPT_SKILLS_KNOWLEDGE.md), [GPT_PROJECT_INSTRUCTIONS.md](../docs/ai/GPT_PROJECT_INSTRUCTIONS.md).


## Catalogue et validation des ressources PlayCanvas

- Inventaire exact : [`docs/art/ASSET_CATALOG.md`](../docs/art/ASSET_CATALOG.md).
- Manifeste avec IDs, provenance, licences/statuts, tailles, hashes et usage : [`docs/art/asset-catalog.json`](../docs/art/asset-catalog.json).
- `npm run assets:validate` teste et valide les GLB, PNG, WebP et les URL effectivement chargées par PlayCanvas.
- Les parseurs utilisent uniquement Python standard. La validation structurale ne vaut pas revue visuelle, GPU ou de licence.


## Outil de modélisation externe

- [Sculta](../.agents/skills/sculta/SKILL.md) — Skill hôte dédié aux modèles paramétriques hard-surface; il complète le Skill métier `asset-pipeline` sans créer de doublon canonique.
- [Intégration Sculta](../docs/ai/SCULTA_INTEGRATION.md) — version, workflow de génération, catalogue, MCP Proxima, limites et licence.
- Profil `sculta-modeling` ajouté à `TASK_ROUTING.json`.
