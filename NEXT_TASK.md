# NEXT TASK — rendre les foyers visibles et autonomes, puis étendre les tiges

**Build de continuation courant :** `0.12.3-preview.18`.

## Base exacte

- Archive parent : `ganja-dynasty-v0.12.3-preview.17-hemp-market-food-with-git.zip`.
- Branche : `feature/playcanvas-engine-migration-preview14` ; continuer depuis la HEAD preview.18 de cette branche, sans recréer un dépôt ni changer de branche.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` ; `householdFood`, fraîcheur et garde-manger sont des extensions physiques optionnelles/additives.

## Verticale maintenant exécutée — services alimentaires physiques

- `PhysicalWorldState.householdFood` regroupe les résidents Basse-Rive (dont les itinérants hébergés) par domicile et stocke leur faim/santé/repas.
- Chaque foyer a un `ContainerEntity` de garde-manger ouvert, capacités poids/volume/emplacements et point d'approche ; aucun aliment n'est créé gratuitement par la migration.
- Les besoins élevés génèrent une demande depuis un ItemEntity `food + meal` situé réellement dans le buffer cuisine ou l'étal. La demande est dispatchée à Mireille comme les autres transports. Le même item est pris au dépôt, porté dans le panier, puis livré au garde-manger.
- À 7h, 13h ou 19h simulées, un résident consomme une vraie unité du garde-manger via `executeConsumeItem`; `FoodConsumed` est enregistré et le besoin physique s'actualise.
- Basse-Rive est retirée du service de pain/rations agrégé legacy pour éviter double comptage. Les besoins physiques sont projetés dans `economy.community.residents`; les autres villages restent sur l'ancien système.
- `shelfLifeTicks`, `nutrition` et `ItemEntity.foodFreshness` sont gérés ; les galettes expirées deviennent un intrant organique compostable avec le même itemId/lot et l'événement `FoodSpoiled`.
- Tests `check:physical-household-food` : 26 assertions ; `check:physical-household-food-store` : 13 assertions, raccordement `advanceWorldHour`/projection communauté. TypeScript simulation strict, tests physiques ciblés, skills/docs/version passés (détails au rapport de build).

## Priorité A — rendre le service visible et réellement incarné

1. Construire le meuble/garde-manger 3D lié au `pantryContainerId`, projeter les mêmes itemIds sur ses étagères et ajouter une affordance `open/inspect` qui déclenche une commande store (pas de mutation mesh).
2. Raccorder les résidents à une state machine de déplacement vers les repas : horaires, lieu de travail, domicile ou taverne, points d'accès et trajectoire A*. Aucun acteur résident ne doit être logiquement à la maison pendant que son avatar est ailleurs.
3. Ajouter un service de repas/taverne avec table/portion, siège, réception, animation de prise et consommation ; la consommation se produit seulement après arrivée et accès validés.
4. Créer un vrai portefeuille/compte par foyer, commandes alimentaires, achat au comptoir ou livraison, débit/crédit idempotent et journal économique. Tant que non fait, le service actuel reste une distribution coopérative gratuite depuis stocks communs.
5. Connecter déchets de cuisine et galettes périmées à un composteur physique avec réservation, temps de compostage, perte/évaporation documentée et amendement ItemEntity.
6. Étendre recettes alimentaires : cœurs, huile, beurre/purée, tourteau/farine protéinée, coques/farine fibreuse, boissons et cuisine ; vérifier masse, allergènes/qualité, conservation et besoins nutritifs sans promesse médicale.

## Priorité B — filière complète des tiges

`tige_chanvre_fraiche → séchage/rouissage → tige_chanvre_seche → teillage → fibre_longue + fibre_courte + chènevotte + poussière/fines`.

- Créer les ateliers, buffers, machines, recettes, conteneurs de sortie et points d'accès réels.
- Transporter avec le même dispatcher/work orders et les mêmes ItemEntity ; utiliser un ou plusieurs travailleurs selon la charge, avec charrette lorsque la charge dépasse panier/sac.
- Fibre longue → fil, toile, corde, vêtements ; fibre courte → papier/non-tissé ; chènevotte → isolation, chaux-chanvre, panneaux, litière, substrat ; poussière/fines → papier, compost ou biomasse selon spécification.
- Migrer compostage, papeterie, textile, vêtements et construction dans la même tranche que leurs consommateurs, marchés, exports et sauvegardes pour éviter deux autorités parallèles.
- Enregistrer humidité, qualité, variété, lots parents, pertes déclarées et coproduits ; protéger les réserves de semences.

## Tests requis à chaque tranche

`check:physical-household-food`, `check:physical-household-food-store`, `check:physical-hemp-market`, `check:physical-hemp-seed-chain`, `check:physical-agriculture-store`, `check:physical-workstation-supply`, `check:physical-hauling-scheduler`, `check:physical-world-core`, `check:physical-world-commands`, `check:simulation-types`, `check:skills`, `check:docs`, `check:version` et les tests Vitest/build navigateur lorsque dépendances rétablies.

## Garde-fous

- Pas de stock magique, de repas gratuit créé par besoin, de téléportation, de double consommation ou de monnaie flottante.
- Un garde-manger doit être visible, inspectable et lié à son container ; un résident doit arriver à un lieu valide avant de consommer.
- Un produit périmé devient une matière réelle traçable, pas une suppression.
- Le renderer/UI restent des projections de `PhysicalWorldState`; `useFrame` ne fait jamais progresser le besoin, la péremption, le paiement ou la production.
- Ne pas déclarer AAA, build de production ou gameplay complet sur la base de tests headless uniquement.

---

# HISTORIQUE — plan de développement preview.17

**Build de continuation courant :** `0.12.3-preview.17`.

## Base exacte

- Archive parent : `ganja-dynasty-v0.12.3-preview.16-hemp-seed-industry-with-git.zip`.
- Parent Git : reprendre la HEAD de la branche `feature/playcanvas-engine-migration-preview14` incluse dans l'archive.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` ; `PhysicalWorldState.commerce` est une extension optionnelle additive.

## Verticale effectivement intégrée en preview.17

- Étal coopératif physique Basse-Rive et conteneur market réel.
- Bourses actor et trésorerie market en unités monétaires entières, transactions/fingerprints idempotents.
- Vente producteur depuis la sacoche : transfert du même lot, split si nécessaire, changement de propriété, provenance conservée, paiement prélevé sur la trésorerie et création d'annonce.
- Achat client : transfert du même lot vers son conteneur, transfert de propriété, débit/crédit et mise à jour de l'annonce.
- Tout départ d'un lot du conteneur market, y compris un pickup de transporteur pour une recette, réduit/supprime l'annonce dans le commit du transfert.
- Stand 3D, collision/navigation, affordance `trade`, interaction `E` et panneau HUD dédié affichant articles physiques/prix/bourse.
- Sept stations graines, dont cuisine chanvrière : huile + farine protéinée + farine de coques → galette chanvre + résidus organiques, bilan masse/volume conservé.
- Cuisine approvisionnée depuis le marché par le plan de supply, dispatcher et Mireille ; la machine produit automatiquement sur ticks. BUD peut ramasser la galette.
- Skill canonique ajouté : `physical-hemp-food-and-market` (31 skills).

## Tests ciblés à exécuter

- `npm run check:physical-hemp-market`
- `npm run check:physical-hemp-seed-chain`
- `npm run check:physical-agriculture-store`
- `npm run check:physical-workstation-supply`
- `npm run check:physical-hauling-scheduler`
- `npm run check:physical-world-core`
- `npm run check:physical-world-commands`
- `npm run check:simulation-types`
- `npm run check:skills`, `npm run check:docs`, `npm run check:version`

## Prochaine priorité A — services alimentaires réels

1. Ajouter demandes et réserves de consommation par ménage/restaurant sans utiliser les vieux stocks agrégés comme source parallèle.
2. Ajouter un transport du buffer cuisine vers réserve/étagère de foyer ou table de restaurant ; la livraison ne doit être validée qu'une fois le plat dans le vrai conteneur du ménage/restaurant.
3. BUD peut déjà consommer une galette physique avec événement `FoodConsumed` et satiété persistée. Étendre maintenant le même contrat de consommation aux habitants et ménages, avec un besoin de faim propre par résident.
4. Ajouter péremption/fraîcheur par tick ; les aliments expirés deviennent une matière organique avec filière compost ou rebut.
5. Brancher les produits graines aux recettes aval réelles : boulangerie, plats, boissons, huiles alimentaires, savon/baume/soin (sans fausse allégation médicale) ; chaque branche garde une définition unique et un bilan matière.
6. Ajouter une simulation de clientèle et prix dynamiques : demande, saisonnalité, qualité, pénurie, concurrence, contrats et export, sans marchandises téléportées.

## Prochaine priorité B — toute la tige

`tige_chanvre_fraiche → séchage/rouissage → tige_chanvre_seche → teillage → fibre_longue + fibre_courte + chènevotte + poussière/fines`.

- Créer les ateliers, buffers, machines, recettes et colis physiques.
- Recruter/affecter travailleurs via la même workforce autonome ; Mireille ou autre résident prend le même lot, marche, charge le chariot si utile, livre et revient.
- Valoriser fibre longue en fil/toile/corde/vêtement ; fibre courte en papier/non-tissé ; chènevotte en isolation/chaux-chanvre/panneaux/litière/substrat ; fines en papier/compost/biomasse selon qualité.
- Migrer compostage, paper mill, textile et construction sur les mêmes ItemEntity avant de retirer un stock legacy.
- Préserver masse, humidité, qualité, lot parent, pertes déclarées et coproduits.

## Garde-fous

- Pas de stock magique, de téléport, de double autorité ou de mutation économique dans le renderer.
- Distinguer système conçu, code présent, test headless, test du store, build Vite/Netlify et test navigateur.
- Toute commande sensible a un identifiant stable, un fingerprint, une mutation atomique et un retry sans effet secondaire.
- Les workers ne prennent que des ressources accessibles, non réservées, physiquement localisées et compatibles avec la capacité/chemin.
- Pas de refonte destructive du moteur ou du save format dans ce chantier ; préserver l'historique Git de la branche existante.
