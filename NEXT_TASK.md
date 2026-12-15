# NEXT TASK — Interaction et inventaire des charrettes PlayCanvas

## Base

- Branche de travail: `work/playcanvas-cart-interactions`.
- PR #16 ouverte vers `main`; ne pas fusionner avant les workflows stable et runtime verts.
- PlayCanvas reste le renderer de production; Three.js uniquement rollback explicite `?renderer=three-legacy`.
- Sauvegardes: SAVE_VERSION 14 et physicalWorld.schemaVersion 1 inchangés.

## Tranche PR #16 — code livré sur la branche

- Droit d'accès Bud délégué sur le chariot owner-controlled de Mireille; la propriété demeure à Mireille.
- Migration additive/idempotente du droit d'accès pour les sauvegardes antérieures; le monde initial doit également créer le chariot avec ce droit.
- Root collider du chariot ciblable comme target PlayCanvas `container`; les meshes cargo restent non-pickables.
- Panneau read-only alimenté par les ItemEntity réelles: ID, définition, quantités libre/réservée, condition/qualité, lot/provenance, masse/volume/slots et capacité de transport entrante réservée.
- Transferts sacoche ↔ charrette via `executeTransferItem`, avec commandId, expectedWorldVersion, accès, portée, owner, réservations et capacité validés dans l'action/backend.
- Fermeture du panneau à la sortie de portée, transition de zone, disparition du chariot ou perte d'accès.
- Tests ciblés: migration v14 idempotente et schéma constant, ouverture read-only, refus sans mutation, transferts aller/retour, réservation partielle et fermeture.

## CI observée

- Premier workflow stable sur le commit `e2968886bbd00408c8f076bf6615a80a4c9a6bab`: 67 fichiers de test passés, 410 tests passés, 4 skipped, mais les 4 tests cart échouaient parce que la fixture utilisait le monde usine avant d'appliquer la migration d'accès.
- Correctif de fixture poussé au commit `0b6faa779924f22f23afcca3a299430df1815f26`: `makeCartWorld` prépare maintenant le monde avec `ensureBasseRiveCourierInfrastructure` avant de placer Bud au point d'interaction.
- Sur le run runtime précédent: audit dépendances, replay pickup, mouvement/persistance, TypeScript strict et build production ont passé; l'étape Chromium a été annulée quand le HEAD a changé.
- Attendre et vérifier un nouveau cycle stable + runtime sur le HEAD courant. Ne pas traiter les anciens statuts comme validation du nouveau commit. Aucun test local n'a été exécuté depuis cet accès GitHub.

## Prochaines étapes bloquantes

1. Obtenir les deux workflows verts sur le HEAD courant.
2. Si une erreur apparaît, lire le log exact, corriger la cause et relancer sans retirer de gate.
3. Vérifier l'interaction réelle du root collider en Chromium, l'affichage du cargo et les transferts autorisés/refusés.
4. Si certifié, fusionner PR #16, supprimer la branche courte et mettre à jour MEMORY/NEXT_TASK sur main.
5. Ensuite seulement, développer un second transporteur recruté et une seconde charrette en concurrence réelle; puis les shipments inter-villages physiques.

## Contrats non négociables

- Simulation/PhysicalWorld est l'unique autorité; aucun stock, item, transfert, job ou réservation dans le renderer.
- Mutations uniquement par commandes transactionnelles existantes, reçu idempotent et worldVersion.
- Les items gardent ID, provenance, qualité, quantité, parent unique et bilan matière.
- SAVE_VERSION 14 / schema 1; migration additive seulement si indispensable, sinon aucune évolution de schéma.
- Aucun nouveau développement Three.js; ne pas retirer le rollback avant parité PlayCanvas complète.
- Une seule branche courte, PR vers main, merge après les deux workflows verts.
