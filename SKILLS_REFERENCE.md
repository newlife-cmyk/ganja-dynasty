# Index des Skills — lien de compatibilité

Le registre canonique et complet est [`skills/README.md`](skills/README.md). Il contient 40 Skills métier ; leurs 60 modules source sont fusionnés et conservés dans `references/skills-rpg-ganja-cbd/`.

- Routeur unique : `skills/TASK_ROUTING.json`.
- Reçu de lecture unique : `skills/ACTIVE_TASK.json`.
- Validation : `npm run check:skills`.
- Skills méta hôte (orchestration, playtest et outils transverses à la demande) : `.agents/skills/`.
- Index de contrôle : `ai/production-control/README.md`.

Ne créez pas un second routeur, une copie des Skills métier ou un deuxième reçu.

- [Intégration Archify](docs/ai/ARCHIFY_INTEGRATION.md) — analyse statique du dépôt sur demande explicite, sans routeur métier parallèle.
