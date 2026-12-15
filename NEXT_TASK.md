# NEXT TASK — E2E navigateur de l’inventaire physique des charrettes PlayCanvas

## Base

- Tronc canonique: `main@5ee60b0d64ac98ee7c8ab3e9397f7e2afe1865ba`.
- PR #16 (inventaire de la charrette) fusionnée.
- Branche courte de certification: `work/playcanvas-cart-browser-e2e`.
- PlayCanvas reste le renderer de production; Three.js uniquement rollback explicite `?renderer=three-legacy`.
- Sauvegardes: SAVE_VERSION 14 / physicalWorld.schemaVersion 1 inchangés.

## Objectif courant

Ajouter un scénario Chromium qui utilise le chemin d'interaction réel du root collider de la charrette de Mireille et prouve tout le cycle d'inventaire à partir d'une ItemEntity déjà sauvegardée.

1. Reprendre la même ferraille physique `basse-rive-scrap-pile-01` après restauration réelle du save v14; aucune création de stock ou d'item de test.
2. Positionner Bud au point d'interaction de la charrette via le store autoritaire et orienter la caméra vers le chariot.
3. Projeter le point de collision réel du root cart dans le canvas; cliquer à ce point avec Playwright.
4. Vérifier que le raycast renvoie `kind=container` et le bon `cartId`, puis que le panneau read-only affiche les ItemEntity du chariot et de la sacoche.
5. Charger puis reprendre la même pile par les boutons UI, via `executeTransferItem`; vérifier ID, quantité, provenance, réservation, parent unique et deux événements `ItemTransferred`.
6. Sauver v14, recharger/inspecter le ledger, puis sortir de portée et vérifier la fermeture automatique.
7. Terminer avec zéro erreur console, page, réseau ou HTTP.

## Couverture ajoutée

- `data-testid` pour la fenêtre du chariot et chaque pile physique, avec ID/conteneur/quantité/libre/réservé.
- Télémétrie du point projeté du root collider et du dernier target réellement choisi par le raycast.
- Events de test disponibles uniquement si `?gd-e2e=playcanvas`; aucune interaction ou commande de jeu alternative en production.

## CI bloquante

- Workflow runtime PlayCanvas/Chromium: interactions root/cargo/transferts/ledger/fermeture + tests existants de physique et sauvegarde.
- Workflow stable/Netlify: Vitest complet, TS strict, A*, workforce, audit économie/matières 120 jours, build/smoke Netlify, Drop, PlayCanvas par défaut et rollback Three.
- Lire les logs et corriger toute régression avant fusion. Les résultats d'un ancien HEAD ne certifient pas un nouveau commit.
- Vérifier également les runs post-merge de PR #16 sur `5ee60b0`; ne pas reprendre leurs statuts historiques sans vérification.

## Contrats non négociables

- Simulation/PhysicalWorld reste l'unique autorité; aucun stock, item, transfert, job ou réservation dans le renderer.
- Mutations uniquement par commandes transactionnelles existantes, reçu idempotent et worldVersion.
- Les items gardent ID, provenance, qualité, quantité, parent unique et bilan matière.
- SAVE_VERSION 14 / schema 1; migration additive seulement si indispensable, sinon aucune évolution de schéma.
- Aucun nouveau développement Three.js; ne pas retirer le rollback avant parité PlayCanvas complète.
- Une seule branche courte, PR vers main, merge après les deux workflows verts.

## Après cette tranche

1. Fusionner la preuve E2E.
2. Développer un second transporteur réellement recruté et une seconde charrette persistante.
3. Valider deux workers concurrents, deux containers carts, réservations non chevauchantes et sauvegarde/reprise.
4. Raccorder ensuite les shipments inter-villages physiques sans transformer les Shipment économiques en ItemEntity fictives.
