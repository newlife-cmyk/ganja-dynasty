---
name: worldbuilding-and-systemic-events
description: "Conçoit le monde post-effondrement, les strates médiévales et cyberpunk végétales, les événements dynamiques et les conséquences écologiques/socio-économiques."
---

# Worldbuilding et événements systémiques

## Cohérence du monde

Le mélange médiéval/post-apo/cyberpunk est une stratification historique : savoir-faire récupérés, pièces rares, infrastructures réparées, nouvelles institutions et technologies végétales. Chaque niveau techno a approvisionnement, maintenance, énergie, personnel et conséquence sur la société.

## Écologie simulée

Sol, eau, saisons, météo, biodiversité, déchets et production influencent les rendements, coûts et événements. Les modèles sont simplifiés, documentés et calibrés pour le fun; ne pas prétendre simuler scientifiquement tout un écosystème.

## Événements

Créer des événements issus d'indicateurs : stress hydrique, prix, confiance, route, demande, incident d'atelier, stock, pollution et relations. Les événements ont cause, durée, périmètre, effets, options et sortie.

## Récit environnemental

Les ruines, bâtiments réparés, archives, objets et aménagements racontent les histoires passées. Les constructions du joueur changent durablement la silhouette du lieu.

## Tests

Déterminisme seedé, chaîne de causes, conséquences différées, sauvegarde, changement de région et absence d'effets contradictoires.

## Écologie et événements reliés au monde

Les ressources, plantes, animaux, ruines, points d'eau et sites industriels sont des entités persistantes ou des agrégats déclarés explicitement. Les saisons/météo modifient leurs états ; récolte, mort, pollution, restauration et événement régional créent des faits métier avec bilan et conséquences. Un événement narratif ne crée pas de matière sans source. Lire [authoritative-gameplay-backend](../authoritative-gameplay-backend/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Les événements du monde modifient les entités via commandes/systèmes datés et seedés ; pas de loot, météo ou ressource apparaissant hors bilan.
