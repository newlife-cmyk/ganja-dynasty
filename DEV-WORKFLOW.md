# Workflow de développement incrémental

## Pré-requis
- Node/npm/Git; créer un lockfile et utiliser `npm ci` avant une release reproductible.
- `npm run context` pour connaître le point de départ.

## Avant une tranche
1. `git status --short`, `git log -5 --oneline`, `git diff --stat HEAD`.
2. Lire `MEMORY.md`, `NEXT_TASK.md`, seulement les modules touchés et 1–2 Agent Skills.
3. Formuler critères d'acceptation et tests ciblés.
4. Pour toute tâche PlayCanvas, lire le skill PlayCanvas et ADR 0004; pour navigation ou monde, charger le skill correspondant.

## Pendant
- Une source de vérité pour manifestes, règles de simulation et transactions.
- Isoler la simulation du renderer; pas de pathfinding dans useFrame/onUpdate ni travail lourd dans le pas physique.
- Partager géométries/matériaux seulement si ownership et disposal clairs.
- Pour assets : conserver source, optimiser copie, comparer dimensions, poids, qualité, format colorimétrique et VRAM.
- Pour dépendance externe : benchmark, licence, maintenance, compatibilité navigateur/Vite/Netlify et ADR.
- Le renderer PlayCanvas reste opt-in tant que la matrice d'acceptation n'est pas passée.

## Après
1. Exécuter tests ciblés, validateurs Markdown/skills, typecheck/build si dépendances disponibles.
2. Mettre à jour MEMORY, NEXT_TASK, rapport et notes de version.
3. `git diff --check`, relire le diff et éviter les secrets/builds/caches.
4. Commit clair et checkpointable.
5. Créer un tag seulement après build et validations requis. Aucun remote n'est configuré par défaut.

## Mémoire et coût de contexte
- `MEMORY.md` : état courant, faits utiles, mesure récente, décisions et risques.
- `NEXT_TASK.md` : prochaine tranche seulement.
- Git : delta entre builds, historique, rollback et comparaison.
- `docs/archive/` : historique de grande taille, jamais lu de manière proactive.
- `npm run context` : résumé machine, pas un crawl des fichiers historiques.
