# SKILL 25 — Densité botanique et matières de Bud

## Références maîtres
- `references/character/bud-closeup.webp` : macro de tête-fleur et visage.
- `references/character/bud-full-body.webp` : proportions de la mascotte complète, casque, sweat et baskets.

## Intention
Bud reste une grosse fleur compacte de cannabis qui porte un petit corps bipède. Il ne devient ni humain avec un accessoire végétal, ni une tête ronde lisse. Le visage doit rester intégré dans la fleur et reconnaissable à distance.

## Construction botanique actuelle
- `budGeometry.ts` : cœur elliptique 80×56 légèrement lobé, géométrie de grappe icosaédrique 2 subdivisions avec irrégularités organiques et géométrie de folioles dentelées. Les petites sphères de trichomes utilisent 5×4 segments pour contenir le coût triangle.
- `budBotany.ts` : distribution déterministe sur ellipsoïde et réservation de la zone du visage.
- 76 grappes de calices en un `InstancedMesh`.
- 304 bractées / pointes secondaires en un `InstancedMesh`.
- 1 520 candidats de trichomes échantillonnés sur la surface externe des grappes (20 par grappe); 1 519 restent après exclusion faciale.
- 228 pistils ambrés orientés (3 par grappe).
- Couronne de sept feuilles composées; les 91 folioles et les sept tiges sont rendues en deux `InstancedMesh`.
- `proceduralMaterials.ts` génère des CanvasTexture couleur, roughness et height pour fleur et feuille. Ce sont des surfaces procédurales intérimaires, non des scans botaniques.

## Règles d'ancrage et de silhouette
- Les points de distribution doivent partager les rayons de la tête `BUD_HEAD_RADII` et suivre des normales unitaires.
- Garder des marges autour des yeux gauche/droit et de la bouche; aucun calice ne peut masquer les éléments faciaux.
- Les trichomes doivent habiller les grappes extérieures, pas disparaître dans le cœur.
- Les pistils émergent des grappes et restent fins et ambrés; ne pas en faire des branches épaisses.
- La couronne supérieure doit étoffer la silhouette, mais ne doit pas transformer Bud en plante sur tige.

## Performance
- Conserver `InstancedMesh` pour les éléments répétés.
- Les matrices et couleurs d'instance sont configurées au montage, pas chaque frame.
- Garder l'animation de balancement de la couronne limitée à un groupe parent.
- Mesurer réellement les draw calls, triangles et mémoire GPU avec le panneau F3 après rendu; ne pas supposer que l'instancing suffit à garantir les FPS.
- Les matériaux et géométries partagés sont globaux au module. Si leur cycle de vie devient dynamique, ajouter une stratégie de libération partagée sans disposer une ressource encore utilisée par un autre Bud.

## Contrôles
- `budBotany.test.ts` vérifie les comptes attendus, la réservation du visage, les normales unitaires, le déterminisme et les erreurs de paramètres.
- Les tests purs peuvent s'exécuter isolément; les tests Vitest réels nécessitent l'installation des dépendances.
- Chaque changement facial ou botanique doit être comparé aux deux images de référence en vue frontale et trois-quarts.
- Ne pas déclarer la modélisation photoréaliste sans inspection réelle dans le navigateur ou dans un rendu offline.

## Prochaine étape de production
Remplacer le prototype procédural par un sculpt/retopologie haute résolution dans Blender, UV propres, atlas de textures dédiées (albedo/normal/roughness/AO), rig facial/corporel complet exporté GLB, LODs et animation baked ou simplifiée pour les PNJ.
