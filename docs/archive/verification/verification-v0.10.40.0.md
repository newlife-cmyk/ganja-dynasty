# Vérification — TÊTE DE BEUH : ORIGINES v0.10.40.0

Date : 8 décembre 2026  
Base : v0.10.39.0 + documentation de préparation v0.10.40.0.

## Changements inclus

- Quatre aires de chargement déterministes ajoutées aux ateliers de Basse-Rive.
- Chaque aire est liée à l'accès routier du bâtiment concerné.
- Le contrôle spatial vérifie les quatre coins de chaque plateforme contre les routes, les bâtiments et les parcelles.
- Plateformes, caisses et palettes ajoutées au rendu 3D de Basse-Rive avec visibilité LOD.
- Aucun stock n'est créé ou transféré par les objets de rendu.
- Ajout du test `src/tests/logisticsYardLayout.test.ts` et du contrôle `tools/verify-logistics-layout.mjs`.
- Ajout du contrôle logistique à `check:all`.
- Version package et titre HTML : `0.10.40.0`.

## Résultats effectivement obtenus

| Contrôle | Résultat |
|---|---|
| Intégrité de l'archive source v0.10.39.0 | Réussie |
| `tools/verify-logistics-layout.mjs` | Réussi : 4 aires, 4 liens routiers, aucune intrusion routière ou superposition |
| `tools/verify-repair.mjs` | Réussi : 15 841 assertions |
| `tools/verify-026-rebuild.mjs` | Réussi : 2 137 assertions, 102 fichiers TS/TSX transpilés sans erreur de syntaxe |
| `tools/verify-road-routing.mjs` | Réussi : 247 assertions |
| `tools/verify-road-geometry.mjs` | Réussi : 796 assertions, 40 nœuds, 49 tronçons, 22 tabliers fusionnés, aucun croisement non raccordé |
| `tools/verify-resident-travel.mjs` | Réussi : 499 assertions, 37 liaisons domicile-travail routables |
| `tools/verify-workshop-economy.mjs` | Réussi : 41 assertions |
| `tools/verify-village-market.mjs` | Réussi : 13 assertions |
| `tools/verify-shipment-motion.mjs` | Réussi : 22 assertions |
| `tools/verify-world-dressing.mjs` | Réussi : 2 855 herbes, 1 041 buissons, 351 pierres |
| `tools/verify-world-forest.mjs` | Réussi : 769 arbres déterministes, voies dégagées |
| TypeScript strict sur les modules de simulation et la géométrie des maisons | Réussi |
| `tools/validate_village_assets.py` | Réussi : GLB, 2 418 triangles, 8 lots de matériaux, 24 textures PBR embarquées |
| `npm test` / Vitest | Non exécuté : dépendances du projet non installées |
| `npm run build` / Vite | Non exécuté : dépendances du projet non installées |
| Node 26 | Non disponible dans l'environnement de travail (Node 22.16.0 utilisé) |
| Inspection navigateur / WebGL | Non exécutée |

## Limites fonctionnelles connues

Les plateformes sont une première représentation physique des zones de chargement. Elles ne constituent pas encore un entrepôt économique autonome et ne portent pas de quantités de marchandises. Les étapes `collecting`, `hauling_in`, `operating` et `hauling_out` ne sont pas encore reliées à des destinations spatiales distinctes. Les props sont décoratifs et ne doivent pas être interprétés comme des stocks ou des livraisons.

## Suite recommandée

1. Ajouter des dépôts de village sérialisables avec capacité et inventaire par emplacement.
2. Connecter les tâches de production aux zones de dépôt et de chargement.
3. Faire transiter les PNJ entre ces points avec continuité depuis leur position courante.
4. Valider les transferts de stock par transactions idempotentes, jamais par animation.
5. Afficher visuellement les caisses et marchandises à partir des quantités réellement présentes.
