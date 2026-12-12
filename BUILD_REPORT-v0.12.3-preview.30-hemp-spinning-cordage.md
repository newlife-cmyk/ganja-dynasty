# Build report — Ganja Dynasty v0.12.3-preview.30

## Base et contrat

- Base : Git HEAD preview.29, commit `e4b42ddd8e5376d74a30680c59fa69a58f2906ad`.
- Branche : `feature/playcanvas-engine-migration-preview14`.
- Version déclarée : `0.12.3-preview.30`.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` conservés.
- Le renderer de jeu reste Three.js/React Three Fiber ; le laboratoire PlayCanvas demeure isolé.

## Implémentation

- Ajout de deux postes `PhysicalWorkstation`: `basse-rive-hemp-yarn-spinner` et `basse-rive-hemp-cordage-twister`, avec buffers `ContainerEntity` bornés et vides, politiques de supply et recettes alternatives.
- Ajout d'exigences `hempFiberRequirement` validées dans le noyau physique. Les exigences filtrent les items à l'allocation de recette, lors du choix automatique, dans les plans de ravitaillement et au dépôt manuel du store.
- Le fil fin est réservé aux longues fibres grade A avec P10 ≥ 300 mm, moyenne ≥ 400 mm, humidité ≤ 15 %, hurd ≤ 1,5 %, fines ≤ 1,5 %. Le fil standard consomme le grade B avec des seuils distincts.
- Sorties profils `hempYarnProfile` et `hempCordageProfile`, avec validation dans le noyau. Les cordages nécessitent deux lots de fil compatibles ; aucune recette de retordage ne consomme de fibre brute.
- Ajout des IDs physiques de fils, cordages et déchets, prix d'achat/vente, et projection 3D pour les machines et produits.

## Vérifications exécutées

| Vérification | Résultat |
|---|---:|
| `verify-physical-hemp-stalk-chain.mjs` | 166 assertions |
| `verify-physical-household-goods.mjs` | 52 assertions |
| `verify-physical-household-goods-store.mjs` | 21 assertions |
| `verify-physical-workstation-supply.mjs` | 27 assertions |
| `verify-physical-hauling-scheduler.mjs` | 11 assertions |
| `verify-physical-world-core.mjs` | 50 assertions |
| `verify-physical-world-commands.mjs` | 142 assertions |
| `verify-physical-household-purchases.mjs` | 39 assertions |
| `verify-physical-agriculture.mjs` | 47 assertions |
| `verify-physical-agriculture-store.mjs` | 41 assertions |
| `verify-physical-hemp-seed-chain.mjs` | 33 assertions |
| `verify-physical-hemp-market.mjs` | 39 assertions |
| `verify-physical-household-food.mjs` / store | 142 / 37 assertions |
| `verify-physical-organic-compost-workers.mjs` / water | 36 / 22 assertions |
| `verify-basse-rive-physical-courier.mjs` / courier store flow | 62 / 24 assertions |
| `verify-villager-meal-pose.mjs` | 105 assertions |
| TypeScript strict simulation | passed |
| Version contract | 5/5 |
| Skills validation | 34 skills passed |
| Documentation links | 246 links / 166 Markdown files, 0 broken |
| Asset validation | passed (GLB/PBR references and PNG decoding) |
| Startup preload contract | 43 passed |
| PlayCanvas migration contract | 42/42 |
| Render integrity | 43 passed |
| Graphics quality / adaptive graphics | 22 / 28 passed |
| Animation budget / runtime diagnostics | 13 / 76 passed |

La chaîne de tiges a produit 31 transports A* pour deux lots de récolte ; deux filatures A et un cordage fin sont terminés. Les fixtures de grade B valident le chemin standard, et le grade C est rejeté. La masse finale des coproduits du champ reste à 0,720 kg pour deux lots secs de 0,360 kg chacun.

## Validation restante / environnement

- Le build complet de l'application n'est pas déclaré validé : l'archive source ne contient ni `node_modules`, ni lockfile. Les paquets React, Three/R3F/Rapier, Zustand, Vite, plugin Vite React et Vitest ne sont pas résolus.
- `npm test`, `npm run build`, le build Netlify et le test navigateur/WebGL sont donc non certifiés dans cet environnement.
- Les tests exécutés sont ciblés et headless ; ils valident les modules simulation et les flux déterministes, pas le comportement graphique final dans un vrai navigateur.
