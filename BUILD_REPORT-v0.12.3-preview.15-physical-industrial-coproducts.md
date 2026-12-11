# Build / integration report — Ganja Dynasty 0.12.3-preview.15

**Date :** 11 décembre 2026
**Base source :** `0.12.3-preview.14`, commit `6be6127`
**Branche :** `feature/playcanvas-engine-migration-preview14`
**Nature :** incrément gameplay/ledger industriel, sans modification de renderer ni de schéma de sauvegarde.

## Résumé

La première extension ferme un segment entre production et logistique : la poussière de teillage est conservée comme stock physique distinct. Le transport inter-villages la déplace à partir d'allocations du ledger, et la papeterie peut la réserver dans les entrepôts physiques de destination. La fibre, le fil et la toile restent dans le même chemin ledger déjà existant. La chènevotte reste agrégée, car le cycle `circularCycle` la consomme encore directement pour le compostage; la papeterie combine donc chènevotte agrégée et poussière physique.

Cette tranche ne déclare pas terminée la chaîne industrielle complète. La sortie papier et plusieurs autres produits finaux restent projetés dans les stocks agrégés; l'export externe demeure limité à la toile de Basse-Rive. Le commerce global multi-produits, contrats, destinations et acheteurs est une tâche suivante.

## Fichiers modifiés

- `src/simulation/workshopProduction.ts` : la fibre et la poussière de teillage restent physiques; la chènevotte demeure agrégée tant que son consommateur compostage n'est pas migré.
- `src/simulation/workshopLedgerBridge.ts` : commentaire/contrat de la frontière physique actualisé, aucune nouvelle mutation non testée.
- `src/tests/workshopProduction.test.ts` : tests de classification des sorties physiques.
- `tools/verify-textile-chain.mjs` : scénario d'intégration qui force la papeterie à recevoir la poussière comme fret physique et la chènevotte comme fret agrégé, puis vérifie la livraison et les allocations de consommation.
- `docs/architecture/*`, `MEMORY.md`, `NEXT_TASK.md`, backlog et checks : état actuel et limites documentés.

## Tests exécutés

| Contrôle | Résultat |
|---|---:|
| Filière industrielle physique | 39 assertions passées |
| Économie atelier / réservations / stock physique | 47 + 52 + 12 assertions passées |
| Résilience économique | 120 jours, 13 320 repas, 0 pénurie; trésorerie et ledger valides |
| Incidents de moulin / boulangerie | 69 assertions; 6 scénarios de panne/réparation sans pénurie |
| Audit annuel / reprise JSON | 12 assertions; simulation reprise sur 2 processus, 120 jours |
| Exports physiques régionaux | 56 assertions passées |
| Workforce autonome / emploi | 78 + 110 assertions passées |
| Marchés / commerce joueur | 13 assertions passées; conservation des flux monétaires vérifiée |
| Transport et mouvements des chariots | 22 assertions passées |
| Trajets domicile-travail | 754 assertions passées; les 40 habitants ont une destination routable |
| Navigation piétonne A* | 29 assertions passées |
| Routes / géométrie des accès | 296 + 900 assertions; 40 nœuds, 49 segments, 0 croisement non connecté |
| Bâtiments / charrettes / interface | 12 contrôles de régression réussis |
| Réparation / intégrité des systèmes existants | 15 861 assertions statiques passées |
| Parsing de la base applicative | 2 160 assertions; 155 fichiers TS/TSX transpilés sans erreur de syntaxe |
| Migration PlayCanvas | 42/42 assertions passées; route toujours opt-in |
| Préchargement / rendu / diagnostics / qualité graphique | contrôles dédiés passés (43 preload, 43 render integrity, 76 runtime diagnostics, 22 graphics quality, 28 adaptive graphics) |
| Forêt / habillage monde | 769 arbres, 2 854 touffes, 1 041 arbustes, 351 pierres; placement déterministe |
| Workforce / skills canoniques | 17 SKILL.md validés |
| Liens Markdown | 73 vérifiés, 0 cassé |
| Assets village | GLB 2 418 triangles, 24 textures PBR embarquées; validation structure/UV réussie |
| TypeScript strict simulation ciblée | réussi |
| `git diff --check` | réussi |

`npm run check:all` a été lancé; le processus a dépassé la limite d'exécution de cette session pendant `check:food-production`. Les contrôles restants ont été lancés séparément et ont passé. Cela ne permet pas de déclarer le meta-script complet en un seul passage.

## Limites de build/runtime

Le ZIP source ne contenait ni `node_modules` ni lockfile (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`). `npm test` a été tenté et échoue avec `vitest: not found`; `npm run build` a été tenté et échoue à la résolution de `zustand`, React, Three et Vite, avec des erreurs TypeScript induites par ces modules absents. Une tentative de génération `npm install --package-lock-only` a expiré après 30 secondes sans créer de lockfile. Le build Netlify et les essais navigateur PlayCanvas/WebGPU/WebGL2 n'ont pas été exécutés. La vérification TypeScript ciblée sur `src/simulation` est un contrôle partiel, pas un substitut à `npm run build`.

## Décision de continuité

Audit annuel exécuté sur la version corrigée : 120 jours simulés, 13 320 repas attendus et servis, zéro pénurie; ce test détecte la dépendance de compostage à la chènevotte agrégée. Conserver le commit sur la branche interne actuelle. Ne pas basculer le renderer par défaut. Prochaine verticale métier : migrer le produit papier et ses consommateurs sans double stock, puis généraliser le système d'export en contrats multi-produits financés, avec trajets, réception et paiement idempotents.
