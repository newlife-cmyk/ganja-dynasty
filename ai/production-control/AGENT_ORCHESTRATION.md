# Orchestration multi-agents

## Rôles logiques

| Rôle | Responsabilité | Propriétaire typique |
|---|---|---|
| Producer / Orchestrator | priorités, routeur, intégration, mémoire, décisions | seul éditeur MEMORY/NEXT_TASK/ACTIVE_TASK/TASK_ROUTING/package |
| Architecte | contrats, frontières, persistance, performance, ADR | architecture/ADR |
| Gameplay / RPG | Bud, quêtes, sensations, progression, contenu | gameplay/UI/contenu |
| Simulation / économie | stocks, lots, recettes, prix, transactions | simulation/économie |
| NPC / Workforce | jobs, horaires, réservations, routes, animation métier | IA/navigation/jobs |
| World / Engine | rendu, assets, lumière, collisions, streaming, moteurs | renderer/monde |
| QA / Playtest | scénarios, tests, captures, métriques et rapport | tests/QA |

Ces rôles sont des checklists. Ils ne deviennent des agents indépendants que si le host expose réellement des sous-agents.

## Délégation sûre

Chaque délégation doit spécifier objectif, valeur joueur, branche/worktree isolé, fichiers exclusifs, contrat, tests, résultat attendu et limite d'autonomie. Aucun agent ne modifie en parallèle un contrat partagé ou un même fichier. Les changements de sauvegarde, routeur, package, version, ADR et mémoire sont séquentiels.

Un seul orchestrateur vérifie le diff, réconcilie les interfaces, exécute les tests intégrés et commit le résultat.

## Rapport obligatoire

`Problem`, `Player value`, `Evidence before`, `Skills loaded`, `Tools used`, `Files changed`, `Contracts respected`, `Tests`, `Screenshots/traces`, `Risks`, `Rollback`, `Unverified`, `Commit`.

## Sans sous-agents

Effectuer le travail séquentiellement et appliquer chaque rôle comme grille de revue. Ne jamais prétendre qu'une délégation a eu lieu si le host ne l'a pas exécutée.
