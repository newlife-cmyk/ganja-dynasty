# GANJA DYNASTY — système de production IA intégré

Ce dossier est le manuel opératoire du dépôt. Il remplace le ZIP de pilotage v3 comme source de procédure : **le ZIP n'est pas une dépendance du projet et ne doit pas être redemandé ou réinstallé**.

## Entrées canoniques

1. Racine : `AGENTS.md`, `MEMORY.md`, `NEXT_TASK.md`.
2. Projet : `docs/README.md`, `ARCHITECTURE.md`, `docs/adr/`, `docs/architecture/`.
3. Skills métier : `skills/README.md`, `skills/TASK_ROUTING.json`, `skills/ACTIVE_TASK.json`.
4. Contrôle IA : ce dossier et les deux Skills méta sous `.agents/skills/`.
5. État prouvé : `CHECKS.md`, `PROJECT_AUDIT.md`, `TECHNICAL_RISKS.md`, Git et CI.

Ne crée jamais un second `MEMORY.md`, `NEXT_TASK.md`, routeur ou reçu actif.

## Session de développement

- [MASTER PROMPT](MASTER_PROMPT_GPT_CODEX.md)
- [Découverte des capacités](CAPABILITY_DISCOVERY.md)
- [Protocole de session](SESSION_PROTOCOL.md)
- [Routage des Skills](SKILL_ROUTING.md)
- [Mémoire et prochaine tâche](MEMORY_AND_NEXT_TASK.md)
- [Orchestration multi-agents](AGENT_ORCHESTRATION.md)
- [Autonomie et sécurité](AUTONOMY_AND_SECURITY.md)
- [Moteurs et Skills externes](ENGINE_AND_EXTERNAL_SKILLS.md)
- [Règles d'intégration](INTEGRATION_RULES.md)

## Outils du dépôt

- [Intégration Archify](../../docs/ai/ARCHIFY_INTEGRATION.md) — analyse locale, statique et déclenchée explicitement du dépôt.

```bash
npm run doctor:agent          # inventaire local non destructif
npm run audit:agent-skills    # audit statique des profils et index
npm run check:production-control
npm run check:skills
npm run check:docs
```

Le resolver canonique reste `tools/resolve-agent-skills.mjs`. Les Skills métier restent dans `skills/`; les Skills méta et outils transverses à la demande résident dans `.agents/skills/`.

## Consignes et connaissance du Projet ChatGPT

- [Instructions du Projet](../../docs/ai/GPT_PROJECT_INSTRUCTIONS.md)
- [Bibliothèque GPT Skills](../../docs/ai/GPT_SKILLS_KNOWLEDGE.md)
- [Carte de fusion du pack 1.0.0](../../docs/ai/GPT_SKILLS_PACK_INTEGRATION.md)
- [Sources PlayCanvas officielles](../../docs/ai/PLAYCANVAS-SKILLS.md)

## Prompts et modèles

- `prompts/` : audit initial, correction des Skills, feature slice, playtest, handoff, benchmark et release.
- `templates/` : task card, rapport agent, mémoire, prochaine tâche et capacités.
- `references/SOURCES.md` : documentation officielle et règles de provenance.

## Référentiels du jeu

La vision, le design, les systèmes, l'économie, la roadmap et les critères de qualité vivent déjà dans `docs/game-design/`, `docs/architecture/`, `docs/research/`, `docs/quality/` et `docs/adr/`. Les références v2 du ZIP ont été réconciliées avec ces fichiers : elles ne sont pas copiées en doublon.

## Définition de Done

Une tranche est terminée quand son comportement observable passe les tests adaptés, ses limites sont nommées, les documents actifs reflètent la vérité, le reçu Skills est valide, Git est relu et **une seule** tâche suivante est exploitable. Build, navigateur, playtest, matériel GPU et déploiement restent des niveaux de preuve distincts.
