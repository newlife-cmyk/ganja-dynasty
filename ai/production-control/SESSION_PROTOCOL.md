# Protocole de session reproductible

## START — reprise

1. Lire `AGENTS.md`, `MEMORY.md`, `NEXT_TASK.md`.
2. Exécuter `git status --short --branch`, `git log -5 --oneline`, `git worktree list`, `npm run context`.
3. Lire `package.json`, lockfile, `.nvmrc`, workflows et scripts réellement présents.
4. Découvrir les capacités via [CAPABILITY_DISCOVERY.md](CAPABILITY_DISCOVERY.md).
5. Lire `skills/README.md` et `skills/TASK_ROUTING.json`. Exécuter le resolver exact, charger les Skills et source modules complets, inscrire les lectures réelles dans ACTIVE_TASK.
6. Lancer `npm run check:skills` et `npm run check:production-control` avant toute modification de comportement.
7. Définir la tranche et un arrêt sûr ; ne jamais checkout/reset un état inconnu.

## EXECUTE — une tranche finie

1. Rédiger `templates/TASK_CARD.md`.
2. Cartographier code, consommateurs, persistance, tests et docs.
3. Définir le contrat d'état et l'owner unique de chaque donnée.
4. Écrire un test/scénario RED pour un bug ou une nouvelle règle comportementale.
5. Implémenter minimalement ; ne pas mélanger renderer, simulation et sauvegarde.
6. Vérifier erreurs, cas limites, idempotence, reprise, performance si concernés.
7. Pour une modification visible, jouer le vrai navigateur, comparer visuel et état métier, collecter logs/trace.
8. Relire le diff, vérifier les effets secondaires, les licences et les secrets.

## END — fermeture

- Tests ciblés, tests complets utiles, typecheck, build et navigateur sont rapportés séparément.
- Mettre à jour le reçu ACTIVE_TASK et vérifier le validateur.
- Écrire résultats dans CHECKS ; audit global seulement si l'état a changé.
- Mettre MEMORY à jour sans journal de commandes.
- NEXT_TASK décrit une seule tâche exploitable ; BACKLOG garde le reste.
- Vérifier les liens, `git diff --check`, `git status`, commit, HEAD et CI.
- La session est reprenable sans transcript.

## Definition of Done

Critères joueur/techniques atteints ; preuves adaptées disponibles ; limites/non testés listés ; docs et reçu cohérents ; un seul prochain objectif ; aucun artefact ou secret accidentel. Si une preuve manque, statut PARTIAL/UNVERIFIED, pas PASS.

## Mode autonome

Poursuis les étapes non destructives qui relèvent du dépôt. Arrête-toi pour les permissions absentes, dépenses, action externe irréversible, migration destructive, force-push ou déploiement prod. Ne simule jamais un sous-agent ou un navigateur qui n'existe pas.


## Politique de branche et de clôture

Avant `git switch -c` ou création via GitHub :
1. inventorier les PR ouvertes, leur branche et le HEAD ;
2. comparer leur objectif avec la tâche active ;
3. réutiliser la branche existante lorsqu'elle porte déjà le même chantier ;
4. ne créer qu'une branche courte pour la nouvelle tranche complète si aucune ne correspond.

Un chantier regroupe les changements code, tests, documentation, mémoire et validation nécessaires à une seule fonctionnalité. N'ouvrir aucune branche pour isoler seulement un README ou un test du même chantier.

À la fermeture : faire passer les critères de Done, intégrer après CI verte, mettre à jour MEMORY et NEXT_TASK, revenir sur main et vérifier son nouveau HEAD. Ne commence pas un autre sujet sur une branche restée ouverte. Les branches historiques ne sont pas supprimées automatiquement.
