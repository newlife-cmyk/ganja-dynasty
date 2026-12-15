# Règles de travail pour agents IA

## Système de production IA intégré

Le manuel opératoire du dépôt est `ai/production-control/README.md`. Le pack ZIP v3 a été fusionné dans le Git ; il n'est ni un téléchargement, ni une dépendance, ni un dossier de Skills parallèle.

Au début de chaque session, appliquer `.agents/skills/ganja-dynasty-production-orchestrator/SKILL.md`, découvrir les outils réellement disponibles via `ai/production-control/CAPABILITY_DISCOVERY.md`, lire `MEMORY.md` / `NEXT_TASK.md`, vérifier Git, résoudre un profil exact et enregistrer uniquement les Skills effectivement lus dans `skills/ACTIVE_TASK.json`.

Pour toute modification visible ou nécessitant le navigateur, charger également `.agents/skills/ganja-dynasty-browser-playtest/SKILL.md`. Pour le cycle de vie device/moteur et la parité renderer, charger `skills/engine-runtime-device-and-renderer-parity/SKILL.md`.

Commandes de contrôle intégrées :
- `npm run doctor:agent` — inventaire local non destructif des outils et du dépôt.
- `npm run audit:agent-skills` — audit statique des Skills, routes et reçu.
- `npm run check:production-control` — contrôle du système IA intégré.
- `npm run check:skills` — validation canonique de la fusion des Skills et du profil actif.

Les Skills méta orchestrent les Skills métier ; elles ne les dupliquent pas. Les scripts ne contournent pas les permissions de l'hôte. Une capacité absente doit être signalée, jamais simulée.

## Ordre de lecture minimal
1. Lire `MEMORY.md` et `NEXT_TASK.md`.
2. Vérifier `git status --short --branch`, HEAD, worktrees et `npm run context`.
3. Charger `.agents/skills/ganja-dynasty-production-orchestrator/SKILL.md`, découvrir les capacités réelles, puis `skills/project-onboarding/SKILL.md`.
4. Résoudre le profil de tâche avec `npm run skills:resolve -- --task=<profil>` et charger **tous** les skills canoniques et modules source listés. Pour les modifications de monde physique multi-domaines, le socle obligatoire est `authoritative-gameplay-backend` + `physical-world-items-and-interactions` + `world-item-automation-and-simulation` + `persistence-and-transactions` + `quality-engineering-and-release`; ajouter tous les domaines réellement touchés (agriculture, chanvre, économie, logistique, PNJ, construction, météo, rendu, etc.). Il n'existe plus de limite arbitraire à un skill métier.
6. Enregistrer le profil et les lectures dans `skills/ACTIVE_TASK.json`; `npm run check:skills` échoue si les skills/modules requis, références ou exemples sont absents du registre.
7. Lire uniquement les modules de code et tests concernés.

## Règles moteur / rendu
- PlayCanvas Engine 2.24.4 est le renderer de production par défaut; Three.js/R3F/Rapier n'est accessible que par rollback explicite `?renderer=three-legacy` tant que les écarts de parité restent à fermer.
- Pour PlayCanvas, lire obligatoirement `skills/playcanvas-engine-migration/SKILL.md`, `skills/engine-runtime-device-and-renderer-parity/SKILL.md` et l'ADR 0004.
- React possède le HUD; simulation/Zustand possèdent état, transactions, emplois, tâches et sauvegardes; le renderer ne possède que la représentation visuelle.
- Aucun callback de rendu ne décide d'une production, d'un inventaire, d'un paiement, d'une affectation de travail ou d'un trajet métier.
- Unité 1 = 1 mètre, Y up. Colliders, points d'accès, pivots de roue et nav doivent être définis indépendamment des meshes de rendu.
- Les ombres solaires restent activées dans les profils compatibles. Ajuster résolution/cascades/casters avant de les supprimer.
- Les textures albedo sont sRGB; normal/roughness/AO sont data linéaires. Pour PlayCanvas, les roughness maps utilisent `glossMap` et `glossInvert=true`.
- Assets partagés : owner explicite, aucun dispose prématuré, warm-up GPU mesuré, échec/timeout avec récupération.

## Contrats non négociables
- Sélectionner les skills par profil de tâche explicite (`skills/TASK_ROUTING.json`), pas par recherche de sous-chaînes ou mot-clé ambigu. Chaque profil justifie les domaines inclus et les exclusions.
- Préserver `SAVE_VERSION=14`; migration de sauvegarde seulement avec tests dédiés.
- Simulation/économie/IA indépendantes du framerate et du moteur.
- Aucun système automatique ne fabrique des stocks : réservations, transferts, transformation, sortie et stockage restent transactionnels.
- Chaque objet manipulable possède une identité runtime et un emplacement unique. Les piles/lots homogènes sont des entités physiques en quantité, pas des nombres sans localisation.
- Le rendu d'un item, son icône HUD, son attache à une main et son visuel dans une caisse sont des projections du même ID. Le nombre de meshes/rigid-bodies peut être inférieur au nombre d'unités via instancing/stacking, jamais au prix d'une perte d'identité métier.
- Toute interaction passe par une commande métier validée; React, un raycast, une animation ou le renderer ne modifient jamais directement les stocks, items, bâtiments, monnaie ou quêtes.
- Chaque item actif a un seul parent (conteneur, slot/socket, cargo) ou une transform monde; pas de copie entre sol/sac/stock/machine/charrette/marché.
- Les bâtiments réservent leurs accès et restent reliés au réseau; les routes ne sont pas corrigées en supprimant des bâtiments.
- A* actuel reste oracle/fallback tant que le navmesh/crowd n'est pas validé.
- Ne pas retirer Three/R3F/Rapier avant que la migration graphique et gameplay entière soit validée; la route PlayCanvas doit rester bundle-isolée.

## Discipline par build
1. Inspecter le delta Git et critères `NEXT_TASK.md`.
2. Écrire un plan court pour les tâches multi-fichiers.
3. Modifier une tranche cohérente; ne pas réécrire rendu, simulation et persistance en une fois.
4. Exécuter validateurs ciblés, tests associés, liens docs et skills.
5. Mettre à jour `MEMORY.md`, `NEXT_TASK.md`, rapport et notes de version.
6. Relire le diff, vérifier les secrets/artefacts, commit explicite.

## Gestion mémoire / Git
- `MEMORY.md` : tampon concis de l'état réel et des preuves, pas un journal brut.
- Les contrats métier de référence sont `docs/architecture/authoritative-gameplay-backend.md`, `physical-items-and-interactions.md`, `world-automation-and-job-runtime.md`, `world-item-automation-matrix.md` et `content-catalog-and-recipe-contracts.md`; toute nouvelle feature doit être raccordée à eux ou documenter explicitement l'exception.
- `NEXT_TASK.md` : uniquement la prochaine tranche.
- `docs/archive/` : anciens rapports, prompts, journaux et vérifications; les garder pour historique mais ne pas les relire systématiquement.
- `npm run context` : aperçu branche/commit/delta. Git donne le diff et l'historique.
- Ne taguer une version que lorsque les gates de release correspondantes sont vraiment passées.

## Honnêteté des tests
Toujours différencier assertions statiques, validation asset, tests unitaires, build de production, déploiement et runtime navigateur. Ne pas annoncer un FPS sans capture comparable et ne pas annoncer un build réussi sans commande complète réussie.

## Mandat gameplay et orchestration
- Pour le mandat global de développement dans Git, lire `ai/production-control/MASTER_PROMPT_GPT_CODEX.md` ; pour la vision du jeu, lire `docs/game-design/VISION.md`, `PILLARS.md`, `GAMEPLAY_LOOP_AND_PROGRESSION.md` et `MECHANICS_REDESIGN.md`. `AI_PRODUCTION_PACK.md` est un index de compatibilité.
- Les documents `docs/game-design/` décrivent la cible; vérifier chaque fonctionnalité dans le code avant de l'annoncer active.
- Pour plusieurs agents, appliquer `ai/AGENT_WORKFLOW.md`; un orchestrateur intègre les changements et un seul propriétaire édite les fichiers partagés.
- Les outils externes/plugins sont facultatifs; suivre `ai/plugins/PLUGIN_REGISTRY.md`. Aucun service absent ne doit devenir dépendance essentielle du jeu.

## Mémoire et historique de release
- `MEMORY.md` contient uniquement l'état courant et les invariants actifs; ne pas y empiler les journaux des anciennes previews.
- `NEXT_TASK.md` décrit la tranche suivante et ses limites.
- `GIT_HISTORY.md` est le seul journal texte consolidé des commits; `.git` reste la source de vérité complète.
- Ne pas ajouter de nouveau `BUILD_REPORT-*`, `RELEASE_NOTES-*` ou changelog par preview. Mettre à jour `CHECKS.md`, `PROJECT_AUDIT.md`, `MEMORY.md` et `NEXT_TASK.md`, puis régénérer `GIT_HISTORY.md` à la release.
- Garder les documents d'architecture, ADR, design/recherche et skills historiques encore référencés; retirer les artefacts de release redondants plutôt que supprimer du code gameplay encore consommé.


## Tronc Git stable et discipline des branches
- `main` est l'unique ligne longue durée, stable et déployable. Une migration moteur ou une preview ne crée pas une branche permanente.
- Une seule branche courte par tranche, créée depuis `main`, préfixée `work/` ou `fix/`; une PR vers `main`, CI verte, merge puis suppression de la branche lorsqu'elle est devenue ancêtre de `main`.
- Ne pas créer de branches distinctes par moteur, preview, jour ou sous-système. Les travaux parallèles se font en worktrees/PR courtes avec un propriétaire d'intégration.
- Ne jamais faire de merge aveugle ou écraser un runtime riche par un laboratoire. En cas de divergence, comparer les contrats, préserver les historiques et résoudre les collisions par fonction/test.
- `main` utilise PlayCanvas 2.24.4 comme renderer de production par défaut selon ADR 0004; Three/R3F/Rapier reste uniquement le rollback explicite `?renderer=three-legacy` tant que les écarts de parité sont testés. Aucun stockage, job, paiement, navigation ou transaction ne migre dans le renderer.


## Utilisation complète des Skills

Trois couches de Skills et une couche d'outils transverses complémentaires sont disponibles ; elles ne doivent pas être dupliquées :

1. `skills/<nom>/SKILL.md` : compétences canoniques GANJA DYNASTY, sélectionnées par `skills/TASK_ROUTING.json`.
2. `.agents/skills/ganja-dynasty-*/SKILL.md` : orchestration de session et playtest navigateur.
3. `.agents/skills/<skill-playcanvas>/SKILL.md` : 16 compétences officielles PlayCanvas épinglées, à charger seulement pour les tâches moteur concernées.

Les outils transverses à la demande restent des Skills méta dédiés sous `.agents/skills/ganja-dynasty-*` ; ils n'entrent pas dans le routeur des compétences métier et ne changent pas le reçu actif pour une simple lecture.
- Quand l'utilisateur demande explicitement **« utilise Archify »**, charger `.agents/skills/ganja-dynasty-archify/SKILL.md` et `docs/ai/ARCHIFY_INTEGRATION.md`. Archify analyse le dépôt à partir de son état Git ; il ne s'exécute jamais automatiquement à chaque session.

Pour une tâche PlayCanvas, charger le profil métier complet, puis le ou les Skills officiels correspondant à l'opération (bootstrap, conventions, assets, scène, animation, lumière, runtime, shader, draw calls ou pixels). Le runtime réellement installé est React + PlayCanvas Engine direct 2.24.4 ; les références Web Components n'autorisent pas une migration de surface. Vérifier les signatures contre le pin du dépôt.

Le pack GPT 1.0.0 (15 compétences projet, 16 adaptations PlayCanvas) est réconcilié dans `docs/ai/GPT_SKILLS_PACK_INTEGRATION.md` et `docs/ai/GPT_SKILLS_KNOWLEDGE.md`. Les compétences projet sont fusionnées dans les Skills canoniques ; le diagnostic shader est le seul nouveau Skill dédié. Les instructions destinées au Projet ChatGPT sont dans `docs/ai/GPT_PROJECT_INSTRUCTIONS.md`.

Un Projet ChatGPT ne garantit pas la découverte automatique de `.agents/skills/` : lire explicitement les fichiers référencés par le profil et le guide PlayCanvas. Ne marquer comme lu que le contenu effectivement consulté.


Pour chaque Skill PlayCanvas officiel chargé, lire aussi la section projet homonyme dans `docs/ai/PLAYCANVAS_PROJECT_ADAPTATIONS.md`. La source upstream reste intacte ; la section projet porte seulement les contraintes BUD, monde, assets, rendu et runtime propres au jeu.


## Règle anti-dispersion Git — obligatoire

- Une branche de travail par **tranche de production cohérente**, pas une branche par sous-problème, fichier, correctif documentaire ou test.
- Avant de créer une branche, inspecter les PR ouvertes et les branches existantes. Si une PR ouverte ou une branche active couvre déjà le même objectif, la reprendre et y ajouter les changements cohérents.
- Quand une tranche est intégrée, revenir sur `main`, récupérer son HEAD réel et seulement ensuite démarrer la suivante. Ne pas conserver plusieurs branches actives concurrentes pour une même feature.
- Ne pas supprimer les branches historiques automatiquement. Vérifier qu'elles sont déjà intégrées, qu'aucun commit unique ne subsiste et qu'aucune PR/worktree ne les utilise ; sans preuve, les conserver.
- `NEXT_TASK.md` décrit la prochaine tranche non commencée. Les sous-étapes de la tranche active restent dans `skills/ACTIVE_TASK.json` et la PR ; ne pas réécrire NEXT_TASK avec une tâche déjà terminée ou une étape déjà en cours.
- Si un travail est trop large, réduire le périmètre de la tranche ; ne pas créer une série de branches jetables pour le faire paraître plus petit.


## Modélisation 3D paramétrique

Pour créer ou modifier un modèle hard-surface, lire `.agents/skills/sculta/SKILL.md` et `docs/ai/SCULTA_INTEGRATION.md` en complément du Skill canonique `asset-pipeline`. Les sources vivent dans `assets/sculta/models/`; les exports GLB sont validés en mode strict et restent visuels. Ne pas modifier le MCP local de Proxima depuis le dépôt et ne pas ajouter Sculta au runtime du jeu.
