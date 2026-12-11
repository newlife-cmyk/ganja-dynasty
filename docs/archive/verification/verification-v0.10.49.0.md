# Rapport de livraison — TÊTE DE BEUH : ORIGINES v0.10.49.0

Date : 9 décembre 2026  
Base de travail : archive de continuation v0.10.48.0, poursuivie en v0.10.49.0.

## Objectif de cette tranche

Fermer une première chaîne de transformation textile avec des sorties physiquement autoritaires, et relier le transport de fibre entre Val-Morne et Basse-Rive au registre de stocks localisés. La portée est volontairement limitée à trois sorties et à une route de fret; le reste de l'économie demeure hybride.

## Implémentation livrée

- `src/simulation/workshopProduction.ts` : seules les sorties `hemp_breaking:fibre`, `spinning:fil` et `weaving:toile`, pour une cible `warehouse`, restent physiquement autoritaires.
- `src/simulation/villages.ts` : la route fibre Val-Morne → Basse-Rive suit les allocations physiques disponibles et distingue la part physique de la partie legacy du contrat d'expédition. La validation de la tâche d'atelier ne crédite plus prématurément les sorties pendant le tick communautaire.
- `src/simulation/workshopLedgerBridge.ts` : staging des sources physiques vers `shipment-cargo-<id>` (`kind: transit`), réservation et transfert avec reçus déterministes, livraison à `basse_rive-warehouse` avec reçu idempotent. Les erreurs restaurent l'état monde et ledger.
- `src/simulation/materialLedger.ts` : la finalisation multi-sortie permet de cibler des emplacements de sortie et vérifie capacité/type/village avant mutation atomique.
- `tools/verify-textile-chain.mjs` : scénario autonome de 190 ticks; teillage, transport, filage, tissage, capacité pleine, rollback, retry et replay.
- `tools/verify-repair.mjs` et `tools/verify-026-rebuild.mjs` : attentes de version alignées sur `0.10.49.0`; le contrôle de réparation vérifie désormais explicitement le libellé de snapshot JSON.
- Documentation et reprise IA mises à jour : `AI_HANDOFF.md`, `NEXT_TASK.md`, `AGENTS.md`, `ARCHITECTURE.md`, `PRESERVED_SYSTEMS.md`, `REBUILD_ROADMAP.md`, `TECHNICAL_RISKS.md`, `CHECKS.md`, `DEVLOG.md`, `README.md`, les skills économie/persistance/navigation/QA et les documents d'architecture concernés.

## Vérifications réellement exécutées

| Commande | Résultat observé |
|---|---:|
| `npm run check:skills` | 9 `SKILL.md` valides |
| `npm run check:repair` | 15 852 assertions réussies |
| `npm run check:026-rebuild` | 2 160 assertions; 110 fichiers TypeScript/TSX transpilés sans erreur de syntaxe |
| `npm run check:roads` | Routage 247 + géométrie 796 assertions |
| `npm run check:residents` | 499 assertions; 37 liens domicile-travail routables |
| `npm run check:workshops` | 41 assertions |
| `npm run check:textile-chain` | 33 assertions sur 190 ticks |
| `npm run check:workshop-ledger-selection` | 52 assertions |
| `npm run check:shipments` | 22 assertions |
| `npm run check:trade` | 13 assertions |
| `npm run check:forest` | 769 arbres déterministes, dégagements vérifiés |
| `npm run check:ground-cover` | 2 855 touffes d'herbe, 1 041 buissons, 351 pierres |
| `npm run assets:validate` | GLB/PBR validé : 2 418 triangles, 8 matériaux, 24 textures PNG incorporées; bords des textures raccordables |
| `npm run check:simulation-types` | TypeScript strict ciblé réussi avec TypeScript global 5.8.3 |
| `npm run check:env` | Node.js 22.16.0 conforme à `engines: ^20.19.0 || >=22.12.0` |

Une première exécution de `check:repair` après la clarification documentaire a révélé une assertion textuelle encore attachée à l'ancien libellé « save made while ... ». Le vérificateur a été corrigé pour exiger le libellé `JSON snapshot` exact; la seconde exécution a réussi avec 15 852 assertions.

## Portée exacte du test de transit

Le banc `verify-textile-chain.mjs` effectue `JSON.stringify` / `JSON.parse` sur l'état économique alors que la fibre est en transit et passe ce snapshot à la validation complète du schéma. **Ce test valide un aller-retour JSON du snapshot; il ne teste pas le cycle réel de sauvegarde/chargement du navigateur ou de `localStorage`.** La documentation et les skills ont été corrigés pour ne pas affirmer le contraire.

Le scénario d'intégration neutralise Edda et Ravi dans la fixture afin d'isoler le comportement de la chaîne textile; cela ne prouve pas encore son équilibre en présence de tous les consommateurs de fibre actifs en jeu.

## Non exécuté / limites restantes

- `node_modules` absent; aucune exécution Vitest (`npm test`, `check:ledger`, tests React) ni build de production `npm run build`.
- Navigateur, WebGL, Playwright, interactions de jeu et profilage CPU/GPU non exécutés.
- Le registre physique ne pilote encore que les trois sorties textiles indiquées et la route fibre Val-Morne → Basse-Rive. Les autres routes, exports régionaux, achats/ventes du joueur, besoins et plusieurs stocks demeurent legacy/hybrides.
- Les objets 3D de caisses/palettes restent des projections visuelles non autoritaires.
- Le contrôle strict ciblé a utilisé TypeScript global 5.8.3 alors que `package.json` déclare TypeScript `~5.9.2`; le build complet doit être confirmé dans l'environnement dépendances installé.
- `SAVE_VERSION = 12` n'a pas changé; les champs de cargaison physiques sont optionnels.

## Prochaine tâche active

Voir `NEXT_TASK.md` : migrer l'export régional d'une seule matière physique (priorité `toile` ou `fil`) vers une transaction ledger-backed, avec réservation des unités libres, retrait atomique, reçu unique, paiement unique, compteurs d'export, rollback, retry/replay et test des sauvegardes. Ne pas migrer toutes les matières à la fois.
