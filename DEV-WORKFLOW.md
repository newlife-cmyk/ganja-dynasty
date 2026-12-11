# Workflow de développement incrémental

## Pré-requis
- Node `.nvmrc`, npm, Git ; installer les dépendances depuis `package-lock.json` quand il est présent. Ne jamais supprimer un lockfile pour dépanner sans décision explicite.
- `npm run context` pour connaître le point de départ.

## Avant une tranche
1. `git status --short`, `git log -5 --oneline`, `git diff --stat HEAD`.
2. Lire `MEMORY.md`, `NEXT_TASK.md`, seulement les modules touchés et un ou deux skills.
3. Formuler critères d'acceptation et tests ciblés.

## Pendant
- Une source de vérité pour manifestes, règles de simulation et transactions.
- Isoler la simulation du renderer ; pas de pathfinding dans useFrame ni de travail lourd dans le pas Rapier.
- Partager géométries/matériaux seulement si ownership et disposal clairs.
- Pour assets : conserver source, optimiser copie, comparer dimensions, poids, qualité et usage VRAM.
- Pour dépendance externe : benchmark, licence, maintenance, compatibilité navigateur/Vite/Netlify, ADR.

## Après
1. Exécuter tests ciblés, validateurs Markdown/skills, typecheck/build si dépendances.
2. Mettre à jour MEMORY, NEXT_TASK, rapport et notes version.
3. `git diff --check`, relire le diff et éviter les secrets/builds/caches.
4. Commit clair, par exemple `feat: preload playable world before canvas`.
5. Créer un tag seulement après build et validations requis. Aucun remote n'est configuré par défaut ; l'utilisateur peut connecter son Git distant après vérification.

## Mémoire et coût de contexte
- `MEMORY.md` : état courant, faits nécessaires à la reprise, mesure récente, décisions et risques.
- `NEXT_TASK.md` : tâche suivante seule.
- Git : delta entre builds, historique, rollback et comparaison.
- `docs/archive/` : historique de grande taille, jamais lu de manière proactive.
- `npm run context` : résumé machine, pas de crawl des fichiers historiques.
