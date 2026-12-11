# Rapport de vérification — TÊTE DE BEUH : ORIGINES v0.10.56.0

Date : 9 décembre 2026  
Version du dépôt : `0.10.56.0`  
Schéma de sauvegarde : `SAVE_VERSION = 12` (inchangé)  
Environnement observé : Node.js `22.16.0`; TypeScript global `5.8.3`; dépendances npm locales absentes.

## 1. Résumé de la livraison

La v0.10.56.0 ajoute une économie de vêtements de seconde main. Un vêtement neuf porté par un permanent peut être récupéré une fois lorsqu'il est remplacé; l'unité devient `vetement_occasion`. Les itinérants peuvent obtenir une unité depuis un stock disponible sous forme de don, ou l'acheter à prix réduit depuis un étal. Les transferts physiques et paiements sont suivis; les compteurs distinguent récupération, dons, ventes, usure, stock et transit.

Le prix de base d'un vêtement neuf reste de 18 jetons; celui d'un vêtement d'occasion est de 3 jetons. Les permanents gardent la priorité pour les vêtements neufs. Les itinérants restent trois acteurs sociaux distincts, hors du recensement et de la paie des 37 permanents.

Aucun vêtement ni jeton n'est créé par les dons ou les ventes : les dons débitent un stock existant; les ventes débitent l'étal et transfèrent la monnaie de l'acheteur vers la caisse du village. Une route hebdomadaire alternée transfère les surplus d'occasion de Basse-Rive vers Val-Morne et Hautes-Tiges.

## 2. Audits économiques intégrés

Les audits ont été relancés après les derniers changements et leurs sorties JSON sont conservées dans `reports/`.

| Audit | Résultat | Durée observée |
|---|---|---:|
| 120 jours / 2 880 heures | 13 320/13 320 repas des 37 permanents; 0 pénurie; santé minimale 100/100; 37/37 satisfaits; 3 itinérants; monnaie conservée; monde/économie/ledger valides | 5,51 s |
| 365 jours / 8 760 heures | 40 515/40 515 repas; 0 pénurie; santé minimale 100/100; 37/37 satisfaits; 0 arriéré salarial; 0 crédit commercial ouvert; monnaie conservée; monde/économie/ledger valides | 25,47 s |

### Soldes de l'audit annuel

- Salaires payés : **4 160 jetons**.
- Crédit émis : **142,88 jetons**.
- Crédit remboursé : **142,88 jetons**.
- Crédit restant à J365 : **0**.
- Arriérés salariaux : **0**.
- Écart de monnaie : **0**.

À J120, 41 jetons de crédit commercial restent ouverts; ils sont soldés dans le scénario annuel. Ce n'est pas une pénurie de monnaie créée par la seconde main et le registre reste réconcilié.

## 3. Bilan des vêtements d'occasion

| Mesure | J120 | J365 |
|---|---:|---:|
| Vêtements neufs produits | 6 | 6 |
| Vêtements récupérés à la première remise | 6 | 6 |
| Dons en nature | 4 | 4 |
| Ventes d'occasion | 2 | 2 |
| Vêtements d'occasion usés | 5 | 6 |
| Stock disponible à la clôture | 0 | 0 |
| En transit à la clôture | 0 | 0 |
| Encore portés à la clôture | 1 | 0 |
| Delta de conservation | **0** | **0** |

Acquisitions cumulées par itinérant sur l'année : Léon **2**, Mireille **3**, Sacha **1**. À J365, les six vêtements d'occasion ont atteint leur fin de vie; les trois itinérants ont donc `clothing = 0` à la clôture. Le système prouve l'accès et les transferts, mais ne fournit pas encore une tenue permanente : la production annuelle de six vêtements est insuffisante pour maintenir ce besoin toute l'année. Cette limite reste visible et devient un axe de développement, pas une assertion à supprimer.

### Autres flux sociaux à J365

- Repas solidaires consommés : **682**.
- Eau consommée : **1 095 unités**.
- Achats des itinérants : **31**.
- Dons monétaires transférés depuis des bourses existantes : **103 jetons**.

À J120, les valeurs correspondantes sont 217 repas, 360 unités d'eau, 11 achats et 42 jetons de dons transférés.

## 4. Régressions ciblées exécutées

Toutes les commandes ci-dessous ont été exécutées avec succès dans le dépôt 0.10.56.0 :

| Commande / contrôle | Résultat observé |
|---|---:|
| `node tools/verify-secondhand-clothing.cjs` | **30 assertions**; remplacement, récupération, don, vente réduite, conservation des articles/monnaie et normalisation v12 |
| `node tools/verify-mendicant-economy.cjs` | **38 assertions**; 37 permanents + 3 itinérants |
| `node tools/verify-workshop-incidents.cjs` | **69 assertions**; 6 scénarios de panne moulin/four (3, 5, 7 jours) et récupération |
| `node tools/verify-workshop-physical-stock-index.cjs` | **12 assertions** |
| `node tools/verify-ledger-copy-on-write.cjs` | **25 assertions** |
| `node tools/verify-workshop-economy.mjs` | **47 assertions** |
| `node tools/verify-workshop-ledger-selection.mjs` | **52 assertions** |
| `node tools/verify-textile-chain.mjs` | **33 assertions** |
| `node tools/verify-village-market.mjs` | **13 assertions** |
| `node tools/verify-regional-physical-exports.mjs` | **56 assertions** |
| `node tools/verify-village-resilience.cjs` | **120 jours**; 13 320/13 320 repas; 0 pénurie; 0 écart monétaire; états valides |
| `node tools/verify-shipment-motion.mjs` | **22 assertions** |
| `node tools/verify-logistics-layout.mjs` | **4 aires de chargement sûres** et projections des tâches vérifiées |
| `node tools/verify-road-routing.mjs` | **247 assertions** |
| `node tools/verify-road-geometry.mjs` | **796 assertions** |
| `node tools/verify-resident-travel.mjs` | **520 assertions**; 40 acteurs routables |
| `node tools/verify-world-forest.mjs` | **769 arbres déterministes** |
| `node tools/verify-world-dressing.mjs` | **2 855 herbes, 1 041 buissons, 351 pierres** |
| `node tools/validate-agent-skills.mjs` | **9 Agent Skills** valides |
| `node tools/verify-repair.mjs` | **15 859 assertions** |
| `node tools/verify-026-rebuild.mjs` | **2 160 assertions**; 114 fichiers TypeScript/TSX transpilés sans erreur de syntaxe |
| `python tools/validate_village_assets.py` | GLB/PBR, géométries, 24 textures incorporées et bords raccordables validés |
| `node tools/check-environment.mjs` | Node.js 22.16.0 conforme |
| TypeScript strict ciblé | Succès : `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution Bundler --skipLibCheck src/simulation/*.ts src/world/architecture/houseGeometry.ts` |

## 5. Sauvegardes et compatibilité

`SAVE_VERSION = 12` reste inchangé. Les champs `clothingCycle`, `secondHandGarmentsReceived`, les compteurs de seconde main et le stock `vetement_occasion` sont normalisés avec des valeurs par défaut pour les anciens états. Les caches et index dérivés ne sont pas sérialisés. Aucun changement destructif de sauvegarde n'a été introduit.

## 6. Contrôles non exécutés / limites

- `npm test` / Vitest : non exécuté, car `node_modules` est absent.
- `npm run build` / `tsc -b && vite build` : non exécuté, car les dépendances locales React, Three, Vite, les types et Vitest ne sont pas installés. La transpilation autonome TS/TSX n'est pas équivalente au build complet.
- Playwright, navigateur réel, WebGL, interactions de jeu et profilage GPU : non exécutés.
- Le typage strict ciblé a utilisé TypeScript global **5.8.3**, tandis que `package.json` déclare `~5.9.2`.
- L'approvisionnement vestimentaire reste limité par six vêtements produits sur l'année. La seconde main offre un accès réel mais ne garantit pas que les itinérants restent habillés à J365.
- Le système de seconde main couvre récupération, transfert, vente et usure; il n'inclut pas encore la réparation de vêtements ni une capacité de production supplémentaire. Toute extension doit rester limitée par des intrants, des ateliers et des budgets réels.

## 7. Prochaine tâche

Voir `NEXT_TASK.md` : relier les besoins des ménages permanents à une consommation marchande régulière, avec décisions d'achat bornées par les besoins, les bourses, les stocks d'étals et la capacité de réassort, sans création de monnaie ni de marchandises.
