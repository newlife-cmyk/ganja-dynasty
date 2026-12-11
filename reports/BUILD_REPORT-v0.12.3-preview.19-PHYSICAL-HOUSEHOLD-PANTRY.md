# Build report — Ganja Dynasty 0.12.3-preview.19

## Livraison

- Base : `0.12.3-preview.18`, commit `ed291c13582f6c71c50517002366532f4ee4833a`.
- Branche conservée : `feature/playcanvas-engine-migration-preview14`; le hash exact du commit est fourni dans le `COMMIT.txt` compagnon à la livraison.
- Tranche : meubles de garde-manger 3D, affordance d'inspection et panneau HUD lié aux conteneurs physiques.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés. Aucun nouveau champ persistant ; `activePhysicalPantryId` est un état d'interface réinitialisé à `null` lors du chargement.

## Modifications réelles

### `src/world/GreenDistrict.tsx`

- Ajout de `PhysicalHouseholdPantries`, projection d'un meuble dans chacun des cinq cottages de Basse-Rive.
- Résolution `homeName -> VILLAGE_BUILDINGS` dans le module partagé `physicalHouseholdPantryLayout.ts`, avec pivot, yaw et échelle réels du cottage. `ContainerEntity.position` vise le meuble réel et `interactionPosition` reste au seuil pour les transporteurs.
- Chaque groupe de meuble référence le `household.id`, le `ContainerEntity.id` et l'affordance `inspect/open`.
- Les visuels des denrées ne sont instanciés qu'à partir des `itemIds` contenus dans le garde-manger et conservent le `ItemEntity.id` dans `userData`.
- Un `RigidBody` fixe avec `CuboidCollider` matérialise le volume du meuble ; le point de transport reste au seuil de la maison.
- La touche `E` à proximité du point d'approche appelle `openPhysicalHouseholdPantry` sur le foyer le plus proche.

### `src/simulation/physicalHouseholdPantryLayout.ts` / `physicalHouseholdFood.ts`

- Un seul mapping `homeName -> VILLAGE_BUILDINGS` produit la position physique du meuble et son transform réel ; renderer et backend partagent ce placement.
- Les garde-manger déjà présents en sauvegarde v14 (preview.18, position au seuil) sont migrés vers le meuble intérieur. La migration conserve IDs, quantités, `itemIds`, accès et capacités, et passe à l’identique au second appel.
- Le point d’accès/transport reste séparé à la porte. Le plan de repas classe les sources par distance au point d’accès, pas au meuble intérieur.

### `src/simulation/physicalWorldCore.ts`, `physicalWorldCommands.ts`, `physicalWorldSpatial.ts`, `physicalHaulingScheduler.ts`

- Les commandes de transfert, la validation d'affectation du dispatcher et le dernier point de trajet utilisent désormais `interactionPosition ?? position` comme cible d'approche.
- `position` reste la vraie position du conteneur ; `interactionPosition` est le point accessible pour prendre/déposer. Ce contrat évite de demander à Mireille d'atteindre un meuble derrière les murs.

### `src/core/store.ts`

- Ajout d'un état d'interface non persistant `activePhysicalPantryId`.
- `openPhysicalHouseholdPantry` vérifie que le conteneur existe, est de type `shelf`, appartient à un foyer enregistré et que BUD est dans sa portée.
- Ouverture/fermeture n'ajoute, ne retire, ne transfère et ne consomme aucun ItemEntity.
- `hydrate` réinitialise l'ID du panneau à `null`; aucune migration de sauvegarde n'est requise.

### `src/ui/HUD.tsx` / `src/ui/styles.css`

- Ajout d'une fenêtre d'inspection des habitants et des denrées physiques : faim, santé, repas consommés/manqués, ItemEntity, quantité, lot, qualité, condition et fraîcheur restante.
- Fermeture par bouton, clic extérieur ou Escape.
- Le HUD lit `PhysicalWorldState`; il ne modifie pas les conteneurs.

### Skills et docs

- Nouveau skill `physical-household-pantries-and-meal-service`.
- Index porté à 32 skills.
- `MEMORY.md`, `NEXT_TASK.md`, `CHANGELOG.md`, `SKILLS_REFERENCE.md` et les contrats de l'économie alimentaire mis à jour.

## Validations exécutées

| Vérification | Résultat |
|---|---:|
| `check:physical-household-food-store` | 25 assertions |
| `check:physical-household-food` | 30 assertions |
| `check:physical-world-core` | 50 assertions |
| `check:physical-world-commands` | 142 assertions |
| Boucle réparation Basse-Rive | 62 assertions |
| Transport physique | 62 assertions |
| Transport store | 23 assertions |
| Dispatcher multi-PNJ | 11 assertions |
| Approvisionnement atelier | 27 assertions |
| Agriculture | 47 assertions |
| Agriculture store | 41 assertions |
| Filière graines | 33 assertions |
| Marché physique | 39 assertions |
| TypeScript strict simulation | OK |
| Syntaxe TSX `GreenDistrict`, `HUD` + store (transpileModule) | OK |
| Render integrity | 43 assertions |
| Layout logistique | 4 quais validés |
| Skills | 32 valides |
| Liens Markdown | 241 liens / 140 fichiers / 0 cassé |
| Contrat de version | 5/5 |
| `git diff --check` | OK |

Le test métier contient aussi la migration d’une ancienne position porte vers la position du meuble, la conservation du même ItemEntity et l’idempotence. Le test store contient notamment : ID arbitraire refusé, interaction hors portée refusée, interaction proche acceptée, panneau rattaché au vrai `ContainerEntity`, stock inchangé, fermeture, mapping des cinq domiciles, collider présent, affordances et projection ItemEntity/HUD.

## Limites / blocages

- `npm run build` a été tenté et échoue parce que les dépendances front ne sont pas installées dans l'environnement (`zustand`, `react`, `three`, `vite`, `@vitejs/plugin-react`). Les nombreux `implicit any` signalés dans `store.ts` sont une cascade de l'absence des types Zustand.
- Pas de `node_modules`, pas de lockfile dans l'archive d'entrée ; installation non exécutée pendant cette tranche.
- Vitest, Netlify et navigateur réel non exécutés. La transpilation TSX valide uniquement la syntaxe, pas le typage complet ni la scène visuelle au runtime.
- Le placement des meubles est relié aux cinq cottages par mapping déterministe, mais doit encore être observé en navigateur pour confirmer l'absence de chevauchement visuel avec chaque aménagement intérieur.
- Les PNJ ne marchent pas encore jusqu'aux foyers/tables avant `FoodConsumed`; le service alimentaire backend actuel garde sa consommation sur les horaires simulés. Wallets/achats autonomes et composteur ne sont pas encore raccordés.

## Décision suivante

La prochaine tranche doit synchroniser l'état de présence du résident, la state machine de déplacement A* et l'événement `FoodConsumed` : un habitant ne consomme qu'après arrivée à un point de repas réservé. Ensuite : budget et paiement autonome du foyer, composteur, puis la filière des tiges.
