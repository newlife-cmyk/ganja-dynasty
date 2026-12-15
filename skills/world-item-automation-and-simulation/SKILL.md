---
name: world-item-automation-and-simulation
description: "À utiliser pour relier automatiquement les objets réels du monde, les PNJ, bâtiments, machines, cultures, marchés, transports, quêtes et simulations régionales dans Ganja Dynasty."
metadata:
  project: ganja-dynasty
  skill_version: "1.2"
---

# World Item Automation and Simulation

## Quand activer ce skill

Toute feature qui traverse deux domaines ou plus : récolte vers atelier, PNJ vers stockage, chantier vers livraison, production vers marché, cargo vers contrat, objet vers quête, simulation régionale vers monde actif. Le charger obligatoirement lorsque l'utilisateur demande une automatisation « complète », un monde vivant ou une boucle de bout en bout.

## Documents normatifs

- `../../docs/architecture/content-catalog-and-recipe-contracts.md`

- `../../docs/architecture/world-item-automation-matrix.md`
- `../../docs/architecture/world-automation-and-job-runtime.md`
- `../../docs/architecture/authoritative-gameplay-backend.md`
- `../../docs/architecture/physical-items-and-interactions.md`
- `../../docs/adr/0006-authoritative-physical-world-backend.md`
- `../../MEMORY.md`, `../../NEXT_TASK.md`, `../../PROJECT_AUDIT.md`

## Règle de bout en bout

Ne pas coder une animation locale ou une action isolée. Décrire le cycle complet :

`trigger/demande → entités/IDs → préconditions → réservation → acteur/worker/machine → outil → prélèvement → déplacement réel → accès → opération → output/coproduct/loss → buffer → transport → réception → paiement/quête/consommation → événements → sauvegarde/reprise`.

Chaque étape doit être soit implémentée, soit explicitement hors portée. Aucune étape intermédiaire ne peut être simulée par un crédit de stock, une téléportation de marchandise ou un flag de quête.

## Responsabilité de ce skill

1. Cartographier déclencheurs, entités, commandes, événements, propriétaires des données et projections.
2. Décomposer toute automatisation en états persistables avec conditions d'entrée/sortie, timeout et reprise.
3. Vérifier les dépendances physiques : item/stack ID, conteneur, charge utile, masse/volume, capacité, outil et point d'accès.
4. Définir les règles de planification : éligibilité, priorité, skill, distance, horaire, besoin, capacité, coût d'abandon, hystérésis et tie-break déterministe.
5. Définir les flux matière/argent : réservations, transferts, transformation, coproduits/pertes, propriété, taxes et règlement.
6. Définir les états de blocage et le diagnostic visible au joueur : cause, propriétaire, action possible et prochaine tentative.
7. Écrire des tests headless de chaîne complète et de sauvegarde/reprise avant d'intégrer les animations.
8. Ajouter LOD de simulation uniquement après avoir établi que le résultat métier est identique aux différents niveaux.

## Modèle de job standard

Un job contient au minimum : `jobId`, `definitionId`, `sourceEntityId`, `targetEntityId`, `actorId/assignedWorkerIds`, `buildingId`, `inputReservationIds`, `requiredToolIds/tags`, `outputContainerId`, `navigationTargetId`, `priority`, `createdTick`, `deadlineTick?`, `state`, `blockedReason?`, `version`, `commandId`.

Cycle type : `proposed → eligible → reserved → assigned → travelling_to_source → collecting → carrying_to_destination → delivering → operating → output_ready → hauling_out → complete`. Les états `blocked`, `paused`, `off_shift`, `recovering`, `cancelled`, `failed`, `expired` ont des règles explicites de réservations et de reprise.

## Automatisation universelle obligatoire

- **Worker :** il choisit un job éligible, garde un engagement minimal, vérifie ses outils/charge, collecte dans le vrai stock, porte les mêmes IDs, rejoint l'accès, dépose et reçoit un reçu. Il ne voit jamais une ressource apparaître dans ses mains sans transfert.
- **Building :** la construction complète crée une fonction utilisable, des ports, accès, buffers, postes, sockets et capacités ; un mesh posé ne crée pas une usine.
- **Workshop :** réservation d'entrées, prélèvement, buffer réel, vérification machine/outil/énergie/personnel, opération, bilan de sortie, buffers et hauling-out.
- **Farm :** semence réellement déplacée vers parcelle, crop entity et stades, besoins sol/eau/saison, récolte vers panier/sol, lots, livraison.
- **Market :** vrai backroom et étal, restock en job, achat avec fonds, transfert du même lot, propriété, reçu et journal monétaire équilibré.
- **Trade :** contrat, réservation, packaging, cargo/route/ETA, inspection, réception, changement de propriété, règlement/claim.
- **Quest/social :** abonnements aux DomainEvents confirmés, conditions explicites et récompenses via commande idempotente ; jamais via animation seule.
- **Distant world :** ne pas calculer tous les meshes/brains par frame ; conserver IDs, jobs, lots, cargo, horaires, échéances et bilans.

## Planificateur PNJ

Commencer par des fonctions TypeScript pures et déterministes. Un score utility peut classer les jobs, une state machine exécute le job choisi et une décomposition hiérarchique simple produit les sous-tâches (aller → prendre → porter → déposer). Ajouter ensuite congestion/crowd. Éviter les oscillations de tâches avec hysteresis et un coût de préemption. A* et graphe routier actuels restent l'oracle jusqu'à validation d'un navmesh/crowd.

## Tests bloquants

- Le même item ID suit la source, le worker, le cargo, le buffer et la destination.
- Deux jobs ne réservent jamais la même quantité ou le même outil.
- Capacité poids/volume/slots et accès sont vérifiés.
- Un échec au milieu d'un job n'efface pas cargo et reservations ; reprise documentée.
- Une route inaccessible, un worker absent ou une machine en panne produit `blocked` avec diagnostic, pas de téléportation.
- Save/reload et changement de simulation LOD conservent le même résultat et les mêmes IDs.
- Le joueur voit l'action physique et peut inspecter le pourquoi du fonctionnement ou du blocage.

## Performance et représentation

Simulation LOD et rendu LOD sont séparés. Les stocks rangés sont ancrés à leurs conteneurs. Les tas/ballots peuvent être instanciés et les acteurs lointains agrégés visuellement ; les entités, réservations, quantités et échéances continuent d'exister en simulation. Pas de rigid-body par grain ni de décision métier dans `requestAnimationFrame`.

## Méthode de livraison

1. Choisir une seule verticale métier existante.
2. Tester d'abord son modèle de données et son bilan sans renderer.
3. Migrer une seule autorité à la fois (ancien agrégat → ledger/ItemEntity) et ses consommateurs dans le même chantier.
4. Brancher commandes UI/PNJ et projections visuelles.
5. Tester succès, erreur, concurrence, retry, save/reload et LOD.
6. Mettre à jour mémoire, tâche suivante, audit, rapport et commit Git.


## Automation actuelle vérifiée — première tranche

`advancePhysicalWorldWithAutomation` exécute les work orders de stations disposant d'un acteur `automation:<workstationId>`, en ordre stable par échéance puis ID. Il avance un tick logique, n'achève que les jobs `running` arrivés à échéance et conserve un job en attente avec diagnostic si la station/autorité est absente. Basse-Rive utilise ce mécanisme pour achever le kit du relais hors présence de BUD. Ce contrôleur de station n'est pas encore l'autonomie des PNJ : la collecte, le portage, l'affectation et la livraison par un villageois restent à migrer.


## Référence implémentée : transporteur physique

Pour la première verticalité PNJ, charger [`physical-hauling-jobs.md`](../../docs/architecture/physical-hauling-jobs.md). La commande `assign-haul-job` réserve l'item/stack et sa quantité avant départ, le worker suit un corridor piéton A* validé, prélève dans son chariot possédé (panier en fallback), puis dépose dans le conteneur cible. La progression est au tick logique ; la représentation 3D lit l'acteur, le transform du chariot et les ItemEntity réellement contenus. Les ordres bloqués gardent le cargo et exposent une raison ; la reprise passe par un tick ultérieur. Les objets traversent ensuite le même work order machine, sans nouvelle source de stock.

Le test `npm run check:physical-courier-store` traverse le vrai store : dispatcher → PNJ → item → buffer → capsule apportée par BUD → production → kit → socket relais. Cela couvre une verticalité seulement. Ne jamais généraliser les preuves d'une course à l'ensemble des métiers ou du monde.


## Runtime workstation supply — première tranche branchée

- Une workstation peut déclarer `autoSupply` : `recipeId`, `targetBatches`, `priority`, `dispatcherActorId`, whitelist facultative d'inputs, types de stockages sources, `activationQuestId` et `autoStart`.
- `buildPhysicalWorkstationSupplyPlan` déduit le déficit depuis le buffer réel et les jobs de transport entrants. Un job `to-source`, `to-destination` ou `blocked` compte comme engagement entrant ; il ne crée jamais un item ou une quantité fictive.
- Les candidats de source sont des ItemEntity au sol ou rangés dans des containers positionnés et autorisés. Les transferts depuis un coffre utilisent `sourceContainerId`, `interactionPosition`, la vérification d'accès/ligne de vue et la même commande transactionnelle que le pickup au sol.
- `advancePhysicalWorldWithAutomation` fait progresser les courses, génère/dispatch les demandes de ravitaillement, puis peut lancer un work order avec l'acteur machine lorsque la recette et les outils sont disponibles. Le tick de simulation, jamais `useFrame`, contrôle ce cycle.
- Migration additive : les anciens états physiques reçoivent la politique de l'établi de réparation et son point d'approche ; `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` ne changent pas.
- Preuve headless `check:physical-workstation-supply` : 27 assertions sur gating quête, source coffre, identité, réservation anti-duplicate, livraison, transfert capsule, auto-start, commit output et round-trip JSON.
- Portée réellement active : seule la réparation de Basse-Rive auto-approvisionne la ferraille. La capsule demeure apportée par BUD ; les autres ateliers, le chanvre, marchés, charrettes et 40 PNJ ne sont pas encore raccordés.


## Filière chanvre — preuve runtime graines

La récolte duale produit un stack de tiges et un stack de graines brutes. `physicalHempIndustry.ts` configure la chaîne graines brutes → nettoyage/séchage → graine nettoyée + menue paille → décorticage → cœurs + coques → huile + tourteau ou beurre → farines. Les sorties intermédiaires dans `workbench-output` sont des sources des prochaines machines. Le planner protège une unité de graine nettoyée pour replantation via `sourceReserveByDefinitionId`; cette unité reste un ItemEntity.

La sélection des postes se fait par priorité avant l'allocation de source, et une même pile source ne peut être demandée deux fois lors d'une passe. Un transport sans worker libre est différé (pas d'erreur, pas de téléport, pas de stock). Les travailleurs autonomes sont résidents; BUD reste le joueur. Vérification : `npm run check:physical-hemp-seed-chain`.


## Alternatives de recettes sur une station

Preview.21 introduit `PhysicalWorkstation.autoSupply.recipeIds` : liste ordonnée de recettes alternatives qui partagent un seul buffer d'entrée/sortie. `recipeId` doit rester inclus et sert de primaire. Le planner planifie les intrants manquants de chaque recette sans réserver deux fois la même pile ; la machine n'exécute qu'une recette complète à la fois. Le test de référence est `npm run check:physical-organic-compost`. Ne pas créer une station par recette lorsqu'un seul atelier physique peut traiter plusieurs flux organiques.
