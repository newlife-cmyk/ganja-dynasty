# Prochaine tranche — valider preview.12 en navigateur puis construire la boucle agricole chanvre

## Objectif
Déployer preview.12 et valider dans le navigateur les corrections des maisons/colliders, des roues des charrettes, du rig PNJ mutualisé, du HUD et du sas de préchargement. Comparer les compteurs avant/après sur le même trajet et vérifier le DPR réellement appliqué. Ensuite démarrer une tranche verticale jouable d'agriculture chanvre + travailleur autonome.

## Critères d'acceptation
1. Les cinq cottages du quartier apparaissent chacun une seule fois ; portes, seuils et ateliers restent accessibles ; aucun collider fantôme ne bloque les passages.
2. Les charrettes restent au contact de la route en terrain plat et aux raccords ; quatre roues tournent autour des essieux sans déplacement orbital ; aucune impulsion verticale ou oscillation artificielle.
3. Après arrivée des 40 PNJ, les géométries partagées restent stables ; mesure des objets/ressources après transitions aller-retour.
4. Le HUD reste lisible et utilisable en 1356x727 et en format mobile ; toutes les actions existantes fonctionnent.
5. Les deux zones, les 24 textures PBR, le GLB et les éléments DOM sont prêts avant le Canvas ; vérifier 42/42 chargements.
6. La progression n'active pas les commandes avant la fin réelle du warm-up GPU.
7. Le DPR de `renderer.getPixelRatio()` correspond à la cible adaptative et au champ de diagnostic F3/F8.
8. Les transitions Serre 7 ↔ Basse-Rive ne produisent pas d'erreurs d'assets ; comparer compteurs avant/après un parcours identique.
9. Attribuer et stabiliser les géométries après transitions aller-retour et arrivée des 40 PNJ ; aucun disposal de géométrie partagée.
10. Le refus initial de contexte WebGL reste un ticket séparé, avec reproduction Firefox et écran de récupération.

## Suite de tests ciblés
`npm run check:settlement-fixes`, `npm run check:startup-preload`, `npm run check:adaptive-graphics`, `npm run check:runtime-diagnostics`, `npm run check:render-integrity`, `npm run check:pedestrian-navigation`, `npm run check:residents`, `npm run check:autonomous-workforce`, `npm run check:simulation-types`.

## Ensuite
- Audit de propriété/partage d'assets, InstancedMesh/BatchedMesh, culling PNJ et disposal par zone.
- Navcat vs Recast JS/WASM sur une carte représentative ; garder le fallback A*.
- Vertical slice agricole : parcelle polygonale, rotation, semences, sol/saison, récolte de fractions chanvre, un atelier, un PNJ autonome, un trajet et une transaction physique complète.
- Créer un lockfile npm et basculer sur `npm ci` pour les builds reproductibles.
