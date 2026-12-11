# Systèmes à préserver pendant le développement

| Domaine | Source dominante | Contrat à préserver |
|---|---|---|
| Version / runtime | `package.json`, `src/main.tsx`, `src/ui/App.tsx` | preview.15; PlayCanvas uniquement route opt-in; legacy renderer par défaut jusqu'à acceptation |
| Sauvegarde | `src/systems/save/saveGame.ts` | `SAVE_VERSION=14`; migration explicite, compatibilité anciennes données |
| Simulation | `src/simulation/simulationClock.ts` | horloge/tick indépendant du rendu; pas de simulation dans RAF |
| Navigation | `localPedestrianNavigation.ts`, `roadRouting.ts`, `worldNavigation.ts` | chemins dans obstacles, entrées libres, cache invalidé sur topologie |
| Routes | `roadNetwork.ts`, `roadGeometry.ts`, `roadJunctionGeometry.ts` | connectivité et accès bâtiments, pas de collision invisible |
| Emploi | `villageEmployment.ts`, `npcRoutines.ts` | capacité de poste, compétences, affectations, horaires, pauses, trajet et états de travail |
| Production | `workshopOrders.ts`, `workshopProduction.ts`, `workshopLedgerBridge.ts` | réservations et ordres persistants, idempotence, pas de sortie physique fantôme |
| Ledger | `materialLedger.ts`, `materialLots.ts` | ne pas confondre affichage agrégé et quantité physiquement disponible |
| Marchés et foyers | `physicalHempCommerce.ts`, `physicalHouseholdFood.ts`, `physicalHouseholdGoods.ts` | marché alimentaire/chanvrier distinct du marché biens, portefeuille partagé en unités mineures, achat après arrivée A*, même ItemEntity livré au coffre/garde-manger, aucune offre sans stock physique |
| Expédition | `regionalExports.ts`, `shipmentMotion.ts`, `trade.ts` | réservation, charge, destination, livraison et transaction |
| Assets historiques | `worldAssetManifest.ts`, `preloadGameAssets.ts` | clé URL et cache Drei cohérents; ownership/disposal explicites |
| Assets PlayCanvas | `src/engine/playcanvas/PlayCanvasWorldRuntime.ts` | 36 maps PBR + GLB; propriétaires/ressources GPU explicites; ne pas mélanger lifecycle Three et PlayCanvas |
| Diagnostics | `gameDiagnostics.ts`, `PerformanceProbe.tsx` | distinguer temps JS mesuré, compteurs renderer et backend GPU |

Toute évolution qui modifie un contrat doit ajouter ou mettre à jour un test ciblé et une note de migration. Le renderer ne crée jamais de stock, emploi ou transaction.

## Items physiques et interactions — migration progressive

- L'inventaire de BUD v14 (`id + count`), le ledger partiel et les lots historiques restent en place pour les familles non migrées. Ne pas les remplacer tous ensemble.
- La première verticale est désormais raccordée au store, au save v14 et aux projections du monde : capsule Serre 7, ferraille Basse-Rive, sac de BUD, buffers d'établi, kit et socket de relais. Voir `docs/architecture/basse-rive-physical-repair-slice.md`.
- Pour ces IDs migrés (`ferraille`, `capsule_graines`, `kit_reparation`), le HUD lit le sac physique ; leur représentation ne doit pas être recréée dans l'inventaire legacy.
- Le même item/stack ID doit être traçable du sol ou du dépôt au conteneur, au PNJ, à la machine, au cargo, au marché puis au destinataire. Une projection graphique n'est pas une seconde copie.
- Les filières non listées restent explicitement legacy/partielles : ne pas annoncer une migration complète.

## Backend items preview.15 — première verticale runtime (à préserver sans surdéclarer)

`physicalWorldCore.ts` et `physicalWorldCommands.ts` fournissent les transactions pures (transfert, dépôt, consommation, installation, réservation et work orders). `physicalWorldFactory.ts` définit le monde authored, les définitions d'items, le sac, l'établi, ses buffers et le socket ; `physicalWorldSpatial.ts` raccorde portée/ligne de vue à la géométrie de Basse-Rive. `GameState.physicalWorld`, `saveGame.ts`, `Greenhouse.tsx`, `GreenDistrict.tsx` et `HUD.tsx` projettent la même autorité. La sous-propriété additive `SaveData.physicalWorld` utilise `schemaVersion=1`; `SAVE_VERSION=14` n'a pas changé. Les validations headless sont 50 + 142 + 62 assertions ; le work order de l'établi s'achève maintenant via son contrôleur machine au tick d'échéance, même hors présence de BUD. Les PNJ ne collectent ni ne transportent encore ces items. L'inventaire legacy continue pour les autres matières ; les PNJ et marchés n'ont pas encore migré sur ce noyau.

## Extension transporteur PNJ physique — à préserver

- Le trajet de Mireille est une verticale authored, branchée au même A* piéton que les résidents ; ne remplacer ni `residentTravel`, ni `localPedestrianNavigation`, ni le graphe routier pour ce prototype.
- `PhysicalHaulingJob` possède la réservation, le worker, le panier, l'item/quantité, la destination, les chemins et l'état. Les deux transferts passent par `executeTransferItem` avec l'ID de job, jamais par un crédit dans le stock agrégé.
- Le store ne fait que dispatcher et projeter `workforceState`/activité. Le déplacement en simulation est dans `physicalWorldHauling.ts`; `GreenDistrict` interpole l'acteur et `VillagerAvatar` montre un paquet si l'item est effectivement dans son panier.
- Le work order machine reste indépendant du PNJ. Il termine au tick d'échéance et produit dans son buffer ; ne fusionner pas le contrôleur `automation:<workstationId>` et Mireille en une fausse entité worker.
- La recette accepte la ferraille livrée dans le buffer et la capsule livrée par BUD. Le kit doit garder le même ID entre output, sac et socket.
- Les autres 40 PNJ et tâches de production restent sur leur système historique. Aucune migration générale ne doit être supposée.
- Voir [`physical-hauling-jobs.md`](docs/architecture/physical-hauling-jobs.md) et exécuter les deux tests `check:physical-courier*` avant de modifier ce flux.


## Extensions preview.17 conservées

- La chaîne graines possède un étal coopératif physique, une bourse BUD en unités mineures entières, ventes/achats d’ItemEntity avec transaction idempotente, et un panneau de commerce monde/HUD.
- Le transport PNJ retire les annonces dès le pickup réel ; un article en transit n’est plus achetable.
- Une cuisine chanvrière utilise huile + farine protéinée + farine de coques pour produire une galette et des résidus organiques, avec supply market→Mireille→buffer→machine.
- BUD peut manger une galette physique ; l’objet devient consommé, un événement `FoodConsumed` est journalisé et une satiété persistée est mise à jour.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` sont inchangés ; migration additive du commerce et de la satiété.


## Entretien autonome du compost — preview.27

- `physicalOrganicCompostWorkers.ts` est un scheduler de domaine, appelé à la fin du tick d'automatisation. Il ne doit jamais être déplacé dans `useFrame`.
- Préserver le `maintenanceJobId` du batch jusqu'au retour de l'outil/récipient ; les commandes BUD et `physicalAgriculture.applyCompostToHempPlot` doivent garder le rejet `ITEM_RESERVED`.
- Le râtelier `basse-rive-compost-equipment` doit rester vide par défaut. Aucun outil, récipient ou lot d'eau ne peut être créé par une migration ou une affectation automatique.
- La route du composteur vise l'aire de manutention `PHYSICAL_COMPOST_LAYOUT.output.interactionPosition`, pas le centre du collider de la machine. Les commandes de compost vérifient encore la portée/ligne de vue du poste.
- Les résidents actifs compost sont exclus des achats, repas et transports ; les paniers privés non vides ne sont jamais réutilisés. GreenDistrict doit interpoler vers `resident:<id>` et projeter seulement l'objet réellement dans leur sacoche.
- Vérification : `check:physical-organic-compost-workers` plus les suites eau/compost/agriculture/courier/foyers. SAVE v14 et schema 1 inchangés.


## Filière chanvre physique — preview.29

- La chaîne tiges demeure autoritaire dans `PhysicalWorldState`: les cinq postes sont des `PhysicalWorkstation`, les buffers des `ContainerEntity`, les lots des `ItemEntity`, et les transferts utilisent le dispatcher A*.
- Le vieux poste decorticator garde son ID et tag legacy; la recette historique reste enregistrée pour les ordres v28. Les nouveaux jobs prennent la recette de cassage. Ne pas renommer/supprimer avant migration.
- `hempFiberProfile` est une métadonnée métier de l'ItemEntity, validée et sauvegardée ; ne pas la recalculer dans le rendu. Le grade A/B/C est le rubric de jeu, pas une certification.
- Les IDs physical hurd/dust ne sont toujours pas les IDs `MaterialLedger` historiques. Les nouveaux produits fibres sont prix/marché via item réellement vendu, mais il n'y a pas encore de conversion yarn/cordage/tissu/papier/construction.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`, Three/R3F renderer par défaut, PlayCanvas preview isolé.
