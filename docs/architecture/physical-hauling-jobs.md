# Physical hauling jobs — Ganja Dynasty

**Status:** première intégration runtime jouable, limitée à la course de Mireille à Basse-Rive; passage du panier au chariot physique en cours dans `work/playcanvas-cart-cargo`.
**Base:** preview.15, `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.

## 1. Contrat

Un transport PNJ est une tâche métier persistée, pas une animation. Il référence un acteur travailleur, un conteneur porté, un item/stack, une quantité réservée, une destination réelle, deux corridors piétons audités, un tick de création, une phase et une version.

Le cycle v1 est :

`dispatch → réserver l'item au sol → chemin A* vers la source → prélèvement au même ID (ou stack enfant si fractionné) → chargement dans le chariot possédé de Mireille (panier fallback) → chemin vers le buffer → dépôt au même ID → livraison terminée`.

Toute mutation d'emplacement passe par `executeTransferItem`; aucun renderer, HUD, mouvement visuel ou tableau workforce ne déplace d'item.

## 2. Code courant

- `src/simulation/physicalWorldCore.ts` : `PhysicalHaulingJob`, phases, validations d'invariants et transfert atomique associé à un job.
- `src/simulation/physicalWorldCommands.ts` : `assign-haul-job`; validation de dispatcher, worker, item, réservation, sac, destination, capacité, routes et droits.
- `src/simulation/physicalWorldHauling.ts` : planification A* et progression déterministe de la course.
- `src/simulation/physicalWorldSpatial.ts` : règle géométrique de la verticale Basse-Rive, en utilisant `isPedestrianSegmentClear` et les obstacles du village.
- `src/simulation/physicalWorldAutomation.ts` : progression de hauling + work orders par tick logique.
- `src/simulation/physicalWorldFactory.ts` : acteur `resident:mireille-mendiante`, chariot `mireille-push-cart` (80 kg / 160 L / 16 slots), panier fallback, dispatcher et IDs stables. La création/migration est additive et idempotente; un job déjà affecté au panier reste affecté au même conteneur.
- `src/core/store.ts` : dispatch au démarrage de `district_relay`, projection des états de tâche sur le tableau résident et recette qui accepte la ferraille livrée dans le buffer.
- `src/world/GreenDistrict.tsx` / `src/entities/npcs/VillagerAvatar.tsx` : interpolation visuelle de l'acteur autoritaire et représentation du paquet réellement porté.
- `src/systems/save/saveGame.ts` : migration additive de l'infrastructure pour les snapshots physiques plus anciens.

## 3. Transitions et invariants

| Phase | Autorité et invariant |
|---|---|
| `to-source` | Item encore au sol ; réservation `jobId` détenue par le travailleur ; aucune autre commande ne peut consommer cette quantité. |
| `to-destination` | Item/stack enfant dans le chariot (ou panier fallback) du même travailleur ; réservation source libérée ; job suit le nouvel ID si le stack a été fractionné. |
| `blocked` | Charge conservée dans son emplacement, `resumePhase` et raison persistées ; la tâche peut réessayer. |
| `completed` | Événement de livraison vérifiable (`haulingJobId`, itemId, from panier, to destination) ; plus de réservation. L'item peut ensuite être consommé, vendu ou transformé sans invalider l'historique de livraison. |
| `cancelled` | Réservation libérée avant toute reprise ; l'item reste à son dernier emplacement réel. |

Un job de transport ne consomme pas son item. Il déplace son emplacement. La consommation ultérieure appartient au work order ou à une autre transaction.

## 4. Navigation, temps et rendu

Le plan utilise `findPedestrianPath` avant l'affectation, puis chaque segment est revalidé par `isPedestrianSegmentClear`. Les points sont sauvegardés pour assurer une reprise déterministe ; le pathfinding ne tourne pas dans `useFrame`. Le déplacement et les transferts progressent par `advanceWorldHour` / ticks de simulation. Le rendu interpole l'acteur physique et le chariot; le snapshot expose le heading, le job actif et les ItemEntity exacts contenus. Le rendu crée seulement des meshes de cargo dérivés de ces IDs.

Le mouvement actuel est volontairement discret (un segment/étape de polyline par tick) et la scène ne possède qu'une route de test authored. Ne pas présenter ce prototype comme un crowd system universel ni remplacer le graphe routier/nav local existant.

## 5. Blocages et reprise

La destination est vérifiée à l'affectation et à la livraison. Si une autre mutation legacy ou un système non raccordé remplit le buffer entre-temps, le job passe `blocked`, garde son cargo et réessaie lors d'un tick suivant. La capacité entrante est réservée atomiquement à l'affectation (`reservedDestinationMassKg`, `reservedDestinationVolumeLitres`, `reservedDestinationSlots`). `getReservedHaulCapacity` additionne les jobs actifs et le dispatcher refuse une nouvelle affectation qui dépasserait les limites. Les commandes de transfert tiennent compte de ces réservations. Une écriture legacy qui contournerait les commandes peut encore saturer tardivement le buffer : le job passe alors `blocked`, conserve le cargo dans le chariot et reprend après libération de capacité.

La route sauvegardée ne se recalcule pas encore en cas de chantier ou obstacle dynamique. Il faut alors bloquer avec cause, demander une nouvelle route A* et ne jamais téléporter le worker ou sa charge.

## 6. Verticale jouable actuelle

1. Nora active `district_relay`.
2. Le dispatcher affecte Mireille à la ferraille existante de Basse-Rive.
3. Mireille va au pallet et emporte le même item dans son chariot.
4. Elle livre les pièces dans l'entrée réelle de l'établi.
5. BUD récupère une capsule réelle dans Serre 7 et l'apporte à l'établi.
6. La recette réserve les deux intrants, l'outil et le buffer sortie ; l'établi produit le kit aux ticks dus.
7. BUD récupère ce kit et installe son ID exact dans le socket du relais.
8. L'état de quête change seulement après l'installation physique.

Si le joueur a déjà récupéré la ferraille, la quête n'affecte pas un transporteur inutile : la recette réutilise les piles physiques déjà dans le sac ou l'entrée d'atelier. Les anciennes fonctions `addItem/removeItem` restent interdites pour `ferraille`, `capsule_graines` et `kit_reparation`.

## 7. Tests

- `npm run check:physical-courier` : 62 assertions headless ; affectation, route, réservation, pickup, sauvegarde JSON en transit, panier, blocage buffer, reprise, livraison, fractionnement de pile, sous-ID suivi et invariants.
- `npm run check:physical-courier-store` : 23 assertions ; compilation stricte avec stub Zustand puis séquence réelle du store: capsule Serre 7, acceptation de quête, ticks, livraison PNJ, dépôt capsule, production, pickup kit, installation relais et save JSON.
- `npm run check:simulation-types` : TypeScript strict des modules de simulation.
- `check:residents`, `check:autonomous-workforce`, `check:pedestrian-navigation`, `check:roads` et `check:road-geometry` couvrent la navigation et les systèmes résidents existants.

Les tests Vitest, le build Vite/Netlify et le test navigateur n'ont pas été exécutés dans l'environnement de cette tranche : dépendances React/Zustand/Three/Vite/Vitest absentes. Le stub Zustand ne remplace pas un vrai runtime React.

## 8. Limites et prochaine migration

- Un seul travailleur dédié, un seul item de quête, un chariot (panier fallback) et une destination authored.
- La course s'arrête à la livraison ; cycle de retour, planning multi-courses, priorités de village et reprise de poste à bâtir.
- Les autres jobs des 40 résidents restent sur le système workforce existant ; ils ne transportent pas encore tous des `ItemEntity` par ce noyau.
- Les autres objets, inventaires, machines, cultures, marchés, ménages et exportations ne sont pas tous migrés.
- Il faut ensuite intégrer la file de hauling avec les demandes de work orders, les dépôts et les lots du chanvre sans créer de seconde autorité de stock.


## Extension preview.15 — prélèvement depuis stockage réel

`PhysicalHaulingJob.sourceContainerId` peut identifier un dépôt source. Le item doit être réellement présent dans `ContainerEntity.itemIds`, le dépôt doit avoir un `position` et éventuellement un `interactionPosition`, et le worker doit posséder un accès autorisé. La commande `assign-haul-job` réserve le même ItemEntity ; lors du pickup, `executeTransferItem` le retire de la source et l'ajoute au conteneur de portage. Un transport depuis un dépôt ne crée aucun clone ; seul un split partiel crée un child déterministe.

Le validateur vérifie la source déclarée pendant la phase `to-source` et le conteneur porté pendant `to-destination`. Les points `interactionPosition` permettent d'éviter les centres de meshes/colliders qui bloquent les interactions ou le pathfinding. La livraison reste une transition vers `completed` et conserve son événement `ItemTransferred`.
