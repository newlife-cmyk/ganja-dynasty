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
- Le planner trie les postes selon priorité décroissante puis ID ; dans une passe, une même ItemEntity source ne peut être proposée à deux destinations. Le dispatcher trie ensuite de façon déterministe par priorité, tick de création et ID.
- Un worker ne possède qu'un transport actif à la fois ; il doit disposer d'un sac, panier ou chariot possédé. À Basse-Rive, Mireille utilise désormais `mireille-push-cart` (80 kg, 160 L, 16 slots), prioritaire si la capacité est disponible; son panier personnel reste le fallback et la compatibilité des anciennes sauvegardes. Le joueur BUD n'est pas un worker autonome et ne doit jamais être choisi comme transporteur par le dispatcher.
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
- Le planner ne fabrique aucun item : sans source physique, il retourne un déficit explicite. Une demande sans résident libre est différée (`deferredHaulRequestIds`) et recalculée au tick suivant ; elle n'est pas une erreur métier ni un item créé. Une affectation réellement refusée conserve source et demande non satisfaite.
- **Preuve actuelle limitée :** l'établi de réparation de Basse-Rive automatise uniquement la ferraille (le joueur apporte toujours la capsule). Une test-fixture déplace la ferraille depuis un coffre réel, puis exécute le cycle complet et l'auto-start. Ce n'est pas encore le système de tous les bâtiments.

## Temps, navigation et sauvegarde

- La progression se fait sur tick logique, jamais dans `useFrame`.
- Les jobs, chemins, index de chemin, worker, item, quantité et réservations sont persistés.
- Les obstacles dynamiques exigent replanification A* depuis la position réelle ; ne jamais téléporter le worker ou sa charge.
- Les chariots sont des `ContainerEntity(kind=cart)` physiques avec capacité, propriétaire, transform persisté et acteur de traction existant. Le transform suit le worker avec 0,85 m de trail; `interactionPosition` reste le point de chargement du worker. Les IDs, quantités, réservations, provenance et lots du cargo viennent exclusivement des `ItemEntity` contenus, jamais d'une liste parallèle. PlayCanvas projette le GLB, un collider kinematic et des meshes de cargaison interpolés depuis le snapshot; il ne possède ni stock ni commande.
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

## Références runtime additionnelles

`physicalHempIndustry.ts` configure six stations de graines + une cuisine chanvrière. Les sorties `workbench-output` deviennent des sources admissibles pour l'étape suivante. Le plancher `sourceReserveByDefinitionId` laisse une unité nettoyée pour replantation. `physicalWorldAutomation` expose les demandes en attente de résident via `deferredHaulRequestIds`. Le test `check:physical-hemp-seed-chain` fait fonctionner une récolte duale, les postes graines et la cuisine chanvrière, transport, huile, beurre, tourteau et farines.

## Limites

Le dispatcher est toujours limité au contexte spatial et aux droits de Basse-Rive, avec Mireille comme seule transporteuse de la tranche. Les autres habitants, charrettes lourdes, tournées, retours, droits inter-régions et navmesh globale restent à migrer. Les sorties de graines sont dans les buffers physiques mais pas encore dans le marché ou les cuisines ; ne pas prétendre que le commerce est unifié.


## Composteur comme destination logistique

Le buffer `basse-rive-organic-composter-input` est une destination autorisée du dispatcher. Il partage l'arbitrage source avec les ateliers de transformation : les piles déjà réservées par le moulin à coques ou une autre commande ne sont pas réclamées une seconde fois. Garder les points `position` (buffer/meuble) et `interactionPosition` (approche) séparés.
