# NEXT TASK — faire marcher les habitants jusqu'aux repas, puis relier les foyers à l'économie

**Build de continuation courant :** `0.12.3-preview.19`.

## Base exacte

- Archive parent : `ganja-dynasty-v0.12.3-preview.18-physical-household-food-with-git.zip`.
- Parent de la tranche : `ed291c13582f6c71c50517002366532f4ee4833a`. HEAD courant : preview.19, commit `feat: add physical household pantries and inspection`, sur `feature/playcanvas-engine-migration-preview14`.
- Reprendre cette HEAD preview.19 ; préserver `.git`, la branche et les commits. Ne pas repartir d'une ancienne archive ni réinitialiser le dépôt.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`; aucun bump de format n'est nécessaire. `ensurePhysicalHouseholdFoodInfrastructure` met à jour de façon additive et idempotente les positions legacy de conteneurs, sans toucher aux stocks.

## Verticale exécutée — garde-manger 3D inspectable

- `PhysicalHouseholdPantries` dans `src/world/GreenDistrict.tsx` projette cinq meubles dans les cottages de Basse-Rive. La maison est résolue par `homeName` et `VILLAGE_BUILDINGS` ; le pivot et l'échelle sont partagés avec le cottage.
- Chaque meuble expose `entityId` foyer, `containerId` physique et affordances `inspect/open`. Les meshes de denrées sont produits à partir des `itemIds` du vrai `ContainerEntity` et conservent le `entityId` du vrai `ItemEntity`.
- `E` à proximité de l'approche de la porte appelle `openPhysicalHouseholdPantry(containerId, position)`. La commande vérifie l'appartenance à `householdFood`, `kind === 'shelf'` et la portée de BUD.
- Le HUD affiche les résidents, faim/santé, repas consommés/manqués, ItemEntity, quantités, lots, qualité, condition et fraîcheur. Escape, clic extérieur ou × ferment le panneau. Ouvrir/fermer ne touche à aucun stock.
- `check:physical-household-food-store` inclut des tests d'ID invalide, portée, ouverture, lecture sans mutation, fermeture et projections GreenDistrict/HUD.

## Priorité A — trajet et consommation des habitants en 3D

1. Ajouter une state machine par résident (`home`, `to-meal`, `eating`, `to-work`, `working`, `to-home`) planifiée sur le tick/horloge simulée ; l'avatar ne peut pas consommer tant qu'il n'a pas atteint un point d'approche accessible.
2. Réutiliser A* piéton et les points d'accès bâtiment/table/garde-manger ; aucune navigation dans `useFrame`. Le renderer interpole un plan déjà validé, comme le trajet travail actuel.
3. Raccorder chaque résidence à une position d'approche du meuble, puis ajouter taverne/table de repas comme destinations alternatives. Réserver place/portion afin d'éviter que plusieurs PNJ consomment le même objet.
4. L'événement `FoodConsumed` doit provenir de l'arrivée et de la commande autoritaire, pas de l'animation. Si route bloquée, absence ou table pleine : repas manqué journalisé, nourriture conservée.
5. Ajouter animations de prise, assise et consommation comme projections du state métier, sans modifier la faim dans le renderer.

## Priorité B — économie réelle des foyers

- Portefeuille par foyer, budget quotidien, demande alimentaire pondérée par faim, âge, préférence, prix et qualité.
- Commande d'achat ou contrat de ration, réservation des items et du budget, paiement entier minor units idempotent, transfert de propriété et livraison depuis marché/cuisine.
- Maintenir l'aide coopérative comme politique explicite de foyer ; ne jamais nourrir gratuitement en plus des quantités déjà livrées.

## Priorité C — recyclage et filière des tiges

- Relier `galette_chanvre_perimee_compost` et `residu_organique_cuisine` à un composteur physique : buffers, contamination, rapport C/N abstrait, durée, pertes, maturation et sortie amendement ItemEntity.
- Développer la branche tiges `fraîche → séchage/rouissage → sèche → teillage → fibre longue + fibre courte + chènevotte + poussières/fines`.
- Brancher les sorties au textile, corde, papier, matériaux, isolation, litière, substrat, compost et marchés avec la même autorité ItemEntity.

## Tests requis à chaque tranche

`check:physical-household-food`, `check:physical-household-food-store`, `check:physical-hemp-market`, `check:physical-hemp-seed-chain`, `check:physical-agriculture-store`, `check:physical-workstation-supply`, `check:physical-hauling-scheduler`, `check:physical-world-core`, `check:physical-world-commands`, `check:simulation-types`, `check:skills`, `check:docs`, `check:version` et Vitest/build/runtime navigateur quand les dépendances seront restaurées.

## Garde-fous

- Pas de stock magique, de repas gratuits implicites, de téléportation ou de double consommation.
- L'ouverture d'un meuble est une commande vérifiée ; HUD et meshes ne modifient jamais directement le monde.
- Un résident ne mange qu'après arrivée à un point de repas réservé ; `useFrame` n'avance ni besoins, ni recettes, ni paiements.
- Toute dégradation/perte possède un bilan matière et un événement ; déchets et coproduits restent traçables.
- Ne pas déclarer build de production ou runtime navigateur certifié sur tests headless seuls.
