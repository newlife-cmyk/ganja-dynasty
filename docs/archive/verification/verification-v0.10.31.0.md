# Vérification — TÊTE DE BEUH : ORIGINES v0.10.31.0

Date : 7 décembre 2026

## Changements livrés

- `getBuildingFootprintHalfExtents` lit les dimensions résidentielles directement depuis `COTTAGE_GEOMETRY`, la même constante que les colliders muraux. Le plan de village et la collision ne peuvent plus diverger à cause de deux copies de dimensions.
- Les données brutes de maisons utilisent `Omit<VillageBuildingPlacement, 'yaw' | 'frontage'>` : l'annotation reflète le fait que ces deux valeurs sont calculées ensuite à partir des routes.
- Nouveau `src/tests/buildingFrontage.test.ts` : contrôle des 17 bâtiments/aires et des quatre ateliers, du point de seuil, du point de raccordement sur l'accotement, et d'une marge de 0,39 m sur les structures/parcelles adjacentes.
- `tools/verify-repair.mjs` répète ces contrôles sans Vitest. Les 21 chemins d'accès ont été échantillonnés sur 32 points chacun ; aucun conflit n'a été détecté avec les autres maisons, ateliers ou parcelles.
- `src/tests/roadRouting.test.ts` attend maintenant 31 nœuds et 34 segments, en cohérence avec le graphe réel et les vérificateurs de route.
- `npm run check:simulation-types` ajouté au pipeline global ; il exécute TypeScript strict sur tous les modules de simulation et le contrat de collision des maisons.
- `tools/check-environment.mjs` signale Node 26 LTS comme version recommandée, sans modifier la plage de compatibilité déjà déclarée.
- `DEV-WORKFLOW.md` documente les outils, les limites de l'environnement, les versions compatibles et la méthode de validation.

## Résultats réellement exécutés

| Contrôle | Résultat |
|---|---:|
| `node tools/check-environment.mjs` | OK sous Node 22.16.0 |
| `node tools/verify-road-routing.mjs` | 198 assertions ; 87 fichiers TS/TSX analysés |
| `node tools/verify-resident-travel.mjs` | 485 assertions ; 37/37 trajets domicile-travail routables |
| `node tools/verify-026-rebuild.mjs` | 2 120 assertions ; 87 fichiers TS/TSX transpilés sans erreur de syntaxe |
| `node tools/verify-repair.mjs` | 15 835 assertions, y compris les 21 accès bâtiment/atelier |
| `npm run check:simulation-types` | TypeScript strict réussi sur tous les modules de simulation ciblés |
| `python tools/validate_village_assets.py` | GLB validé : 2 418 triangles, 8 lots matériaux, 24 textures PBR intégrées et bords raccordables |

Le contrôle TypeScript a utilisé le TypeScript global 5.8.3 présent ici ; le projet déclare TypeScript 5.9.2. Le contrôle devra être répété via les dépendances locales exactes quand `npm install` fonctionnera.

## Audit des outils et compatibilités

- Node 26 est Active LTS depuis le 28 octobre 2026 ; 26.14.0 est la version publiée le 30 novembre 2026. La contrainte `engines` du projet (`^20.19.0 || >=22.12.0`) accepte déjà Node 26. L'environnement partagé utilisé pour ce build reste en Node 22.16.0.
- Vite 7 demande Node 20.19+ ou 22.12+. React Three Fiber 9 est la branche compatible avec React 19. Les sources officielles et limites WebGPU sont détaillées dans `DEV-WORKFLOW.md`.
- Chromium 144 et Playwright sont présents, mais WebGL2 n'a pas pu être initialisé en mode headless malgré les options SwiftShader testées. La présence du navigateur ne permet donc pas de déclarer le rendu Three.js validé.
- Python 3.13.5, Pillow 12.3.0, NumPy 2.3.5 et trimesh 4.11.1 sont disponibles pour les pipelines procéduraux. Blender, gltf-transform, gltfpack et Assimp ne sont pas présents.

## Limites non validées

- `npm install --ignore-scripts --no-audit --no-fund` n'a pas abouti : résolution DNS `EAI_AGAIN` vers `registry.npmjs.org`. Aucun `node_modules` n'est présent.
- Vitest complet et build Vite n'ont pas été exécutés.
- Aucun rendu réel de la scène du jeu n'a été observé : WebGL2 est indisponible en Chromium headless dans cet environnement.
- Aucun scénario économique long n'a été lancé ; le changement porte sur les emprises et chemins d'accès, pas sur l'équilibre économique.
- Node 26 n'est pas installé dans l'environnement partagé : aucune exécution sous Node 26 n'est revendiquée.

Conclusion : la v0.10.31.0 renforce les contrats géométriques et ferme un défaut de typage TypeScript. Les contrôles statiques, les trajets et la validation GLB passent. Le build Vite, Vitest et le rendu WebGL doivent encore être exécutés sur un environnement avec les dépendances et un contexte graphique fonctionnels.
