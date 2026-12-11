# Vérification — TÊTE DE BEUH : ORIGINES v0.10.41.0

## Base et périmètre

- Base : archive complète `tete-de-beuh-origines-v0.10.40.0.zip`.
- Version du projet : `0.10.41.0`.
- Périmètre du changement : projection en lecture seule des tâches d'atelier vers les aires de chargement de Basse-Rive.
- Aucun changement apporté au format de sauvegarde, à l'économie, aux quantités de stock ou à la logique de livraison.

## Implémentation

- `src/simulation/workshopYardActivity.ts` dérive les états `active`, `waiting` et `unassigned` depuis les `workTask` des résidents.
- Les phases visibles sont `collecting`, `hauling_in`, `operating` et `hauling_out`.
- Association des équipes :
  - tissage : `fileuse`, `tisserand` ;
  - corderie : `cordier` ;
  - boulangerie : `boulanger`, `meunier`, `tavernier` ;
  - four à chaux : `carrier`.
- `src/world/BasseRiveQuarter.tsx` affiche le signal d'activité et son libellé dans chaque aire.
- Le rendu ne crée pas de marchandise, ne consomme aucun stock et ne confirme aucune livraison.

## Contrôles exécutés

| Contrôle | Résultat |
|---|---|
| `tools/verify-logistics-layout.mjs` | Réussi : 4 aires sûres et projection actif/attente/sans équipe |
| `tools/verify-repair.mjs` | 15 841 assertions réussies |
| `tools/verify-026-rebuild.mjs` | 2 137 assertions ; 104 fichiers TypeScript/TSX transpilés sans erreur de syntaxe |
| `tools/verify-workshop-economy.mjs` | 41 assertions réussies |
| `tools/verify-shipment-motion.mjs` | 22 assertions réussies |
| `tools/verify-resident-travel.mjs` | 499 assertions réussies |
| `tools/verify-road-routing.mjs` | 247 assertions réussies |
| `tools/verify-road-geometry.mjs` | 796 assertions réussies |
| `tools/verify-village-market.mjs` | 13 assertions réussies |
| `tools/verify-world-dressing.mjs` | Réussi : 2 855 herbes, 1 041 buissons, 351 pierres |
| `tools/verify-world-forest.mjs` | Réussi : 769 arbres |
| TypeScript strict ciblé | Réussi sur `src/simulation/*.ts` et `src/world/architecture/houseGeometry.ts` |

## Tests non exécutés

- Suite Vitest complète et nouveaux tests Vitest : non exécutés, dépendances du projet absentes.
- Build `tsc -b && vite build` : non exécuté.
- Exécution navigateur et inspection visuelle WebGL : non exécutées.
- Validation sur Node 26 : à effectuer dans l'environnement local de l'utilisateur.

Les contrôles syntaxiques ne remplacent pas un build complet ni une observation du rendu.

## Suite recommandée

1. Installer les dépendances dans l'environnement Node 26 de développement.
2. Exécuter `npm run check:logistics`.
3. Exécuter `npm test` puis `npm run build`.
4. Observer les quatre aires à proximité et vérifier le changement des indicateurs pendant les phases de tâches.
5. Poursuivre ensuite vers la localisation réelle des stocks, les réservations de lots et les transferts physiques atomiques.
