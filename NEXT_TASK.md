# NEXT TASK — Réconcilier la documentation des filières chaux, combustible et maintenance

## Décision actuelle
- Projet : `0.12.3-preview.47`.
- Branche de production : `feature/playcanvas-production-migration`.
- Branche de travail : `docs/reconcile-lime-fuel-and-maintenance-status`.
- Renderer par défaut : Three.js/R3F/Rapier ; PlayCanvas reste en migration.
- Sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.

## État réel validé
- PR #7, commit de merge `bcd988434dacb660a09e5b2462b27d426447e3c7`, enforce un plancher de 1 500 ml au puisage de tout le puits partagé; le tampon aval de 500 ml pour le mélangeur reste séparé.
- Run CI `49316008638` PASS : réserve d'eau (30 assertions), chaîne minérale (85), papeterie (19), construction chanvre-chaux/nettoyage/mur/ouvriers (27 + 30 + 24), supply (27), quarantaine (95), traitement correctif du combustible (60), réparation du concasseur (79), procédures four/slaker/broyeur (190), préventif quatre machines (76), Vitest complet, TypeScript strict, build Netlify et HTTP/SPA smoke.
- La fonction de traitement du combustible réalise séchage au tick, re-mesure, relâche au four si le profil satisfait encore le kiln; les lots compatibles vont au compost réel; les profils absents/contaminés sont physiquement mis au rebut. Pas de lavage ni regrading générique.
- La maintenance préventive couvre les quatre machines; la réparation corrective a un scénario concasseur dédié et des procédures spécialisées multipièces pour four, slaker et broyeur. Le dispatcher/mécanicien restent limités à Basse-Rive et à un mécanicien.

## Objectif de cette tranche documentaire
Mettre à jour le guide de quarantaine, les guides maintenance et le backlog sans présenter un prototype local comme système global. Marquer ce qui est actif et testé, et les limites suivantes : pas de lavage/regrading général, pas de source hydrique multi-région, pas de circuit fermé de récupération d'eau, pas de plusieurs mécaniciens, pas de filières de maintenance globales.

## Skills et sources
Profil résolu : `lime-industrial-status-documentation`. Les Skills canoniques et modules source lus sont consignés dans `skills/ACTIVE_TASK.json`.

## Invariants
Aucun changement de code gameplay, de dépendance, de renderer par défaut, ni de schéma de sauvegarde dans cette tranche.

## Validation
- `npm run check:docs`
- `npm run check:skills`
- CI migration complet sur le commit exact; aucun test non exécuté ne doit être indiqué PASS.
