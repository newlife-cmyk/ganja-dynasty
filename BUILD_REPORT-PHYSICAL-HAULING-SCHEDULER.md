# Build report — physical hauling scheduler

- Base exacte : `0.12.3-preview.15-physical-npc-courier-with-git.zip`
- Parent Git : `3f317646`
- Branche : `feature/playcanvas-engine-migration-preview14`
- Version applicative : `0.12.3-preview.15` (inchangée)
- Save version : `14` (inchangée)

## Implémentation

- Ajout de `physicalHaulingScheduler.ts`, ordonnanceur pur des demandes de transport.
- Tri déterministe par priorité décroissante, tick croissant, ID lexical.
- Sélection des résidents libres ayant un panier/sac/chariot possédé, puis calcul A* des deux jambes.
- Soumission de chaque affectation par la commande autoritaire `assign-haul-job`.
- La quête de réparation utilise maintenant le dispatcher générique via `assignBasseRiveScrapCourier`; le contrat historique du job/reservation ID est conservé.
- Les jobs enregistrent la capacité destination promise : masse, volume et slot.
- Les nouvelles affectations comptent les réservations d'autres transports et les réservations de sortie des work orders.
- Les transferts ordinaires ne peuvent plus consommer une capacité promise. Un dépôt exclut uniquement la réservation de son propre job.
- Les jobs anciens peuvent omettre les champs de réservation (compatibilité additive avec `physicalWorld.schemaVersion=1`).
- Nouveau skill `autonomous-physical-logistics` et documentation d'architecture.

## Résultats des validations

| Commande | Résultat |
|---|---:|
| `check:physical-world-core` | 50 assertions |
| `check:physical-world-commands` | 142 assertions |
| `check:basse-rive-physical-loop` | 62 assertions |
| `check:physical-courier` | 62 assertions |
| `check:physical-courier-store` | 23 assertions |
| `check:physical-hauling-scheduler` | 11 assertions |
| `check:simulation-types` | TypeScript strict réussi |
| `check:skills` | 29 skills valides |
| `check:docs` | 233 liens locaux valides, 0 cassé |
| `git diff --check` | réussi |

Le test du scheduler vérifie la priorité, deux travailleurs distincts, la réservation simultanée de deux slots, le rejet du second transport vers une destination à un seul slot et l'idempotence du replay.

## Non validé / limites

- Aucun `npm test`, build Vite/Netlify ou test navigateur exécuté : les dépendances runtime ne sont pas installées et aucun lockfile n'existe dans cette base.
- Le dispatcher reçoit encore une liste de demandes explicite ; tous les bâtiments ne publient pas automatiquement leurs besoins.
- Le contexte d'autorisation reste spécifique à la fixture Basse-Rive (dispatcher et établi de réparation).
- Pas encore de replanification dynamique, retour au poste, planning multi-courses ou transport de charrette raccordé.
- Pas de migration générale des autres inventaires/items.

## Fichiers majeurs

- `src/simulation/physicalHaulingScheduler.ts`
- `src/simulation/physicalWorldCore.ts`
- `src/simulation/physicalWorldCommands.ts`
- `src/simulation/physicalWorldHauling.ts`
- `src/simulation/physicalWorldSpatial.ts`
- `tools/verify-physical-hauling-scheduler.mjs`
- `skills/autonomous-physical-logistics/SKILL.md`
- `docs/architecture/physical-hauling-scheduler.md`
