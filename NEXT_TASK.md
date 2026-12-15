# NEXT TASK — intégrer le kit Sculta au runtime PlayCanvas et prouver les deux coursiers

## Base

- Après fusion de la PR #26, vérifier le vrai HEAD de `main` avant toute modification.
- Version déclarée : `0.12.3-preview.49`.
- Renderer de production : PlayCanvas Engine 2.24.4. Three/R3F/Rapier restent rollback explicite seulement.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.
- Sculta `sculta-3d@0.4.6` est installé comme pipeline de développement du dépôt. Les cinq sources `.sculta`, cinq GLB, catalogue et Skill existent déjà. Ne pas refaire l'installation ni régénérer les modèles sans raison.
- `public/models/sculta/*.glb` contient : charrette, pressoir à huile, décortiqueuse, claie de séchage et caisse. Le catalogue les marque volontairement `runtime=false`; le manifeste stable est `src/systems/assets/scultaModelManifest.ts`.

## Objectif

Faire apparaître les nouveaux modèles dans le vrai monde PlayCanvas sans déplacer l'autorité métier : commencer par le modèle de charrette Sculta sur les deux charrettes physiques des coursiers, puis rattacher les quatre props industriels/agricoles aux vrais postes/bâtiments existants. Compléter le playtest navigateur des deux coursiers et de leurs cargaisons physiques dans la même tranche si le scénario permet de conserver un diff lisible.

## Procédure

1. Recharger les Skills canoniques via `skills/TASK_ROUTING.json` : onboarding, asset-pipeline, PlayCanvas migration, world rendering/performance, open-world settlement, browser testing, quality/release et Git workflow. Lire les adaptations PlayCanvas ainsi que `docs/ai/SCULTA_INTEGRATION.md`, le catalogue central des assets et les sources concernées.
2. Examiner l'API d'asset loading déjà utilisée dans `PlayCanvasWorldRuntime.ts` et `worldAssetManifest.ts`. Ajouter les GLB au flux de chargement existant, avec fallback déterministe vers les modèles actuels en cas d'échec.
3. Vérifier en Chromium les dimensions GLB réelles, l'axe vertical/orientation, pivots, échelle mètres, matériaux, ombres et performances. Capturer la scène PlayCanvas avec les vrais modèles, pas uniquement la preview Sculta.
4. Remplacer uniquement la projection visuelle de la charrette des deux `ContainerEntity(kind=cart)`. Garder les mêmes entity IDs, propriétaires, transforms, cargo, masses, volumes, slots, réservations, interactions et sauvegardes. Le GLB ne crée aucune entité, ItemEntity ou règle métier.
5. Définir les colliders gameplay séparément du maillage visuel. Vérifier roues, essieu, prise en main, hauteur du plateau, accès au cargo, navmesh/A* et passage dans les portes/ruelles. Aucun collider généré automatiquement à partir de la seule géométrie GLB.
6. Rattacher le pressoir, la décortiqueuse, la claie et la caisse à des postes ou conteneurs déjà présents dans les données réelles. Ne pas créer de fausses machines, inventaires ou stocks ; pas de matière produite par l'affichage.
7. Prouver la tournée réelle à deux coursiers : recrutement par le flux normal, dispatch sur deux workers, deux charrettes distinctes, ItemEntity réservées, transfert via les vraies interfaces, livraison sans duplication/perte, charrette pleine/fallback panier et routes bloquées.
8. Sauvegarder pendant le trajet et après livraison, recharger un nouveau document Chromium et vérifier `SAVE_VERSION=14`, les deux résidents, charrettes, transforms, jobs, réservations et cargos.
9. Exécuter suite domain/store/scheduler, validation assets, TypeScript, build Netlify, PlayCanvas runtime Chromium et stable CI sur le SHA exact. Mettre à jour mémoire, tâche suivante et trace Git.

## Critères d'acceptation bloquants

- Les cinq modèles se chargent sans 404, erreur glTF ou fuite de ressources; la scène montre une preuve browser.
- Les deux charrettes de coursiers utilisent le même profil visuel Sculta mais restent deux entités physiques possédées et persistantes.
- Collisions, navigation et interactions sont validées indépendamment de la géométrie de rendu.
- Les machines/props apparaissent seulement sur des postes ou conteneurs métier existants.
- Masse, volume, slots, provenance, réservations, livraison et sauvegarde restent déterministes; aucun item créé par la couche rendu.
- Aucun défaut de performance significatif par rapport au build PlayCanvas précédent; backend graphique réellement rapporté.
- CI stable, Netlify, TypeScript et PlayCanvas Chromium PASS sur le même commit.

## Périmètre ultérieur

Après le raccordement des cinq premiers modèles, poursuivre le catalogue hard-surface Sculta avec métiers/industrie du chanvre (trieur et nettoyeur de graines, stockage huile, balles de fibres, bobines et métiers à tisser, établis, tonneaux, outils et modules de bâtiments). Garder Meshy/Blender pour formes organiques, habitants et animaux, rigs/animations. Pas de nouvelle logique d'économie ou de production créée pour satisfaire un modèle visuel.

## Git

Une seule branche courte par tranche complète. Partir du HEAD réel de main, éviter les branches redondantes, ajouter tests et preuve navigateur, mettre à jour les fichiers de mémoire, PR vers main, attendre les workflows verts sur le HEAD exact, squash-merge puis supprimer la branche.
