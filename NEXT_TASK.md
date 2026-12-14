# NEXT TASK — Réserve physique partagée du puits de Basse-Rive

## Décision actuelle
- Projet : `0.12.3-preview.47`.
- Branche de production : `feature/playcanvas-production-migration`.
- Branche de travail : `fix/shared-water-source-reserve`.
- Renderer par défaut : Three.js/R3F/Rapier ; PlayCanvas reste en migration.
- Sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.

## État observé
- Le puits `basse-rive-compost-well` est fini, avec 4 000 ml initiaux, capacité 12 000 ml et recharge de 125 ml/tick.
- Le worker autonome de la cour de chaux appelle déjà le puisage avec un plancher de 1 500 ml.
- Le puisage manuel de BUD appelle la même commande sans `minimumRemainingMillilitres`; le noyau utilisait alors 0 ml et pouvait donc réduire le puits sous le plancher nécessaire au worker.
- Le réservoir physique de chaux est partagé par le slaker et le mixer ; le planner du slaker préserve déjà 500 ml pour le mixer via `sourceReserveByDefinitionId`. Ce seuil aval est distinct du plancher naturel du puits.
- Le réservoir de papeterie est séparé et doit être rempli avec le même ItemEntity d'eau puisée au puits ; aucun stock ne doit apparaître magiquement.

## Objectif
Centraliser le plancher source de 1 500 ml à l'endroit où le puisage est commis. Toute commande respecte au minimum cette quantité, même si l'appelant omet le paramètre ou demande un plancher plus faible. Un appelant peut exiger un plancher plus élevé. Un puisage accepté crée/transfère uniquement un ItemEntity réel; un refus n'a aucun effet.

## Skills et sources
Résoudre `shared-water-source-reserve` via `npm run skills:resolve -- --task=shared-water-source-reserve`. Profil actif dans `skills/TASK_ROUTING.json` et lectures dans `skills/ACTIVE_TASK.json`.

## Invariants / hors périmètre
- Garder les mêmes IDs ItemEntity d'eau et la provenance du puits.
- Pas de stock d'eau parallèle ni de compteur d'eau synthétique.
- Ne pas modifier les recettes, quantités par batch, recharge naturelle ou les 500 ml réservés au mixer sans preuve séparée.
- Aucune modification de `SAVE_VERSION=14` ou `physicalWorld.schemaVersion=1`.
- Ne pas modifier le renderer par défaut.

## Validation et Done
- Test de refus au voisinage du plancher, test d'acceptation laissant exactement 1 500 ml, test du plancher caller plus strict, atomicité du refus, reçu/rejeu et JSON round-trip.
- `check:physical-organic-compost-water`, `check:physical-lime-full-chain-integration`, `check:physical-hemp-paper`, `check:physical-hemp-construction`, `check:physical-workstation-supply`, tests pertinents, Skills/docs, TypeScript strict et Netlify build.
- Workflow GitHub complet et preuve commit exacte avant fusion.
