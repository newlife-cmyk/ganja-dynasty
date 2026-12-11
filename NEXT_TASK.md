# NEXT TASK — migrer une première filière chanvre au réseau d’items physiques

## Base réellement reprise

- Archive de départ : `ganja-dynasty-v0.12.3-preview.15-physical-npc-courier-with-git.zip`.
- Commit de base : `3f317646` ; branche : `feature/playcanvas-engine-migration-preview14`.
- Après la tranche courante, le code doit être sur la même branche, avec `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` et version applicative `0.12.3-preview.15` conservés.

## État runtime vérifié à cette tranche

Le noyau logistique possède désormais ces capacités :

- Le dispatcher trie les demandes par priorité/tick/ID et sélectionne un travailleur libre avec conteneur de portage possédé.
- Un transport peut commencer à un item au sol ou à un item physiquement rangé dans un `ContainerEntity`; `PhysicalHaulingJob.sourceContainerId` conserve la source exacte.
- `ItemEntity.interactionPosition` et `ContainerEntity.interactionPosition` définissent un accès sûr différent du centre du mesh, utilisé par les contrôles de portée/LOS/A*.
- L'affectation réserve la source et la capacité destination (masse, volume, slots). Le pickup, le portage et le dépôt utilisent `executeTransferItem`; un split crée un enfant déterministe et le job suit le bon ID.
- `PhysicalWorkstation.autoSupply` déclare la recette à alimenter, le nombre de batches cible, la priorité, les sources acceptées, les inputs automatisables, le dispatcher et le gating de quête.
- `buildPhysicalWorkstationSupplyPlan` compare le buffer réel et le cargo entrant (`to-source`, `to-destination`, `blocked`) à la demande de recette. Il n'émet une demande que pour le déficit et ne crée jamais de stock.
- Le tick `advancePhysicalWorldWithAutomation` fait progresser les transports, dispatch les besoins configurés puis peut démarrer automatiquement un `PhysicalWorkOrder` si les matières/outils sont physiquement disponibles.
- L'établi de Basse-Rive est le seul bâtiment configuré en runtime : il auto-approvisionne la ferraille depuis le sol ou un stockage et auto-démarre la recette. La capsule reste apportée par BUD.
- Le store transmet les quêtes actives, donc l'approvisionnement de réparation est inactif avant `district_relay`.
- Migration additive `ensureBasseRiveCourierInfrastructure`; `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.

## Validations ciblées exécutées

- `check:physical-workstation-supply` — 23 assertions : gating de quête, prélèvement dans un coffre réel, conservation du même item, réservation anti-doublon, trajet/livraison, transfert capsule par BUD, auto-start machine, commit du kit dans le buffer de sortie et JSON round-trip.
- `check:physical-hauling-scheduler` — 11 assertions : priorité, deux workers, capacité entrante réservée, refus sur un slot et absence de doublon.
- `check:physical-courier` — 62 assertions : non-régression world-pickup, blocage, reprise, split, save JSON et livraison.
- `check:physical-courier-store` — 23 assertions sur la boucle store complète.
- `check:physical-world-core` — 50 assertions.
- `check:physical-world-commands` — 142 assertions.
- `check:simulation-types` — TypeScript strict simulation.
- Skills et liens docs à revalider après édition documentaire ; les anciennes validations métier/rendu doivent être rejouées après migration.

## Priorité 0 — environnement de build et runtime navigateur

1. Restaurer les dépendances Node depuis un lockfile de projet validé, sans générer un lockfile partiel ou improvisé.
2. Faire passer `npm test`, `npm run build` et `npm run build:netlify`.
3. Jouer dans le navigateur la course de Mireille, la source coffre, les interactions de BUD et l'auto-start machine ; inspecter les transitions et les erreurs de console.
4. Vérifier sauvegarde/rechargement pour `to-source` depuis coffre, `to-destination`, `blocked`, `completed`, work order running et kit sortie.

## Priorité 1 — première filière chanvre entièrement physique

Construire une boucle d'abord étroite mais de bout en bout :

`plant entity → semence réelle en parcelle → croissance/saison → récolte réelle → panier/caisse → séchage → lot de tige → teilleuse → fibre + chènevotte + poussière → buffers physiques → transport vers atelier/marché`.

- Ne pas confondre les lots physiques du ledger existant et des quantités agrégées legacy.
- Préserver `circularCycle` : migrer compostage et tous les consommateurs avant de migrer la chènevotte hors de l'agrégat.
- La fibre et la poussière déjà physicalisées dans une verticale ne doivent pas être recréées ; identifier la source de vérité et les consumers à migrer.
- Utiliser le même dispatcher/auto-supply pour les besoins d'intrants ; les machines doivent produire des outputs/coproducts dans des buffers réels.
- Ajouter une matrice de tests conservation, provenance, qualité, masse/volume, stockage, transport, blocage et save/reload.

## Priorité 2 — automatisation universelle PNJ et logistique

- Remplacer progressivement les jobs spécifiques du système workforce historique par des `JobOrder` raccordés au même item/lot/container/job authority.
- Intégrer compétence, outil, shift, fatigue, besoins, priorité métier, distance, engagement minimal/hystérésis et préemption.
- Ajouter cycle retour poste/domicile, plusieurs missions, tournées et reprise de travail.
- Étendre `canAssignHaulJob` à des règles par district/faction/droits, puis navmesh/chunk streaming sans casser A*.
- Ajouter charrette/attelage comme vraie capacité cargo avec masse, volume, stabilité, accès et collisions. Pas de deuxième stock `cartInventory`.

## Priorité 3 — commerce vivant

`demande ménage/étal → backroom physique → job de réassort → vitrine réelle → achat → argent débité/crédité → ItemEntity transféré → reçu/journal → contrat régional → cargaison/route/réception/inspection/règlement`.

Commencer par un marché local avec un seul produit physique, puis étendre au commerce régional et mondial. Ne pas présenter l'export de toile existant comme commerce multi-produits complet.

## Garde-fous permanents

- Aucun stock magique, aucun téléport, aucune mutation métier dans le renderer/HUD.
- Un seul parent physique par item ; identité conservée durant le transfert ; split/merge testés.
- Transactions idempotentes, réservations atomiques, sorties réelles et event log.
- Simulation déterministe, tick logique séparé des FPS ; LOD ne change pas les bilans.
- Three/R3F/Rapier restent le renderer/physics de production; PlayCanvas reste candidat en laboratoire tant que la parité fonctionnelle n'est pas testée.
- Toujours distinguer tests headless ciblés, Vitest, build production, déploiement et runtime navigateur.
