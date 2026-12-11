# Rapport de build — GANJA DYNASTY v0.11.0 preview

## Provenance

- Source : archive documentaire/projet v0.10.61.0 précédemment vérifiée, pas la v0.10.59.0 mentionnée comme exemple dans le prompt.
- Package : `0.11.0`.
- Sauvegarde : `SAVE_VERSION = 12`, inchangée.
- Archive : 345 fichiers, dont 113 Markdown; ZIP relu et CRC validé.
- Les 113 Markdown sont conservés; les documents d'entrée actifs ont été harmonisés et les anciens rapports/version logs restent historiques.

## Code ajouté

- `src/simulation/materialLots.ts` : type `MaterialLot`, validation d'identité/provenance, création de lot legacy sans métadonnées inventées, bilan masse sèche/eau, génération de lots enfants avec parents et transformation.
- `src/tests/materialLots.test.ts` : cas de test pour legacy, transformation équilibrée et rejet d'un bilan déséquilibré.

Ce code est une primitive de domaine expérimentale. Il n'est pas encore connecté au ledger, au flux de récolte, au teillage ou à la sauvegarde. Il ne crée aucun stock en jeu.

## Documentation et skills

- `MASTERPROMPT.md`, `AGENTS.md`, `README.md`, `AI_HANDOFF.md`, `ARCHITECTURE.md`, `NEXT_TASK.md`, `CHECKS.md`, `DEVLOG.md`, `PROJECT_AUDIT.md`, `docs/roadmap/*` et les contrats associés enrichis.
- Nouveau contrat `docs/architecture/adaptive-world-simulation.md`.
- Nouveau skill `skills/adaptive-world-simulation/SKILL.md`; registre total : 13 skills.
- Tous les documents historiques sont conservés.

## Vérifications exécutées

- Agent Skills : 13 valides.
- Liens Markdown relatifs : 113 fichiers, zéro lien cassé.
- Environnement : Node 22.16.0 OK.
- Textile : 33 assertions PASS.
- Index stock atelier : 12 assertions PASS.
- Ledger copy-on-write : 25 assertions PASS.
- Exports régionaux physiques : 56 assertions PASS.
- Sélection atelier/ledger : 52 assertions PASS.
- TypeScript strict ciblé simulation : PASS.
- Archive ZIP : test CRC OK; `package.json` embarqué confirme 0.11.0.

## Vérifications bloquées / non exécutées

- Vitest : `vitest: not found`; tests `materialLots.test.ts` écrits mais non exécutés.
- Build complet `npm run build` : dépendances React/Zustand/Three/Vite absentes, compilation complète impossible.
- Une tentative d'installation npm a expiré; aucun lockfile n'a été fabriqué.
- Navigateur, WebGL, Playwright, capture et profilage GPU : non exécutés.

## Prochaine tâche unique

Brancher les lots au flux `hemp_harvest` → `hemp_breaking` en étendant l'autorité physique sans doubler les stocks agrégés; ajouter idempotence, rollback, fixtures de sauvegarde et tests exécutés sous Vitest. Seulement ensuite étendre stockage, fret et coproduits.
