# Protocole mémoire — index de compatibilité

Le protocole opérationnel complet et unique est désormais [ai/production-control/MEMORY_AND_NEXT_TASK.md](production-control/MEMORY_AND_NEXT_TASK.md).

Les sources uniques de l'état courant restent :
- MEMORY.md — faits prouvés, décisions actives et risques ;
- NEXT_TASK.md — une seule prochaine tranche ;
- skills/ACTIVE_TASK.json — profil et reçu de Skills lus ;
- skills/TASK_ROUTING.json — profils canoniques ;
- CHECKS.md — preuves exécutées, environnements et limites ;
- PROJECT_AUDIT.md — état des grands systèmes ;
- GIT_HISTORY.md et Git — historique.

Ne crée pas de seconde mémoire ou de nouveau journal par preview. Les longues règles métier vivent dans docs/architecture/ et les procédures dans skills/. En cas de conflit, vérifier le code/test/HEAD et corriger la documentation obsolète.
