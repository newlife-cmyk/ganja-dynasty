# Build report — v0.12.3-preview.24

## Résumé

Livraison d'une verticale de commerce physique non alimentaire pour les foyers. La feature s'appuie sur le backend physique déjà présent (marchés, ItemEntity, ContainerEntity, wallets et commandes transactionnelles) plutôt que d'ajouter un inventaire économique parallèle.

## Code livré

### Simulation

- `physicalHouseholdGoods.ts` : deuxième marché Basse-Rive, stock et propriétaire distincts, conteneurs des cinq foyers, paniers PNJ, besoin par catégorie/taille, dispatch A*, trajet aller/retour, achat sur arrivée, dépôt dans le coffre et événements métier.
- `physicalHouseholdGoodsPricing.ts` : classification par tags et pricing integer-minor-unit pour qualité/saison.
- `physicalWorldCore.ts` : metadata optionnelle market/listing/transaction, événements, trips et household state avec validations ; aucune hausse de `schemaVersion`.
- `physicalHempCommerce.ts` : snapshots listing/transaction des valeurs de base, qualité, saison et coefficients BP ; compatibilité avec le marché fixe existant.
- `physicalWorldAutomation.ts`, `physicalHouseholdFood.ts`, `physicalHaulingScheduler.ts` : advancement sur tick et exclusion des acteurs déjà engagés.

### Store, rendu et sauvegarde

- `core/store.ts` : initialisation/hydratation idempotente du marché goods et routage des ventes BUD.
- `saveGame.ts` : hydration additive et vérification de l'état des biens des foyers sans modifier `SAVE_VERSION=14`.
- `HUD.tsx` : ventes BUD, offres, estimations qualité/saison, historique, conteneurs et trajets.
- `GreenDistrict.tsx` : interaction `E`, étal goods distinct et projection des coffres selon les ItemEntity présents.
- `styles.css` : style du panneau historique.

### Tests et documentation

- Ajout de `verify-physical-household-goods.mjs` (45 assertions) et `verify-physical-household-goods-store.mjs` (16 assertions).
- Mise à jour du test `verify-physical-agriculture-store.mjs` pour vérifier que l'huile réelle produite par la presse se vend au magasin des foyers.
- Ajout de deux scripts package et intégration dans `check:all`.
- Mise à jour du skill wallet/shopping, architecture, backlog, mémoire, next task, CHECKS, changelog, release notes.

## Résultats de vérification

| Contrôle | Résultat |
|---|---:|
| Household goods domain | 45 assertions — PASS |
| Household goods store | 16 assertions — PASS |
| Household purchases | 39 assertions — PASS |
| Household food | 142 assertions — PASS |
| Household food store | 37 assertions — PASS |
| Agriculture store / oil route | 41 assertions — PASS |
| Hemp seed chain | 33 assertions — PASS |
| Hemp market | 39 assertions — PASS |
| Hauling scheduler | 11 assertions — PASS |
| Organic compost | 29 assertions — PASS |
| Agriculture | 47 assertions — PASS |
| Villager meal pose | 105 assertions — PASS |
| Strict simulation TypeScript | PASS |
| HUD and GreenDistrict TSX transpilation | PASS |
| Version contract | 5/5 — PASS |
| Agent skills | 34 — PASS |
| Markdown local links | 243 — PASS |
| Three.js render integrity | 43 — PASS |
| Adaptive graphics | 28 — PASS |
| Visual animation budget | 13 — PASS |
| PlayCanvas migration | 42/42 — PASS |

## Limites connues

- `node_modules/` n'est pas présent ; aucune suite Vitest complète ni build `tsc -b && vite build` n'a été exécuté avec le vrai arbre de dépendances.
- Aucun build Netlify ou run navigateur n'a été exécuté. La vérification TSX est une transpilation syntaxique, pas une validation des types React/R3F.
- Les catégories outillage, vêtement, textile et matériaux sont prêtes à recevoir des lots, mais toutes leurs chaînes de production/work orders ne sont pas encore présentes. Seuls les véritables lots créés ou apportés peuvent être vendus ; la presse existante fournit notamment l'huile de chanvre.
- Les simulations d'acceptance sont headless et déterministes ; elles ne certifient pas les performances graphiques ni le comportement visuel temps réel.

## Compatibilité

- Git parent : preview.23 `511e4dba3d02aa15d4add35530fe60c38ac9e284`.
- Branche préservée : `feature/playcanvas-engine-migration-preview14`.
- `SAVE_VERSION=14` ; `physicalWorld.schemaVersion=1`.
