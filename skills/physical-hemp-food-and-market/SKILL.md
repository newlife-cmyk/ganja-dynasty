---
name: physical-hemp-food-and-market
description: "À utiliser pour implémenter le marché physique, la vente/achat de vrais ItemEntity, la tarification en monnaie entière, les cuisines du chanvre, les repas et l'approvisionnement PNJ dans Ganja Dynasty."
---

# Marché physique et alimentation chanvrière

## Sources de vérité

- `PhysicalWorldState.commerce` contient les bourses en unités monétaires mineures entières, les marchés, les annonces et les transactions idempotentes.
- `ItemEntity` et `ContainerEntity` restent l'autorité du stock : une annonce doit référencer un lot réellement situé dans le conteneur de stock du marché.
- `physicalHempCommerce.ts` est l'API de commandes ; le HUD n'ajoute et ne retire jamais une quantité directement.
- `PhysicalWorkstation` + `PhysicalRecipeDefinition` demeurent l'autorité pour la cuisine ; les entrées viennent de vrais conteneurs et les sorties sont de nouveaux `ItemEntity` tracés.

## Règles de marché

1. Les prix et paiements sont stockés en entiers (centimes/jetons mineurs), jamais en flottants accumulés.
2. Une vente producteur déplace le lot du sac vers le conteneur de l'étal, change sa propriété vers la coopérative, conserve lot/provenance et crédite la bourse après validation de la caisse.
3. Un achat déplace la quantité achetée dans le conteneur du client, transfère la propriété, débite sa bourse et crédite la trésorerie du marché dans une transaction déterministe.
4. Le split d'une pile crée un enfant avec le parent et la provenance. La quantité restante demeure dans son conteneur précédent.
5. Toute sortie physique du conteneur de marché réduit/supprime l'annonce dans la même mutation atomique. Les PNJ de ravitaillement ne doivent pas pouvoir livrer un lot qui reste affiché comme disponible.
6. Le retry d'un même `transactionId` avec le même payload est sans effet supplémentaire. Réutiliser la référence avec un payload différent doit échouer.
7. Stock insuffisant, caisse insuffisante, portefeuille insuffisant, annonce disparue, réservation ou capacité insuffisante doivent refuser sans perte ni clonage.

## Règles alimentaires

- Distinguer cœurs, coques, huile fixe de graines, tourteau, farines, beurre/purée de graines et repas préparés. Le beurre de graines n'est pas un produit laitier.
- Une recette doit documenter les quantités, unités physiques, masse, volume, qualité héritée, lots parents, sorties et coproduits. Déchets de cuisine et fines doivent avoir un usage compost/rebut traçable.
- Une cuisine est un vrai poste avec input/output buffers, position, point d'approche, collider/nav obstacle, recipe et automation actor.
- L'approvisionnement de cuisine depuis un étal passe par `buildPhysicalWorkstationSupplyPlan`, le dispatcher et le transport réel du même `ItemEntity`. Le worker est autorisé à déplacer les stocks market-owned depuis l'étal et son propre panier ; l'automate du poste peut consommer les entrées déposées dans son buffer.
- La production alimentaire ne vaut pas consommation. Pour annoncer un système de repas complet, il faut encore un service à un foyer/restaurant, une demande ménage, une consommation autoritaire, un événement de consommation, une durée de conservation et une filière déchets/compost.

## Interaction monde et UI

Un étal doit exister dans la scène, avoir un collider, un `entityId`, une position d'interaction et une affordance `trade`. Le menu doit afficher le solde, les produits dans le sac, les quantités de l'étal, les prix et les échecs de commande. La projection 3D des bouteilles/sacs/repas doit se baser sur les IDs du conteneur de marché.

## Tests obligatoires

Exécuter `npm run check:physical-hemp-market`, `npm run check:physical-hemp-seed-chain`, `npm run check:physical-workstation-supply`, `npm run check:physical-hauling-scheduler`, `npm run check:simulation-types`, `npm run check:skills` et `npm run check:docs`. Vérifier vente, achat total/partiel, double transaction, payload réutilisé, insuffisance de fonds, caisse vide, réservation, charge de destination, listing retiré lors d'un transport PNJ, cuisine alimentée par l'étal, recipe output/coproduct, sauvegarde JSON et migration additive.

## État runtime dans preview.17

- Implémenté : étal physique coopératif Basse-Rive, caisse, bourse BUD, tarifs achat/vente de produits graines, ventes depuis la sacoche, achats depuis l'étal, split/ownership/provenance, transaction idempotente, rendu d'un vrai stand et panneau d'économie physique.
- Implémenté : cuisine chanvrière avec recette galette + résidus organiques, approvisionnement depuis les stocks du marché par Mireille, production automatique et collecte BUD.
- Pas encore implémenté : clients villageois achetant eux-mêmes et contrats de vente multi-région. Le service coopératif des repas aux ménages, la consommation PNJ, la péremption et le compostage physique sont livrés ; ne pas présenter les foyers comme acheteurs payants tant que leurs portefeuilles individuels ne sont pas branchés.


## Service alimentaire des ménages et déchets organiques — preview.21

- `PhysicalWorldState.householdFood` persiste les foyers Basse-Rive, leurs `pantryContainerId` et les besoins par résident (`hunger`, `health`, repas/missed meals, dernier repas).
- `ensurePhysicalHouseholdFoodInfrastructure` est une migration additive/idempotente : elle regroupe les résidents (y compris itinérants hébergés) par domicile, crée les acteurs résidents et les garde-manger `ContainerEntity` ouverts. Elle ne crée jamais de denrée.
- `buildPhysicalHouseholdFoodPlan` demande des repas uniquement si le résident a faim et qu'un ItemEntity `food + meal` existe réellement dans le buffer cuisine ou l'étal. Le scheduler réserve la quantité et utilise Mireille ; les demandes sans stock restent des pénuries, pas des repas virtuels.
- Les livraisons vont dans le garde-manger physique du foyer. À 7h, 13h ou 19h de simulation, `advancePhysicalHouseholdFood` démarre une journey `to-pantry` → `to-table` → `eating` → `returning-home`. Le résident prélève un item réel dans son garde-manger, le porte dans son plateau propriétaire, rejoint une place A* à la table commune, puis `executeConsumeItem` ajoute `FoodConsumed` et réduit la faim uniquement après arrivée. Basse-Rive est exclue de l'ancien service de pain/rations agrégés afin d'éviter le double nourrissage. Les autres villages conservent leur modèle legacy jusqu'à migration.
- Les `ItemDefinition` peuvent déclarer `shelfLifeTicks` et `nutrition`. Le work order copie une date de production et d'expiration dans le `ItemEntity`. Une galette expirée devient `galette_chanvre_perimee_compost` en conservant le même itemId/lot/provenance et ajoute `FoodSpoiled`.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés ; `householdFood`, fraîcheur, garde-manger et matière organique du sol sont des extensions optionnelles compatibles avec les anciennes sauvegardes.
- Preview.21 ajoute `physicalOrganicCompost.ts` : les déchets de galette et coproduits de graines sont collectés par le même dispatcher, transformés via cinq recettes alternatives, puis le compost physique peut amender une parcelle via une commande idempotente.
- Limites à ne pas masquer : la journey physique et la pose procédurale de repas sont livrées en preview.20, mais l'animation d'assise complète et le portefeuille autonome/achat payé par chaque ménage restent à construire. Le composteur physique et l'application d'amendement à la parcelle sont livrés en preview.21. La distribution actuelle est coopérative.

### Tests obligatoires supplémentaires

`npm run check:physical-household-food` valide cinq foyers, chaque résident, la migration idempotente, une demande réelle, le trajet et dépôt de Mireille, la consommation du même itemId, événement, faim/repas, la péremption, le déchet compostable, les invariants et la désactivation du repas agrégé de Basse-Rive. Ajouter `npm run check:physical-organic-compost` pour les cinq recettes alternatives, les livraisons de déchets, les bilans matière, la traçabilité, l'application au sol et son replay idempotent. Toujours exécuter en plus `check:physical-hemp-market`, `check:physical-hemp-seed-chain`, `check:simulation-types`, `check:skills`, `check:docs` et `check:version`.


## Garde-manger 3D inspectable — preview.19

- Charger aussi `skills/physical-household-pantries-and-meal-service/SKILL.md` pour toute modification des foyers, des meubles, des besoins et des repas.
- Cinq meubles sont rendus dans les cottages Basse-Rive depuis `householdFood`, `VILLAGE_BUILDINGS`, les conteneurs et les items. Les meshes portent les IDs réels des items/conteneurs ; les objets manquants ne sont pas remplacés par des props inventés.
- `E` à l'approche de la porte appelle `openPhysicalHouseholdPantry`; le store vérifie le foyer, le conteneur shelf et la portée. Le HUD est en lecture seule. Ouverture/fermeture n'ajoute, ne déplace et ne consomme rien.
- Le test `check:physical-household-food-store` vérifie les IDs invalides, la portée, l'ouverture, les lots du conteneur, aucune mutation des stocks, la fermeture et les projections 3D/HUD.
- Le trajet vers le service de repas et la table commune sont livrés en preview.20 ; lire `physical-household-pantries-and-meal-service/SKILL.md` pour les phases de journey et les validations.
- Pas encore livré : retrait manuel de nourriture du garde-manger, vraie animation d'assise, portefeuille individuel des foyers, achat autonome et portefeuille individuel/achat autonome payé. Le compostage physique est désormais raccordé en preview.21.
