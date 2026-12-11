# Ganja Dynasty v0.12.3-preview.12 — settlement, cart physics & premium HUD

## Fixes
- Suppression du second rendu des maisons de Basse-Rive et de leurs coques de collision doublées.
- Recalage des charrettes sur le plan de route ; chaque roue tourne désormais autour de son essieu propre.
- Mutualisation des géométries du rig PNJ pour éviter de multiplier les buffers par habitant.
- Protection du cycle de vie des géométries/matériaux globaux utilisés par plusieurs charrettes.
- Vérificateur de trajet résident adapté au propriétaire unique de Basse-Rive.

## Interface
- HUD remanié avec horloge/territoire, panneaux de statut, carnet de voyage et commandes cohérentes.
- Palette forêt/laiton/parchemin, hiérarchie typographique et layout responsive.
- Commandes et panneaux économiques existants préservés.

## Assets
- Contrôle du GLB cottage : 24 images incorporées, 8 matériaux, 2 418 triangles ; toutes les images se décodent et les bordures sont tileables.

## Validation
Les validateurs ciblés bâtiment, charrette, géométrie route, pathfinding piéton, trajet des résidents et travail autonome passent. TypeScript/Vite complet, Vitest, navigateur/WebGL et déploiement Netlify restent à exécuter.

- Les vitesses invalides des charrettes sont neutralisées sans interrompre la frame de rendu.
