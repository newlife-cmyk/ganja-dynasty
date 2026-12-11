# Règles de travail pour agents IA

## Ordre de lecture minimal
1. `MEMORY.md`
2. `NEXT_TASK.md`
3. `npm run context` et `git status --short`
4. Charger `skills/project-onboarding/SKILL.md`, puis au plus deux skills réellement nécessaires.
5. Lire uniquement les modules et tests concernés.

## Règles moteur / rendu
- `?renderer=playcanvas-preview` est le laboratoire PlayCanvas; le runtime Three/R3F demeure le jeu par défaut.
- Pour PlayCanvas, lire obligatoirement `skills/playcanvas-engine-migration/SKILL.md` et l'ADR 0004.
- React possède le HUD; simulation/Zustand possèdent état, transactions, emplois, tâches et sauvegardes; le renderer ne possède que la représentation visuelle.
- Aucun callback de rendu ne décide d'une production, d'un inventaire, d'un paiement, d'une affectation de travail ou d'un trajet métier.
- Unité 1 = 1 mètre, Y up. Colliders, points d'accès, pivots de roue et nav doivent être définis indépendamment des meshes de rendu.
- Les ombres solaires restent activées dans les profils compatibles. Ajuster résolution/cascades/casters avant de les supprimer.
- Les textures albedo sont sRGB; normal/roughness/AO sont data linéaires. Pour PlayCanvas, les roughness maps utilisent `glossMap` et `glossInvert=true`.
- Assets partagés : owner explicite, aucun dispose prématuré, warm-up GPU mesuré, échec/timeout avec récupération.

## Contrats non négociables
- Préserver `SAVE_VERSION=14`; migration de sauvegarde seulement avec tests dédiés.
- Simulation/économie/IA indépendantes du framerate et du moteur.
- Aucun système automatique ne fabrique des stocks : réservations, transferts, transformation, sortie et stockage restent transactionnels.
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
- `NEXT_TASK.md` : uniquement la prochaine tranche.
- `docs/archive/` : anciens rapports, prompts, journaux et vérifications; les garder pour historique mais ne pas les relire systématiquement.
- `npm run context` : aperçu branche/commit/delta. Git donne le diff et l'historique.
- Ne taguer une version que lorsque les gates de release correspondantes sont vraiment passées.

## Honnêteté des tests
Toujours différencier assertions statiques, validation asset, tests unitaires, build de production, déploiement et runtime navigateur. Ne pas annoncer un FPS sans capture comparable et ne pas annoncer un build réussi sans commande complète réussie.

## Mandat gameplay et orchestration
- Pour la vision globale, lire `AI_PRODUCTION_PACK.md` et `prompts/MASTER_PROMPT_GANJA_DYNASTY.md`.
- Les documents `docs/game-design/` décrivent la cible; vérifier chaque fonctionnalité dans le code avant de l'annoncer active.
- Pour plusieurs agents, appliquer `ai/AGENT_WORKFLOW.md`; un orchestrateur intègre les changements et un seul propriétaire édite les fichiers partagés.
- Les outils externes/plugins sont facultatifs; suivre `ai/plugins/PLUGIN_REGISTRY.md`. Aucun service absent ne doit devenir dépendance essentielle du jeu.
