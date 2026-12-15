# Phase 0 — audit initial et reprise sûre

Effectue uniquement un audit non destructif avant une nouvelle intégration ou une reprise d'un autre dépôt.

1. Confirme root, branche, HEAD, remotes, status, worktrees et delta Git.
2. Lis AGENTS, MEMORY, NEXT_TASK, package.json, lockfile, .nvmrc, README et ADR touchés.
3. Lance npm run context et npm run doctor:agent si disponibles.
4. Inventorie capacités et permissions réelles ; aucun secret dans le rapport.
5. Lis skills/README, TASK_ROUTING et ACTIVE_TASK ; exécute le resolver sans changer les fichiers.
6. Vérifie versions/sources/scripts et statuts CI récents.
7. Cartographie les documents actifs, doublons, documents historiques et contradictions.
8. Sépare code actif / partiel / prototype / cible / non vérifié.
9. Rapporte blocages et preuves manquantes ; ne change ni gameplay, ni moteur par défaut, ni sauvegarde, ni remote.
10. Propose une seule tranche d'intégration suivante avec critères, Skills et rollback.

N'annonce pas de build/test/browser si tu ne l'as pas exécuté.
