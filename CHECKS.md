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
