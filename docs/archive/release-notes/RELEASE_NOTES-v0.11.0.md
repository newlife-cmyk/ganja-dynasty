# GANJA DYNASTY — Build de travail v0.11.0

**Type :** preview/source — pas une release production validée.
**Base réelle :** v0.10.61.0 et sa refonte documentaire précédente.
**Sauvegarde :** SAVE_VERSION 12, inchangé.

## Changements

- Ajout de `src/simulation/materialLots.ts` : modèle lot, provenance `legacy-migration` sans métadonnées inventées, bilan matière sèche/eau en grammes et transformation enfant-parent équilibrée.
- Ajout de `src/tests/materialLots.test.ts` avec tests de provenance, bilan équilibré et rejet d'une transformation déséquilibrée.
- Ajout du skill `adaptive-world-simulation` et passage à 13 skills canoniques.
- Enrichissement de `MASTERPROMPT.md`, `AGENTS.md`, `NEXT_TASK.md`, `ARCHITECTURE.md`, `AI_HANDOFF.md`, `README.md`, `CHECKS.md`, `DEVLOG.md` et des contrats d'architecture pour privilégier la boucle RPG et la simulation adaptative.
- Conservation de tous les Markdown historiques; aucun rapport de version n'a été supprimé.

## Validation

PASS : validateur 13 skills; environnement Node 22.16.0; textile 33 assertions; stock atelier 12; ledger copy-on-write 25; exports régionaux 56; sélection ledger 52; TypeScript strict simulation.

NOT RUN / BLOQUÉ : Vitest (`vitest` absent); build complet Vite (dépendances React/Zustand/Three/Vite absentes); navigateur/WebGL/Playwright; tests dédiés materialLots. Une tentative d'installation npm a expiré.

## Limites

Le modèle de lots est une primitive de domaine non branchée au ledger, aux tâches `hemp_harvest`/`hemp_breaking` ou aux sauvegardes. Il ne constitue pas encore une fonctionnalité jouable. Aucun changement de sauvegarde n'a été effectué. La prochaine tâche reste l'intégration atomique de cette filiation aux ateliers, avec tests Vitest et migration si nécessaire.
