# Marché physique et cuisine chanvrière — preview.19

## Objectif

Connecter les produits de la filière graines à un marché réellement physique et à une première recette de cuisine. Le stock de l'étal, les sacs des acteurs, les réservations de transport, les commandes et les paiements doivent tous lire/écrire la même `PhysicalWorldState`.

## Autorités

- `PhysicalWorldState.items` : identité, quantité, lot, provenance, qualité, propriétaire et localisation du produit.
- `PhysicalWorldState.containers` : sac BUD, panier PNJ, bacs des machines et étal coopératif.
- `PhysicalWorldState.commerce` : portefeuilles en unités monétaires mineures entières, trésorerie du marché, annonces et journal de transactions.
- `PhysicalWorldState.workstations` / `recipes` / `workOrders` : cuisine, recettes, réservations, temps de cuisson et produits sortants.
- `physicalHempCommerce.ts` : commandes pures `sellPhysicalHempItem` et `buyPhysicalHempListing` ; aucune mutation économique dans React/Three.

## Marché coopératif de Basse-Rive

- `basse-rive-hemp-market` est l'acteur propriétaire du stock ; le conteneur `basse-rive-hemp-market-stock` est de type `market`, avec capacité et point d'approche propres.
- BUD possède une bourse persistée `walletsMinorUnits.bud`. Une unité majeure vaut 100 unités mineures. Les additions/débits restent en entiers ; `GameState.currency` est seulement la projection d'affichage/sauvegarde.
- La vente producteur transfère un ItemEntity depuis `bud-backpack` vers l'étal. Un split garde l'ID parent, la provenance et le lot. Le marché devient propriétaire et paie BUD depuis sa trésorerie ; l'annonce est créée sur le lot déplacé.
- L'achat transfère le lot depuis l'étal vers le conteneur client, change le propriétaire, débite le client et crédite la trésorerie du marché.
- `transactionId` est idempotent. Le fingerprint empêche la réutilisation du même identifiant pour une commande différente.
- Le noyau transfère aussi la quantité d'annonce dans le même commit que toute sortie de l'étal. C'est requis pour un pickup PNJ : un lot en transit ne doit plus être achetable sur l'UI.
- Les prix sont une grille d'amorçage locale, pas encore un marché dynamique. Les clients PNJ, événements de prix, taxes, contrats régionaux et négociation restent à construire.

## Cuisine chanvrière

Station `basse-rive-hemp-seed-kitchen` :

- intrants : 1 huile de graines, 1 farine protéinée de tourteau, 1 farine de coques ;
- durée : 6 ticks de simulation ;
- sorties : 1 galette de chanvre (115 g / 0,15 l) et 1 résidu organique de cuisine (10 g / 0,03 l) ;
- intrants : 125 g / 0,18 l ; bilan masse et volume conservés dans les définitions de la recette ;
- `autoSupply` source les ingrédients de `market` et utilise le dispatcher physique. Le scheduler choisit Mireille, réserve les lots, calcule A*, déplace l'objet dans le panier puis dans le buffer d'entrée ; le contrôleur de la cuisine démarre ensuite le même work order.

La galette et le résidu sont deux ItemEntity distincts, dans le vrai buffer de sortie. BUD peut récupérer les produits par l'interaction existante d'atelier ; la galette peut ensuite être vendue à l'étal avec la même commande de marché ou être mangée depuis la sacoche. La consommation utilise `executeConsumeItem`, passe l'objet à `location.kind=consumed`, ajoute l'événement `FoodConsumed` et augmente la satiété persistée de BUD. La satiété démarre à 70/100, diminue de 1,25 par heure de simulation et, à 0, accroît le stress. Les récompenses et trades legacy synchronisent la bourse BUD en unités mineures afin de garder une seule valeur d'argent.

BUD peut consommer depuis son sac, et les foyers de Basse-Rive reçoivent/consomment des repas PNJ depuis les vrais ItemEntity. La péremption est gérée. Le service de repas avec journey A* vers la table est livré en preview.20 ; l'animation d'assise complète reste à construire. Le composteur physique est livré en preview.21 et les portefeuilles partagés/achats payants des foyers en preview.22. Les clients PNJ hors foyer et le commerce multi-région restent à construire.

## Service alimentaire physique des ménages — preview.19

`PhysicalWorldState.householdFood` ajoute un service alimentaire local aux foyers de Basse-Rive, sans créer de denrées :

- `ensurePhysicalHouseholdFoodInfrastructure` groupe les résidents par domicile (permanents et itinérants hébergés), crée un `ContainerEntity` de type `shelf` par foyer, enregistre un acteur `resident:<id>` et initialise un besoin de faim/santé à partir de la communauté persistée. `position` vise le centre du meuble à l’intérieur du cottage ; `interactionPosition` vise le point d’accès à la porte. La migration des anciennes sauvegardes v14 déplace uniquement le transform du conteneur, sans toucher aux items/quantités/accès/capacités, et est idempotente.
- `buildPhysicalHouseholdFoodPlan` observe les résidents affamés, le garde-manger et les transports déjà entrants. Il ne planifie qu'un ItemEntity `food + meal` localisé dans le buffer de cuisine ou l'étal, non réservé et non périmé. Les demandes utilisent `HEMP_LOGISTICS_DISPATCHER_ID` et la même commande/dispatcher de transport ; Mireille reste le transporteur autorisé de cette tranche.
- Une livraison complète dépose le même ItemEntity dans `household-food-pantry:<home>`. Aux heures simulées 7, 13 et 19, `advancePhysicalHouseholdFood` choisit les résidents les plus affamés et consomme une unité via `executeConsumeItem`. La localisation devient `consumed`, le journal reçoit `FoodConsumed`, la faim/santé et l'historique de repas du résident évoluent.
- `advanceEconomyHour` / `advanceVillageWorld` reçoivent l'option `physicalFoodVillages:['basse_rive']` pour ne pas servir simultanément le pain/ration agrégé de l'ancien village. La faim physique devient la projection de vérité pour les résidents de Basse-Rive. Les autres villages ne sont pas migrés.
- Les recettes produisant une définition `perishable` avec `shelfLifeTicks` estampillent `foodFreshness` sur l'ItemEntity. La galette a 48 ticks de conservation. Une galette expirée est convertie en `galette_chanvre_perimee_compost`, même itemId et lot, avec événement `FoodSpoiled` ; son matériau est collectable par le dispatcher et livré au composteur physique multi-recettes ; le lot de compost produit peut être appliqué à la parcelle comme amendement.

**Portée exacte / limites :** preview.19 ajoute cinq garde-manger 3D dans les cottages ; preview.20 ajoute les journeys résidents `to-pantry → to-table → eating → returning-home`, le plateau physique, les chemins A* et une table 16 places. Le déplacement et la consommation sont autoritaires ; les animations restent procédurales et les poses assises/lever complètes restent à faire. Preview.21 ajoute un composteur physique multi-recettes : les déchets de galette, résidus de cuisine, menue paille, fines et coques sont collectés par le dispatcher puis transformés en `compost_amendement_physique`. BUD peut appliquer un vrai sac à la parcelle. Preview.22 ajoute les portefeuilles partagés des foyers et les achats autonomes payants décrits ci-dessous ; les clients PNJ hors foyers et le commerce multi-région restent à construire.


## Portefeuilles et achats autonomes des foyers — preview.22

- `PhysicalFoodHousehold.walletAccountId` référence un compte persistant dans `commerce.walletsMinorUnits`. Le compte est un acteur non spatial stable (`household-wallet:<slug>`), distinct du résident qui réalise physiquement la course.
- À la migration, un fonds d'ouverture de 800 unités mineures est prélevé une seule fois sur la trésorerie du marché coopératif et journalisé par `HouseholdWalletFunded`. Le solde, le montant initial et le marqueur de financement sont persistés ; les reprises ne refont jamais le prélèvement. Une trésorerie insuffisante ne crée pas de monnaie.
- En mode `paid-market`, le foyer cherche une annonce réelle de produit `food + meal` dont l'item est disponible, non réservé, non périmé et abordable. Si une annonce abordable existe, le planner ne la propose pas comme ration gratuite.
- Un résident disponible reçoit une `PhysicalHouseholdShoppingTrip` et suit un chemin A* jusqu'au point d'approche du marché. `buyPhysicalHempListing` n'est exécuté qu'après arrivée. `actorId` identifie le shopper, `walletAccountId` le compte débité et `itemOwnerId` le foyer propriétaire du produit.
- Le paiement, le crédit de trésorerie du marché, le retrait de la quantité d'annonce, le transfert vers le plateau et le reçu transactionnel sont idempotents. Le même ItemEntity acheté est porté par le résident puis transféré dans le garde-manger au seuil de la maison ; `HouseholdFoodDelivered` n'est émis qu'après le dépôt réel.
- En absence d'offre abordable, `allowCooperativeRations` autorise seulement des stocks coopératifs non annoncés. Les articles encore listés ne peuvent pas être détournés gratuitement. Le foyer peut basculer entre `paid-market` et `cooperative-ration` depuis le panneau du garde-manger ; le changement est bloqué durant une course déjà engagée.
- Les membres peuvent prendre et consommer un produit appartenant au foyer grâce à des délégations de transfert limitées au garde-manger et au plateau. Les autres acteurs ne gagnent pas d'accès global à cet objet.
- Limite actuelle : le portefeuille est partagé par foyer, pas encore individualisé par membre ; les achats PNJ autonomes des boutiques non alimentaires et les marchés des autres villages restent à développer.

## Monde et interaction

- Le stand est rendu dans `GreenDistrict.tsx` depuis les IDs du conteneur physique. Il possède un collider de navigation et une affordance `trade`.
- `E` à proximité ouvre le panneau de commerce physique du HUD ; il affiche les vrais lots du sac et de l'étal, les prix et la bourse.
- Les garde-manger sont rendus dans `GreenDistrict.tsx` dans les cottages de Basse-Rive, depuis `householdFood` et les IDs du conteneur physique. Les visuels d'objets sont des projections des mêmes ItemEntity.
- `E` à la porte ouvre le garde-manger par `openPhysicalHouseholdPantry`; la commande contrôle l'identité, le type `shelf` et la portée. Le HUD est une vue de lecture/inspection, pas une mutation du stock.
- Le joueur doit être à la position d'approche du stand/foyer ; les commandes déplacent BUD à sa position de contexte et la validation de portée/ligne de vue reste côté backend.
- La cuisine est ajoutée au layout de traitement ; ses buffers ont des points d'approche dédiés partagés entre rendu, A* et collisions.

## Migrations et invariants

`commerce` est un champ optionnel additif de `PhysicalWorldState`. Les sauvegardes v14 préexistantes sans commerce reçoivent un marché vide et une bourse initiale synchronisée à la monnaie legacy. Une sauvegarde qui contient déjà une bourse physique conserve celle-ci comme autorité. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` ne changent pas.

Le validateur vérifie acteurs des bourses, valeurs entières, existence des marchés et conteneurs, annonces liées à l'item et au stock du marché, quantité annoncée ≤ quantité réelle, prix, transaction et référence item. Une transaction ne fabrique aucun item. Le test couvre JSON round-trip.

## Vérifications

`npm run check:physical-household-food` couvre 30 assertions : cinq foyers, besoins persistés, garde-manger réels, migration idempotente, demande sans stock magique, transport du même ItemEntity par Mireille, dépôt, consommation PNJ, faim/repas, événement, péremption et transformation du même ID en déchet compostable. Il vérifie également que Basse-Rive ne reçoit plus son repas par le vieux compteur agrégé lorsque l'option de migration physique est active. `npm run check:physical-household-food-store` ajoute 37 assertions store/UI/save : initialisation réelle des cinq foyers, appel `advanceWorldHour`, consommation à l'heure simulée 7, projection de faim/repas vers `economy.community`, absence de second repas legacy et validation JSON du sous-schéma.


`npm run check:physical-household-purchases` valide le financement initial depuis la trésorerie, la migration idempotente et le refus de refill après un apport ultérieur, les routes A* aller/retour, l'exclusion des workers occupés, le checkout avec compte séparé, le débit/crédit, l'ownership foyer, les sauvegardes mid-trip, le retour du même ItemEntity, la livraison, la consommation par un autre membre et le fallback coopératif. `npm run check:physical-hemp-market` valide : vente partielle, changement de propriétaire, provenance, portefeuille, idempotence, réutilisation d'ID avec payload différent, achat partiel, solde insuffisant, dispatcher, livraison par Mireille, retrait atomique d'annonce au pickup, cuisine, galette, résidus et invariants après round-trip JSON.

Le test simulation strict compile les modules. Le build React/Vite, la suite Vitest complète, Netlify et le test navigateur doivent être exécutés dans un environnement avec les dépendances installées avant de qualifier le build de production.


## Compost physique et fertilité — preview.21

`physicalOrganicCompost.ts` déclare un poste de compostage avec un buffer d'entrée et un buffer de sortie. Les alternatives sont galette périmée, résidus de cuisine, menue paille, fines et coques ; une seule recette par batch utilise les mêmes buffers. Le supply planner traite toutes les alternatives, puis les PNJ déplacent les vrais stacks via A*. La maturation dure 24 ticks et produit `compost_amendement_physique` (45 g/portion) avec provenance héritée et bilan matière documenté. Le compost est collecté par BUD et appliqué à la parcelle pilote via `applyPhysicalCompostToPlot`, qui consomme l'objet, augmente `soilQuality`/`organicMatterPercent`, émet `CompostApplied` et est idempotente. La migration `organicMatterPercent` est additive pour les saves v14.

Le test `check:physical-organic-compost` exerce les cinq recettes, la concurrence avec le moulin à coques, les transports de déchets de plusieurs sources, les outputs, l'application au sol et le round-trip JSON. Le composter reste un premier point de traitement Basse-Rive, pas encore un réseau complet de composteurs par village/région.
