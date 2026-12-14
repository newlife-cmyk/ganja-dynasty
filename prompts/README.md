# Prompts Ganja Dynasty

## Utilisation

- Pour la session de développement dans le dépôt, commencer par [MASTER_PROMPT_GPT_CODEX](../ai/production-control/MASTER_PROMPT_GPT_CODEX.md) et le protocole AGENTS.
- Lire [MASTER_PROMPT_GANJA_DYNASTY.md](MASTER_PROMPT_GANJA_DYNASTY.md) comme brief de vision et de conception du jeu, pas comme une deuxième procédure opérationnelle.
- Pour une mécanique joueur, charger aussi `../skills/gameplay-fun-and-loop-design/SKILL.md` et lire `../docs/game-design/MECHANICS_REDESIGN.md`.
- Choisir ensuite un rôle dans `agents/` en fonction du chantier.
- Donner à l'agent le contexte du dépôt, les fichiers de contrat et un objectif fini.
- Ne pas envoyer tous les prompts à tous les agents : sélectionner uniquement les rôles nécessaires.

## Agents disponibles

| Prompt | Responsabilité |
|---|---|
| `00-PRODUCER-ORCHESTRATOR.md` | planification, découpe, intégration et Git |
| `01-TECHNICAL-AUDITOR.md` | audit, statut réel et risques |
| `02-OPEN-WORLD-LEVEL-DESIGNER.md` | régions, lieux, construction et topologie |
| `03-HEMP-INDUSTRY-AND-GLOBAL-ECONOMY.md` | agriculture, industries, ledger et échanges |
| `04-AUTONOMOUS-NPCS-AND-PATHFINDING.md` | routines, jobs, foule et trajets |
| `05-RPG-QUESTS-AND-SURVIVAL.md` | joueur, besoins, quêtes et progression |
| `06-BUD-CHARACTER-AND-NARRATIVE.md` | Bud, dialogue et narration |
| `07-BROWSER-3D-ENGINE-AND-RENDERING.md` | moteur, rendu et performance navigateur |
| `08-UI-UX-ACCESSIBILITY.md` | interface et accessibilité |
| `09-ASSET-AUDIO-VFX-PIPELINE.md` | assets, son, effets et chargement |
| `10-QA-PERFORMANCE-AND-RELEASE.md` | tests, benchmark et livraison |
| `11-EDUCATIONAL-SCIENCE-AND-REGULATION.md` | contenu éducatif et conformité |
| `12-GAME-SYSTEMS-AND-PLUGIN-ARCHITECT.md` | contrats de systèmes et outils/plugins |

## Consigne importante

Les prompts décrivent un rôle et une méthode, pas une autorisation de réécrire le jeu en une fois. Le lead doit vérifier `git status`, le code, les tests et les fichiers de mémoire avant toute modification.
