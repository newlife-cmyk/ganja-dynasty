# Build report — Ganja Dynasty 0.12.3-preview.18

## Résumé

Preview.18 ajoute un service de repas physique aux foyers de Basse-Rive. Il ne crée aucun stock gratuit : les demandes de repas sont émises uniquement à partir d'ItemEntity réellement présents dans le buffer de sortie de la cuisine ou dans le stock du marché coopératif. Le dispatcher existant affecte Mireille, qui prend le même objet, le transporte dans son panier et le dépose dans le garde-manger physique du foyer.

À 7h, 13h et 19h de simulation, le service tente de faire consommer un repas par les résidents qui ont suffisamment faim et pour lesquels un ItemEntity `food + meal` existe dans le garde-manger. La commande `executeConsumeItem` effectue le transfert terminal ; l'événement `FoodConsumed` est ajouté et les besoins `hunger`, `health`, le nombre de repas et les repas manqués sont persistés.

## Changements

- Nouveau `src/simulation/physicalHouseholdFood.ts` : migration/idempotence de cinq foyers, conteneurs pantry, acteurs résidents, plan de ravitaillement, consommation, péremption et transformation en matière organique.
- `PhysicalWorldState.householdFood` : sous-schéma optionnel et additif.
- `ItemDefinition.shelfLifeTicks` / `nutrition` et `ItemEntity.foodFreshness` : la recette horodate l'item en sortie du work order.
- Galette de chanvre : 48 ticks de conservation et 28 points de nutrition. Les définitions `food + perishable` expirées sont converties en définitions `denree_perimee_*` de même masse/volume/maxStack, en conservant itemId, lot et provenance.
- `FoodSpoiled` journalise l'expiration. Si l'item était annoncé sur le marché, son listing est retiré dans la même mutation et la version du marché progresse.
- `physicalWorldAutomation.ts` ajoute les demandes de repas au dispatcher déjà utilisé par les ateliers ; les pantries sont des destinations spatiales autorisées.
- `economy.ts` et `villages.ts` permettent de désactiver le service agrégé pour Basse-Rive ; le store active cette option et projette les besoins physiques vers `economy.community.residents`.
- `store.ts` initialise les pantries et appelle le service sur `advanceWorldHour`. `saveGame.ts` et `hydrate` appliquent la migration additive.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` conservés.
- 2 outils de vérification ajoutés et branchés dans `check:all`.

## Tests exécutés

| Contrôle | Résultat |
|---|---:|
| `check:physical-household-food` | 26 assertions |
| `check:physical-household-food-store` | 13 assertions |
| `check:physical-hemp-market` | 39 assertions |
| `check:physical-hemp-seed-chain` | 33 assertions |
| `check:physical-world-core` | 50 assertions |
| `check:physical-world-commands` | 142 assertions |
| `check:physical-courier` | 62 assertions |
| `check:physical-courier-store` | 23 assertions |
| `check:physical-hauling-scheduler` | 11 assertions |
| `check:physical-workstation-supply` | 27 assertions |
| `check:physical-agriculture` | 47 assertions |
| `check:physical-agriculture-store` | 41 assertions |
| `check:simulation-types` | TypeScript strict OK |
| `check:skills` | 31 SKILL.md valides |
| `check:docs` | liens Markdown locaux valides |
| `check:version` | 5/5 |
| `git diff --check` | OK |

`check:skills` a expiré pendant une chaîne de tests longue lors d'une première tentative, puis a été relancé isolément et a réussi. `check:docs` a été relancé après la création du présent rapport : 240 liens locaux valides dans 139 fichiers Markdown.

## Limites explicites

- Le garde-manger est un `ContainerEntity` persisté mais n'a pas encore de meuble 3D interactif dans la scène.
- Les acteurs de résidents sont ancrés au point de domicile pour cette tranche. Leur trajet visuel vers un repas, l'aller-retour travail/domicile et l'animation de consommation ne sont pas encore pilotés par une machine d'état de navigation.
- La distribution est une ration coopérative depuis le stock de cuisine/étal ; le portefeuille individuel du ménage n'est pas encore débité. Les achats autonomes des PNJ ne sont pas implémentés.
- Les déchets périmés sont des matériaux compostables physiques, mais le composteur n'est pas encore raccordé.
- Vite/Vitest/Netlify/navigateur non validés : `node_modules` absent, `npm run build` échoue dès l'import de `zustand` et les dépendances React/Three/Vite manquent. Aucun rendu navigateur n'est revendiqué.
