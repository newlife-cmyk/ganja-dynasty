---
name: physical-household-pantries-and-meal-service
description: "À utiliser pour les garde-manger physiques, les besoins alimentaires des foyers, la livraison de repas par PNJ, l'inspection des stocks, la fraîcheur et la consommation des résidents dans Ganja Dynasty."
---

# Garde-manger physiques et service des repas

## Sources de vérité

- `PhysicalWorldState.householdFood` porte les foyers, résidents, besoins, repas consommés et demandes alimentaires.
- Le garde-manger est un `ContainerEntity` de type `shelf`. Ses `itemIds` sont l'unique source de contenu ; les visuels 3D ne créent jamais de stocks. `position` est le meuble réel dans la maison, `interactionPosition` est le point sûr au seuil.
- `ItemEntity` porte identité, quantité, lot, provenance, qualité, condition, fraîcheur et localisation.
- `physicalHouseholdFood.ts` calcule les demandes, consomme les repas et gère la péremption ; `physicalWorldAutomation.ts` et `physicalHaulingScheduler.ts` affectent les transports réels.
- `store.ts` valide l'ouverture du garde-manger et expose l'identifiant de conteneur actif à l'interface.

## Règles obligatoires

1. Une migration de foyer est additive, idempotente et ne crée jamais de denrée.
2. Une demande de repas exige un `ItemEntity` réel avec les tags `food` et `meal`, disponible, non réservé et non périmé dans une source autorisée.
3. La livraison déplace le même ID (ou un enfant déterministe pour transfert partiel) de la cuisine/du marché vers le panier du PNJ puis le garde-manger.
4. Une consommation doit passer par `executeConsumeItem`, enregistrer `FoodConsumed`, mettre à jour le besoin et produire une localisation terminale. Ne pas réduire la faim dans `useFrame`.
5. Une denrée périmée doit conserver son identité/lot/provenance, être convertie vers une définition de déchet dédiée, être retirée d'une annonce commerciale dans la même mutation et rester disponible pour recyclage/compost.
6. Le meuble 3D lit `householdFood.households`, `ContainerEntity.itemIds` et `ItemEntity`; les meshes affichés sont une projection, pas une seconde inventaire.
7. L'affordance `inspect/open` doit déclencher une action store avec vérification de l'identifiant, de la position, de la portée et du type de conteneur. La fenêtre d'inspection est une vue en lecture seule tant qu'une commande de transfert/retrait n'a pas été implémentée.
8. L'avatar résident ne doit pas être considéré à table ou au garde-manger avant d'avoir atteint un point d'approche valide. L'animation ne décide jamais de la consommation.
9. Les portefeuilles ménages et paiements individuels ne sont pas implicites : tant que leurs transactions ne sont pas branchées, le service doit être décrit comme distribution coopérative, pas comme achats autonomes.
10. Garder `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` tant qu'aucune migration versionnée supplémentaire n'est nécessaire.

## Interaction et rendu — preview.19

- `PhysicalHouseholdPantries` dans `GreenDistrict.tsx` crée une étagère visible dans chacune des cinq maisons de Basse-Rive. La maison est résolue par `homeName` et son placement réel dans `VILLAGE_BUILDINGS` ; le meuble suit le pivot et l'échelle du cottage.
- Les objets visibles portent le `entityId` du vrai item et `containerId` du vrai garde-manger. Le rendu est limité aux items réellement localisés dans ce conteneur.
- La migration v14 met à jour l'ancien conteneur preview.18 (position au seuil) vers la position du meuble, en conservant `itemIds`, items, capacités, accès et IDs. La mise à jour est idempotente.
- `E` à portée de la porte appelle `openPhysicalHouseholdPantry(containerId, playerPosition)`. Le store vérifie que le conteneur est un `shelf` enregistré dans `householdFood` et que BUD se trouve dans la portée physique ; l'ouverture ne modifie aucun stock.
- HUD : la fenêtre affiche les résidents, faim/santé/repas manqués, IDs et quantités de lots, qualité, condition et heures de fraîcheur restantes. Escape, clic extérieur ou bouton × ferment la vue.
- Les points d'approche des transports demeurent la porte, pas l'intérieur du mesh de l'étagère ; cela évite de faire marcher Mireille à travers les murs. `physicalWorldCore`, `physicalWorldCommands`, `physicalWorldSpatial` et `physicalHaulingScheduler` valident le dernier point par `interactionPosition` lorsqu'il existe, et non par le centre physique de `position`.

## Limites à ne pas masquer

- Le déplacement visuel des résidents vers un point de repas et leur animation de prise/consommation ne sont pas encore raccordés à une state machine de parcours.
- Le foyer ne dispose pas encore d'un portefeuille autonome ni de commande d'achat payée ; l'approvisionnement actuel reste coopératif.
- Le joueur peut inspecter le meuble mais le retrait manuel depuis la réserve n'est pas encore proposé. Ne pas ajouter un bouton qui modifierait directement `itemIds`.
- Les déchets périmés ne sont pas encore consommés par un composteur physique.

## Tests obligatoires

Exécuter `npm run check:physical-household-food`, `npm run check:physical-household-food-store`, `npm run check:physical-hemp-market`, `npm run check:physical-hauling-scheduler`, `npm run check:physical-workstation-supply`, `npm run check:simulation-types`, `npm run check:skills`, `npm run check:docs` et `npm run check:version`.

Le test store vérifie l'ouverture d'un garde-manger réel, le refus d'un ID arbitraire, le refus hors portée, l'absence de mutation des stocks, la fermeture de l'UI et la projection des ItemEntity dans le meuble et le HUD.
