# Allocation de la ressource d'eau physique — Basse-Rive

**Statut :** contrat runtime implémenté pour le puits source et les réserves de deux étages. Il ne s'agit pas encore d'un planificateur hydrologique global ou d'un réseau d'eau fermé.

## 1. Source autoritaire

Le nœud `basse-rive-compost-well` de `PhysicalWorldState.organicCompost.waterSource` est la seule réserve naturelle de cette verticale. Sur un monde neuf, il démarre à 4 000 ml, a une capacité de 12 000 ml et se recharge de 125 ml par tick logique. Une sauvegarde v14 migrée reçoit un nœud vide plutôt qu'un stock d'eau gratuit.

L'eau transportable n'est pas un compteur secondaire : `drawPhysicalCompostWater` débite le nœud et crée, dans la même transaction, un `ItemEntity` `eau_compost_physique` dont la quantité est en ml et dont la provenance référence `world-node:basse-rive-compost-well`. Le reçu, l'événement, la version du monde, l'accès, la capacité et le rejeu sont gérés par le contrat de commande existant.

## 2. Plancher source non négociable

`PHYSICAL_COMPOST_WATER_SOURCE_RESERVE_ML = 1 500` est le plancher du puits. La transaction calcule le minimum effectif comme le maximum de :
- la réserve source commune de 1 500 ml ;
- la réserve de processus existante de 500 ml ;
- le `minimumRemainingMillilitres` éventuellement demandé par un consommateur.

Un appelant peut donc demander une marge plus haute, mais ne peut pas réduire la réserve globale en omettant le champ ou en envoyant zéro. La règle est dans `drawPhysicalCompostWater`, pas uniquement dans le bouton de BUD ou le worker, afin que chaque appelant soit couvert.

Le worker de la cour de chaux référence maintenant cette même constante. Son ancien seuil numérique n'est plus une deuxième source de vérité. Les puisages manuels de BUD qui alimentent le compost ou la papeterie passent également par le noyau et conservent donc ce plancher.

## 3. Réserves dans les réservoirs d'ateliers

La réserve du puits et celle d'un réservoir d'atelier sont deux étages distincts :

- **Cour de chaux :** les mêmes lots d'eau physique sont transportés par un résident entre le puits et `basse-rive-hemp-lime-water-reservoir`, sans création d'eau par le dispatcher.
- **Slaker et mélangeur chanvre-chaux :** le planner du slaker conserve déjà 500 ml non réservés dans ce réservoir via `sourceReserveByDefinitionId`, afin de ne pas consommer l'eau prévue pour le mélangeur. Ce seuil de 500 ml est un tampon aval, pas le plancher du puits.
- **Papeterie :** `basse-rive-hemp-paper-water-reservoir` est un conteneur séparé, vide sur monde neuf et migration. BUD y dépose un ItemEntity réellement puisé ; le dispatcher le livre ensuite à la cuve à pâte.

Les listes `sourceContainerIdsByDefinitionId` empêchent le planificateur de prendre l'eau d'un réservoir réservé à une autre branche. Le plancher source ne remplace pas les allowlists, réservations ni capacité des conteneurs.

## 4. Atomicité et reprise

Un puisage inférieur au plancher échoue sans modifier le snapshot, créer d'ItemEntity, ajouter d'événement ou de reçu. Un puisage qui laisse exactement 1 500 ml est accepté. Un plancher demandé plus haut est respecté. Le même `commandId` rejoué retourne le reçu précédent sans débiter une seconde fois.

Aucun nouveau registre de stock, quota parallèle ou champ sauvegardé n'est ajouté. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés.

## 5. Limites explicites

Ce contrat ne fournit pas encore :
- un ordonnancement général par priorité ou budget d'eau pour toutes les régions ;
- des droits hydriques par ménage, parcelle ou saison ;
- la récupération/filtration/recyclage de l'eau de procédé ;
- un circuit fermé entre drainage papetier, cure chanvre-chaux, compost et puits ;
- une simulation de pluie, ruissellement, nappe et sécheresse.

Ces systèmes ne doivent pas être présumés actifs sur la seule présence de réservoirs et de recettes.

## 6. Vérifications

- `npm run check:physical-organic-compost-water` : seuil minimal, refus atomique, contournement à zéro, puisage exact au plancher, plancher plus strict, reçu/rejeu, masse et sauvegarde JSON.
- `npm run check:physical-lime-full-chain-integration` : identité de la constante source et conservation du tampon aval de 500 ml pour le mélangeur.
- `npm run check:physical-hemp-paper`, `npm run check:physical-hemp-construction` et `npm run check:physical-workstation-supply` : filtres, réservoirs, allowlists et transport des mêmes ItemEntity.
