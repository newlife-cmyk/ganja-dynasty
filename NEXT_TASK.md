# NEXT TASK — Parité gameplay PlayCanvas: habitants autonomes, ateliers et charrettes

## Base

- Version: `0.12.3-preview.49`.
- Tronc unique: `main`; aucune branche longue durée.
- Moteur unique en développement: PlayCanvas 2.24.4. Three.js n'est accessible qu'en rollback explicite, sans nouveau développement.
- Save v14, physicalWorld schema1, inchangés.

## Blocage de validation prioritaire — 15 décembre 2026

Avant le portage des habitants/charrettes ci-dessous, corriger et certifier le test navigateur du saut PlayCanvas: le dernier run échoue sur l'assertion Space non consommé/non bufferisé. Le workflow a été instrumenté pour inclure les données clavier/input/grounded dans le message d'erreur; relancer le navigateur et corriger la cause réelle sans affaiblir l'assertion gameplay. Le build Netlify PlayCanvas du même commit a réussi et a produit son artefact, mais cela ne certifie pas le saut.

## Objectif de la prochaine tranche

Porter le cycle visuel/interactif des habitants et transports de Basse-Rive sur les snapshots métier existants, sans créer une deuxième simulation côté PlayCanvas.

1. Projeter les habitants/résidents avec position, orientation et rôle depuis les snapshots autoritaires; garder leur identité lors de LOD et transitions.
2. Relier locomotion/animations aux phases persistées `commuting`, `collecting`, `hauling_in`, `operating`, `hauling_out`, `blocked`, `off_shift`; une animation ne doit jamais déclencher une recette.
3. Projeter les ItemEntity et cargo réels dans les chariots, avec quantités/IDs identiques aux containers source et destination.
4. Mettre les colliders de bâtiments, portes, points d'accès, zones de chargement et charrettes dans un registre spatial explicite aligné sur le graphe et A*.
5. Relier picking/interactions aux entityIds et au Command Gateway; pas de téléportation ou mutation directe dans les composants PlayCanvas.
6. Garantir save/load v14, sortie/entrée de zone, device loss/restore et annulation de chargement sans perte de réservations ou d'items.

## Contrats non négociables

- Les snapshots restent read-only; l'ECS PlayCanvas possède uniquement les projections, interpolations, collisions et rendu.
- Les stocks, réservations, monnaie, jobs, décisions Utility AI/HTN, routes et bilans matière restent TypeScript.
- A* et road graph restent les oracles tant que le navmesh/crowd ne passe pas la comparaison de trajectoires.
- Un seul propriétaire par ItemEntity et conteneur; transfert par commande idempotente et mêmes IDs.
- LOD peut réduire la fréquence des animations, jamais supprimer l'identité ou le résultat du job.
- Pas de changement SAVE_VERSION/schema sans migration additive testée.

## Done

- Tests headless positifs/négatifs pour résidents, transitions de phase, cargo, colliders et retries.
- Tests snapshot/layout/A*/hauling et conservation de matière.
- Vitest complet, TS strict, check:skills/docs/imports/npm audit, Netlify build.
- Chromium: PlayCanvas WebGL2 et WebGPU si disponible, Ammo live, 2 charrettes, résidents/jobs réels, pickup idempotent, save/load et device loss/restore; zéro console/network/HTTP error.
- Captures identiques Three/PlayCanvas sur hardware avant toute déclaration de performance ou cutover.
