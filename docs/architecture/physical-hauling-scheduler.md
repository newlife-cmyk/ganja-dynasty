# Physical hauling scheduler

## État

Le runtime possède une verticale authored Mireille → établi. Cette tranche ajoute le premier ordonnanceur générique et les réservations de capacité entrante. La quête de réparation appelle maintenant ce dispatcher générique via `assignBasseRiveScrapCourier`, mais les besoins de tous les bâtiments ne sont pas encore publiés.

## Flux

`building/work-order/stock request → PhysicalHaulRequest[] → deterministic priority sort → eligible worker + owned carry container → A* source/destination corridors → assign-haul-job → source item reservation + destination capacity reservation → physical tick movement → executeTransferItem pickup/delivery`.

`dispatchPhysicalHaulingRequests` ne mute pas directement les items. Il cherche un worker libre disposant d'un panier/sac/chariot possédé, trie par distance au point source puis ID, calcule les chemins A* et soumet une commande `assign-haul-job` à chaque demande. La priorité décroissante et les tie-breaks par tick/ID assurent un ordre reproductible.

## Réservations entrantes

`PhysicalHaulingJob` stocke `reservedDestinationMassKg`, `reservedDestinationVolumeLitres` et `reservedDestinationSlots`. Les champs sont optionnels pour préserver la lecture des anciens jobs v1. Les nouvelles affectations les renseignent toujours.

`getReservedHaulCapacity` additionne les jobs actifs (`to-source`, `to-destination`, `blocked`) pour un conteneur. `executeAssignHaulJob` tient compte de ces promesses et des réservations de sortie des work orders avant d'accepter une autre livraison. `executeTransferItem` protège aussi les transferts ordinaires contre l'occupation d'une capacité promise. Pendant la livraison, le job entrant est exclu de son propre calcul afin de consommer sa réservation, mais les autres réservations restent protégées.

Une livraison réussie fait passer le job à `completed`, ce qui libère la capacité promise sans conserver de verrou permanent sur le conteneur. Un job `blocked` conserve la réservation tant que sa phase de reprise est active.

## Contraintes / limites connues

- Le scheduler est un service pur callable, pas encore branché au tick global/store.
- Les demandes sont fournies par appelant ; les bâtiments ne publient pas encore tous automatiquement leurs besoins.
- Les points d'approche doivent être fournis par le level design si la géométrie de l'item ou du bâtiment bloque le pathfinder.
- `createBasseRivePhysicalCommandContext` autorise maintenant plusieurs résidents avec conteneur possédé, mais garde une destination et un dispatcher de fixture Basse-Rive. Un contexte d'autorisation par district/faction sera nécessaire avant une migration multi-région.
- Les chemins sont calculés à l'affectation ; replanification d'obstacles dynamiques et retour au poste ne sont pas encore implémentés.

## Vérification

`npm run check:physical-hauling-scheduler` compile les modules purs et vérifie priorité, deux travailleurs, capacité entrante réservée, rejet d'un second transport vers un buffer à un slot, invariants et absence de doublon au replay.
