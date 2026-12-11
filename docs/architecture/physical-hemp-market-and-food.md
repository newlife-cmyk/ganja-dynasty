# Marché physique et cuisine chanvrière — preview.18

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

**Ne pas dire que l'aliment est consommable côté gameplay tant qu'il n'existe pas de commande d'alimentation et d'effet sur un besoin.** La demande des ménages/restaurants, le service sur table, la consommation PNJ, la péremption et la valorisation de déchets en compost restent en attente. La faim/satiété et la consommation physique du joueur BUD fonctionnent déjà.

## Service alimentaire physique des ménages — preview.18

`PhysicalWorldState.householdFood` ajoute un service alimentaire local aux foyers de Basse-Rive, sans créer de denrées :

- `ensurePhysicalHouseholdFoodInfrastructure` groupe les résidents par domicile (permanents et itinérants hébergés), crée un `ContainerEntity` de type `shelf` par foyer, enregistre un acteur `resident:<id>` et initialise un besoin de faim/santé à partir de la communauté persistée. La migration est additive et idempotente.
- `buildPhysicalHouseholdFoodPlan` observe les résidents affamés, le garde-manger et les transports déjà entrants. Il ne planifie qu'un ItemEntity `food + meal` localisé dans le buffer de cuisine ou l'étal, non réservé et non périmé. Les demandes utilisent `HEMP_LOGISTICS_DISPATCHER_ID` et la même commande/dispatcher de transport ; Mireille reste le transporteur autorisé de cette tranche.
- Une livraison complète dépose le même ItemEntity dans `household-food-pantry:<home>`. Aux heures simulées 7, 13 et 19, `advancePhysicalHouseholdFood` choisit les résidents les plus affamés et consomme une unité via `executeConsumeItem`. La localisation devient `consumed`, le journal reçoit `FoodConsumed`, la faim/santé et l'historique de repas du résident évoluent.
- `advanceEconomyHour` / `advanceVillageWorld` reçoivent l'option `physicalFoodVillages:['basse_rive']` pour ne pas servir simultanément le pain/ration agrégé de l'ancien village. La faim physique devient la projection de vérité pour les résidents de Basse-Rive. Les autres villages ne sont pas migrés.
- Les recettes produisant une définition `perishable` avec `shelfLifeTicks` estampillent `foodFreshness` sur l'ItemEntity. La galette a 48 ticks de conservation. Une galette expirée est convertie en `galette_chanvre_perimee_compost`, même itemId et lot, avec événement `FoodSpoiled` ; son matériau est disponible pour une future recette de compost.

**Portée exacte / limites :** le stock des foyers est persistant et physique côté backend, mais les garde-manger n'ont pas encore de meuble 3D interactif dans la scène. Les acteurs résidents sont enregistrés sur leur point de domicile pour les commandes alimentaires ; le trajet visuel domicile/travail/table et l'animation de repas ne sont pas encore raccordés à une state machine de navigation. Le service est une distribution coopérative depuis cuisine/étal, sans achat individuel débité au portefeuille du ménage. Le déchet organique est créé mais n'est pas encore consommé par l'atelier de compostage. Le marché dynamique et les clients autonomes restent à construire.

## Monde et interaction

- Le stand est rendu dans `GreenDistrict.tsx` depuis les IDs du conteneur physique. Il possède un collider de navigation et une affordance `trade`.
- `E` à proximité ouvre le panneau de commerce physique du HUD ; il affiche les vrais lots du sac et de l'étal, les prix et la bourse.
- Le joueur doit être à la position du stand ; les commandes déplacent BUD à sa position de contexte et la validation de portée/ligne de vue reste côté backend.
- La cuisine est ajoutée au layout de traitement ; ses buffers ont des points d'approche dédiés partagés entre rendu, A* et collisions.

## Migrations et invariants

`commerce` est un champ optionnel additif de `PhysicalWorldState`. Les sauvegardes v14 préexistantes sans commerce reçoivent un marché vide et une bourse initiale synchronisée à la monnaie legacy. Une sauvegarde qui contient déjà une bourse physique conserve celle-ci comme autorité. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` ne changent pas.

Le validateur vérifie acteurs des bourses, valeurs entières, existence des marchés et conteneurs, annonces liées à l'item et au stock du marché, quantité annoncée ≤ quantité réelle, prix, transaction et référence item. Une transaction ne fabrique aucun item. Le test couvre JSON round-trip.

## Vérifications

`npm run check:physical-household-food` couvre 26 assertions : cinq foyers, besoins persistés, garde-manger réels, migration idempotente, demande sans stock magique, transport du même ItemEntity par Mireille, dépôt, consommation PNJ, faim/repas, événement, péremption et transformation du même ID en déchet compostable. Il vérifie également que Basse-Rive ne reçoit plus son repas par le vieux compteur agrégé lorsque l'option de migration physique est active. `npm run check:physical-household-food-store` ajoute 13 assertions store/save : initialisation réelle des cinq foyers, appel `advanceWorldHour`, consommation à l'heure simulée 7, projection de faim/repas vers `economy.community`, absence de second repas legacy et validation JSON du sous-schéma.


`npm run check:physical-hemp-market` valide : vente partielle, changement de propriétaire, provenance, portefeuille, idempotence, réutilisation d'ID avec payload différent, achat partiel, solde insuffisant, dispatcher, livraison par Mireille, retrait atomique d'annonce au pickup, cuisine, galette, résidus et invariants après round-trip JSON.

Le test simulation strict compile les modules. Le build React/Vite, la suite Vitest complète, Netlify et le test navigateur doivent être exécutés dans un environnement avec les dépendances installées avant de qualifier le build de production.
