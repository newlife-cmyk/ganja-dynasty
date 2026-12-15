# NEXT TASK — Deuxième transporteur et charrette concurrente

## Base

- Branche canonique: `main`; dernière tranche d'inventaire charrette sur `work/playcanvas-cart-interactions`.
- PlayCanvas reste le renderer de production; Three.js uniquement rollback explicite.
- Save version 14 / physicalWorld schema 1 inchangés.

## Objectif

Après fusion et certification de l'inventaire physique de Mireille, recruter un second résident affecté à la logistique, lui attribuer une charrette ou capacité de transport persistante, et prouver que deux travailleurs opèrent simultanément sans se réserver le même item ni la même capacité.

1. Utiliser le système réel de recrutement/postes et les règles d'éligibilité des résidents; pas de résident synthétique.
2. Créer une seconde ContainerEntity de type cart, propriétaire du second résident, capacité configurée et accès Bud explicitement délégué si interaction joueur autorisée.
3. Le dispatcher doit affecter les items et jobs de manière déterministe aux deux travailleurs et respecter les réservations déjà actives.
4. Les deux charrettes suivent leur propriétaire; root colliders ciblables, cargo visuel dérivé des ItemEntity et non-pickable.
5. UI d'inventaire réutilisable pour plusieurs chariots, avec droits par conteneur, portée, transferts transactionnels, réservations et fermetures.
6. Persister les jobs, positions, containers et reçus; conserver SAVE_VERSION 14 / schema1 sauf migration additive démontrée nécessaire.

## Tests bloquants

- Deux travailleurs et deux charrettes restent associés à leurs propriétaires uniques.
- Un même ItemEntity / réservation ne peut être affecté aux deux jobs.
- Capacité mass/volume/slots et capacités entrantes réservées sont calculées par chariot.
- Sauvegarde/reprise conserve les identités, positions, jobs, quantités et reçus.
- PlayCanvas Chromium vérifie deux chariots mobiles, collision/picking et cargo exact.
- Vitest, TS strict, scripts logistiques, économie 120 jours, audit npm, Netlify build/smoke et runtime PlayCanvas/rollback verts.

## Contrats non négociables

- Simulation/PhysicalWorld est l'unique autorité; aucun stock ou job dans le renderer.
- Aucun fake item ou duplication de Shipment économique en ItemEntity.
- Aucun développement Three.js; ne pas retirer le rollback avant parité certifiée.
- Une seule branche courte, PR vers main, CI verte puis fusion et suppression de branche.
