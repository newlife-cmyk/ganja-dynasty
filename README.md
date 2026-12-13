# GANJA DYNASTY

**Version source :** `0.12.3-preview.42`
## Release courante — preview.42

Étend la résilience industrielle aux quatre machines de la chaux. Four, slaker et broyeur utilisent maintenant des pièces physiques spécialisées depuis un magasin fini, un outil dédié, un kit de consignation/EPI, des compétences métier, des délais de sécurité et des durées propres. Le dispatcher transporte les mêmes ItemEntity au banc ; Mireille les réserve et les porte, consomme les pièces, use et rend l'outil ainsi que le kit avant de résoudre l'incident. Le test spécialisé passe 190 assertions ; la boucle concasseur preview.41 reste couverte par 74 assertions. Aucun réassort magique. Voir `BUILD_REPORT-v0.12.3-preview.42-industrial-maintenance-procedures.md` et `docs/architecture/physical-industrial-maintenance-resilience.md`.

**État :** PlayCanvas reste expérimental; verticale physique Basse-Rive, filière graines/huile/beurre/farines, achats autonomes des foyers, repas PNJ assis, composteur à maturation, eau physique, entretien autonome du compost par PNJ et chaîne de tiges (rouissage/séchage/cassage/scutching/peignage/filature/retordage, papeterie, chanvre-chaux, murs et ouvriers bâtisseurs), ainsi qu’une carrière et une ligne locale de liant hydraulique intégralement raccordée au champ de chanvre : extraction, concassage, combustible issu des poussières récoltées, eau apportée par PNJ, cuisson, extinction, broyage et livraison du liant grade A au mélangeur dans un scénario sans matière fixture; build navigateur non certifié.

Ganja Dynasty est un RPG médiéval de construction de village et de filières agricoles/industrielles autour du chanvre. La simulation, les métiers, l'économie, les commandes d'atelier, les routes et les sauvegardes doivent rester indépendants du framerate et du moteur de rendu.

## Démarrage développeur

```bash
npm install
npm run dev
```

Ne pas ouvrir `index.html` directement via `file://` : le runtime utilise les modules ES, les assets et le serveur Vite.

Le laboratoire PlayCanvas est isolé; Three.js / React Three Fiber reste provisoirement le renderer de jeu par défaut. Le laboratoire de migration PlayCanvas est accessible explicitement via :

```text
?renderer=playcanvas-preview
```

Il ne doit devenir le renderer principal qu'après passage du build, des tests, de la matrice WebGPU/WebGL2 et des benchmarks comparatifs définis dans `docs/adr/0004-playcanvas-renderer-migration.md`.

## Ordre de reprise IA

1. `MEMORY.md` — tampon de mémoire technique condensée.
2. `NEXT_TASK.md` — prochaine tranche et critères de sortie.
3. `AGENTS.md` — règles de modification et de validation.
4. `npm run context` et `git status --short` — delta réel du dépôt.
5. Résoudre le profil de tâche (`skills/TASK_ROUTING.json`), charger tous les skills canoniques et modules source listés par `skills/ACTIVE_TASK.json`, lire références + exemples, puis exécuter `npm run check:skills`. Ne pas réduire arbitrairement à un seul domaine.

Les rapports et journaux historiques sont conservés dans `docs/archive/`; ils ne sont pas prioritaires pour chaque reprise. Git constitue l'historique des changements, `MEMORY.md` le contexte actuel et `NEXT_TASK.md` le travail suivant.

## Architecture actuelle et cible

- **UI :** React 19, HUD/menus/dialogues HTML.
- **Simulation :** Zustand et modules TypeScript purs, sauvegarde `SAVE_VERSION=14`.
- **Renderer historique :** Three.js 0.186, React Three Fiber 9.4, Drei 10.7, Rapier 2.2. Toujours le runtime par défaut pendant la migration.
- **Renderer cible en laboratoire :** PlayCanvas Engine `2.24.4`, WebGPU prioritaire avec WebGL2 fallback, PBR, DynamicSky/IBL, ombres solaires, CameraFrame et profils Low/Balanced/High.
- **Navigation :** graphe routier et A* piéton conservés comme référence; aucun navmesh foule PlayCanvas n'est encore intégré.

## Commandes de validation ciblées

```bash
npm run check:playcanvas-preview
npm run check:skills
npm run check:docs
npm run check:settlement-fixes
npm run check:pedestrian-navigation
npm run check:residents
npm run check:village-employment
npm run check:autonomous-workforce
npm run assets:validate
```

`npm run build`, `npm test` et `npm run check:all` exigent une installation de dépendances complète. Ne pas annoncer un build validé sans exécuter effectivement ces commandes.

## Docs clés

- `ARCHITECTURE.md` — architecture vivante.
- `docs/architecture/current-system-map.md` — carte des sous-systèmes.
- `docs/adr/0004-playcanvas-renderer-migration.md` — décision et critères de migration.
- `docs/adr/0006-authoritative-physical-world-backend.md` — noyau de commandes et items physiques.
- `docs/architecture/world-item-automation-matrix.md` — automatisation de chaque flux du monde.
- `docs/architecture/physical-hemp-stalk-processing.md` — chaîne physique des tiges, fibres, fil, cordage et limites agronomiques.
- `docs/architecture/physical-hemp-paper-processing.md` — cardage des étoupes, eau physique, pâte humide, feuilles A4 et bilans matière.
- `docs/architecture/content-catalog-and-recipe-contracts.md` — règles du catalogue, des recettes, bâtiments, jobs et interactions.
- `docs/research/browser-engine-rendering-decision-2026-12.md` — veille moteur web.
- `docs/design/hemp-value-chain-and-farming-gameplay.md` — gameplay agricole et industriel chanvre.
- `skills/README.md` — index des compétences agent.

## Pack de conception IA

Le prompt maître, les prompts d'agents, les documents de vision gameplay et les skills spécialisés sont indexés dans [`AI_PRODUCTION_PACK.md`](AI_PRODUCTION_PACK.md). Ce pack décrit la cible de design et n'affirme pas que toutes les fonctions sont déjà codées.

## Backend gameplay et objets du monde

La cible est décrite dans [ADR 0006](docs/adr/0006-authoritative-physical-world-backend.md) et les contrats [backend autoritaire](docs/architecture/authoritative-gameplay-backend.md), [items physiques](docs/architecture/physical-items-and-interactions.md) et [automation des jobs](docs/architecture/world-automation-and-job-runtime.md). Chaque item manipulable doit avoir une identité et une localisation unique ; visuels 3D, HUD et animations projettent cet état sans créer de stock parallèle.

Le dépôt ne possède pas encore ce backend universel. Une première verticale live est toutefois raccordée : capsule de Serre 7 et ferraille de Basse-Rive passent en objets physiques, traversent le sac, les buffers d’établi, un work order temporisé et l’installation du kit dans un socket de relais. Le HUD et les meshes projettent `GameState.physicalWorld`; la sauvegarde v14 inclut le sous-schéma physique v1. Les autres matériaux, PNJ, ateliers, marchés, contrats et cargos restent partiellement legacy. Lire `docs/architecture/basse-rive-physical-repair-slice.md` avant toute extension et charger les skills `authoritative-gameplay-backend`, `physical-world-items-and-interactions`, `persistence-and-transactions` et `world-item-automation-and-simulation`.

## Transporteur physique PNJ — preview.15

La quête du relais introduit une première course physique autonome : Mireille transporte la ferraille existante vers le buffer d'établi par un chemin A*, tandis que BUD apporte une capsule de Serre 7. La production et l'installation du kit utilisent les mêmes ItemEntity IDs. Voir `docs/architecture/physical-hauling-jobs.md`, `NEXT_TASK.md` et les validations `npm run check:physical-courier` / `npm run check:physical-courier-store`. Cette intégration concerne un seul résident et ne représente pas encore la migration du workforce entier.
