# Systèmes à préserver pendant le développement

| Domaine | Source dominante | Contrat à préserver |
|---|---|---|
| Version / runtime | `package.json`, `src/main.tsx`, `src/ui/App.tsx` | preview.41; PlayCanvas uniquement route opt-in; legacy renderer par défaut jusqu'à acceptation |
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

## Release courante — preview.41

Le cycle qualité du combustible est maintenant une chaîne physique complète : quarantaine, séchoir, mesure à 12 % cible, reclassification, livraison au four seulement si conforme, compostage réel si la matière est valorisable, rebut physique sinon. Les transferts réutilisent la logistique A* et conservent les ItemEntity. Tests : 60 traitement, 95 quarantaine, 117 industrie, 81 champ→liant. Save v14 préservée.

La simulation physique reste la source de vérité. La preview.41 ajoute l’usure, les incidents et la maintenance des quatre machines à chaux. Le test de panne/réparation du concasseur prouve réservations conservées, kit physique, outil restitué, reprise de l’ordre et aucun double débit (74 assertions). Les chaînes chanvre→liant et la quarantaine/séchage de preview.40 restent préservés. Le contrat de save v14 est préservé ; pas de duplication dans le ledger legacy.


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


## Filière chanvre physique — preview.30

- La chaîne autoritaire `PhysicalWorldState` couvre sept postes : rouissage, séchage, cassage, scutching, hackling, filature grade A/B et retordage deux brins. Les buffers restent des `ContainerEntity` et les lots des `ItemEntity` ; le dispatcher A* est l'unique transport des marchandises.
- Le vieux poste décorticator garde son ID/tag legacy et la recette historique reste résoluble pour les ordres sauvegardés. Les nouveaux traitements utilisent les nouvelles recettes et les profils de matière associés.
- `hempFiberProfile`, `hempYarnProfile` et `hempCordageProfile` sont des métadonnées métier validées et sauvegardées, jamais recalculées dans le rendu. Les grades A/B/C sont des catégories de gameplay, pas des certifications.
- Fil fin : bast long grade A avec seuils renforcés ; fil standard : bast long grade B. Les recettes, l'auto-supply et le dépôt manuel utilisent le même filtre. Grade C et tow sont refusés par la filature. Le retordage exige deux lots de fil préalablement produits.
- Les masses par recette sont conservées : 0,060 kg fibre → 0,054 kg fil + 0,006 kg déchets ; 0,108 kg de deux fils → 0,100 kg cordage + 0,008 kg déchets. Ces valeurs sont authored gameplay recipe parameters.
- Le marché des biens reconnaît et price les IDs physiques fil, cordage et déchets, mais crée zéro stock. Ils restent distincts des anciens IDs ledger `fil` et `corde`. Les chènevottes/poussières physiques restent aussi séparées du ledger.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`, renderer Three/R3F par défaut et PlayCanvas preview isolé sont conservés. Pas de changement de format de sauvegarde.


## Papeterie physique tow/pâte/feuille — preview.31

- `HEMP_TOW_CARDER_ID`, `HEMP_PAPER_PULP_VAT_ID` et `HEMP_PAPER_FORMER_ID` sont des postes physiques séparés. Les entrées viennent uniquement d'ItemEntity de tow grade C ; la fibre longue A/B n'est pas un substitut.
- Le réservoir `HEMP_PAPER_WATER_RESERVOIR_ID` est vide, 12 L et limité au tag `paper-pulp-water`. L'eau vient du puits `eau_compost_physique`, est portée et déposée par BUD, puis transférée comme le même ItemEntity par le dispatcher. L'ownership `community:basse-rive-paper-mill` a des permissions de transfert explicites pour le résident porteur et l'automation de la cuve.
- `hempPulpProfile` et `hempPaperProfile` sont des profils métier persistants validés par `physicalWorldCore`; `matchesPhysicalRecipeInput` est le point commun des filtres de qualité. L'égouttage/séchage est une perte déclarée, pas un delete non justifié.
- Les prix papier/tow ne créent pas de stock. Les IDs de la filière physique ne sont pas aliasés au ledger papier legacy.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés ; la migration ajoute seulement les définitions, recettes, postes, buffers et réservoir vide.


## Construction physique chanvre-chaux — état de la preview.33 (historique, supersédé par previews.34 et .38)

- Le dépôt `basse-rive-hemp-lime-site-staging` demeure un stock physique, pas un mur ni un compteur. Seule la commande `place-construction-block` peut transférer un bloc curé depuis ce dépôt vers l’un des huit sockets du module `basse-rive-hemp-lime-sample-wall-site`.
- Le même `ItemEntity.id` est conservé ; la pose met à jour l’emplacement installé, le socket, le compteur site, le statut et l’événement `ConstructionBlockPlaced` dans une transaction atomique idempotente. Aucun crédit au ledger historique.
- L’obstruction de l’emprise est présente dès le plan pour empêcher les raccourcis à travers le mur ; les personnages passent par l’access point et les contrôles de ligne de vue de la commande.
- BUD peut poser manuellement depuis le HUD lorsque les vrais blocs sont dans le dépôt. Ne pas décrire ceci comme un bâtisseur PNJ autonome : scheduler, portage main/sac, reprise et affectation de travail restent à développer.
- À cette date, le liant hydraulique reste importé ; les previews.35–.38 ont depuis ajouté la carrière, la production locale et le parcours intégral jusqu’à la palette du mélangeur.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` préservés. `npm run check:physical-hemp-construction` lance maintenant le contrat matériau et le test mural (30 assertions).


## Carrière de calcaire et liant hydraulique local — preview.35

- Préserver `physicalLimeIndustry.ts` comme branche d'items `ItemEntity` distincte du ledger minéral historique. La réserve 24 kg est finie et chaque extraction 500 g doit réduire la réserve dans la même transaction que l'ajout du lot.
- La pioche de carrière est un objet persistant dans le râtelier ; le mineur l'emprunte, use le même item et le rend. Ne pas re-seeder un nouvel outil à chaque migration ou perte.
- Quatre ateliers indépendants avec buffers finis : concasseur, four, slaker, broyeur. Les recettes et leur auto-supply partagent les filtres minéraux. Les poussières de chanvre sont un véritable combustible, et l'eau d'extinction provient du réservoir chanvre-chaux.
- Le slaker doit réserver 500 ml pour le mélangeur chanvre-chaux. Ne pas supprimer `sourceReserveByDefinitionId` ni permettre à la nouvelle ligne de siphonner l'eau nécessaire à la recette de blocs.
- Le liant produit garde `HEMP_LIME_BINDER_ID` et doit être livré au `HEMP_LIME_BINDER_PALLET_ID` via A* avec le même ID d'item. Aucune mise à jour du MaterialLedger agrégé.
- Les commandes de transport utilisent des tokens déterministes courts pour l'enveloppe/événement ; ne pas réintroduire les longues chaînes de request IDs dans `commandId`. Les IDs d'objets et jobs historiques restent inchangés. `blockedReason` est une chaîne d'état à taille bornée, pas une clé d'identité.
- Voir [`physical-limestone-local-hydraulic-lime.md`](docs/architecture/physical-limestone-local-hydraulic-lime.md) ; exécuter le test de lime, la chaîne chanvre, scheduler et agriculture-store avant toute modification de la logistique.
