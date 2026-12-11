# Vérifications et niveaux de preuve

## Règle de lecture
- **Syntaxe** : parser TS/TSX; n'est pas un typecheck complet.
- **Static audit** : assertions de présence/contrat; ne lance pas tout le jeu.
- **Unit tests** : Vitest ciblé, pas forcément suite complète.
- **Build** : `tsc -b && vite build`, valide types et bundle.
- **Runtime navigateur** : interaction réelle WebGPU/WebGL2, transitions, visuel et performances. Ne peut être déduit d'un build.

## Validation rapide

```bash
npm run context
git status --short
npm run check:playcanvas-preview
npm run check:skills
npm run check:docs
npm run check:startup-preload
npm run check:runtime-diagnostics
npm run check:adaptive-graphics
npm run check:render-integrity
npm run check:pedestrian-navigation
npm run check:residents
npm run check:autonomous-workforce
npm run check:settlement-fixes
```

## Laboratoire PlayCanvas (introduit en preview.14; inchangé en preview.15)

`tools/verify-playcanvas-migration.mjs` contrôle statiquement : version PlayCanvas pin, route opt-in, maintien du moteur historique par défaut, séparation des imports, choix WebGPU/WebGL2, CameraFrame/AGX, DynamicSkyEffect, IBL/haze, ombres multi-cascades, roughness PBR, 36 cartes PBR, 4 GLB, DPR et warm-up.

Ce script ne valide pas les signatures TypeScript, la création du device, les shaders, le rendu des ombres, la qualité visuelle, le FPS ou la mémoire GPU. Ces points exigent build et navigateur réels.

## Contrôle plus large

```bash
npm run check:all
```

Cette commande comprend de nombreux scripts spécifiques, `npm test` puis `npm run build`. À exécuter seulement avec les dépendances installées. En environnement sans `node_modules`, ne pas annoncer qu'elle a passé.

## Préchargement / assets

- Runtime historique : `tools/verify-startup-preload.mjs`, manifeste actuel, images GLB incorporées, zones et UI.
- PlayCanvas : vérifier F8 avec 40/40 ressources (36 cartes PBR + 4 GLB), aucun chargement tardif, warm-up de 45 événements `frameend` et DPR cible/réel.
- Le chargement CPU/HTTP n'est pas la même chose que l'upload GPU ni le warm-up des shaders.
- GLB source cottage : comparer image embarquée, matériaux, UV, normales, unités et pivot. Asset procedural chêne/chanvre/chariot est un placeholder de test.

## Performance F3

Toujours reproduire même scène, caméra, route, durée, résolution, navigateur et nombre de PNJ. Capturer au moins 30 s après échauffement. Comparer FPS moyen/médiane/p95, frame intervals, draw calls, triangles, géométries, textures, tier, DPR réel/cible et backend. GPU timer absent signifie pas de GPU time mesuré. Les captures Serre 7 et Basse-Rive ne sont pas directement comparables.

## Tests mobilité / autonomies existants

- `tools/verify-road-routing.mjs`
- `tools/verify-road-geometry.mjs`
- `tools/verify-pedestrian-pathfinding.mjs`
- `tools/verify-resident-travel.mjs`
- `tools/verify-autonomous-workforce.mjs`
- `tools/verify-village-employment.mjs`
- `tools/verify-settlement-cart-fixes.mjs`

## Statut preview.14 — 11 décembre 2026

 le validateur PlayCanvas (42), le contrat version (5), les skills (17), les liens markdown (73/55 fichiers), le préchargement (43), diagnostics (76), sécurité graphique (11), adaptation (28), animation (13), routage (296), géométrie route (900), trajets résidents (754), emploi (110), workforce (78), correctifs colonie (12), audit F3 (21), audit runtime (14) et transpilation TS/TSX (2160 assertions / 155 fichiers) passent. Le GLB cottage passe également son audit d’images et matériaux. `npm test` n’a pas pu démarrer (`vitest: not found`); `npm run build` ne passe pas car les dépendances ne sont pas installées (`zustand` et autres modules absents). Aucun build Vite, test Vitest, déploiement Netlify ou runtime navigateur PlayCanvas ne doit être considéré validé.


## Statut preview.15 — 11 décembre 2026

Validations exécutées sur la branche `feature/playcanvas-engine-migration-preview14` après intégration du ledger des coproduits : filière industrielle physique (39), économie atelier (47), export physique existant (56), workforce autonome (78), marché villageois (13), mouvement des charrettes (22), trajets résidents (754), A* piéton (29), migration PlayCanvas (42/42), 17 skills, 73 liens Markdown sans lien cassé et TypeScript strict ciblé sur `src/simulation`. `git diff --check` est propre. Audit économique de 120 jours : 13 320 repas, zéro pénurie; `check:repair` : 15 861 assertions; routes/géométrie : 296/900; résilience et incidents atelier validés.

Les dépendances ne sont pas présentes dans cet environnement et aucun `package-lock.json` n'est livré dans la base. `npm test` a été tenté mais s'arrête sur `vitest: not found`; `npm run build` a été tenté mais échoue à la résolution de `zustand`, React, Three et Vite. Le build Netlify et le runtime navigateur n'ont pas été exécutés pour preview.15. Ces points restent des portes de sortie obligatoires; les validations statiques/intégration ci-dessus ne les remplacent pas.


## Pack de conception et d'agents IA — 11 décembre 2026

Après preview.15, ajout documentaire sans changement de code runtime ni de version applicative : prompt maître, 13 prompts spécialisés, 10 documents game-design, workflow multi-agents, protocole mémoire, registre/auteur de plugins IA et 7 nouveaux skills (24 skills canoniques au total). `npm run check:skills` : 24 SKILL.md valides. `npm run check:docs` : 112 liens locaux valides sur 100 fichiers Markdown, aucun lien cassé. `git diff --check` propre. Aucun test runtime, build Vite ou déploiement n'est revendiqué pour cette tranche documentaire.

## Revue moteurs navigateur et refonte du gameplay — 11 décembre 2026

Tranche documentaire de recherche et de conception, sans changement runtime :

- `docs/game-design/REFERENCE_ANALYSIS.md` : comparaison de Bellwright, ASKA, Medieval Dynasty, Farmer's Dynasty et projets open source web (Claudeage, Aetheria, WebCraft), avec principes et anti-patterns.
- `docs/research/browser-open-world-engine-review-2026-12.md` : PlayCanvas, Babylon.js, Three.js, support WebGPU/WebGL2, Rapier, Recast/Detour et protocole de benchmark comparable.
- `docs/game-design/MECHANICS_REDESIGN.md` : refonte des boucles d'action, d'aventure, de village, survie, culture, atelier, PNJ, logistique, commerce, quêtes, exploration, progression, interface et test de fun.
- `skills/gameplay-fun-and-loop-design/SKILL.md` ajouté; registre canonique porté à 25 skills.
- `NEXT_TASK.md` place désormais la verticale « La première récolte, le premier marché » comme priorité joueur, sans annuler les travaux techniques ledger/commerce restant.

Les validateurs `check:skills`, `check:docs`, `git diff --check` et `npm run context` doivent être exécutés pour cette tranche. Aucun test navigateur, benchmark moteur, build Vite ou changement gameplay runtime n'est revendiqué par cette documentation.

## Refonte backend métier et objets physiques — 11 décembre 2026

Tranche de recherche, architecture, prompts et skills ; aucun code runtime ni `SAVE_VERSION` modifié.

### Livrables

- Recherche comparative des patterns : Unreal Mass Entity/Mass Gameplay, Colyseus/Nakama, PlayFab Economy, Recast/Detour, Rapier, IndexedDB et déterminisme Factorio dans `docs/research/game-backend-systems-review-2026-12.md`.
- ADR 0006 : noyau gameplay local autoritaire en solo, `CommandGateway`, transactions, reçu idempotent et migration verticale ; pas de serveur distant ajouté.
- Contrats : `docs/architecture/authoritative-gameplay-backend.md`, `physical-items-and-interactions.md`, `world-automation-and-job-runtime.md`.
- Matrice universelle `docs/architecture/world-item-automation-matrix.md` : **23 domaines** de flux et d'automatisation, des objets au sol jusqu'à la simulation régionale.
- Trois skills de base pour les workflows multi-domaines : `authoritative-gameplay-backend`, `physical-world-items-and-interactions`, `world-item-automation-and-simulation`. Les 28 skills et les 13 prompts agents référencent le contrat d'objets réels et la matrice.
- `AGENTS.md`, `MEMORY.md`, `NEXT_TASK.md`, `PROJECT_AUDIT.md`, `ARCHITECTURE.md`, `PRESERVED_SYSTEMS.md`, `AI_PRODUCTION_PACK.md` et les documents game-design synchronisés.

### État code constaté (pas une fonction livrée)

- Inventaire BUD : `InventoryStack { id, count }`.
- Ledger : quantités agrégées par dépôt pour un sous-ensemble des matières.
- Lots : module `materialLots.ts` pur et isolé.
- Interactions : plusieurs callbacks/actions spécifiques dans `src/world/*` et `src/core/store.ts`.
- Sauvegarde : localStorage `SAVE_VERSION=14`.
- Aucun backend réseau distant. Le backend autoritaire local est une cible architecturale.

### Validations exécutées

- `npm run check:skills` : **28 skills validés** (frontmatter, noms, chemins et liens locaux).
- `npm run check:docs` : **206 liens locaux / 115 fichiers Markdown, zéro lien cassé**.
- `npm run check:simulation-types` : TypeScript strict ciblé sur `src/simulation/*.ts` et `houseGeometry.ts` passé.
- `npm run check:repair` : 15 861 assertions statiques passées.
- `npm run check:roads` : routage 296 et géométrie 900 assertions passées.
- `npm run check:residents` : 754 assertions, 40 liens domicile/travail routables.
- `npm run check:village-employment` : 110 assertions passées.
- `npm run check:autonomous-workforce` : 78 assertions passées.
- `npm run check:workshops` : 47 assertions passées.
- `npm run check:food-production` : 15 jours, 1 665 repas, zéro pénurie.
- `npm run check:shipments` : 22 assertions passées.
- `npm run check:trade` : 13 assertions passées.
- `npm run check:workshop-ledger-selection` : 52 assertions passées.
- `npm run check:textile-chain` : 39 assertions passées.
- `npm run check:regional-exports` : 56 assertions passées.
- `npm run check:version` : 5/5 et `npm run check:playcanvas-preview` : 42/42.
- `git diff --check` : propre après normalisation des fins de fichier.

### Validations incomplètes / non exécutées

- `npm run audit:economy:annual` a atteint J180/365 puis a dépassé la limite d'exécution de la session ; audit annuel **incomplet**, pas un pass.
- `node_modules/.bin/vitest`, `vite` et `tsc` locaux sont absents. Vitest complet et build Vite n'ont pas été exécutés pour cette tranche.
- Aucun navigateur, test visuel, benchmark du renderer ou build Netlify exécuté.
- À cette date, le modèle `ItemEntity`/`ContainerEntity` et le `CommandGateway` étaient uniquement documentaires ; la tranche de backend ajoutée ci-dessous introduit ensuite un prototype isolé de transfert, pas encore connecté au runtime ni au save.

## Refonte backend et premier noyau items — vérification finale de la tranche

- `npm run check:physical-world-core` : **50 assertions passées** (transferts complets/partiels, identité, provenance, portée, ligne de vue, droits source/destination, capacités masse/volume/slots, filtres tags, version attendue, retry, réutilisation de commandId avec payload différent, invariants parent/enfant).
- `npm run check:physical-world-commands` : **142 assertions passées** (dépôt, consommation, installation, réservations concurrentes, démarrage/annulation/complétion d'un work order, outils non-stackables, durée proportionnelle au batch, buffers de sortie réservés, interdiction de détourner un item verrouillé, bilan matière, provenance, idempotence et versions). Ce check est inclus dans `check:all`.
- Le vérificateur compile le module TypeScript vers un dossier temporaire avec `tsc`, puis exécute les scénarios headless ; il ne dépend pas du support expérimental de stripping TypeScript de Node.
- `npm run check:simulation-types` : TypeScript strict ciblé sur `src/simulation/*.ts` et `houseGeometry.ts` passé.
- `npm run check:skills` : **28 skills valides**.
- `npm run check:docs` : **218 liens locaux sur 116 fichiers Markdown, zéro lien cassé**.
- `git diff --check` : propre.
- Tests de régression relancés : réparation 15 861 ; routage 296 ; géométrie route 900 ; trajets résidents 754 (40/40 routables) ; emploi 110 ; workforce 78 ; ateliers 47 ; production alimentaire 15 jours / 1 665 repas / zéro pénurie ; expéditions 22 ; marché 13 ; sélection du ledger atelier 52 ; filière textile 39 ; exports régionaux 56 ; contrat version 5/5 ; PlayCanvas 42/42.
- `audit:economy:annual` : la tentative antérieure a atteint J180/365 avant dépassement de délai ; **audit annuel incomplet**.
- Vitest et build Vite complets non exécutés faute des dépendances locales (`node_modules` absent). Aucun test navigateur, Netlify, rendu visuel ou benchmark moteur exécuté.
- Aucun branchement runtime dans `store.ts`, HUD, renderer, PNJ ou sauvegarde ; `SAVE_VERSION=14` et `GAME_VERSION=0.12.3-preview.15` inchangés.
