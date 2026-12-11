# Rapport de livraison — v0.10.47.0

## Base

Archive documentaire v0.10.46.0 matérialisée et contrôlée avant modification. Le code de la version précédente et ses documents de pilotage sont conservés.

## Fichiers modifiés

- `src/simulation/workshopLedgerBridge.ts` — nouvel adaptateur de transitions.
- `src/simulation/economy.ts` — raccordement au tick économique.
- `src/tests/workshopLedgerBridge.test.ts` — tests ciblés ajoutés.
- `package.json`, `index.html`, `tools/verify-026-rebuild.mjs`, `tools/verify-repair.mjs` — version 0.10.47.0.
- `README.md`, `NEXT_TASK.md`, `CHECKS.md`, `DEVLOG.md` — documentation actualisée.

## Résultat architectural

Les tâches d'atelier réservent maintenant leurs intrants dans un dépôt physique pendant leur cycle. À l'achèvement, un lot atomique consomme ces réservations, crédite l'emplacement de sortie puis transfère les quantités vers le stock historique par reçus idempotents. Les recettes sans intrant sont prises en charge. La version de sauvegarde reste v12.

Le système reste en migration : les recettes sont encore sélectionnées depuis les stocks agrégés et les sorties sont transférées vers ces stocks pour compatibilité. Les convois et les objets 3D ne sont pas encore reliés aux lots du registre.

## Vérifications

- TypeScript strict ciblé sur `src/simulation/*.ts` et `src/world/architecture/houseGeometry.ts` : réussi.
- `verify-026-rebuild.mjs` : 2 160 assertions réussies ; 110 fichiers TS/TSX transpilés. Inclut le runtime de démarrage, réservation, sauvegarde/reprise, achèvement et extraction sans intrant.
- `verify-repair.mjs` : 15 844 assertions réussies.
- Vérificateurs ciblés : ateliers 41, convois 22, trajets 499, routage 247, géométrie 796, marché 13 ; contrôles logistiques, décor et forêt réussis.
- Le test Vitest ajouté a passé le contrôle de typage TypeScript avec déclaration minimale temporaire ; le runner Vitest n'a pas été exécuté.
- Installation npm : expirée ; `node_modules` absent.
- Vitest, build Vite, Playwright, capture WebGL et bot playtest : non exécutés.

Cette livraison ne doit pas être décrite comme un build de release validé navigateur.
