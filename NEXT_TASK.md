# NEXT TASK — Interaction et inventaire des charrettes PlayCanvas

## Base

- Version de travail: `0.12.3-preview.49`.
- Tronc canonique: `main@c68ed1d739d74f679a8bade7e454c4ef7f8cfb27`.
- PlayCanvas Engine 2.24.4 par défaut; Three.js uniquement rollback explicite `?renderer=three-legacy`.
- Sauvegardes: SAVE_VERSION 14 et physicalWorld.schemaVersion 1 inchangés.
- Branche courte ouverte pour cette tranche: `work/playcanvas-cart-interactions`.
- PR #15 charrette/cargo est intégrée. Ses workflows PR ont passé; les workflows push post-merge sont à vérifier avant toute déclaration de certification finale du nouveau `main`.

## Tranche précédente terminée — PR #15

- Chariot physique `mireille-push-cart`, propriétaire Mireille, 80 kg / 160 L / 16 slots, migration v14 additive/idempotente.
- Dispatcher cart-first, réservation de capacité entrante, fallback déterministe vers panier ancien; les jobs déjà liés au panier ne sont pas migrés.
- Position logique à 0,85 m derrière le travailleur; point d'interaction au porteur.
- Snapshot propriétaire, heading, hauling job et ItemEntity exacts contenus; GLB et un cargo mesh par ItemEntity réelle, sans stock visuel.
- Collider cinématique de monde sur le cart; chariot exclu du picking générique tant que son UI n'existe pas.
- Runtime Chromium PR #15 PASS: Bud marche 0,322 m, saute 0,650 m, atterrit avec erreur 0,012 m; yaw 0 → 1,46 rad; ferraille ramassée, même ID et quantité, replay idempotent, save/load v14 exact, 0 erreur console/page/réseau/HTTP.
- Stable PR #15 PASS: Vitest, TS strict, npm audit, A*/workforce, économie/matières 120 jours, Netlify build/zip et smoke PlayCanvas + rollback Three.
- Artefacts: Netlify Drop [16842108203](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49459028073/artifacts/16842108203), stable [16842476745](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49459028073/artifacts/16842476745), runtime [16840673714](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49459028053/artifacts/16840673714). SHA-256 Netlify Drop: `93f48fdfc6e84b6139e8aea12bc7c2d966f06ab7b853a4bebeace312389c30de`.
- Limites: runtime navigateur prouve un chariot vide et son collider, mais pas encore un cargo visuel chargé durant une tournée; aucune parité multi-workers ni shipment inter-village revendiquée.

## Objectif courant — ouvrir et utiliser le vrai inventaire d'une charrette

Faire du cart une interaction de jeu réelle, sans détourner le handler de garde-manger ni déplacer d'ItemEntity depuis React/PlayCanvas.

1. Donner au target PlayCanvas une identité explicite de conteneur physique; reconnaître `kind=cart` avant le handler générique du garde-manger.
2. Ajouter une action autoritaire `openPhysicalCartInventory(cartId, playerPosition)`: valider zone active, existence, type cart, portée, acteur Bud et règles d'accès; refuser un propriétaire/état invalide sans mutation.
3. Afficher un panneau d'inventaire de charrette depuis un snapshot read-only: item ID, définition, quantité libre/réservée, état/lot/provenance, masse/volume/slots utilisés et capacité restante.
4. Ajouter transferts sacoche ↔ cart par commandes `executeTransferItem` existantes, IDs de commandes idempotents, expectedWorldVersion, réservations, permissions, capacité et portée revérifiées côté backend.
5. Les items réservés par un hauling job ne sont jamais disponibles au joueur. Les transferts ne peuvent pas consommer la capacité promise à un job entrant.
6. Fermer le panneau à la sortie de portée, transition de zone, disparition du cart ou fermeture UI; aucun cache stale ni transaction depuis un effet React.
7. Le raycast/collider cart reste séparé des meshes cargo; seul le root interactif reçoit le target cart. Le cargo reste non-pickable comme loot au sol.

## Tests bloquants

- Unit/store: ouverture dans la portée, hors portée, mauvais type, cart inconnu, mauvais owner/access, zone inactive, état inchangé en cas de rejet.
- Transferts: cart → sacoche et sacoche → cart, partiel/total, limite slots/masse/volume, capacité promise, item réservé, permissions, commande répétée et stale worldVersion.
- Persistance: ouverture/fermeture UI ne modifie pas save; transfert réel sauvegardé/rechargé avec même ID/quantité/parent unique/reçu/événement; ancienne sauvegarde v14 migrée.
- Snapshot: tri stable, réservations libres correctes, aucune mutation store, aucun ID ou stock dupliqué.
- Chromium: cliquer le root du cart ouvre le panneau, afficher la cargaison réelle, transfert autorisé, fermeture/hors-portée, zéro erreur console/réseau.
- TypeScript strict, Vitest complet, scripts logistiques, npm audit, Netlify build/zip et runtime PlayCanvas + rollback Three verts.

## Contrats non négociables

- Simulation/PhysicalWorld reste l'unique autorité. Aucun transfert, stock, job ou réservation dans le renderer.
- Toutes mutations utilisent commandes transactionnelles existantes, avec reçu idempotent et worldVersion.
- Les items gardent ID, provenance, qualité, quantité, parent unique et bilan matière.
- SAVE_VERSION 14 / schema 1: uniquement migration additive si un champ réellement nouveau est indispensable; préférer aucun changement de schema.
- Pas de nouveau travail Three.js, aucun retrait du rollback avant parité totale.
- Une seule branche courte, PR vers main, merge après les deux workflows verts.

## Après cette tranche

Porter le modèle cart à un second worker réellement recruté et opérer deux transports concurrents; ensuite raccorder progressivement les allocations physiques des shipments inter-villages, sans transformer les Shipment économiques en ItemEntity fictives.
