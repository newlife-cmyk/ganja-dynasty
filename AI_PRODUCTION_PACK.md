# Ganja Dynasty — AI Production Pack

**Pack:** `1.0` · **Socle de code :** version déclarée dans `package.json` · **Branche Git :** branche active retournée par `git branch --show-current`

Ce pack équipe une ou plusieurs IA de développement pour faire évoluer Ganja Dynasty en RPG 3D open-world navigateur, jeu de survie, de vie villageoise, de gestion de colonie et de simulation économique systémique autour du chanvre, des fibres, des graines, de l'alimentation, du CBD réglementé et des technologies végétales.

## Démarrer en 5 minutes

1. Ouvrir le dépôt exact et exécuter `git status --short --branch`, `git log -5 --oneline` et `npm run context`.
2. Lire `MEMORY.md`, `NEXT_TASK.md`, `AGENTS.md`, puis `docs/game-design/VISION.md`, `PILLARS.md` et `MECHANICS_REDESIGN.md`.
3. Charger `skills/project-onboarding/SKILL.md`. Pour toute modification d’item/inventaire/interaction/job/production/transport/commerce/persistance, charger `authoritative-gameplay-backend` + `physical-world-items-and-interactions`. Si le flux relie plusieurs domaines, ajouter `world-item-automation-and-simulation`, puis au plus un skill métier spécialisé.
4. Lire `prompts/MASTER_PROMPT_GANJA_DYNASTY.md` pour le mandat global; choisir ensuite un prompt d'agent de `prompts/agents/`.
5. Transformer la demande en une tranche de développement finie : code, tests, preuves, mise à jour mémoire, commit Git.

## Contenu

| Dossier/fichier | Fonction |
|---|---|
| `prompts/MASTER_PROMPT_GANJA_DYNASTY.md` | Prompt maître pour une IA principale / lead developer. |
| `prompts/agents/` | Prompts spécialisés par métier et système. |
| `docs/game-design/` | Vision, piliers, progression, refonte des mécaniques fun, analyse des références, économie, monde, pédagogie, catalogue et critères. |
| `docs/research/browser-open-world-engine-review-2026-12.md` | Revue des moteurs 3D web, projets open-world browser et protocole de benchmark. |
| `docs/research/game-backend-systems-review-2026-12.md` | Recherche backend : ECS, autorité, inventaires, commandes, navigation, persistance et architecture cible. |
| `docs/architecture/authoritative-gameplay-backend.md` | Noyau gameplay local autoritaire, commandes, transactions, événements et persistance. |
| `docs/architecture/physical-items-and-interactions.md` | Identité des items, conteneurs, objets du monde et interactions universelles. |
| `docs/architecture/world-automation-and-job-runtime.md` | Automatisation PNJ, bâtiments, ateliers, transports et commerce. |
| `docs/architecture/world-item-automation-matrix.md` | Matrice complète des déclencheurs, IDs, cycles, automatisations, erreurs, événements et tests pour chaque système du monde. |
| `docs/architecture/content-catalog-and-recipe-contracts.md` | Schémas vérifiables des items, sources/usages, recettes, bâtiments, jobs, interactions et quêtes. |
| `src/simulation/physicalWorldCore.ts` + `physicalWorldCommands.ts` | Noyau de commandes/transactions branché à une verticale runtime de Basse-Rive et à des filières physiques complémentaires; le backend universel n’est pas encore terminé. Les systèmes non migrés gardent leurs contrats legacy jusqu’à raccordement testé. |
| `skills/` | Skills canoniques sous forme de procédures opérationnelles ; les skills backend/objets sont obligatoires pour les mécaniques interactives. |
| `ai/AGENT_WORKFLOW.md` / `ai/MEMORY_PROTOCOL.md` | Coordination de plusieurs agents, intégration et continuité mémoire. |
| `ai/plugins/` | Contrat de plugins/outils IA et registre des intégrations. |
| `MEMORY.md`, `NEXT_TASK.md`, `AGENTS.md` | Mémoire vivante, tâche active et règles de dépôt. |

## Vision en une phrase

**BUD doit pouvoir partir d'une friche, survivre, apprendre, cultiver, fabriquer, commercer, bâtir et fédérer une communauté dont chaque personne, bâtiment, matière et trajet a une utilité réelle — jusqu'à faire renaître un réseau de villages et de régions dans une civilisation éco-techno post-effondrement.**

## Références de design

Nous étudions des principes de boucle et de lisibilité, jamais des contenus à recopier :
- *Bellwright* : recrutement, expansion de colonies, libération/ralliement des localités, survie, progression et quêtes.
- *ASKA* : besoins des villageois, travail en équipe, rôles, saisons, défense et organisation d'une tribu.
- *Farmer's Dynasty* : vie agricole, réparation et reconstruction, relations sociales et quêtes de personnages.
- *Medieval Dynasty* : survie saisonnière, construction, artisanat, attribution des métiers, foyer, économie et progression à long terme.

Les références et leurs sources sont détaillées dans `docs/game-design/REFERENCE_ANALYSIS.md`. La refonte du game feel, des boucles et des anti-patterns est définie dans `docs/game-design/MECHANICS_REDESIGN.md`.

**Doctrine gameplay :** profondeur des conséquences, simplicité des commandes; une mécanique doit proposer un choix, une découverte, une expression ou une récompense visible. Répétition courte, délégation progressive, quêtes multi-solutions et explications contextuelles sont des critères de qualité. Charger `skills/gameplay-fun-and-loop-design/SKILL.md` pour tout nouveau système joueur.

## Règle de vérité

Le pack définit une **direction et une architecture cible**, pas une déclaration que tous les systèmes existent. Toujours classer un élément comme `ACTIF ET VÉRIFIÉ`, `ACTIF PARTIEL`, `PROTOTYPE NON BRANCHÉ`, `CIBLE NON IMPLÉMENTÉE`, `NON VÉRIFIÉ`, `HISTORIQUE` ou `RETIRÉ`. Le dépôt, les tests et Git priment sur les documents de conception.

## Liens principaux

- [Prompt maître](prompts/MASTER_PROMPT_GANJA_DYNASTY.md)
- [Revue des architectures backend de jeux](docs/research/game-backend-systems-review-2026-12.md)
- [ADR 0006 — backend autoritaire](docs/adr/0006-authoritative-physical-world-backend.md)
- [Contrat backend](docs/architecture/authoritative-gameplay-backend.md)
- [Items et interactions physiques](docs/architecture/physical-items-and-interactions.md)
- [Automation universelle des jobs](docs/architecture/world-automation-and-job-runtime.md)
- [Matrice des items et automatisations](docs/architecture/world-item-automation-matrix.md)
- [Contrats du catalogue et des recettes](docs/architecture/content-catalog-and-recipe-contracts.md)
- [Vision du jeu](docs/game-design/VISION.md)
- [Piliers gameplay](docs/game-design/PILLARS.md)
- [Boucles et progression](docs/game-design/GAMEPLAY_LOOP_AND_PROGRESSION.md)
- [Refonte des mécaniques fun](docs/game-design/MECHANICS_REDESIGN.md)
- [Analyse des références](docs/game-design/REFERENCE_ANALYSIS.md)
- [Revue des moteurs navigateur](docs/research/browser-open-world-engine-review-2026-12.md)
- [Roadmap par tranches verticales](docs/game-design/ROADMAP_VERTICAL_SLICES.md)
- [Catalogue des systèmes](docs/game-design/SYSTEM_CATALOG_AND_CONTRACTS.md)
- [Blueprint de contenu](docs/game-design/CONTENT_BLUEPRINT.md)
- [Chaîne chanvre et commerce](docs/game-design/HEMP_VALUE_CHAIN_AND_GLOBAL_TRADE.md)
- [Monde et factions](docs/game-design/WORLD_AND_FACTIONS.md)
- [Conception pédagogique](docs/game-design/EDUCATIONAL_DESIGN.md)
- [Portes d'acceptation](docs/game-design/ACCEPTANCE_GATES.md)
- [Coordination des agents](ai/AGENT_WORKFLOW.md)
- [Protocole mémoire](ai/MEMORY_PROTOCOL.md)
- [Index des prompts](prompts/README.md)
- [Registre plugins IA](ai/plugins/PLUGIN_REGISTRY.md)


## Nouvelle doctrine backend — items réels et automation

Chaque item du jeu doit avoir une identité runtime et un emplacement unique. L’inventaire est un conteneur, le stock est une projection, le mesh est une représentation, le cargo est un déplacement réel. Les PNJ réservent, portent et déposent les mêmes IDs ; les ateliers consomment des lots réservés et placent les sorties dans des buffers ; les quêtes réagissent aux événements métier. Toute action passe par un command gateway avec validation et reçu idempotent. Lire les contrats `docs/architecture/authoritative-gameplay-backend.md`, `physical-items-and-interactions.md`, `world-automation-and-job-runtime.md`, `world-item-automation-matrix.md` et `content-catalog-and-recipe-contracts.md`. Les noyaux `src/simulation/physicalWorldCore.ts` et `physicalWorldCommands.ts` sont des preuves isolées (50 + 142 assertions), avec work orders réservant intrants, outils et sorties, pas encore connectées au jeu.
