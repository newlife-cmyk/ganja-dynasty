# Rapport de vérification — TÊTE DE BEUH : ORIGINES v0.10.57.0

Date : 9 décembre 2026  
Version : `0.10.57.0`  
Sauvegarde : `SAVE_VERSION = 12` (inchangée)  
Environnement de simulation : Node.js 22.16.0; TypeScript global 5.8.3 pour le contrôle strict ciblé.

## Résumé des corrections

### 1. Précision monétaire des sauvegardes

La normalisation de `VillageWorld` employait le clamp entier sur plusieurs valeurs financières. À la reprise d'une sauvegarde, des centimes pouvaient donc disparaître des bourses, caisses, arriérés et totaux. `clampMoney` normalise désormais ces valeurs à deux décimales, avec limites finies et valeurs de repli. Les migrations restent additives et `SAVE_VERSION` reste à 12.

Vérificateur : `node tools/verify-money-normalization.cjs` — **15 assertions**. Il couvre les montants fractionnaires, les bourses, les caisses, les dettes, la réconciliation des crédits et la compatibilité des sauvegardes v12.

### 2. Achats autonomes des ménages

Les permanents et itinérants expriment des besoins prioritaires (vêtements, savon/baume, pain). Au moment du marché, une vente n'est acceptée que si l'étal contient physiquement l'article et si le budget est suffisant. Les achats facultatifs des permanents sont bloqués lorsqu'ils ont des arriérés salariaux; une petite réserve personnelle est protégée. Un succès débite une unité, débite le portefeuille, crédite la caisse du village et met à jour le besoin. Le remplacement d'un vêtement récupère l'ancien vêtement de première vie ou met au rebut un vêtement de seconde main, sans duplication.

La capacité d'un marché est plafonnée à trois ventes par jour et par village. Les tentatives échouées sont temporisées : rupture 3 jours, budget insuffisant 5 jours, arriéré salarial/file d'attente 1 jour. Le compteur historique `marketUnmetDemand` représente **des tentatives infructueuses cumulées**, pas des clients uniques, des commandes en attente ou des unités de bien manquantes. Le HUD a été renommé en conséquence.

Vérificateur : `node tools/verify-household-market-economy.cjs` — **53 assertions**, dont achat réel, débit de l'étal, transfert monétaire, replay même jour, stockout, cooldown de rupture, cooldown de budget, arriérés, limite de ventes et cycle des vêtements.

### 3. Robustesse du rendu 3D

`WebGLContextMonitor` écoute `webglcontextlost` et `webglcontextrestored` sur le canvas, appelle `preventDefault()` afin de permettre au navigateur d'essayer la restauration, puis retire les deux listeners au démontage. L'interface indique la perte du contexte, propose un rechargement de secours et confirme la restauration.

`proceduralMaterials.ts` ne suppose plus qu'un contexte Canvas 2D est toujours disponible. En environnement SSR, embarqué ou lorsque `getContext('2d')` échoue, les matériaux procéduraux utilisent des DataTextures neutres au lieu de faire échouer l'import du module et de provoquer un crash de scène.

Vérificateur statique : `node tools/verify-graphics-safety.mjs` — **11 assertions**. Il contrôle l'installation/nettoyage des listeners, l'overlay de récupération et le fallback PBR. **Ce contrôle n'est pas un test navigateur/WebGL réel.**

## Audits économiques intégrés

| Indicateur | J120 | J365 |
|---|---:|---:|
| Heures simulées | 2 880 | 8 760 |
| Repas permanents attendus | 13 320 | 40 515 |
| Repas servis | **13 320** | **40 515** |
| Pénuries | 0 | 0 |
| Santé minimale | 100/100 | 100/100 |
| Habitants permanents satisfaits | 37/37 | 37/37 |
| Arriérés salariaux en fin de période | 0 | 0 |
| Crédit commercial restant | 41,00 | 0,00 |
| Écart monétaire | 0,00 | 0,00 |
| Achats/ventes des marchés | 15 | 29 |
| Recettes de marché | 41 jetons | 83 jetons |
| Tentatives sans achat cumulées | 1 347 | 4 431 |
| Dont ruptures | 1 243 | 4 299 |
| Dont refus budget | 104 | 132 |

Les compteurs d'achat individuel et de vente par village sont réconciliés; les dépenses des acheteurs sont égales aux recettes des villages au centime près. Les caisses, bourses, réservations et ledger finaux passent leurs validateurs. À J120, 41 jetons de crédit restent ouverts, comme attendu; le contrôle annuel vérifie leur remboursement intégral à J365.

Solidarité des itinérants : à J120, 219 repas, 360 unités d'eau, 9 achats et 38,50 jetons de dons; à J365, 687 repas, 1 095 unités d'eau, 23 achats et 81 jetons de dons. Les trois acteurs restent distincts des 37 habitants permanents.

### Limite économique mise en évidence

L'économie des ménages est transactionnelle, mais le commerce reste nettement sous-approvisionné : 29 ventes sur l'année, pour six clients distincts et 4 431 tentatives infructueuses cumulées. La cause dominante est le stock d'étal manquant, en particulier les vêtements d'occasion. Les compteurs sont désormais correctement interprétés, mais cette différence entre demande et offre doit être traitée par un réassort financé et adossé aux stocks/recettes réels — pas par une injection gratuite. Les six vêtements neufs produits pendant l'année ne suffisent toujours pas à habiller durablement les itinérants.

### Conservation des vêtements

| Flux | Unités à J365 |
|---|---:|
| Vêtements neufs produits | 6 |
| Vêtements récupérés | 10 |
| Dons de seconde main | 2 |
| Ventes de seconde main | 8 |
| Articles mis au rebut | 10 |
| Stock d'occasion final | 0 |
| Articles en transit | 0 |
| Articles actuellement portés en seconde main | 0 |
| Écart de conservation | **0** |

Les vêtements récupérés sont intégralement expliqués par les stocks, les dons/ventes, le transit, les articles portés ou l'usure. Aucun article n'est créé lors du remplacement.

## Tests exécutés

| Contrôle | Résultat |
|---|---:|
| `verify-money-normalization.cjs` | 15 assertions |
| `verify-household-market-economy.cjs` | 53 assertions |
| `verify-secondhand-clothing.cjs` | 30 assertions |
| `verify-mendicant-economy.cjs` | 38 assertions |
| `verify-workshop-incidents.cjs` | 69 assertions; 6 scénarios moulin/four × 3/5/7 jours |
| `verify-village-resilience.cjs` | 120 jours; 4 convois retardés de 21 jours et pertes de grain pendant 90 jours dans deux villages; 13 320 repas servis |
| `verify-workshop-physical-stock-index.cjs` | 12 assertions |
| `verify-ledger-copy-on-write.cjs` | 25 assertions |
| `verify-workshop-economy.mjs` | 47 assertions |
| `verify-workshop-ledger-selection.mjs` | 52 assertions |
| `verify-textile-chain.mjs` | 33 assertions |
| `verify-village-market.mjs` | 13 assertions |
| `verify-regional-physical-exports.mjs` | 56 assertions |
| `verify-shipment-motion.mjs` | 22 assertions |
| `verify-repair.mjs` | 15 860 assertions |
| `verify-026-rebuild.mjs` | 2 160 assertions; 115 fichiers TS/TSX transpilés sans erreur de syntaxe |
| `verify-graphics-safety.mjs` | 11 assertions statiques |
| `verify-road-routing.mjs` | 247 assertions |
| `verify-road-geometry.mjs` | 796 assertions |
| `verify-resident-travel.mjs` | 520 assertions; 40 acteurs routables |
| `verify-world-forest.mjs` | 769 arbres déterministes |
| `verify-world-dressing.mjs` | 2 855 herbes, 1 041 buissons, 351 pierres |
| `validate-agent-skills.mjs` | 9 compétences valides |
| `validate_village_assets.py` | GLB/PBR valide; 2 418 triangles, 8 matériaux, 24 PNG embarqués et bords de textures raccordables |
| TypeScript strict simulation | Réussi avec le TypeScript global 5.8.3 |

## Contrôles non exécutés / limites d'environnement

- Aucun `package-lock.json` ni `node_modules` n'était livré dans l'archive source. La tentative `npm install --ignore-scripts --no-audit --no-fund` a dépassé le délai de l'environnement.
- `npm test` / Vitest complet non exécuté.
- `npm run build` / bundle Vite non exécuté.
- Aucun navigateur Playwright, WebGL réel, test de perte/restauration GPU, inspection console ou profilage CPU/GPU complet n'a pu être lancé.
- La vérification de 115 fichiers TS/TSX est une transpilation syntaxique; elle ne remplace pas le typage complet de l'application React/R3F avec ses dépendances déclarées.
- Le typage strict ciblé simulation a été exécuté avec TypeScript global 5.8.3, tandis que `package.json` déclare `~5.9.2`.

## Livrables et points de reprise

- Audits : `reports/audit-village-economy-120d-v0.10.57.0.json` et `reports/audit-village-economy-365d-v0.10.57.0.json`.
- Résilience : `reports/village-resilience-120d-v0.10.57.0.json`.
- Incidents atelier : `reports/workshop-incidents-v0.10.57.0.json`.
- Vérificateurs : `tools/verify-money-normalization.cjs`, `tools/verify-household-market-economy.cjs`, `tools/verify-graphics-safety.mjs`.
- Prochaine tâche active : `NEXT_TASK.md` — réassort marchand solvable piloté par la demande réelle et capacité de production.
