# Build report — Ganja Dynasty v0.12.3-preview.12

## Portée
Correctif ciblé sur les doublons de maisons/collisions de Basse-Rive, l'animation et l'ancrage vertical des charrettes, le partage des géométries PNJ, le cycle de vie des ressources partagées et le HUD.

## Changements réalisés

### Bâtiments et collisions
- Le scanner de régression Netlify hérité a été réaligné sur le propriétaire réel `BasseRiveQuarter` pour le contrôle `roofColor` (il cherchait auparavant dans `GreenDistrict`).
- `BasseRiveQuarter` reste propriétaire unique des cinq maisons Basse-Rive et des volumes Rapier de cottages/ateliers.
- Suppression du second rendu direct des maisons dans `GreenDistrict`.
- `VillageSolids` ne recrée plus les murs des maisons ; il conserve les volumes d'obstacles hérités et le linteau de l'arche.
- Le vérificateur de trajet a été actualisé pour contrôler dans `BasseRiveQuarter` le yaw, le placement des cottages et la rotation de leurs coques de collision.

### Charrettes
- Nouveau contrat géométrique `src/simulation/cartVisual.ts` : 4 roues, 2 essieux, dimensions et hauteur de contact explicites.
- Chaque roue a son pivot propre et tourne sur son essieu X ; le parent/châssis ne tourne plus pour simuler les roues. Les vitesses non finies ou négatives sont converties en arrêt sûr pour éviter une exception dans la boucle de rendu.
- Le root de la charrette reste à `WORLD_SURFACE_Y`. Suppression de l'offset de -0,09 m et du bobbing vertical.
- Les géométries et matériaux partagés sont conservés mesh par mesh avec `dispose={null}` ; les ressources locales restent nettoyables automatiquement.

### PNJ / mémoire GPU
- 41 géométries de corps, visage et accessoires sont mutualisées au niveau du module `VillagerAvatar`.
- La hiérarchie avatar ne crée plus de géométrie primitive séparée pour chaque résident, y compris pour le modèle détaillé masqué par LOD.
- Simulation, profession, animation, marche, manutention et pathfinding n'ont pas été changés.

### Interface
- HUD restructuré : barre haute, repère de zone, horloge de jeu, commandes principales, panneau personnage/ressources et carnet de voyage.
- Nouvelle direction visuelle forêt sombre / laiton / parchemin, typographie Manrope + DM Mono, états hover et adaptation mobile.
- Les actions existantes (poches, villages, sauvegarder, charger, quête, économie) sont conservées.

## Tests et preuves
- `node tools/verify-settlement-cart-fixes.mjs` — 12 assertions réussies.
- `npm run check:simulation-types` — vérification TypeScript ciblée des modules de simulation réussie.
- `node tools/verify-road-routing.mjs` — 296 assertions ; 152 fichiers TS/TSX analysés pour syntaxe.
- `node tools/verify-road-geometry.mjs` — 900 assertions ; 40 nœuds, 49 segments, 22 jonctions fusionnées, aucun croisement non connecté.
- `node tools/verify-pedestrian-pathfinding.mjs` — 29 assertions ; détours d'obstacles, portes et cache.
- `node tools/verify-resident-travel.mjs` — 754 assertions ; trajets de 40 résidents et poses de collecte/manutention.
- `node tools/verify-autonomous-workforce.mjs` — 78 assertions ; attribution, emploi, trajets, tâches, manutention et sauvegardes anciennes.
- `node tools/verify-netlify-build-fixes.mjs` — 11 assertions ; les contrôles historiques suivent maintenant `BasseRiveQuarter`.
- `node tools/verify-shipment-motion.mjs` — 22 assertions ; interpolation des trajets, retour, LOD et intégration de scène.
- `node tools/verify-village-employment.mjs` — 110 assertions ; bureaux, postes, salaires, UI/store et migration sauvegarde.
- `node tools/verify-render-integrity.mjs` — 43 assertions ; garde-fous Three.js.
- Audits complémentaires : préchargement 43, diagnostics 76, rapport runtime 14, capture performance 21, graphismes adaptatifs 28, qualité graphique 22, budget animation 13, benchmark 16, monde végétal 2 854 touffes d'herbe / 1 041 buissons / 351 pierres déterministes, forêt 769 arbres déterministes.
- `python tools/validate_village_assets.py` — GLB valide, 2 418 triangles, 8 matériaux, 24 images décodées (8 albedo, 8 roughness, 8 normal), bordures tileables avec delta max 0.

## Limites / non exécuté
- `npm install --ignore-scripts --no-audit --no-fund` a expiré après 180 secondes ; Vite, React, Three et Vitest restent absents de `node_modules`. Aucun lockfile complet n’a été généré.
- Pas de `tsc -b`, Vite production build, Vitest complet, long run économie, navigateur WebGL ou déploiement Netlify exécuté.
- Les FPS et compteurs post-mutualisation PNJ doivent être mesurés dans le navigateur avec le même parcours que la capture de référence.
- Les fichiers PBR sont structurellement valides ; les artefacts visuels restant éventuels nécessitent une capture de scène ou une reproduction dans le navigateur.

## Statut
Correctifs source et tests statiques ciblés réalisés. Preview.12 est une candidate de test, pas une build de production certifiée.
