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

## Statut de cette tranche
Les scripts listés dans le journal preview.11 ont été exécutés individuellement. Aucun `npm install`, `npm test` complet ni `npm run build` complet n'a été validé dans cet environnement faute de dépendances locales disponibles. La livraison Netlify reste à vérifier par un déploiement réel.
