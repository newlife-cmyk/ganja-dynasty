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
4. Une consommation doit passer par `executeConsumeItem`, enregistrer `FoodConsumed`, mettre à jour le besoin et produire une localisation terminale. Le résident doit d'abord atteindre sa place de repas avec son `ItemEntity` dans son plateau personnel. Ne pas réduire la faim dans `useFrame`.
5. Une denrée périmée doit conserver son identité/lot/provenance, être convertie vers une définition de déchet dédiée, être retirée d'une annonce commerciale dans la même mutation et rester disponible pour le composteur physique via le dispatcher.
6. Le meuble 3D lit `householdFood.households`, `ContainerEntity.itemIds` et `ItemEntity`; les meshes affichés sont une projection, pas une seconde inventaire.
7. L'affordance `inspect/open` doit déclencher une action store avec vérification de l'identifiant, de la position, de la portée et du type de conteneur. La fenêtre d'inspection est une vue en lecture seule tant qu'une commande de transfert/retrait n'a pas été implémentée.
8. Une journey de repas suit les phases persistées `to-pantry` → `to-table` → `eating` → `returning-home`. Chaque phase possède un chemin A* construit dans la simulation ; le renderer ne fait qu'interpoler l'acteur autoritaire. L'animation ne décide jamais de la consommation.
9. Les portefeuilles partagés et achats autonomes sont définis dans `physical-household-wallets-and-market-shopping/SKILL.md` : le checkout utilise le résident qui arrive physiquement au stand et le compte partagé du foyer ; ne pas confondre ces deux identités.
10. Garder `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` tant qu'aucune migration versionnée supplémentaire n'est nécessaire.
11. `mealJourney.itemId` réserve une unité d'un vrai item. Les claims actifs doivent rester inférieurs ou égaux à `ItemEntity.quantity`; un siège de table ne peut être réservé que par un seul résident.
12. Le plateau porté est un `ContainerEntity` générique propriétaire du résident. Le transfert pantry→plateau passe par `executeTransferItem`; la consommation depuis le plateau passe par `executeConsumeItem`.
13. Table, bancs, sièges, A*, clearance piétonne et colliders doivent lire `physicalHouseholdDiningLayout.ts`. Ne pas dupliquer leurs coordonnées dans le store ou le renderer.

## Interaction et rendu — preview.20

- `PhysicalHouseholdPantries` dans `GreenDistrict.tsx` crée une étagère visible dans chacune des cinq maisons de Basse-Rive. La maison est résolue par `homeName` et son placement réel dans `VILLAGE_BUILDINGS` ; le meuble suit le pivot et l'échelle du cottage.
- Les objets visibles portent le `entityId` du vrai item et `containerId` du vrai garde-manger. Le rendu est limité aux items réellement localisés dans ce conteneur.
- La migration v14 met à jour l'ancien conteneur preview.18 (position au seuil) vers la position du meuble, en conservant `itemIds`, items, capacités, accès et IDs. La mise à jour est idempotente.
- `E` à portée de la porte appelle `openPhysicalHouseholdPantry(containerId, playerPosition)`. Le store vérifie que le conteneur est un `shelf` enregistré dans `householdFood` et que BUD se trouve dans la portée physique ; l'ouverture ne modifie aucun stock.
- HUD : la fenêtre affiche les résidents, faim/santé/repas manqués, IDs et quantités de lots, qualité, condition et heures de fraîcheur restantes. Escape, clic extérieur ou bouton × ferment la vue.
- Les points d'approche des transports demeurent la porte, pas l'intérieur du mesh de l'étagère ; cela évite de faire marcher Mireille à travers les murs. `physicalWorldCore`, `physicalWorldCommands`, `physicalWorldSpatial` et `physicalHaulingScheduler` valident le dernier point par `interactionPosition` lorsqu'il existe, et non par le centre physique de `position`.
- Chaque résident dispose d'un `ContainerEntity` plateau générique, owner-only, qui porte l'item exact pendant le déplacement. L'ID du plateau est stable (`resident-meal-tray:<slug>`), sans nourriture créée par l'infrastructure.
- `PhysicalResidentMealJourney` conserve phase, item, plateau, siège, chemin courant, chemin pantry→table et chemin retour. Le core valide que l'item est au garde-manger en phase `to-pantry`, dans le plateau pendant l'aller/repas, puis dans le plateau ou consommé au retour.
- `findPedestrianPath` calcule les corridors dans `physicalHouseholdFood.ts` pendant les ticks de simulation. Le résident prend l'objet au point d'accès, rejoint une des 16 places de la table commune, mange après arrivée, puis retourne à son point de départ. Aucun déplacement ni besoin ne progresse dans `useFrame`.
- La table longue et ses deux bancs sont rendus dans `GreenDistrict.tsx`. `physicalHouseholdDiningLayout.ts` en est la source de vérité pour positions, sièges, dimensions et obstacles ; `VillageSolids` les donne à Rapier et A*.
- `AnimatedVillager` suit l'acteur physique pendant un repas et transmet une pose procédurale de prise/consommation au rig. Le plateau réel fournit le `carriedItem` visuel ; aucun mesh ne crée d'objet.
- `physicalHaulingScheduler.activeWorkers` exclut les résidents qui ont une journey de repas active, afin qu'un dispatcher ne leur attribue pas simultanément un transport.

## Achats autonomes — preview.22

- Chaque foyer possède un `walletAccountId` stable dans `commerce.walletsMinorUnits`. Le financement d’ouverture est prélevé une seule fois sur la trésorerie coopérative et journalisé par `HouseholdWalletFunded`.
- En mode `paid-market`, un résident libre (non affecté à un shift/commute/transport et non enfant) calcule un trajet A* maison→marché, achète une annonce de repas uniquement après arrivée, puis porte le même `ItemEntity` dans son plateau jusqu’au garde-manger. Le prix, le compte débité, la caisse créditée et la quantité d’annonce sont validés atomiquement par `buyPhysicalHempListing`.
- En absence d’offre abordable, le secours `cooperative-ration` est permis selon le réglage du foyer ; les items déjà annoncés ne peuvent pas être détournés gratuitement.
- Le panneau du garde-manger expose le solde et le sélecteur de mode. Le panier, la commande, la position du PNJ et le lot sont persistés.

## Assise et repas — preview.23

- Chaque place expose un côté, un cap vers la table, un décalage d'assise visuel et une position de couvert dans le repère de la table. Le point A* persistant demeure le point d'approche praticable devant le banc ; le renderer décale progressivement le rig sur le banc uniquement pendant `eating`.
- `VillagerAvatar` interpole les hanches, genoux, coudes, buste et racine à travers `NpcAnimationSystem` / `npcAnimationRegistry`. Les poses restent cosmétiques : elles ne déplacent pas l'acteur ni l'item dans `PhysicalWorldState`. Le plateau, lui, est déplacé par le tick de simulation à l'arrivée, car le résident le pose réellement sur la table.
- À l'arrivée, le tick place le `ContainerEntity` plateau à la position exacte du couvert réservé (`PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION + seat.plateOffset`). Son `interactionPosition` reste au point A* sûr du résident afin que la table ne bloque pas la ligne de vue de `executeConsumeItem`. Le renderer lit `tray.position` et projette l'assiette avec l'`entityId` exact ; il ne choisit pas sa position depuis un état local.
- Les points A*, sièges réservés, positions de banc et collisions restent inchangés. Le plateau revient ensuite avec le résident via le chemin retour existant. Les positions physiques et le point d'interaction sont testés headless, en plus de l'alignement visuel des bancs.

## Limites à ne pas masquer

- L'assise, le lever et la prise alimentaire sont des poses procédurales du rig partagé ; il ne s'agit pas encore d'une animation mocap ni d'une animation de chaise dédiée.
- Le joueur peut inspecter le meuble mais le retrait manuel depuis la réserve n'est pas encore proposé. Ne pas ajouter un bouton qui modifierait directement `itemIds`.
- En preview.21, les déchets alimentaires périmés et coproduits de graines peuvent être transportés vers le composteur physique multi-recettes ; le sac produit peut amender la parcelle. En preview.22, les achats autonomes payés sont disponibles, avec ration coopérative comme secours explicite.

## Tests obligatoires

Exécuter `npm run check:physical-household-food`, `npm run check:physical-household-food-store`, `npm run check:physical-household-purchases`, `npm run check:villager-meal-pose`, `npm run check:physical-hemp-market`, `npm run check:physical-hauling-scheduler`, `npm run check:physical-workstation-supply`, `npm run check:residents`, `npm run check:simulation-types`, `npm run check:skills`, `npm run check:docs` et `npm run check:version`.

Le test repas valide les 16 places depuis les 5 maisons (80 corridors A*), le pickup pantry→plateau, le déplacement du même acteur, le dépôt du `ContainerEntity` plateau sur le couvert avec interaction sûre, l'arrivée avant `FoodConsumed`, le retour au point d'origine, l'exclusion du dispatcher et les invariants. `check:villager-meal-pose` vérifie la pose neutre/assise, le blend, les caps et la projection des 16 sièges sur leur banc. Le test store vérifie aussi l'ouverture du garde-manger réel, le refus d'un ID arbitraire, le refus hors portée, l'absence de mutation des stocks, la fermeture de l'UI et la projection des ItemEntity dans le meuble et le HUD.
