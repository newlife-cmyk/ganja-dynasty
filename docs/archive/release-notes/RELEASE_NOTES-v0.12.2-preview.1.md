# GANJA DYNASTY — v0.12.2-preview.1

**Type :** preview technique · optimisation du rendu

## Nouveautés

- Gouvernance graphique adaptative selon le temps d'image.
- Réduction automatique du DPR sous charge durable, sans dépasser le profil matériel.
- LOD visuel réduit progressivement lorsque les frames ralentissent.
- Rafraîchissement des ombres moins fréquent sur les profils dégradés.
- Récupération graduelle de la qualité après stabilité, pour éviter les changements brusques.
- Overlay F3 enrichi : profil matériel, profil automatique, DPR et portée LOD.

## Étude Aholo Viewer

Aholo Viewer a été étudié pour son rendu 3DGS/mesh, son LOD chunké, son budget de détails screen-space, son tri WebAssembly SIMD/workers et sa gestion GPU. Il n'est pas ajouté au runtime : le monde jouable dépend de meshes interactifs et de Rapier, et aucun asset SOG du jeu n'est actuellement disponible pour une intégration hybride mesurable.

## Compatibilité

- `SAVE_VERSION = 14`, aucun changement de sauvegarde.
- Les commandes de production, le ledger, l'économie, les PNJ, les collisions et la simulation restent inchangés.
- Les réglages adaptatifs affectent seulement le rendu.

## Validation

12 assertions du governor, 22 contrôles de profil graphique, 11 contrôles du cycle WebGL, 2 160 assertions de continuité, 15 860 contrôles de réparation, et validations de forêt, végétation, routes et trajets réussis.

Vitest, build Vite, navigateur/WebGL et benchmark GPU restent à exécuter avec un environnement complet. Cette livraison n'est pas une version stable et ne revendique pas de gain FPS mesuré.
