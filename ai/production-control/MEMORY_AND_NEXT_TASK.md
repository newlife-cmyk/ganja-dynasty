# Mémoire persistante et tâche suivante

Une seule source de vérité par responsabilité :

| Fichier | Contenu | Ne pas en faire |
|---|---|---|
| `MEMORY.md` | État courant prouvé, décisions, invariants, risques | un journal de chaque session |
| `NEXT_TASK.md` | une tâche suivante, avec critères et stop condition | un backlog |
| `skills/ACTIVE_TASK.json` | profil et reçu exact des Skills/modules lus | un deuxième routeur |
| `skills/TASK_ROUTING.json` | profils de domaine et modules source | des statuts de réalisation |
| `CHECKS.md` | résultats datés, commandes, environnement, artefacts | un « tout passe » sans preuves |
| `PROJECT_AUDIT.md` | statut réel des grands systèmes et limites | l'historique complet |
| `BACKLOG.md` | travaux futurs classés/priorisés | la prochaine action immédiate |
| `GIT_HISTORY.md` | historique Git consolidé | la vérité du code actuel |

## MEMORY

Garder concise : branche/HEAD, stack et sauvegarde, frontières d'autorité, preuves les plus pertinentes, risques ouverts, liens vers NEXT_TASK/CHECKS/ADR. Les anciennes mesures doivent porter date, commit, backend, scène, matériel et limites. Les faits non testés sont identifiés comme tels.

## NEXT_TASK

Une seule prochaine tranche :
- objectif et valeur joueur ;
- état initial code prouvé ;
- profil de Skills à résoudre ;
- modules/fichiers probablement concernés (à revalider) ;
- invariants, limites et rollback ;
- tests ciblés, build/browser/save-load pertinents ;
- critères de Done, stop conditions et critères de fin.

Tout autre chantier va dans BACKLOG. Ne commence pas une tâche dépendante avant de clôturer son prérequis.

## ACTIVE_TASK

Lire le resolver et le validateur avant d'éditer. Garder la structure existante, les tableaux sélectionnés/chargés identiques au profil résolu, et n'inscrire dans le readReceipt que ce qui a été effectivement lu. Lancer `npm run check:skills`.

## Handoff

Un autre agent doit pouvoir repartir avec uniquement HEAD, AGENTS, MEMORY, NEXT_TASK, ACTIVE_TASK, les Skills résolues et les sources listées — aucun transcript requis.
