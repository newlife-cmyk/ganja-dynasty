---
name: autonomous-physical-logistics
description: "À utiliser pour le dispatch multi-PNJ, les transports physiques, les réservations de capacité, les files de livraison, les chariots et les flux logistiques des bâtiments."
metadata:
  project: ganja-dynasty
  skill_version: "1.0"
---

# Autonomous Physical Logistics

## Contrat fondamental

Un ordre logistique ne déplace jamais une quantité abstraite. Il référence un `ItemEntity`/lot, une quantité, un worker, un conteneur possédé, une destination physique, une réservation source, une réservation de capacité destination et un trajet persistant. Pickup et livraison passent par `executeTransferItem`; le même ID est conservé lors d'un transfert complet, un split crée un enfant déterministe.

## Dispatch

- Les demandes sont des intentions typées émises par bâtiments, work orders, stocks ou contrats.
- Le dispatcher trie de façon déterministe : priorité décroissante, tick de création croissant, ID lexical.
- Un worker ne possède qu'un transport actif à la fois ; il doit disposer d'un sac, panier ou chariot possédé.
- Le candidat est choisi selon une métrique stable (distance/coût de route), puis un A* piéton vérifie les deux segments.
- Les points d'approche sont des données de level design lorsque le mesh source ou le bâtiment bloque la grille. Ils doivent rester dans la portée d'interaction et la ligne de vue.
- Le dispatcher ne réserve pas lui-même : il appelle `assign-haul-job`, seule commande autoritaire qui réserve source et capacité destination atomiquement.

## Capacité concurrente

- Une affectation réserve masse, volume et slot de destination avant le départ.
- Toute commande entrante ordinaire doit respecter ces capacités réservées.
- La livraison du job exclut sa propre réservation pendant le transfert, mais respecte les réservations des autres jobs et des work orders.
- Les réservations sont libérées par les phases terminales completed/cancelled ; une tâche bloquée conserve ses réservations et son cargo.
- Une destination pleine rejette le dispatch sans déplacer l'objet. Une saturation tardive conserve la charge portée et doit être diagnostiquée/réessayée.

## Temps, navigation et sauvegarde

- La progression se fait sur tick logique, jamais dans `useFrame`.
- Les jobs, chemins, index de chemin, worker, item, quantité et réservations sont persistés.
- Les obstacles dynamiques exigent replanification A* depuis la position réelle ; ne jamais téléporter le worker ou sa charge.
- Les chariots sont des conteneurs physiques avec capacité, propriétaire, transform et éventuellement un acteur de traction. Pas de cargo doublé dans une liste parallèle.
- Le niveau de simulation lointain peut réduire les ticks de déplacement, pas changer les résultats économiques ou l'identité des items.

## Tests bloquants

- priorité stable et tie-break déterministe ;
- deux workers affectés à deux demandes sans double affectation ;
- deux demandes concurrentes ne sur-réservent jamais masse/volume/slots ;
- les transferts manuels ne consomment pas la capacité promise ;
- item réservé indisponible pour les autres acteurs ;
- save/reload à chaque phase et replay idempotent ;
- route absente, worker absent, conteneur absent, charge trop lourde et destination pleine ;
- aucune mutation métier depuis le renderer.

## Limite de la tranche courante

`physicalHaulingScheduler.ts` fournit un dispatcher pur et `getReservedHaulCapacity` protège la capacité promise. Le raccordement aux besoins de tous les bâtiments et au tick/store du village reste à faire. Le contexte spatial Basse-Rive conserve encore des règles de zone/destination spécifiques : ne pas prétendre que le dispatcher est déjà global.
