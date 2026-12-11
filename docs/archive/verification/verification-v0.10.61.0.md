# Rapport de vérification — Ganja Dynasty v0.10.61.0

Date : 9 décembre 2026  
Nom du projet : `ganja-dynasty`  
Version : `0.10.61.0`  
Schéma de sauvegarde : `SAVE_VERSION = 12` (inchangé)

## Résumé de la tranche

La v0.10.61.0 ajoute un créneau de réassort marchand à Val-Morne. Tess, herboriste, peut approvisionner l'étal à 9 h lorsqu'aucun marchand n'est présent dans le village. Ses fabrications de savon à 8 h et 14 h et de baume à 10 h sont conservées. Le réassort utilise le planificateur pondéré et le pont atelier/ledger existants, protège les réserves et limite chaque lot à trois unités.

Le runner annuel reprend maintenant les checkpoints entre plusieurs invocations de commandes. Les rapports distinguent le nombre total d'invocations (`runnerInvocations`), le nombre cumulé de chunks (`executionChunks`) et les chunks de la dernière invocation (`chunksInFinalInvocation`).

## Audits économiques intégrés

| Mesure | J120 | J365 |
|---|---:|---:|
| Repas servis / attendus | 13 320 / 13 320 | 40 515 / 40 515 |
| Pénuries | 0 | 0 |
| Santé minimale | 100 | 100 |
| Habitants permanents satisfaits | 37 / 37 | 37 / 37 |
| Achats / ventes | 24 | 52 |
| Clients uniques | 9 | 9 |
| Recettes marchandes | 73 jetons | 157 jetons |
| Arriérés salariaux | 0 | 0 |
| Crédits commerciaux ouverts | 41 jetons au checkpoint | 0 à la clôture |
| Écart monétaire | 0 | 0 |

À J365, les ventes par village sont : Val-Morne 23 ventes / 74 jetons; Basse-Rive 28 / 79; Hautes-Tiges 1 / 4. Le marché de Val-Morne passe donc de zéro vente dans le scénario précédent à 23 ventes grâce au créneau de Tess.

Les 4 385 tentatives sans achat annuelles correspondent à des tentatives répétées (4 205 ruptures et 180 refus pour budget insuffisant), et non à un nombre de clients distincts. Les marchés restent sous-approvisionnés. La production textile neuve est de six vêtements sur l'année; Hautes-Tiges reste très peu commerçant. Ces limites ne sont pas masquées par l'injection de marchandises ou de monnaie.

Le rapport J120 est `reports/audit-village-economy-120d-v0.10.61.0.json`.  
Le rapport J365 est `reports/audit-village-economy-365d-v0.10.61.0.json`.

L'audit J365 a simulé 365 jours / 8 760 heures, en 36 chunks cumulés sur quatre invocations. `runnerInvocations = 4`, `chunksInFinalInvocation = 1` et `executionChunks = 36`.

## Vérifications autonomes exécutées

| Contrôle | Résultat |
|---|---:|
| `node tools/verify-market-restock-planner.cjs` | 43 assertions |
| `node tools/verify-live-market-display.mjs` | 23 assertions statiques |
| `node tools/verify-household-market-economy.cjs` | 53 assertions |
| `node tools/verify-workshop-economy.mjs` | 47 assertions |
| `node tools/verify-annual-audit-runner.cjs` | 12 assertions; reprise en deux invocations |
| `node tools/verify-economy-checkpoint.cjs` | 5 assertions; équivalence continue/reprise sur 96 ticks |
| `node tools/verify-brand-rendering.mjs` | 206 assertions |
| `node tools/verify-graphics-quality.cjs` | 22 assertions |
| `node tools/verify-graphics-safety.mjs` | 11 contrôles statiques |
| `node tools/verify-money-normalization.cjs` | 15 assertions |
| `node tools/verify-workshop-physical-stock-index.cjs` | 12 assertions |
| `node tools/verify-ledger-copy-on-write.cjs` | 25 assertions |
| `node tools/verify-repair.mjs` | 15 860 assertions |
| `node tools/verify-026-rebuild.mjs` | 2 160 assertions; 117 fichiers TS/TSX transpilés syntaxiquement |
| `npm run check:simulation-types` | TypeScript strict ciblé, sortie 0 |
| `node tools/validate-agent-skills.mjs` | 10 compétences valides |
| `node tools/verify-textile-chain.mjs` | 33 assertions |
| `node tools/verify-regional-physical-exports.mjs` | 56 assertions |
| `node tools/verify-shipment-motion.mjs` | 22 assertions |
| `node tools/verify-village-market.mjs` | 13 assertions |
| `node tools/verify-resident-travel.mjs` | 520 assertions |
| `node tools/verify-road-routing.mjs` | 247 assertions |
| `node tools/verify-road-geometry.mjs` | 796 assertions |
| `node tools/verify-world-forest.mjs` | 769 arbres déterministes |
| `node tools/verify-world-dressing.mjs` | 2 855 herbes, 1 041 buissons, 351 pierres |
| `node tools/verify-mendicant-economy.cjs` | 38 assertions |
| `node tools/verify-secondhand-clothing.cjs` | 30 assertions |
| `node tools/verify-food-production.cjs` | 15 jours, 1 665 repas, zéro pénurie |
| `node tools/verify-village-resilience.cjs` | scénario intégré J120; 13 320 repas, zéro pénurie |
| `node tools/verify-workshop-incidents.cjs` | 69 assertions; moulin/four 3, 5 et 7 jours |
| `python tools/validate_village_assets.py` | GLB/PBR structurel valide : 2 418 triangles, 8 matériaux, 24 textures PNG incorporées |

## Limites non validées

- `npm test` / Vitest complet : non exécuté avec succès (`vitest: not found`).
- `npm run build` : bloqué, car les dépendances React, Three.js, Vite et types associés ne sont pas installés dans `node_modules`. La transpilation syntaxique de 117 fichiers n'est pas un build de production.
- Navigateur réel, Playwright, console/réseau, rendu WebGL, capture d'écran et profilage GPU : non exécutés dans cet environnement.
- Aucun `package-lock.json` n'a été fabriqué : l'accès au registre npm était indisponible. Il faudra restaurer les dépendances depuis un environnement réseau fiable puis créer le lockfile réel.
- Les composants graphiques et le comptoir dynamique disposent de contrôles statiques de contrat et de cycle de vie, mais le rendu réel et les transitions de contexte doivent encore être inspectés dans le navigateur.

## Décision de compatibilité

`SAVE_VERSION = 12` reste inchangé. Les champs du marché sont optionnels et les files héritées ambiguës sont migrées par leur marqueur de version avant réutilisation. Aucun changement destructif du format de sauvegarde n'a été introduit dans cette tranche.

## Prochaine tâche

Augmenter la production textile à partir des intrants et capacités réellement disponibles, comprendre le faible débit commercial de Hautes-Tiges, et développer un réapprovisionnement inter-villages de marchandises excédentaires, avec réservation, transport, réception et paiement ledger-backed. En parallèle, installer les dépendances exactes, lancer build/Vitest et faire une revue visuelle WebGL réelle des trois villages.
