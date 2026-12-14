# NEXT TASK — Compétition déterministe pour le puits partagé de Basse-Rive

## Décision actuelle
- Projet : `0.12.3-preview.47`.
- Branche de production : `feature/playcanvas-production-migration`.
- Branche de travail prévue : `fix/shared-water-source-contention`.
- Renderer par défaut : Three.js/R3F/Rapier ; PlayCanvas reste en migration.
- Sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.

## État déjà implémenté et certifié
- Le puits `basse-rive-compost-well` est une ressource finie et se recharge de 125 ml par tick logique.
- La transaction `drawPhysicalCompostWater` impose maintenant 1 500 ml de réserve source à tous les appelants; aucun appel manuel ne peut contourner la réserve avec zéro.
- Le worker de chaux partage la même constante et transporte le même ItemEntity d'eau. Le slaker réserve en plus 500 ml dans le réservoir chaux pour le mélangeur.
- PR #7, merge `bcd988434dacb660a09e5b2462b27d426447e3c7`, CI run `49316008638` PASS : 30 assertions sur le puits et 85 sur la chaîne minérale, avec full Vitest, TypeScript strict et Netlify build/smoke.

## Objectif
Ajouter une preuve ciblée de concurrence logique au même tick entre un puisage manuel BUD et le worker autonome de la cour de chaux, tous deux consommateurs du même nœud source.

Le test doit démontrer, dans les deux ordres pertinents :
1. Une commande commise en premier débite le puits et crée/transfère le même ItemEntity d'eau avec provenance et reçu.
2. Une seconde commande construite depuis une version devenue obsolète est rejetée par la version attendue sans mutation.
3. Une seconde commande revalidée depuis la dernière version peut réussir seulement si elle conserve encore les 1 500 ml de réserve; sinon elle est refusée atomiquement.
4. Le worker de chaux garde son job/état de demande si le prélèvement ne peut pas être effectué et réessaie à un tick ultérieur, sans perdre sa réservation ni créer d'eau.
5. Les retries du même commandId ne débitent jamais une seconde fois; les événements et reçus restent uniques après JSON round-trip.

## Hors périmètre et invariants
- Pas de gestionnaire global de ressources, mutex asynchrone, service réseau ou second ledger : le monde TypeScript local est transactionnel et sérialisé par version attendue.
- Ne pas modifier les quantités des recettes, la recharge du puits, le plancher 1 500 ml ou le tampon aval 500 ml du mélangeur.
- Pas de circuit fermé, filtration, pluie, ruissellement ou réseau multi-région.
- Aucun ItemEntity d'eau magique; les transferts gardent IDs, quantité et provenance.
- Aucun changement de `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` ou du renderer par défaut.

## Skills et sources
Profil à résoudre : `shared-water-source-contention`. Charger tous les Skills canoniques et modules source listés dans `skills/TASK_ROUTING.json` ; inscrire les lectures dans `skills/ACTIVE_TASK.json`.

## Validation / Done
- Test RED du double appel même snapshot, test du stale `expectedWorldVersion`, test du dernier volume autorisé, test du job eau du worker qui reprend, et test save/replay.
- `check:physical-organic-compost-water`, `check:physical-lime-full-chain-integration`, `check:physical-lime-industry`, `check:physical-organic-compost-workers`, `check:skills`, `check:docs`, Vitest pertinent, TypeScript strict et Netlify build.
- CI complète sur le commit exact avant merge.
