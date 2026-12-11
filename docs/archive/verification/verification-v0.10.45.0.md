# Vérification — TÊTE DE BEUH : ORIGINES v0.10.45.0

Date : 9 décembre 2026  
Base : `tete-de-beuh-origines-v0.10.44.0.zip`

## Changement livré

- Ajout de `completeWorkshopBatch` dans `src/simulation/materialLedger.ts`.
- Un lot de production exige une réservation active exacte pour chaque intrant : même atelier, matière et quantité.
- La transformation débite les intrants, crédite les produits finis et passe les réservations à `consumed` dans une seule transition d'état.
- La destination doit appartenir au même village ; l'emplacement d'entrée doit être un atelier.
- La capacité de sortie est contrôlée avant mutation. Une erreur de réservation ou de capacité ne consomme aucun intrant.
- Un reçu durable rend le rejeu de la même commande idempotent et empêche la réutilisation d'un identifiant avec une autre signature.
- Le store Zustand expose `reservePhysicalMaterial`, `releasePhysicalMaterial` et `completeWorkshopBatch`.
- Documentation ajoutée : `docs/architecture/physical-workshop-batches.md`.

## Contrôles exécutés

- Archive source : 235 entrées, `unzip -t` sans erreur.
- `node tools/verify-026-rebuild.mjs` : **2 147 assertions**, 108 fichiers TS/TSX transpilés sans erreur de syntaxe. Le contrôle contient un banc Node pur de production : réservation, consommation, sortie, réservation consommée, rejeu, absence de réservation et refus de dépassement de capacité.
- Banc Node indépendant compilé depuis les modules simulation : **12 assertions réussies**.
- `node tools/verify-repair.mjs` : **15 843 assertions réussies**.
- TypeScript strict ciblé sur `src/simulation/*.ts` et `src/world/architecture/houseGeometry.ts` : réussi.
- Vérification TypeScript stricte de `src/core/store.ts` avec déclaration minimale temporaire du contrat Zustand : réussie.
- Banc d’intégration runtime du store avec adaptateur Zustand mémoire : 6 assertions (dépôt → réservation → production atomique → états finaux).
- Les scripts `check:ledger` et `check:logistics` incluent désormais `materialLedgerProduction.test.ts`.

## Tests ajoutés mais non exécutés ici

- `src/tests/materialLedgerProduction.test.ts` : transformation, rejeu, réservation incompatible et capacité insuffisante.
- Extension de `src/tests/materialLedgerIntegration.test.ts` : dépôt communal vers atelier, réservation, production et sortie vers entrepôt via le store.

## Limites explicites

- Vitest complet et ces nouveaux tests Vitest n'ont pas été exécutés : dépendances du projet absentes dans cet environnement.
- Build Vite, navigateur et rendu WebGL non exécutés.
- Les `workTask` de `VillageWorld` n'appellent pas encore automatiquement le registre. Le nouveau contrat est disponible dans le store mais le branchement automatique des travailleurs reste à faire.
- Les convois `Shipment` ne débitent/recréditent pas encore le registre physique.
- Les caisses et étals 3D ne reflètent pas encore les quantités de `EconomyState.logistics`.
- Les stocks communaux historiques et le registre restent deux couches distinctes ; les dépôts explicites sont la seule passerelle actuelle. Aucune migration ne duplique les quantités.
