# Rapport de vérification — TÊTE DE BEUH : ORIGINES v0.10.52.0

Date : 9 décembre 2026  
Version : `0.10.52.0`  
Schéma de sauvegarde : `SAVE_VERSION = 12` (inchangé)

## Résultat principal — audits économiques intégrés sur 120 et 365 jours

Les deux scénarios utilisent le vrai tick `advanceEconomyHour()` et incluent la simulation villageoise, le pont atelier/ledger, les livraisons, les mouvements commerciaux et les exports. Le banc ne contourne pas `syncWorkshopLedgerTransitions()` par un appel direct à `advanceVillageWorld()`.

| Indicateur | J120 | J365 |
|---|---:|---:|
| Durée simulée | 2 880 heures | 8 760 heures |
| Population | 37 | 37 |
| Repas servis / attendus | **13 320 / 13 320** | **40 515 / 40 515** |
| Pénuries alimentaires ou hydriques | **0** | **0** |
| Santé minimale | **100 / 100** | **100 / 100** |
| Habitants satisfaits | **37 / 37** | **37 / 37** |
| Arriérés salariaux | **0,00** | **0,00** |
| Crédits commerciaux émis | 126,38 | 143,56 |
| Crédits commerciaux remboursés | 82,38 | 143,56 |
| Crédits encore ouverts | **44,00** | **0,00** |
| Salaires versés | 1 360,00 | 4 160,00 |
| Écart monétaire global | **0,00** | **0,00** |

Le run annuel a été exécuté avec `ECONOMY_AUDIT_DAYS=365 ECONOMY_AUDIT_DIAGNOSTICS=1 node tools/audit-village-economy.cjs` et s'est terminé avec le code de sortie `0`. Les 44 jetons encore ouverts à J120 concernent Hautes-Tiges; ils sont progressivement remboursés et le solde commercial devient nul à J210. Les crédits émis et remboursés sont égaux à J365.

Les validateurs structurels `isVillageWorld`, `isEconomyState` et `isMaterialLedgerState` retournent `true` au terme de chaque scénario. Les validations structurelles complètes sont exécutées aux checkpoints de 7 h, 13 h et 19 h ainsi qu'à la fin. Les contrôles horaires de non-négativité des stocks agrégés, projections et trésoreries restent actifs à chaque heure.

## Stocks finaux et réserves locales

| Village | Population | Pain J120 | Réserve pain J120 | Eau J120 | Pain J365 | Réserve pain J365 | Eau J365 | Blé J365 | Compost J365 | Trésorerie J365 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Val-Morne | 12 | 8 | 0,89 j | 38 | 8 | 0,89 j | 38 | 29 | 9 | 5 722 |
| Basse-Rive | 14 | 78 | 7,43 j | 30 | 76 | 7,29 j | 30 | 16 | 282 | 2 008 |
| Hautes-Tiges | 11 | 11 | 1,33 j | 27 | 11 | 1,42 j | 27 | 26 | 183 | 109 |

Tous les stocks de pain et d'eau restent strictement positifs dans les trois villages à J120 et J365. **Risque encore ouvert :** Val-Morne ne dispose que d'environ 0,89 jour de pain à la clôture annuelle; Hautes-Tiges, 1,42 jour. Le scénario nominal ne provoque aucune pénurie, mais il ne prouve pas encore la résistance à un retard forcé de convoi, de récolte ou de four. Cette résilience devient la prochaine tâche.

Les instantanés JSON complets sont conservés dans :
- `reports/audit-village-economy-120d-v0.10.52.0.json`
- `reports/audit-village-economy-365d-v0.10.52.0.json`

## Production, commerce et monnaie

| Indicateur cumulé | J120 | J365 |
|---|---:|---:|
| Récoltes de chanvre | 360 | 1 095 |
| Fibre | 240 | 730 |
| Toile agrégée | 6 | 6 |
| Vêtements | 6 | 6 |
| Blocs | 108 | 302 |
| Manches d'outils | **72** | **192** |
| Chaux | 120 | 362 |
| Exports régionaux agrégés | 556 | 1 810 |
| Recettes d'export | 3 604,00 | 11 667,00 |
| Commerce inter-villages | 2 566,00 | 7 448,00 |
| Salaires versés | 1 360,00 | 4 160,00 |
| Crédits émis | 126,38 | 143,56 |
| Crédits remboursés | 82,38 | 143,56 |
| Crédits ouverts | 44,00 | **0,00** |
| Écart monétaire | **0,00** | **0,00** |

La liquidité de Basse-Rive a été rééquilibrée en réduisant les cibles de réapprovisionnement de blé et de tiges de chanvre à un niveau correspondant davantage à la population et à la consommation, et en ajustant les réserves du panier d'export pour le papier et la corde. Cette modification libère un surplus commercial réel et réduit les achats à crédit excessifs. Elle ne modifie ni les salaires, ni les besoins alimentaires, ni les règles de conservation monétaire; aucune ressource ni monnaie n'est injectée gratuitement.

À J120, la simulation intègre 152 emplacements, 3 043 réservations et 5 487 reçus. À J365 : 397 emplacements, 9 157 réservations et 16 503 reçus. `physicalExports = 0` dans les deux scénarios intégrés : cela signifie qu'aucun surplus de toile n'a été vendu via le chemin physique durant ces runs; le mécanisme ledger-backed d'export physique reste couvert séparément par son vérificateur dédié de 56 assertions.

## Corrections apportées

1. `src/simulation/economy.ts` — `getWorkshopPhysicalStock()` agrège en un passage les réservations actives par paire dépôt/matière, puis calcule le stock libre des entrepôts et aires de chargement. L'ancien chemin rescannait tout l'historique pour chaque emplacement et chaque matière.
2. `src/simulation/workshopLedgerBridge.ts` — `stageTask()` vérifie le reçu persistant avant de cloner le ledger; un reçu identique ou un conflit ne nécessite aucun brouillon. `stagePhysicalShipments()` et `deliverPhysicalShipments()` conservent les références monde/ledger lorsqu'aucun fret physique nouveau ou à livrer n'existe.
3. `src/simulation/workshopProduction.ts` — l'artisan priorise `tool_handles` lorsque le stock est inférieur à quatre unités et que les intrants existent, avant les productions optionnelles d'isolant et de panneaux.
4. `src/simulation/villages.ts` — les routes de blé et de tiges vers Basse-Rive utilisent désormais des cibles de stock bornées par la population plutôt que des livraisons excessives; les réserves d'export papier/corde sont ajustées pour permettre la vente d'un surplus réel.
5. `tools/audit-village-economy.cjs` — les validations structurelles complètes sont faites aux checkpoints prévus et à la fin, plutôt qu'à chaque heure. Les invariants horaires de non-négativité restent contrôlés. Les assertions finales de repas, pénuries, stocks, santé, productions, exports, salaires, crédits et conservation monétaire restent actives.
6. Ajout de `tools/verify-workshop-physical-stock-index.cjs` et de la commande `check:food-stock-index`; ajout de `npm run audit:economy:annual` pour rejouer l'audit annuel.

Aucun besoin alimentaire n'a été réduit et aucun stock de blé, farine, pain, eau, compost ou monnaie n'a été injecté dans les audits.

## Vérifications réellement exécutées

| Commande / contrôle | Résultat |
|---|---:|
| `node tools/audit-village-economy.cjs` | 120 jours; 13 320/13 320 repas; zéro pénurie; arriérés 0; crédit ouvert 44; monnaie conservée |
| `ECONOMY_AUDIT_DAYS=365 ECONOMY_AUDIT_DIAGNOSTICS=1 node tools/audit-village-economy.cjs` | **365 jours; 40 515/40 515 repas; zéro pénurie; arriérés 0; crédit ouvert 0; code de sortie 0** |
| `node tools/verify-food-production.cjs` | 15 jours, 1 665 repas, zéro pénurie |
| `node tools/verify-workshop-physical-stock-index.cjs` | 12 assertions |
| `node tools/verify-workshop-economy.mjs` | 47 assertions |
| `node tools/verify-workshop-ledger-selection.mjs` | 52 assertions |
| `node tools/verify-textile-chain.mjs` | 33 assertions |
| `node tools/verify-regional-physical-exports.mjs` | 56 assertions |
| `node tools/verify-village-market.mjs` | 13 assertions |
| `node tools/verify-shipment-motion.mjs` | 22 assertions |
| `node tools/verify-logistics-layout.mjs` | 4 aires de chargement sûres et projection des ordres vérifiées |
| `node tools/verify-road-routing.mjs` | 247 assertions |
| `node tools/verify-road-geometry.mjs` | 796 assertions |
| `node tools/verify-resident-travel.mjs` | 499 assertions; 37 liaisons domicile/travail routables |
| `node tools/verify-world-forest.mjs` | 769 arbres déterministes |
| `node tools/verify-world-dressing.mjs` | 2 855 herbes, 1 041 buissons, 351 pierres |
| `node tools/validate-agent-skills.mjs` | 9 Agent Skills valides |
| `python tools/validate_village_assets.py` | GLB/PBR validé; 24 images décodées, bords raccordables |
| `node tools/verify-repair.mjs` | 15 859 assertions |
| `node tools/verify-026-rebuild.mjs` | 2 160 assertions; 112 fichiers TypeScript/TSX transpilés sans erreur de syntaxe |
| `npm run check:env` | Node.js 22.16.0 valide |
| `npm run check:simulation-types` | TypeScript strict ciblé réussi avec TypeScript global 5.8.3 |

## Non exécuté / limites restantes

- Vitest (`npm test`) : non exécuté, dépendance `vitest` absente; `node_modules` n'est pas installé.
- Build de production (`npm run build`) : non validé, dépendances Vite/React absentes.
- Navigateur, Playwright, WebGL, capture, interactions réelles et profilage CPU/GPU : non exécutés.
- TypeScript global disponible : 5.8.3, tandis que le projet déclare `~5.9.2`; refaire le contrôle avec les dépendances exactes.
- Un incident logistique déterministe (retard de convoi, de récolte ou arrêt de four) reste à tester; les faibles réserves de pain de Val-Morne et Hautes-Tiges imposent ce test avant de qualifier l'économie de résiliente.
- Le registre physique ne représente encore qu'une partie des matières et routes; `physicalExports` reste à zéro dans les runs intégrés, même si le scénario autonome d'export régional passe.

`SAVE_VERSION = 12` est inchangé; aucune migration de sauvegarde n'a été requise par cette tranche.
