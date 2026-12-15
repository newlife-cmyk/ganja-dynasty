# Index du pack de production IA

Le kit de production IA a été **intégré dans Git**. Il n'existe plus comme ZIP requis ni comme pack parallèle.

Entrée canonique : [`ai/production-control/README.md`](ai/production-control/README.md).

## Où sont les responsabilités ?

- Prompt maître Codex et règles de session : `ai/production-control/MASTER_PROMPT_GPT_CODEX.md`, `SESSION_PROTOCOL.md`.
- Découverte des outils réellement disponibles : `CAPABILITY_DISCOVERY.md`.
- Autonomie, permissions et sécurité : `AUTONOMY_AND_SECURITY.md`.
- Orchestration multi-agent : `AGENT_ORCHESTRATION.md` et `ai/AGENT_WORKFLOW.md`.
- Mémoire unique : `MEMORY.md`, `NEXT_TASK.md`, `skills/ACTIVE_TASK.json`.
- Skills métier : `skills/README.md`, `skills/TASK_ROUTING.json` et `skills/`.
- Skills méta hôte : `.agents/skills/`.
- Vision du jeu et gameplay : `docs/game-design/`.
- Contrats métier : `docs/architecture/` et `docs/adr/`.

## Mandat produit

Bud part d'une friche, survit, apprend, cultive, transforme le chanvre, construit, recrute, produit, transporte, commerce et fédère une communauté et un réseau de villages. Les boucles joueur doivent rester lisibles, systémiques et délégables. Bellwright, ASKA, Farmer's Dynasty et Medieval Dynasty sont des références de conception, pas des ressources à copier.

Le pack décrit des procédures et cibles ; le code, les tests et les preuves Git décident de ce qui est réellement implémenté.
