# Build report — Ganja Dynasty v0.12.3-preview.36

## Résumé

La preview.36 renforce la ligne de chaux locale introduite en preview.35. Les poussières physiques de décortication sont maintenant caractérisées comme combustible biomasse et le four applique un contrat de qualité partagé. Le ravitaillement en eau du yard lime devient une tâche autonome d'un résident qui transporte un seau et un lot d'eau réels depuis la source naturelle.

## Changements de simulation

### Profil énergétique des poussières

- Ajout de `PhysicalBiogenicFuelProfile` et des validateurs associés dans `physicalWorldCore.ts` : `fuelType`, `dryMatterGrams`, `moisturePercent`, `contaminationPpm`, `lowerHeatingValueMjPerKg`.
- L'invariant du monde relie la masse unitaire de l'ItemEntity à la matière sèche et à l'humidité du profil.
- Les recettes active et legacy de décortication attachent le profil mesuré authored aux poussières produites. Dans les paramètres du jeu : 26,4 g de matière sèche, 12 % d'humidité, 3 000 ppm de contamination, PCI 15 MJ/kg pour une unité de 30 g.
- La recette du four exige quatre unités conformes : matière sèche ≥24 g, humidité ≤15 %, contamination ≤5 000 ppm et PCI ≥12 MJ/kg.
- `matchesPhysicalRecipeInput` applique ce filtre dans les mêmes chemins que les autres profils qualité : préparation/auto-supply, réservation, démarrage, exécution et dépôt manuel.
- La sortie physique du décorticateur constitue la source autorisée des lots de combustible du four. `buildPhysicalWorkstationSupplyPlan` génère des demandes et le dispatcher transporte les mêmes IDs ItemEntity par A* jusqu'au buffer du four.

### Worker autonome d'eau de chaux

- Ajout de `PhysicalLimeWaterWorkerJob` persisté dans `PhysicalLimeIndustryState` : résident, acteur, sacoche, ID du seau, ID du lot d'eau optionnel, phase, route A*, index et ticks.
- `advancePhysicalLimeWaterWorkers` affecte un résident disponible, le fait prendre le même seau au râtelier, prélève jusqu'à 1 000 ml au puits, transfère le lot d'eau au réservoir chanvre-chaux puis rapporte le même seau.
- Le stock communautaire n'est attribué qu'après réussite du transfert vers le réservoir. Les événements `LimeWaterWorkerJobAssigned`, `HempLimeWaterStocked` et `LimeWaterWorkerJobCompleted` conservent l'historique métier.
- L'automatisation exclut le worker d'eau des autres métiers, transports, repas et courses pendant l'affectation. Les jobs et routes persistent entre ticks et sauvegardes.
- Le marqueur `waterVesselSeeded` évite de recréer le récipient si celui-ci est perdu/cassé après la migration initiale.

### Réserves hydriques

- `DrawPhysicalCompostWaterCommand` accepte un plancher minimal de réserve naturelle, vérifié atomiquement au prélèvement.
- Les travailleurs compost préservent 500 ml; l'industrie lime préserve 1 500 ml au puits.
- Le plan d'approvisionnement du slaker conserve 500 ml au réservoir chanvre-chaux pour le mélangeur de blocs.

### Store, HUD, rendu et sauvegarde

- Le HUD affiche l'eau du réservoir, le stock de source, les courses et phases d'eau ainsi que les quantités de poussière respectant le contrat du four.
- La migration ajoute les champs de worker et le récipient initial une seule fois, sans créer d'eau ni de combustible. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés.
- Aucune règle métier ne dépend de `useFrame`; les animations et panneaux restent des projections de l'état autoritaire.

## Contrôles exécutés

| Contrôle | Résultat |
|---|---:|
| Carrière, profils fuel, auto-supply fuel, A* et eau worker | 109 assertions — PASS |
| Filière réelle du champ aux poussières, profil et provenance | 252 — PASS |
| Travailleurs compost + réserves partagées | 37 — PASS |
| Eau compost | 22 — PASS |
| Compost | 33 — PASS |
| Maturation et quarantaine compost | 26 — PASS |
| Noyau physique | 50 — PASS |
| Commandes physiques | 143 — PASS |
| Scheduler A* | 11 — PASS |
| Ravitaillement atelier | 27 — PASS |
| Chanvre-chaux | 27 — PASS |
| Agriculture | 47 — PASS |
| Magasin agricole | 41 — PASS |
| Chaîne graines | 33 — PASS |
| Papeterie | 19 — PASS |
| Marché physique chanvre | 39 — PASS |
| Achats autonomes foyers | 39 — PASS |
| Biens foyers / store | 55 / 21 — PASS |
| Store repas | 37 — PASS |
| Pose des repas PNJ | 105/105 — PASS |
| TypeScript strict simulation | PASS |
| Contrat version | 5/5 — PASS |
| Reconstruction / transpilation TS/TSX | 2 173 assertions / 181 fichiers |
| Migration PlayCanvas | 42/42 — PASS |
| Intégrité rendu / qualité / adaptatif / animations | 43 / 22 / 28 / 13 — PASS |
| Skills / docs / assets | 34 skills / 252 liens / GLB-PBR validés |

`node tools/verify-physical-household-food.mjs` a dépassé la limite d'exécution de cette passe. Les contrôles courts autour des foyers et des repas ont été relancés séparément et passés.

## Ce qui n'est pas livré / limites

- Pas encore un test continu unique champ → récolte → décorticateur → auto-supply → four sans fixture. Deux preuves complémentaires existent : la vraie poussière de la chaîne champ conserve son profil; le test industriel exerce planning, transport A* et cuisson sur des lots qui portent le même contrat. Il faut réunir ces preuves dans un scénario segmenté par sauvegarde pour éviter les timeouts du test monolithique initial.
- Pas encore de quarantaine ou d'assainissement d'un combustible hors seuil; les filtres empêchent seulement sa sélection/consommation.
- Pas encore de stock tampon bas/haut, de consommation énergétique dynamique ou de maintenance/panne du four.
- Pas de simulation atmosphérique du CO₂; le bilan reste un registre de procédé.
- Vitest global non exécuté (binaire absent), build Vite/Netlify non exécuté (dépendances React/Zustand/Three/Vite non installées), navigateur/WebGL non testé.

## Reproduction ciblée

```bash
node tools/verify-physical-lime-industry.mjs
node tools/verify-physical-hemp-stalk-chain.mjs
node tools/verify-physical-organic-compost-workers.mjs
node tools/verify-physical-organic-compost-water.mjs
npm run check:simulation-types
npm run check:version
node tools/verify-026-rebuild.mjs
npm run check:playcanvas-preview
npm run check:skills
npm run check:docs
npm run assets:validate
```
