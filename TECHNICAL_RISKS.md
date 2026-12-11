# Risques techniques actifs

| Risque | Gravité | Preuve actuelle | Action |
|---|---|---|---|
| DPR adaptatif ne suit pas le renderer | Haute | F3 preview.10 rapporte 1.3 alors que `adaptiveTier=low`; preview.11 ajoute une réconciliation renderer↔cible et un compteur comparatif, mais n’a pas encore de capture navigateur | vérifier `pixelRatio` vs `targetPixelRatio` en F3/F8 après transitions et changements de tier |
| Création WebGL intermittente refusée | Haute | F8 deux sessions preview.10 montrent `WebGL is currently disabled`, puis un nouveau démarrage fonctionne | reproduction navigateur/pilote, gestion de recovery, tester disponibilité/extensions ; ne pas confondre avec preload |
| Hausse des géométries | Haute | comptage observé 127→967, 40 PNJ montés | snapshot différentiel par catégorie, ownership, partage, dispose correct ; suivre géométries stables après retrait zone |
| FPS en scène dense | Haute | ~49.9 moyen preview.10 mais appels/triangles en hausse à l'arrivée des PNJ | profiler, instancing/batching/culling, sim hors écran |
| PBR lourdes | Moyenne | PNG normaux route jusqu'à ~1.56MB chacun, cottage GLB 3.7MB | KTX2/meshopt/Basis après benchmark sur copie |
| Ledger matière partiel | Haute | certaines sorties physiques seulement | transaction/lot unique et intégration de toutes recettes |
| Pathfinding vieillissant pour foule | Moyenne/haute | A* local fiable, pas navmesh/crowd complet | bench Navcat vs Recast, adapter et tests de congestion |
| Dépendances/outils pas installés | Haute pour release | build et Vitest non vérifiés dans cette session | `npm ci`/`npm install`, build local puis Netlify |
| Cache offline absent | Moyenne | cache Drei seulement en mémoire | Workbox/PWA dans une tranche distincte et stratégie d'update sans perte de save |
| Audio runtime absent | Moyenne | pas d'assets audio courants en public | définir pipeline original audio + budget téléchargement |

## Séparation des symptômes
- Asset load lent ≠ frame time élevé.
- `renderer.info.geometries` qui monte ≠ fuite prouvée avant de montrer l'absence de baisse après déchargement.
- `controllerMs` ne mesure que le callback du contrôleur physique, pas toute la simulation JS ou Rapier.
- Pas de GPU timer signifie qu'on ne peut pas attribuer le goulot au GPU avec cette capture seule.
- L'échec WebGL context se produit avant le rendu et demeure indépendant du cache Drei.
