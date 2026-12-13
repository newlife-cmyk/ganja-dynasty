# Architecture cible — backend gameplay autoritaire

**Statut :** architecture cible issue de l'audit `a75fc09`; pas encore implémentée comme un nouveau backend runtime.
**Runtime actuel :** solo navigateur, React 19 / TypeScript / Zustand, Three/R3F/Rapier.
**Sauvegarde actuelle :** `SAVE_VERSION=14`, localStorage.
**Principe :** noyau métier local autoritaire, adaptable plus tard à un serveur, sans rendre le jeu dépendant d'un service réseau.

## 1. Pourquoi changer l'architecture

`src/core/store.ts` porte aujourd'hui à la fois l'état global, des mutations d'inventaire, des objectifs de quête, des transactions et des actions scénarisées. Le rendu appelle certaines de ces fonctions directement. Les modules de simulation sont plus purs, mais l'architecture n'a pas encore un point d'entrée commun pour tous les actes du joueur et des PNJ.

Le changement recherché n'est pas de remplacer toutes les simulations validées. Il consiste à **introduire des frontières nettes et à migrer les actions une par une**.

## 1.1 Première brique exécutable (preview.15)

Deux modules TypeScript purs sont désormais disponibles, sans dépendance React, Zustand, Three/R3F ou PlayCanvas :

- `src/simulation/physicalWorldCore.ts` : transfert complet/partiel d'items vers un conteneur, capacités, filtres, propriétaire, accès, portée/visibilité injectée, versions, reçus idempotents, événements et invariants.
- `src/simulation/physicalWorldCommands.ts` : commandes `drop-item`, `consume-item`, `install-item`, `reserve-item`, `release-item-reservation`, `start-work-order`, `cancel-work-order` et `complete-recipe`. Elles vérifient placement et ligne de vue, les sockets, l'accès aux postes et buffers, la quantité disponible, les réservations concurrentes, les outils/durabilité, la capacité réservée des sorties, le bilan matière et l'éligibilité temporelle du work order avant commit.

Un transfert complet conserve l'ID ; un split crée une identité enfant déterministe avec parent/provenance. Une installation déplace le même ID dans le socket. Une consommation passe l'item (ou portion issue d'un split) dans un état terminal motivé. Les réservations restent dans leur conteneur et verrouillent une quantité ; une recette peut consommer celles de son propre `jobId`, sans toucher aux réservations d'autres jobs. Le commit de recette met à jour intrants, outil, sortie, buffers, réservations, event et reçu en une seule mutation de snapshot.

Le noyau possède un ordonnanceur de production dans le snapshot `PhysicalWorldState` : démarrage atomique, réservation des intrants/outils et de la capacité de sortie, échéance en ticks déterministes (`durationTicks × batchCount`), annulation autorisée et complétion. `physicalWorldAutomation.ts` avance le tick logique et laisse les stations déclarées commettre automatiquement leurs ordres arrivés à échéance via la même commande `complete-recipe`; un acteur `automation:<workstationId>` doit être présent et explicitement autorisé. Le transfert générique ne peut pas déplacer un item réservé, et aucun dépôt opportuniste ne peut consommer la capacité de sortie promise.

Les callbacks spatiaux (`canPlaceItem`, line-of-sight, range) doivent provenir du monde/physique autoritaire, jamais d'un booléen transmis par le client.

Vérifications headless : `npm run check:physical-world-core` (**50 assertions**), `npm run check:physical-world-commands` (**142 assertions**), `npm run check:basse-rive-physical-loop` (**62 assertions**, dont save/reload d'un ordre actif et complétion hors présence de BUD), plus `npm run check:simulation-types` en strict.

Le noyau est maintenant **partiellement intégré** : la verticale Basse-Rive/Serre 7 utilise Zustand, le sac `bud-backpack`, des projections dans Greenhouse/GreenDistrict/HUD et le snapshot additif `SaveData.physicalWorld` en save v14. L'établi de réparation termine automatiquement sa recette à l'échéance même lorsque BUD est absent, grâce à son acteur de contrôleur machine. Ce n'est pas encore un CommandGateway universel : les autres items, ateliers, PNJ, ledger et marchés n'utilisent pas tous ce noyau. Les tests Vitest et le round-trip navigateur restent à exécuter avec les dépendances complètes.

## 2. Modèle d'exécution cible

### 2.1 Noyau modulaire, pas microservices

Le jeu solo navigateur utilise un seul processus JS (et éventuellement des Web Workers pour les calculs isolables) avec des domaines séparés :

| Domaine | Autorité |
|---|---|
| `identity-content` | définitions catalogue, versions et règles d'empilement |
| `world-entities` | identité runtime, transform logique, composants, parentage |
| `items-containers` | possession, emplacement, quantité, condition, capacité |
| `interactions` | disponibilité, portée, outil, durée et effet d'une action |
| `jobs-workforce` | offres de travail, affectation, réservation, tâches et états |
| `production` | recettes, outils, machines, temps, intrants, produits et pertes |
| `economy-trade` | propriété, comptes, prix, contrats, cargos et paiements |
| `quests-social` | réactions aux événements métier, choix et conséquences |
| `world-simulation` | tick, calendrier, besoins, météo et économie distante |
| `spatial-runtime` | navigation, physique, zones, accès et streaming |
| `persistence` | snapshots, journal, migrations et récupération |

Aucune couche métier n'importe Three, R3F, PlayCanvas ou JSX.

### 2.2 Flux de commande

```text
Contrôle clavier / clic / raycast / demande PNJ
  → Commande typée (actorId, targetId, payload, commandId, expectedVersion)
  → validation (droits, distance, ligne de vue, outil, capacité, horaires)
  → plan de transaction (préconditions et mutations préparées)
  → commit atomique + reçus idempotents + DomainEvents
  → mise à jour des projections UI, rendu, audio, quêtes et diagnostics
```

Une commande rejetée renvoie un code et une cause exploitable (`OUT_OF_RANGE`, `NO_ACCESS`, `ITEM_NOT_OWNED`, `CAPACITY_EXCEEDED`, `MISSING_TOOL`, `ROUTE_BLOCKED`, `RESERVATION_CONFLICT`). Elle ne modifie aucun état métier.

Exemples de commandes : `InteractWithEntity`, `TakeWorldItem`, `MoveItemStack`, `EquipItem`, `UseItemOnTarget`, `ReserveInputs`, `AssignWorkOrder`, `StartProduction`, `LoadShipment`, `ReceiveShipment`, `AcceptTradeContract`, `CompleteQuestChoice`.

### 2.3 Domain events

Les systèmes publient des faits déjà validés, pas des intentions : `ItemPickedUp`, `ItemTransferred`, `ItemEquipped`, `ItemConsumed`, `ItemTransformed`, `JobReserved`, `WorkerDeparted`, `CargoLoaded`, `ShipmentDeparted`, `ShipmentReceived`, `ContractSettled`, `BuildingRepaired`, `CropHarvested`, `QuestConditionSatisfied`.

Chaque événement porte au minimum `eventId`, `commandId`, `worldTick`, `sequence`, `schemaVersion`, `actorId?`, `entityIds`, `payload` et sa cause. L'historique est append-only. Les vues de quêtes, notifications et tableaux se reconstruisent à partir des états et événements pertinents.

## 3. Temps et ordonnanceur

Le rendu est libre et interpolé ; la simulation ne l'est pas.

| Cadence conceptuelle | Travail |
|---|---|
| Physique fixe 1/60 s dans la zone active | collisions, charrette proche, personnage, objets lâchés en mouvement |
| Simulation locale 5–10 Hz au départ | déplacement PNJ proches, interactions, évitement local, animation pilotée par état |
| Planification 1–2 Hz ou sur événement | choix de job, réévaluation d'un blocage, affectation et réservations |
| Horloge de jeu | horaires, besoins, production, commerce et consommation selon la règle de temps existante |
| Région lointaine | calcul par événements/agrégats déterministes ; aucune animation ni physique détaillée |

Les fréquences sont des objectifs à profiler, pas des constantes promises. L'actuel `WORLD_HOUR_SECONDS=5` est une règle de rythme existante à conserver jusqu'à un équilibrage explicite.

L'ordonnanceur doit avoir une graine, un numéro de tick et un ordre stable des commandes. Un replay reçoit les mêmes commandes et la même graine et doit produire le même état économique.

## 4. Fidélité de simulation par distance

| Tier | Entités | Calcul |
|---|---|---|
| Near | BUD, PNJ nommés, objets actifs, atelier visible | interactions complètes, mouvement/physique, animation et collision nécessaires |
| District | travailleurs et commandes de la zone | tâche, inventaire transporté, trajet, capacité, échéances ; mouvement simplifié |
| Region | village distant, marchés, voyageurs | progression de commandes/ETAs, besoins agrégés, budgets et événements |
| World | régions non actives | bilan quotidien/événementiel avec offres, demandes, météo et calendrier |

Un changement de tier ne peut pas faire apparaître/disparaître un item, consommer un outil, clore une commande ou livrer une cargaison sans transition métier. Une tâche conserve ses IDs, réservation, capacité, destination, étape et ETA.

## 5. LOD / ECS : décision technique

Reprendre les idées data-oriented : données séparées de la logique, composants simples, systèmes qui traitent des lots d'entités compatibles, fréquence adaptative et représentation visuelle découplée.

**Ne pas installer bitECS immédiatement.** Les 40 résidents actuels ne prouvent pas à eux seuls un besoin d'ECS externe. D'abord profiler les systèmes purs et réduire les allocations. Ensuite benchmarker 40/100/250/500 agents avec la même charge. bitECS peut devenir un candidat si les tableaux/queries actuels ne suffisent plus.

Le renderer reçoit des vues `EntityRenderSnapshot` et ne détient pas l'autorité sur `EntityId`, tâche, inventaire, stock ou état machine.

## 6. Frontières avec l'UI et les moteurs

- React affiche et envoie les commandes.
- Zustand devient progressivement une projection UI/sélection/état transitoire, pas l'autorité de toutes les règles.
- Three/R3F reste le renderer principal actuel.
- PlayCanvas reste candidat isolé.
- Rapier reste la physique active actuelle.
- A* piéton / graphe routier restent fallback et autorités tant que recast-navigation-js n'a pas passé la validation du monde.
- Le même noyau métier doit pouvoir être testé avec un `NullRenderer` sans WebGL.

## 7. Persistance locale et cloud futur

### Aujourd'hui

Sauvegarde v14 dans localStorage avec mécanisme récupérable et migrations. C'est l'autorité de la session solo actuelle.

### Cible

Passer par une abstraction `PersistencePort`. Un adaptateur IndexedDB pourra stocker snapshots, journal des commandes/événements, entités, lots, régions, données de sauvegarde et métadonnées. Une transaction IndexedDB doit regrouper la sauvegarde des agrégats modifiés et la progression du checkpoint. Export JSON/ZIP et backup précédent resteront accessibles.

Ne pas migrer les saves v14 en masse avant : audit de taille, schéma v15+ documenté, migration testée, fixtures de saves, export/rollback et validation dans Firefox/Chromium.

### En ligne plus tard

Exposer la même API via `CommandGateway`. Un serveur autoritaire Colyseus ou Nakama pourra valider les commandes et répliquer des deltas par région/zone d'intérêt. Le client ne transmettra pas `currency=999999` ou `inventory += item`; il transmettra `BuyItem` / `TakeItem` comme intention et le serveur vérifiera.

Pas de serveur, base cloud, Redis, Nakama ou Colyseus dans la tranche solo sans besoin produit explicite.

## 8. Invariants globaux

1. Une seule autorité par donnée et par matériau.
2. Une entité a un seul parent/owner/location à un instant donné, sauf relation explicitement non exclusive.
3. Quantités matière et monnaie se conservent dans chaque transaction, pertes incluses et identifiées.
4. Une réservation n'est pas une consommation.
5. Une mutation multi-agrégats est atomique ou annulée.
6. Les commandes sont idempotentes ou explicitement non rejouables.
7. Les événements décrivent les mutations ; ils ne doublent pas l'état autoritaire.
8. Les projections UI et rendu sont dérivées et reconstructibles.
9. LOD ne modifie pas les résultats métier.
10. Les migrations n'inventent pas provenance, item, paiement ou livraison.

## 9. Plan d'adoption

1. Créer le catalogue des entités/objets et le contrat d'identité.
2. Migrer une interaction complète vers le Command Gateway sans changer son effet.
3. Introduire les conteneurs et la possession d'un item réel ; garder un adaptateur des inventaires v14.
4. Migrer le poste de réparation et son kit : pickup → backpack → station → composant installé.
5. Migrer un atelier : réservation → collecte physique → transport → buffer entrée → transformation → buffer sortie → rangement.
6. Généraliser la même tâche aux travailleurs et aux bâtiments.
7. Migrer les autres filières, ménages, marchés et contrats sans double stock.
8. Ajouter la persistance IndexedDB après tests de migration et de taille.
9. Benchmark ECS/Worker/Recast et décider via preuve.
10. Ajouter réseau uniquement si un mode partagé est officiellement dans le scope.

## 10. Tests bloquants

- Replay identique de 1 jour, 30 jours et 365 jours à seed/commandes identiques.
- Save/reload à chaque état d'une tâche, d'un item et d'une expédition.
- Transaction multi-item atomique, retry idempotent, double clic et refresh.
- Concurrence entre deux travailleurs et deux demandes du même stock.
- Bilan de matière/masse/volume, capacité et propriété.
- Passage Near → District → Region → Near sans différence de résultat.
- Renderer arrêté ou remplacé sans mutation des règles métier.
- Save v1 à v14 migrée sans perte et avec provenance inconnue explicite quand nécessaire.


## Référence opérationnelle

Pour les déclencheurs, états, entrées/sorties, objets, événements, blocages et critères d’acceptation par système, appliquer [`world-item-automation-matrix.md`](./world-item-automation-matrix.md). Pour une chaîne couvrant plusieurs domaines, charger le skill `world-item-automation-and-simulation`.


## Journal métier et snapshots — éviter la complexité inutile

Les reçus de transaction et événements métier importants sont historisés pour l’idempotence, l’audit et les projections. Cela n’impose pas de stocker chaque frame, chaque transform interpolée ou chaque pas physique dans un journal d’event sourcing intégral. Le modèle initial conserve des snapshots versionnés de l’état autoritaire, avec journal des commandes/transactions nécessaires à la reprise et au diagnostic. Les événements peuvent reconstruire les projections et supporter les replays headless ; les mouvements visuels/physiques continus sont échantillonnés selon le besoin de sauvegarde.

Pour les contrats des définitions d’items, recettes, bâtiments, jobs, interactions et quêtes, appliquer [`content-catalog-and-recipe-contracts.md`](./content-catalog-and-recipe-contracts.md).


## Placement physique de modules de construction (preview.33)

Les modules de chantier vivent dans `PhysicalWorldState.constructionSites`; les logements sont des `installSockets`. La progression est indexée sur des `ItemEntity` installés et est validée par `validatePhysicalWorldInvariants`. Une pose est une commande métier atomique, pas un effet du bouton ou du renderer : `executePlaceConstructionBlock` vérifie la source, le profil curé, l’accès et le socket, puis déplace le même ID du stock staging vers `location.kind='installed'`, écrit `ConstructionBlockPlaced` et le reçu de commande. Le renderer n’affiche que les sockets occupés. Les données sont sauvegardées via le snapshot physique v14 sans bump de `SAVE_VERSION`.
