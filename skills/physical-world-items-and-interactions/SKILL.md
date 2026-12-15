---
name: physical-world-items-and-interactions
description: "Obligatoire pour tout objet, item, inventaire, ressource, outil, récolte, coffre, machine, cargo, interaction et affichage d'objet physique dans Ganja Dynasty."
metadata:
  project: ganja-dynasty
  skill_version: "1.3"
---

# Physical World Items and Interactions

## Objectif

Chaque item récupérable, utilisable, transportable, vendable, consommable ou installable existe dans la simulation. Son mesh, son icône, son animation et sa carte d'inventaire sont plusieurs représentations du même état autoritaire. Aucun stock fantôme, item dupliqué ou objet visuel sans identité métier.

## Lire avant de coder

- `../../docs/architecture/physical-items-and-interactions.md`
- `../../docs/architecture/authoritative-gameplay-backend.md`
- `../../docs/architecture/world-automation-and-job-runtime.md`
- `../../src/systems/inventory/inventory.ts`
- `../../src/simulation/materialLedger.ts`
- `../../src/simulation/materialLots.ts`
- `../../src/systems/save/saveGame.ts`
- `../../docs/architecture/basse-rive-physical-repair-slice.md`
- `../../MEMORY.md`, `../../NEXT_TASK.md`

## Point d'entrée de code disponible

Les modules purs `../../src/simulation/physicalWorldCore.ts` et `../../src/simulation/physicalWorldCommands.ts` sont testés par `../../tools/verify-physical-world-core.mjs`, `../../tools/verify-physical-world-commands.mjs` et `../../tools/verify-basse-rive-physical-loop.mjs`. `physicalWorldFactory.ts` définit les instances et conteneurs de la première verticale ; `physicalWorldSpatial.ts` fournit ses validations de portée/ligne de vue. La verticale capsule/ferraille → sac → établi → kit → socket est raccordée au store, au HUD et aux projections `Greenhouse`/`GreenDistrict`. La propriété additive `SaveData.physicalWorld` est migrée dans le format v14. Ce n'est pas une migration globale : les matériaux non listés restent legacy, les autres ateliers/PNJ/marchés ne sont pas encore raccordés et la validation navigateur reste à faire.

## Distinguer quatre notions

1. `ItemDefinition` : catalogue immuable (type, masse, volume, tags, actions, modèle, règles d'empilement).
2. `ItemEntity` : identité runtime unique d'un objet/stack, quantité, condition, propriétaire, parent et état.
3. `ContainerEntity` : emplacement autoritaire (sac, poche PNJ, coffre, étagère, panier, chariot, slot de machine, étal, dépôt, quai).
4. `ItemVisual` : projection graphique de l'EntityId, jamais une autre source de vérité.

Les outils, pièces rares et objets de quête sont des instances uniques. Les matériaux homogènes sont des stacks/lots avec ID propre, quantité entière et provenance. Ne pas créer un Entity par grain/graines si une pile/lot suffit, mais conserver le lot et sa quantité exacte.

## Invariants d'identité

- Chaque item actif possède un ID stable.
- Chaque item a un unique propriétaire et un unique parent/emplacement, ou un transform monde lorsqu'il est au sol.
- Un item contenu dans un sac n'existe pas simultanément au sol.
- Le même item chargé dans une charrette garde son ID et son cargo ; il ne reste pas dans le dépôt source.
- Le HUD lit le conteneur, il ne crée pas d'inventaire parallèle.
- Split crée un ID distinct et conserve origine/provenance ; merge n'est permis qu'entre stacks compatibles.
- Les outils conservent durabilité, qualité, compatibilité, propriétaire et historique.
- Une définition catalogue ne signifie pas que son objet a été spawn dans le monde.

## Interaction

Tout objet interactif doit posséder : ID, transform/parent, profil visuel, collider ou méthode de ciblage, affordances/verb, préconditions, portée, visibilité, outil requis, durée, coût, commande résultat, feedback et état persisté.

Le raycast identifie une entité. La UI propose une action. Le Command Gateway valide et change l'état. Un `onClick` ou un listener clavier n'ajoute jamais directement une quantité ou une récompense.

## Flux normalisés

- ramasser : `world → backpack/container` ;
- ranger : `container A → container B` ;
- équiper : `container → equipment slot` ;
- porter : `container worker → socket/hand/basket` ;
- charger : `container source → cargo/cart transit` ;
- alimenter machine : `container worker/cargo → input buffer` ;
- produire : réserver, consommer selon le contrat, créer les lots de sortie/coproduits et pertes ;
- sortie : `output buffer → worker/cart/storage/market` ;
- vendre/acheter : transfert du même `ItemEntity` vers/de l'étal avec mise à jour atomique annonce + propriétaire + monnaie ; toute sortie market par achat ou transport réduit l'annonce dans le même commit ;
- installer : `container → building/module socket` ;
- consommer/détruire : transition terminale avec événement et motif.

Chaque étape est transactionnelle et idempotente. Capacité masse, volume, slots, accès, propriété et réglementation sont validés.

## Affichage et performance

Un item au sol est ciblable et rendu ; un item en main suit le socket ; une pile rangée est représentée dans son coffre/étagère ; un outil équipé suit le personnage ; une cargaison suit le chariot. Utiliser instancing/batching pour réduire les draw calls, mais conserver le mapping `renderInstance → entityId`. Ne pas donner un rigid-body coûteux à chaque item stocké : seuls les objets mobiles proches ont physique détaillée.

## Automatisation PNJ

Un worker ne prend pas un item dans l'interface d'un stockage. Il réserve l'ID/quantité, se rend à l'accès, prélève, porte une charge, suit la route et dépose dans le vrai buffer. Ses mains/outils/cargo visuels montrent les items qu'il possède. Une capacité pleine, un outil absent ou une porte bloquée stoppe le job avec une raison.

## Migration legacy

L'extension active `SaveData.physicalWorld` utilise `schemaVersion=1` sans changer `SAVE_VERSION=14`. La migration convertit `ferraille`, `capsule_graines` et `kit_reparation` en stacks physiques deterministes dans `bud-backpack`, avec provenance explicite `legacy-inventory:v14`; les autres items restent dans l'inventaire historique. Le snapshot physique est rejeté si ses invariants sont corrompus. Ne jamais activer deux autorités de stock pour le même matériau. Toute nouvelle famille d'items doit migrer aussi tous ses consommateurs avant de supprimer son adaptateur legacy.

## Tests exigés

- unicité d'ID et parent unique ;
- transfert, split, merge et consommation avec bilan ;
- capacity mass/volume/slots ;
- portée et ligne de vue d'interaction ;
- pas de clone visuel ou stock fantôme ;
- tool durability / repair / ownership ;
- save/reload au sol, dans sac, buffers, ordre en cours/terminé et installé ; la verticale Basse-Rive a un test headless JSON round-trip, les tests Vitest save/store ajoutés restent à exécuter ;
- LOD proche/lointain préserve l'identité ;
- transaction retry ne crée pas un doublon.

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Toute représentation ou action liée au monde se raccorde à un item/container/job ID réel ; les effets métier passent par commande validée, transaction et événement, jamais par animation seule.


## Automation runtime — Basse-Rive v1

- `advanceWorldHour` utilise `advancePhysicalWorldWithAutomation` : le travail temporisé progresse par tick logique et une station autorisée peut commettre automatiquement un ordre arrivé à échéance sans présence du joueur.
- Les acteurs `automation:<workstationId>` représentent des contrôleurs de machine persistés, pas des PNJ visuels ni des travailleurs qui se déplacent.
- La commande de commit conserve les réservations, les vérifications d'atelier, buffers, outil/usure, provenance, bilan matière et reçu. Si l'acteur automation manque, l'ordre reste running et le résultat rapporte `AUTOMATION_ACTOR_MISSING` ; aucun output magique n'est créé.
- À l'avenir, le scheduler des PNJ devra prendre le relais de ces contrôleurs lorsque le gameplay exige un travail manuel : le même WorkOrder doit rester la source de vérité, sans double scheduler ni double commit.


## Transport physique PNJ — pattern obligatoire

Le pattern implémenté est documenté dans [`physical-hauling-jobs.md`](../../docs/architecture/physical-hauling-jobs.md). Un transport a un `PhysicalHaulingJob` persisté : worker, chariot possédé (préféré; panier comme fallback), itemId/quantité réservée, reservationId, buffer destination, chemins A* et phase. Le dispatcher réserve avant départ ; le pickup et le dépôt utilisent `executeTransferItem` avec `haulingJobId`. Un split crée un child ID et le job suit cet ID, le reliquat demeurant à la source. La livraison est un événement historique vérifiable, pas un verrou permanent sur le conteneur destination : l'item livré peut être ensuite transformé ou consommé.

Ne pas appeler cette verticale un système global de logistique : seul Mireille → établi de Basse-Rive est branché. Les capacités concurrentes de destination, replanification d'obstacles dynamiques, retours et file multi-workers restent à développer.

Tests obligatoires spécifiques : `npm run check:physical-courier` et `npm run check:physical-courier-store` en plus des tests du core, commandes, recette et sauvegarde.


## Dispatch multi-workers et capacité de destination

Charger aussi [`autonomous-physical-logistics`](../autonomous-physical-logistics/SKILL.md) pour toute file de transport. Le scheduler trie les demandes de manière déterministe et ne choisit qu'un worker libre avec conteneur possédé. Les nouvelles affectations réservent simultanément la source et la masse/volume/slots de destination. `executeTransferItem` doit préserver les réservations d'autres jobs et de work orders ; une livraison ne consomme que la réservation de son propre job. Référence : [`physical-hauling-scheduler.md`](../../docs/architecture/physical-hauling-scheduler.md).


## Dépôts physiques et points d'approche — source de transport

- Un `PhysicalHaulingJob` peut commencer au sol ou dans un vrai stockage (`sourceContainerId`). Le pickup enlève la référence du conteneur source et entre le même ItemEntity dans le chariot du worker (ou le panier fallback) ; la livraison le transfère ensuite au vrai buffer destination.
- `ItemEntity.interactionPosition` et `ContainerEntity.interactionPosition` sont des points d'accès sûrs, distincts du centre du mesh. Portée, A*, LOS et interactions doivent viser ce point lorsqu'il est défini.
- Une source rangée doit référencer l'item dans `itemIds`, avoir une position de monde, autoriser le worker et passer les règles de propriété/permission. Un item ne peut pas rester référencé dans le coffre après prélèvement.
- Les piles fractionnées suivent le child ID dans le job ; le reliquat reste à la source. Le validateur d'invariants doit vérifier l'emplacement précis d'une course `to-source` et du cargo `to-destination`.


## Stations de transformation du chanvre

Les buffers d'entrée et de sortie des machines sont des conteneurs physiques. Les meshes d'items utilisent l'`entityId` métier correspondant. BUD peut déposer un ingrédient compatible depuis son sac dans l'input buffer via interaction station, et ramasser un output ItemEntity via interaction. Les commandes vérifient portée, capacité, identité, localisation, recette et provenance ; ne pas faire un simple decrement de compteur.


## Chantiers et pose de matériaux physiques — preview.33

- Un chantier modulaire est un `PhysicalConstructionSite` persistant ; chaque logement est un `PhysicalInstallSocket`. Le compteur `installedBlockCount` et le statut sont dérivés/contrôlés à partir des sockets occupés, jamais d’une jauge HUD indépendante.
- Le dépôt de chantier reste un `ContainerEntity`. La seule voie de pose est une commande typée (`place-construction-block`) qui vérifie l’ID de site, le socket planifié et libre, le matériau exact, son profil de stade `cured`, sa quantité/condition, le tag, la propriété/délégation, la source autorisée, la réservation, la portée, la ligne de vue et la capacité spatiale.
- Commit atomique : le même `ItemEntity.id` est retiré du dépôt et devient `location.kind='installed'` sur le site/socket ; compteur/statut, événement de domaine et reçu idempotent sont mis à jour ensemble. Une pose rejetée ne change ni conteneur, ni item, ni socket, ni progression. Ne pas créditer `MaterialLedger`.
- Le plan réserve son empreinte dans les obstacles piétons dès l’état planned. Le point d’accès du chantier est distinct du centre du mur ; A* doit contourner le module et viser ce point d’accès.
- Les meshes de blocs lisent les sockets occupés et exposent le même `entityId`; ils ne créent pas de matériau. La pose BUD preview.33 est manuelle et ne doit pas être appelée constructeur PNJ autonome.
- Vérifier migration d’un save v14 pré-module, save/load, replay identique/conflit d’ID, bloc humide, source non autorisée, accès bloqué, socket occupé, module complet et conservation des IDs. Commande de vérification : `npm run check:physical-hemp-construction`.
