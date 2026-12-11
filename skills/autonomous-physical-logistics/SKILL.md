---
name: autonomous-physical-logistics
description: "À utiliser pour le dispatch multi-PNJ, les transports physiques, les réservations de capacité, les files de livraison, les chariots et les flux logistiques des bâtiments."
metadata:
  project: ganja-dynasty
  skill_version: "1.1"
---

# Autonomous Physical Logistics

## Contrat fondamental

Un ordre logistique ne déplace jamais une quantité abstraite. Il référence un `ItemEntity`/lot, une quantité, un worker, un conteneur possédé, une destination physique, une réservation source, une réservation de capacité destination et un trajet persistant. Pickup et livraison passent par `executeTransferItem`; le même ID est conservé lors d'un transfert complet, un split crée un enfant déterministe.

## Dispatch

- Les demandes sont des intentions typées émises par bâtiments, work orders, stocks ou contrats. `PhysicalWorkstation.autoSupply` déclare recette, nombre de batches visé, priorité, inputs autorisés, types de dépôts sources et dispatcher.
- Le dispatcher trie de façon déterministe : priorité décroissante, tick de création croissant, ID lexical.
- Un worker ne possède qu'un transport actif à la fois ; il doit disposer d'un sac, panier ou chariot possédé.
- Les sources sont des `ItemEntity` au sol ou rangés dans un conteneur autorisé (`chest`, `shelf`, `generic`, `cargo` par défaut). Un job persiste `sourceContainerId` lorsque le prélèvement commence dans un stockage.
- Le candidat est choisi selon une métrique stable (distance/coût de route), puis un A* piéton vérifie les deux segments. Les items et conteneurs peuvent fournir `interactionPosition` : point d'approche sûr distinct du centre du mesh.
- Les points d'approche sont des données de level design lorsque le mesh source ou le bâtiment bloque la grille. Ils doivent rester dans la portée d'interaction et la ligne de vue.
- Le dispatcher ne réserve pas lui-même : il appelle `assign-haul-job`, seule commande autoritaire qui réserve source et capacité destination atomiquement. La capacité du sac est calculée par quantité transportable ; un stack peut être fractionné et le job suit le child ID.

## Capacité concurrente

- Une affectation réserve masse, volume et slot de destination avant le départ.
- Toute commande entrante ordinaire doit respecter ces capacités réservées.
- La livraison du job exclut sa propre réservation pendant le transfert, mais respecte les réservations des autres jobs et des work orders.
- Les réservations sont libérées par les phases terminales completed/cancelled ; une tâche bloquée conserve ses réservations et son cargo.
- Une destination pleine rejette le dispatch sans déplacer l'objet. Une saturation tardive conserve la charge portée et doit être diagnostiquée/réessayée.

## Besoins de bâtiments et automation d'atelier

- `buildPhysicalWorkstationSupplyPlan` compare les inputs d'une recette au buffer réel et aux quantités déjà en route vers ce buffer. Il crée des demandes déterministes seulement pour les déficits.
- Un lot déjà en route est compté même en phase `to-source` ou `blocked`, évitant les commandes en double. Les stocks d'entrée et cargaisons en transit ne sont jamais copiés dans un ledger parallèle.
- `advancePhysicalWorldWithAutomation` avance les jobs, émet les demandes autorisées, fait dispatch et peut démarrer automatiquement un `PhysicalWorkOrder` avec l'acteur `automation:<workstationId>` lorsque les inputs et outils existent réellement.
- Les politiques peuvent être gated par `activationQuestId`; le store ne passe que les quêtes actives. Les politiques sans gate restent éligibles.
- Le planner ne fabrique aucun item : sans source physique, il retourne un déficit explicite. Une affectation refusée conserve source et demande non satisfaite.
- **Preuve actuelle limitée :** l'établi de réparation de Basse-Rive automatise uniquement la ferraille (le joueur apporte toujours la capsule). Une test-fixture déplace la ferraille depuis un coffre réel, puis exécute le cycle complet et l'auto-start. Ce n'est pas encore le système de tous les bâtiments.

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
- sources au sol et en stockage réel, point d’approche distinct du mesh et save/reload avec `sourceContainerId` ;
- déficit calculé depuis le buffer + les cargaisons en route, sans doublon de dispatch ; auto-start uniquement quand les intrants/outils existent ;
- save/reload à chaque phase et replay idempotent ;
- route absente, worker absent, conteneur absent, charge trop lourde et destination pleine ;
- aucune mutation métier depuis le renderer.

## Limite de la tranche courante

`physicalHaulingScheduler.ts` et `physicalWorkstationSupply.ts` alimentent désormais le tick logique des ateliers configurés. Une seule station Basse-Rive a une politique runtime active, avec ferraille comme input auto-approvisionné. Les autres bâtiments, transports lourds par charrette, retours, droits inter-régions, scheduler des 40 habitants et routes dynamiques restent à migrer. Le contexte spatial Basse-Rive conserve des règles de zone/destination spécifiques : ne pas prétendre que le dispatcher est global.
