# SKILL 28 — Stabilité ville, repères et échelle du joueur

## Symptômes couverts
- Crash au montage du village.
- Boucles React / Zustand lors des mises à jour d'économie.
- Ralentissements causés par le raycast caméra sur toute la végétation et les meshes instanciés.
- Flottement / enfoncement de Bud et collisions qui ne suivent pas sa silhouette.
- Détails botaniques superposés aux yeux ou à la bouche.

## Règles obligatoires
1. Avec Zustand 5, un sélecteur ne doit jamais recréer un tableau/objet à chaque lecture. Sélectionner la collection stable puis filtrer dans `useMemo`, ou utiliser `useShallow`.
2. Le raycast de caméra ne vise que des racines `userData.cameraOccluder === true`. Les meshes instanciés de feuillage, trichomes et détails du personnage ne sont jamais des occluders.
3. Les coordonnées du visage floral sont normalisées par les rayons de l'ellipsoïde avant tout test de profondeur. Ne pas comparer un Z en mètres à un seuil normalisé.
4. La capsule physique doit correspondre à la largeur et à la hauteur du modèle visible; la semelle doit toucher `WORLD_SURFACE_Y`.
5. Toute zone jouable doit garder un budget de draw calls et un parcours de transition reproductible.

## Vérifications
- Entrer en ville, attendre plusieurs cycles d'économie et ouvrir/fermer le HUD.
- Vérifier le nombre de racines d'occlusion et exclure tous les InstancedMesh décoratifs.
- Mesurer la bounding box monde de Bud, le contact au sol et le passage dans une porte de 0,90 m.
- Vérifier que la zone frontale de Bud contient des points floraux mais jamais dans les masques yeux/bouche.
- Rejouer les tests des routes, transitions, inventaire, économie et sauvegarde.
