---
name: physical-household-wallets-and-market-shopping
description: "À utiliser pour les portefeuilles partagés des foyers, les achats autonomes de nourriture et de biens non alimentaires, les prix qualité/saison, les paiements idempotents et le transport physique vers le garde-manger ou le coffre du foyer dans Ganja Dynasty."
---

# Portefeuilles de foyers et achats autonomes

## Sources de vérité

- `PhysicalFoodHousehold` porte `walletAccountId`, `shoppingMode`, la politique de ration de secours, le dernier essai et la journey d'achat persistée.
- `PhysicalHempCommerceState.walletsMinorUnits` est l'unique registre des soldes en unités monétaires mineures. Ne jamais garder un deuxième solde ménage dans `householdFood` ou dans l'économie legacy.
- `PhysicalHempMarketListing` référence un vrai `ItemEntity` localisé dans le conteneur `market` ; prix, quantité et propriété sont validés par `physicalHempCommerce.ts`. Le marché chanvrier conserve sa politique fixe ; le magasin des foyers utilise `marketKind=household-goods` et `pricingPolicy=quality-seasonal`.
- `PhysicalHouseholdGoodsHome` relie chaque foyer à un coffre `ContainerEntity` et `PhysicalHouseholdGoodsTrip` persiste le résident shopper, le listing, le sac personnel, le chemin A* aller/retour, la quantité, la catégorie et l'item acheté.
- `PhysicalHouseholdShoppingTrip` garde le résident, l'annonce, la quantité, le plateau, le chemin aller/retour, le tick de départ et l'ID de l'item acheté.
- `physicalHouseholdFood.ts` choisit le foyer et le résident disponibles, calcule A*, progresse la journey, paie à l'arrivée au marché puis livre au garde-manger.
- `physicalHouseholdGoods.ts` applique les besoins par taille du foyer (outils, vêtements, matériaux, dérivés chanvriers), évite les résidents déjà occupés par les repas, courses alimentaires ou transports, puis livre le même `ItemEntity` au coffre physique.
- Le HUD du garde-manger affiche le solde partagé et permet de basculer entre `paid-market` et `cooperative-ration` par une action du store validée.

## Contrat de financement et migration

1. Un foyer reçoit un `walletAccountId` stable (`household-wallet:<slug>`), adossé à un `PhysicalActor` de compte persisté. Le résident qui marche reste l'acteur physique de la transaction.
2. L'ouverture du portefeuille est prélevée une seule fois sur la trésorerie du marché coopératif (`HouseholdWalletFunded`). Ce n'est pas une création de monnaie gratuite. La migration est idempotente et conserve le solde des sauvegardes déjà financées.
3. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés tant que les champs demeurent additifs et validés par le sous-schéma.
4. Une balance est un entier `MinorUnits`, finie et positive ou nulle. Jamais de flottants pour les transactions.

## Journey d'achat physique

- Les foyers en mode `paid-market` regardent d'abord les annonces alimentaires réelles et abordables. Une annonce réservée, périmée, vide ou non financée n'est pas admissible.
- Le scheduler ne crée pas une commande instantanée : il choisit un résident libre, exclut ceux déclarés en service/commute/travail ou enfants par le store, vérifie son plateau, calcule le chemin A* aller jusqu'à l'interaction du marché et le retour au seuil du garde-manger.
- Le PNJ marche réellement. La commande `buyPhysicalHempListing` n'est exécutée qu'après l'arrivée au comptoir et utilise `actorId` pour le shopper physique, `walletAccountId` pour le compte du foyer et `itemOwnerId` pour la propriété commune.
- Le transfert, la diminution du solde, la hausse de la trésorerie du marché, la réduction de l'annonce, l'item et la transaction sont une seule mutation idempotente.
- Le même `ItemEntity` acheté est porté dans le plateau du résident, puis transféré dans le vrai `ContainerEntity` du garde-manger à l'arrivée. Si le dépôt échoue (capacité/portée), le trip est restauré et le résident retente ; aucune marchandise n'est supprimée.
- Un item acheté appartient au foyer (`ownerId=household.id`). Les membres du foyer peuvent le prendre et le consommer via des délégations explicites limitées au garde-manger et au plateau ; le reste du monde ne gagne pas un droit de transfert.
- `HouseholdFoodDelivered` est émis seulement après le transfert réel vers le garde-manger, jamais au moment du checkout.

## Ration coopérative et garde-fous

- Les modes sont `paid-market` et `cooperative-ration`. Le panneau du garde-manger permet de basculer entre les deux.
- En mode payant, une offre abordable empêche le planificateur de détourner gratuitement la même denrée depuis la cuisine.
- Les annonces listées ne peuvent jamais être prises comme rations gratuites. Si aucune annonce abordable n'existe, `allowCooperativeRations` autorise seulement les stocks non listés du marché ou les buffers coopératifs de cuisine ; le réglage peut désactiver ce secours.
- Le dispatcher exclut un résident déjà en journey de marché ou en repas. Les `unavailableResidentIds` issus du store excluent aussi les travailleurs, navetteurs et enfants. Un résident ne peut pas faire simultanément une course et un transport de travail.
- Le plateau alimentaire et le panier de biens doivent être vides avant départ ; les quantités sont limitées par l'annonce, le solde, le poids, le volume et les emplacements.
- Le magasin non alimentaire est un deuxième comptoir autonome. Les définitions catalogue (outils, vêtements, matériaux, huile, savon, baume) n'ajoutent aucun `ItemEntity` au stock : une annonce ne peut apparaître qu'après vente d'un véritable lot produit ou déposé.
- La quote qualité/saison est figée sur l'annonce au moment de la vente producteur et sauvegarde qualité, catégorie, saison, prix de base, prix unitaire et modificateurs en points de base ; tout montant reste un entier d'unités mineures.
- Les reprises d'un `transactionId` identique ne peuvent pas débiter deux fois ; réutiliser un identifiant avec un fingerprint différent est refusé.
- Une migration ne funde jamais un compte déjà initialisé, même après rechargement. Si la trésorerie ne permet pas l'ouverture complète, seul le montant disponible est attribué et tracé.

## Tests obligatoires

- `npm run check:physical-household-purchases` : 39 assertions du marché alimentaire, du financement/idempotence, du trajet de la maison au comptoir, de l'achat après arrivée, du débit/crédit, du portage et de la livraison réelle au garde-manger.
- `npm run check:physical-household-goods` : 45 assertions headless sur prix/qualité/saison, migration vide/idempotente, ventes producteur, planification par catégories et taille du foyer, séparation du compte partagé, achat après arrivée, trajet retour, livraison du même item, audit et replay.
- `npm run check:physical-household-goods-store` : 16 assertions ; compilation stricte store/save, infrastructure réelle vide, cinq coffres et sacs, vente BUD vers le bon marché, projection du nouvel étal, ouverture E, terminal HUD et historique.
- `npm run check:physical-household-food` et `npm run check:physical-household-food-store` : régression du besoin, repas, UI, sauvegarde et migrations.
- `npm run check:physical-hemp-market`, `npm run check:physical-hauling-scheduler`, `npm run check:residents`, `npm run check:simulation-types`, `npm run check:skills`, `npm run check:docs` et `npm run check:version`.
