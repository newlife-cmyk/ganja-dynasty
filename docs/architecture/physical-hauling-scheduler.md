# Physical hauling scheduler et demande automatique des bâtiments

## État runtime

Le dispatcher multi-worker est maintenant appelé par le tick logique `advancePhysicalWorldWithAutomation`. Le premier consommateur générique de cette file est `PhysicalWorkstation.autoSupply`, configuré sur l'établi de réparation de Basse-Rive pour la ferraille. Ce n'est pas encore une logistique globale : le contexte spatial actuel ne donne accès qu'à ce dispatcher et à cette destination.

## Flux complet du premier consommateur

`recipe deficit in input buffer + inbound cargo → PhysicalHaulRequest → deterministic priority sort → eligible worker + owned carry container → A* source/destination corridors → assign-haul-job → source item reservation + destination capacity reservation → tick movement → pickup → deposit → optional automated work-order start`.

`buildPhysicalWorkstationSupplyPlan` calcule pour chaque entrée configurée :

- la quantité présente physiquement dans le buffer d'entrée ;
- la quantité déjà engagée par les jobs entrants (`to-source`, `to-destination`, `blocked`) ;
- la quantité cible `recipe input × targetBatches` ;
- le déficit restant, puis les ItemEntity réels disponibles au sol ou dans les types de stockage autorisés.

Le plan émet une demande par stack/source. Il ne crée pas de stock. S'il n'existe aucune source, il retourne un déficit de matière ; si aucun travailleur ou chemin ne peut être affecté, le dispatcher retourne une erreur sans changer l'emplacement de l'item.

## Sources et points d'approche

- Source monde : ItemEntity `location.kind='world'`.
- Source rangement : ItemEntity dans un ContainerEntity réel, avec `sourceContainerId` persisté sur le job.
- `ItemEntity.interactionPosition` et `ContainerEntity.interactionPosition` séparent le point de prélèvement du centre visuel de l'objet ou du stockage.
- Le worker doit être autorisé à accéder au container source ; propriété, ligne de vue, portée, capacité du sac et capacité réservée de destination sont validées.
- Le pickup depuis un stockage est un transfert `container → workerContainer`; un pickup du sol reste `world → workerContainer`. Les deux passent par `executeTransferItem`.
- Un split de stack crée un child ID déterministe ; le job suit ce child et laisse le reliquat à la source.

## Contrôleur de production

Après le dispatch, le tick peut auto-démarrer le `PhysicalWorkOrder` lorsque `autoStart=true`, qu'aucun ordre de la station n'est déjà running et que les intrants non réservés ainsi que les outils existent réellement. Le contrôleur `automation:<workstationId>` exécute les commandes start/complete existantes. La production garde les réservations d'intrants/outils/capacité de sortie et respecte la durée en ticks. Le renderer n'est jamais autorité.

Une politique peut porter `activationQuestId`. Le store transmet les quêtes actuellement actives ; la demande et l'auto-start restent inactifs avant cette progression. La policy Basse-Rive ne ravitaille automatiquement que `ferraille`, pas la capsule : BUD doit encore apporter cette seconde entrée.

## Réservations entrantes

`PhysicalHaulingJob` stocke `reservedDestinationMassKg`, `reservedDestinationVolumeLitres` et `reservedDestinationSlots`. Les champs sont optionnels pour préserver les anciens jobs v1. Les nouvelles affectations les renseignent toujours.

`getReservedHaulCapacity` additionne les jobs actifs (`to-source`, `to-destination`, `blocked`) pour un conteneur. `executeAssignHaulJob` tient compte de ces promesses et des réservations de sortie des work orders avant d'accepter une autre livraison. `executeTransferItem` protège aussi les transferts ordinaires contre l'occupation d'une capacité promise. Pendant la livraison, le job entrant est exclu de son propre calcul afin de consommer sa réservation, mais les autres réservations restent protégées.

## Réservations source concurrentes par quantité — PR #31

Une même pile `ItemEntity` peut maintenant alimenter plusieurs `PhysicalHaulingJob` lorsque chaque job porte sa propre réservation et que la somme des réservations reste inférieure ou égale à la quantité disponible. Le Command Gateway revalide cette somme au commit ; la disponibilité calculée par le scheduler ne constitue donc pas l'unique barrière contre le surbooking.

- Un travailleur conserve l'exclusivité : aucun acteur ne peut recevoir deux transports physiques actifs simultanément.
- Deux travailleurs distincts peuvent partager une source `ItemEntity` si la quantité est fractionnable.
- Lors du premier pickup partiel, `executeTransferItem` crée un child ID déterministe ; le job du coursier suit ce child et le reliquat reste sur l'ID parent.
- La réservation du second job reste liée à l'ID parent et ne peut prélever que la quantité réellement restante.
- Un troisième job qui dépasserait le stock libre est refusé avant mutation.
- Le test `basseRiveSecondCourier.test.ts` vérifie recrutement, ownership des deux charrettes, split, dispatch parallèle, livraison, conservation de quantité, workforce `hauling → off_shift` pour les deux résidents et save/load v14 en route puis après dépôt.

## Contraintes / limites connues

- Une seule station dispose d'une politique runtime ; les autres bâtiments et les métiers du chanvre ne sont pas encore connectés.
- La politique active auto-approvisionne seulement la ferraille de Basse-Rive ; la capsule reste apportée par BUD.
- Le contexte spatial ne gère pas encore toutes les régions/districts, les droits de faction ou les transports lourds par charrette.
- Le scheduler sait maintenant distribuer deux demandes concurrentes sur une pile fractionnable à plusieurs travailleurs ; la tournée multi-livraisons, le retour au poste et le repos/horaires globaux des 40 habitants restent à faire.
- Les routes sont calculées à l'affectation ; replanification d'obstacles dynamiques et changement de destination pendant le trajet restent à faire.

## Vérification

- `npm run check:physical-hauling-scheduler` : priorité, deux travailleurs, capacité entrante réservée, rejet d'un buffer à un slot, invariants et anti-doublon.
- `npm run check:physical-workstation-supply` : 27 assertions, coffre réel → panier PNJ → buffer établi, pas de doublon inbound, BUD transfère la capsule, auto-start machine, recette terminée et output physique, save JSON round-trip.
- `npm run check:physical-courier` et `npm run check:physical-courier-store` : non-régression de la course world-pickup existante et de sa boucle store.
- `src/tests/basseRiveSecondCourier.test.ts` : deux coursiers recrutés normalement, deux réservations d'une même pile, refus d'une troisième réservation, split/dispatch/livraison des deux portions et deux round-trips save v14.
