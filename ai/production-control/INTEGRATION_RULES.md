# Règles d'intégration du système de pilotage

## Sources uniques à préserver

Ne remplace jamais en bloc : `AGENTS.md`, `MEMORY.md`, `NEXT_TASK.md`, `skills/README.md`, `skills/TASK_ROUTING.json`, `skills/ACTIVE_TASK.json`, `skills/SOURCE_SKILL_FUSION.json`, ADR, contrats métier, registre plugins ou les 39 Skills existantes.

## Emplacements canoniques

- Contrôle, prompts et templates : `ai/production-control/`.
- Skills méta de reprise/playtest : `.agents/skills/`.
- Skills métier canoniques : `skills/` (40 après intégration de la Skill moteur spécialisée).
- Archive source des 60 skills fusionnées : `references/skills-rpg-ganja-cbd/`.
- Vision, game design, architecture et recherche : `docs/`.
- Mémoire, prochaine tâche, contrôles, audit, backlog : fichiers racine existants.

## Intégration

1. Comparer chaque source importée aux fichiers existants.
2. Fusionner quand une référence canonique existe ; créer un nouvel artefact uniquement si le besoin n'est pas couvert.
3. Ne jamais dupliquer les 39 Skills métier dans `.agents/skills/`.
4. Ne jamais créer un second memory, router, active task, backlog ou changelog.
5. Conserver les fichiers historiques référencés, mais les étiqueter HISTORICAL/SUPERSEDED au lieu de les présenter comme instructions actives.
6. Tout nouveau fichier doit être lié depuis son index parent.
7. Ne pas ajouter le ZIP à Git, ni les caches, environnements, builds ou artefacts locaux.

## Validation d'intégration

- `npm run audit:agent-skills`
- `npm run check:production-control`
- `npm run check:skills`
- `npm run check:docs`
- `git diff --check`
- Relecture des documents/skills et du delta avant commit.
