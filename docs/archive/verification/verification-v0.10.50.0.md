# Rapport de vérification — TÊTE DE BEUH : ORIGINES v0.10.50.0

Date : 9 décembre 2026  
Version du dépôt : `0.10.50.0`  
Schéma de sauvegarde : `SAVE_VERSION = 12` (inchangé)

## Livrable fonctionnel

La v0.10.50.0 ajoute la vente régionale physique de `toile` à Basse-Rive. Le flux prélève le stock libre des entrepôts/aires de chargement après déduction des réservations d'ateliers, conserve un tampon de 4 unités, vend jusqu'à 3 unités par journée de marché et finance le paiement depuis la caisse régionale. Les unités sont débitées dans le ledger par une transaction idempotente et un reçu persistant. La recette est transférée à la caisse de Basse-Rive; les métriques et l'historique `physicalExports` ne sont mis à jour qu'une seule fois.

La vente est un échange avec un acheteur externe, pas un `Shipment`. Le chemin d'export agrégé legacy ignore désormais la toile de Basse-Rive pour éviter une vente en double. Les anciens stocks agrégés de toile ne sont pas automatiquement importés dans le ledger : cette limite est volontaire et documentée. Les autres exportations restent sur le chemin historique.

## Fichiers principaux modifiés ou créés

- `src/simulation/materialLedger.ts` — `exportPhysicalMaterial()`, validation des allocations et reçu idempotent.
- `src/simulation/regionalExports.ts` — sélection du surplus, allocation multi-dépôts, prix, règlement, historique et cohérence des records.
- `src/simulation/economy.ts` — persistance optionnelle de `physicalExports`, orchestration après le pont atelier et validation de l'état.
- `src/simulation/villages.ts` — exclusion de la toile de Basse-Rive du chemin d'export agrégé.
- `src/tests/regionalExports.test.ts` — tests Vitest ajoutés pour le flux physique.
- `tools/verify-regional-physical-exports.mjs` — vérification autonome du flux (56 assertions).
- `tools/audit-village-economy.cjs` — chargeur TypeScript hors Vite corrigé afin que l'audit long puisse résoudre ses imports locaux.
- `tools/verify-repair.mjs`, `tools/verify-026-rebuild.mjs`, `package.json`, `index.html` — version courante et contrats de validation mis à jour.
- Documentation : `AI_HANDOFF.md`, `NEXT_TASK.md`, `AGENTS.md`, `README.md`, `ARCHITECTURE.md`, `PROJECT_AUDIT.md`, `PRESERVED_SYSTEMS.md`, `REBUILD_ROADMAP.md`, `TECHNICAL_RISKS.md`, `CHECKS.md`, `BACKLOG.md`, `DEVLOG.md`, compétences et contrats d'architecture.

## Vérifications réussies

| Vérification | Résultat |
|---|---:|
| `node tools/verify-regional-physical-exports.mjs` | 56 assertions |
| `node tools/verify-textile-chain.mjs` | 33 assertions |
| `node tools/verify-workshop-ledger-selection.mjs` | 52 assertions |
| `node tools/verify-workshop-economy.mjs` | 41 assertions |
| `node tools/verify-village-market.mjs` | 13 assertions |
| `node tools/verify-shipment-motion.mjs` | 22 assertions |
| `node tools/verify-road-routing.mjs` | 247 assertions |
| `node tools/verify-road-geometry.mjs` | 796 assertions |
| `node tools/verify-resident-travel.mjs` | 499 assertions |
| `node tools/verify-world-forest.mjs` | 769 arbres déterministes |
| `node tools/verify-world-dressing.mjs` | 2 855 herbes, 1 041 buissons, 351 pierres |
| `node tools/validate-agent-skills.mjs` | 9 compétences validées |
| `node tools/verify-repair.mjs` | 15 858 assertions |
| `node tools/verify-026-rebuild.mjs` | 2 160 assertions; 112 fichiers TS/TSX transpilés sans erreur de syntaxe |
| `npm run check:simulation-types` | TypeScript strict ciblé réussi |
| `npm run check:env` | Node.js 22.16.0 valide |
| `python tools/validate_village_assets.py` | GLB/PBR validé; 24 images décodées et bords de textures répétables |

Le vérificateur de réparations et celui de reconstruction ont été rejoués après la mise à jour de la version et des documents de reprise. Le contrôle export est aussi enregistré dans `check:all` via `check:regional-exports`.

## Échec de l'audit économique long — priorité P0

Le chargeur de `tools/audit-village-economy.cjs` a été amélioré pour résoudre les imports TypeScript relatifs hors Vite. Le scénario de 120 jours s'exécute ensuite et échoue au contrôle des repas :

- 236 repas servis sur 13 320 attendus (37 habitants × 3 repas × 120 jours);
- 13 084 pénuries comptabilisées;
- les stocks finaux de pain, rations, farine et blé sont nuls dans les trois villages.

L'audit s'arrête à sa première assertion en échec; les assertions suivantes de santé, prospérité, recettes, salaires et conservation monétaire ne sont donc pas validées. Ce défaut alimentaire est distinct du changement d'export de toile et n'est pas attribué à cette tranche. Il devient la tâche P0 suivante dans `NEXT_TASK.md`. Ne pas considérer l'économie villageoise comme stable avant réussite de cet audit.

## Vérifications non réalisées ou bloquées

- `npm test` : impossible, `vitest: not found`.
- `npm run build` : impossible à valider; les dépendances `react`, `three`, `vite`, `@vitejs/plugin-react` et les types React ne sont pas installés dans `node_modules` (qui ne contient que des métadonnées `.tmp`). Les erreurs TSX en cascade ne constituent pas un diagnostic complet du code avec ses dépendances.
- Navigateur, Playwright, WebGL, capture, interactions réelles et profilage CPU/GPU : non exécutés.
- L'aller-retour de reprise des nouvelles ventes teste un snapshot JSON de `EconomyState`, pas une écriture réelle dans `localStorage` ou une reprise navigateur.

## Décision de sauvegarde

`EconomyState.physicalExports` est optionnel pour les anciennes sauvegardes v12. Le validateur croise les records avec le reçu ledger et les allocations consommées. `SAVE_VERSION` demeure 12; aucune migration destructive n'a été nécessaire.

## Prochaine tâche

Stabiliser la chaîne alimentaire des trois villages sur 120 jours, comprendre production/consommation/transferts et atteindre 13 320 repas servis sans pénurie ni création de ressources. La migration du fil physique vers l'export régional est reportée jusqu'à ce que cet invariant de simulation soit satisfait.
