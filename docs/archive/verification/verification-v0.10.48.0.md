# Rapport de livraison — v0.10.48.0

## Base et périmètre

Continuation du snapshot v0.10.47.0. Cette version migre la **sélection des recettes et le staging des intrants**, sans retirer le chemin de compatibilité des sorties ni toucher au schéma de sauvegarde.

## Implémentation

- `src/simulation/workshopProduction.ts` : vue combinée agrégat + stock physique disponible, allocation déterministe de chaque intrant à ses origines.
- `src/simulation/economy.ts` : indexe les stocks non réservés des emplacements `warehouse`/`loading_bay`; `market` et `workshop` restent exclus de la sélection générique.
- `src/simulation/villages.ts` : stocke `inputAllocations` dans les tâches, débite uniquement la part agrégée et consomme la vue physique pendant le tick pour empêcher les doubles attributions. Validation/normalisation des allocations ajoutée; les tâches anciennes sans allocations restent acceptées.
- `src/simulation/workshopLedgerBridge.ts` : réserve les sources, transfère les matières vers l'atelier résident puis réserve la quantité complète. Les identifiants de transferts et réservations sont déterministes; échec = rollback au ledger et monde antérieurs.
- `src/tests/workshopLedgerBridge.test.ts` : couvre les flux physique, mixte, multi-dépôts, réservations, concurrence et reprise.
- `tools/verify-workshop-ledger-selection.mjs` : banc Node sans Vitest et sans dépendances npm.
- `package.json`, `index.html` et vérificateurs de version alignés en `0.10.48.0`.

## Vérifications réellement exécutées

- `node tools/verify-workshop-ledger-selection.mjs` : 50 assertions réussies.
- `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution Bundler --skipLibCheck src/simulation/*.ts src/world/architecture/houseGeometry.ts` : réussi avec TypeScript global 5.8.3; le projet déclare TypeScript `~5.9.2`.
- Tests Vitest ciblés : vérification de typage avec shim temporaire uniquement; **Vitest n'a pas été lancé**.
- `node tools/validate-agent-skills.mjs` : 9 skills valides.
- Validateurs autonomes de l'économie, marché, expéditions, réparations, routes, déplacements, logistique, forêt et décoration exécutés; résultats consignés dans `CHECKS.md`.

## Non exécuté / limites

- L'installation npm a expiré; `node_modules` est absent. Aucun `npm test` ni `npm run build` n'a été exécuté avec les dépendances du projet.
- Navigateur, WebGL, Playwright et captures visuelles non exécutés.
- Les sorties d'atelier sont encore retirées du ledger vers les agrégats historiques. Les lots ne sont donc pas encore disponibles aux ateliers aval. `Shipment` et les objets 3D ne sont pas encore liés à une cargaison physique.
- Aucune mise à jour de `SAVE_VERSION` : v12 reste inchangé, le champ `inputAllocations` est optionnel et rétrocompatible pour les anciennes tâches.

## Suite

Voir `NEXT_TASK.md` : garder la sortie des lots dans le registre et faire consommer les lots par une filière aval (teillage → filage → tissage), après cartographie des consommateurs des stocks agrégés.
