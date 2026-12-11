# Prochaine tranche — valider le sas complet et la stabilité du rendu

## Objectif
Valider en navigateur la barrière de préchargement complète preview.11, mesurer la nouvelle synchronisation DPR, puis attribuer les géométries qui s'accumulent pendant les transitions et l'arrivée des PNJ. Une fois la stabilité prouvée, démarrer une tranche verticale jouable d'agriculture chanvre + travailleur autonome.

## Critères d'acceptation
1. Les deux zones, tous les loaders actifs, les 24 textures PBR, GLB/images et DOM assets sont prêts avant que le Canvas interactif se monte.
2. Progression affichée jusqu'à la fin réelle ; aucun timer ne déverrouille le jeu avant le warm-up.
3. Le DPR mesuré par `renderer.getPixelRatio()` correspond à `targetPixelRatio` et `readAdaptiveGraphicsState().pixelRatio` après changement de tier ; le nouveau champ F3/F8 confirme zéro divergence durable.
4. Les transitions Serre 7 ↔ Basse-Rive ne provoquent pas d'erreurs d'assets ; comparer les compteurs avant/après un parcours identique.
5. Les géométries qui montent de 127 à 967 sont attribuées à des objets concrets ; stabilité contrôlée après transition et retour de zone ; pas de disposal de géométrie partagée.
6. WebGL initial failure reste un ticket séparé tant que le contexte Firefox n'a pas une reproduction claire.

## Suite de tests ciblés
`npm run check:startup-preload`, `npm run check:adaptive-graphics`, `npm run check:runtime-diagnostics`, `npm run check:render-integrity`, `npm run check:pedestrian-navigation`, `npm run check:residents`, `npm run check:autonomous-workforce`.

## Ensuite
- Audit de propriété/partage d'assets, InstancedMesh/BatchedMesh, culling PNJ et disposal par zone.
- Navcat vs Recast JS/WASM sur une carte représentative ; garder le fallback A*.
- Vertical slice agricole : parcelle polygonale, rotation, semences, sol/saison, récolte de fractions chanvre, un atelier, un PNJ autonome, un trajet et une transaction physique complète.
- Créer un lockfile npm et basculer sur `npm ci` pour les builds reproductibles.
