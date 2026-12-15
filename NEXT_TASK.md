# NEXT TASK — deuxième transporteur physique et deuxième charrette PlayCanvas

## Base

- Tronc de référence au démarrage de cette tranche : `main@963dae09dad69cbb00b505b8921996290dd276e5`.
- Version du jeu déclarée : `0.12.3-preview.49`.
- PlayCanvas Engine 2.24.4 est le renderer par défaut ; Three.js/R3F/Rapier reste un rollback explicite.
- Sauvegardes : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.
- PR #16 (inventaire charrette), #17 (preuve E2E Chromium), #18 (diagnostic raycast) et #20 (cadrage caméra/pickup) sont fusionnées.
- PR #21 (16 Skills PlayCanvas officielles) est fusionnée ; sa CI PR a passé sur son HEAD, les workflows post-merge sur `963dae0` restent à vérifier.

## Objectif

Ajouter un second résident transporteur réellement recruté et une seconde charrette persistante, puis démontrer que deux transports autonomes coexistent sans double réservation ni duplication d'ItemEntity.

## Procédure

1. Auditer le recrutement, les identités de résidents, les conteneurs cart, les capacités et le dispatcher existants avant de coder.
2. Choisir un résident éligible via les données de jeu réelles ; ne pas coder en dur un faux worker ni utiliser Bud comme transporteur autonome.
3. Créer/attribuer une seconde charrette comme `ContainerEntity(kind=cart)` avec ID stable, propriétaire persistant, capacité explicite et transform monde sauvegardé.
4. Étendre le dispatcher existant au lieu de créer un second système : un worker et un transport actif par job, ordre déterministe, A* piéton, point d'approche réel et recovery sur blocage.
5. Réserver atomiquement sources, quantités et capacités entrantes des deux charrettes ; tenir compte des réservations dans toutes les autres commandes entrantes.
6. Projeter les deux charrettes et leur cargo réel dans PlayCanvas à partir des snapshots PhysicalWorld. Le renderer ne crée aucun item et ne possède aucun job.

## Critères d'acceptation bloquants

- Deux résidents distincts, réellement recrutés, avec deux propriétaires et deux charrettes persistantes.
- Deux jobs simultanés sans double affectation de worker, item, source ou destination.
- Masse, volume et slots réservés sans sur-réservation ; les transferts manuels respectent les capacités promises.
- Chaque ItemEntity garde son ID, quantité, provenance, réservation, cargo et parent unique jusqu'à livraison.
- Stock nul, charrette pleine, chemin bloqué, worker absent, annulation et retry donnent des états récupérables, sans téléportation ni création de stock.
- Save/load v14 conserve les deux charrettes, propriétaires, transforms, jobs, réservations et cargos.
- Tests backend/store/snapshot, Chromium par interaction réelle, workflow stable/Netlify et workflow runtime PlayCanvas verts sur le SHA exact.

## Non-objectifs

- Ne pas démarrer les shipments inter-villages physiques avant la validation des deux charrettes.
- Ne pas développer de nouvelle fonctionnalité Three.js/R3F/Rapier.
- Ne pas supprimer le rollback, changer le save version ou introduire une nouvelle dépendance de navigation avant benchmark et ADR.

## Git

Une branche courte `work/*` ou `fix/*`, un chantier cohérent, tests ciblés, review diff, PR vers `main`, CI verte avant merge. Pas de branche longue durée, force-push ou suppression destructive.
