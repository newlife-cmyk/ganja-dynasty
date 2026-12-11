# Vérifications et niveaux de preuve

## Règle de lecture
- **Syntaxe** : parser TS/TSX, n'est pas un typecheck complet.
- **Static audit** : script de recherche/contrat, ne lance pas tout le jeu.
- **Unit tests** : Vitest ciblé, pas forcément suite complète.
- **Build** : `tsc -b && vite build`, valide types et bundle.
- **Runtime navigateur** : interaction réelle WebGL, transitions, performances. Ne peut être déduit d'un build.

## Démarrage/validation rapide
```bash
npm run context
npm run check:skills
npm run check:docs
npm run check:startup-preload
npm run check:runtime-diagnostics
npm run check:adaptive-graphics
npm run check:render-integrity
npm run check:pedestrian-navigation
npm run check:residents
npm run check:autonomous-workforce
npm run check:settlement-fixes
```

## Contrôle plus large
```bash
npm run check:all
```
Cette commande comprend de nombreux scripts spécifiques, `npm test` puis `npm run build`. À exécuter seulement avec les dépendances installées. En environnement de reprise sans `node_modules`, ne pas annoncer qu'elle a passé.

## Préchargement
- `tools/verify-startup-preload.mjs`: manifeste, fichiers présents, signature GLB, 24 images incorporées, deux zones, assets UI, barrières et warm-up.
- `tools/verify-runtime-diagnostics.mjs`: instrumentation, préchargement, ressources partagées.
- Audit utilisateur F8 : vérifier 42/42 chargements, aucune erreur loader, état `game.session_preload.completed`.
- Audit navigateur : vérifier démarrage sans chargement tardif d'asset et commandes bloquées durant shader warm-up.

## Performance F3
Toujours reproduire même zone, même position/caméra, route, durée, résolution, navigateur et nombre de PNJ. Capturer au moins 30 s après échauffement. Comparer FPS moyen/médiane/p95, frame intervals, draw calls, triangles, géométries, textures, tier adaptatif et DPR du renderer. GPU timer absent signifie pas de GPU time mesuré.

## Tests mobilité / autonomies existants
- `tools/verify-road-routing.mjs`
- `tools/verify-road-geometry.mjs`
- `tools/verify-pedestrian-pathfinding.mjs`
- `tools/verify-resident-travel.mjs`
- `tools/verify-autonomous-workforce.mjs`
- `tools/verify-village-employment.mjs`

## Correctifs preview.12 — bâtiments, charrettes, PNJ, interface
- `tools/verify-settlement-cart-fixes.mjs`: unicité du quartier, collisions, plan de contact du chariot, quatre pivots indépendants, géométries partagées et présence des nouveaux éléments du HUD.
- `src/tests/cartVisual.test.ts`: contrat des dimensions, essieux, hauteur de contact et conversion de vitesse (Vitest; à exécuter avec les dépendances installées).
- `tools/verify-resident-travel.mjs` et `tools/verify-netlify-build-fixes.mjs` pointent désormais vers `BasseRiveQuarter`, propriétaire réel du yaw, des colliders et de la couleur des toits.

## Statut de cette tranche
Les validateurs ciblés preview.12 ont été exécutés individuellement : correction bâtiment/charrette/PNJ (12 assertions), routage (296), géométrie des routes (900), pathfinding piéton (29), trajet résidents (754), emploi autonome (78), preload (43), performance capture (21), rapport runtime (14), diagnostics (76), liens Markdown (79) et skills (16). Les assets du village passent aussi leur validation (GLB 2 418 triangles, 8 matériaux, 24 images décodées). Le check TypeScript isolé des modules de simulation passe.

Aucun `npm ci`/`npm install` achevé dans cet environnement : `tsc -b` et Vite production build, Vitest complet et le navigateur WebGL n'ont pas pu être validés. La livraison reste une candidate preview.12 à déployer et à tester, pas une build de production certifiée.
