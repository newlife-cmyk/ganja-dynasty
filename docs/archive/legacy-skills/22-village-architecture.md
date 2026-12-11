# SKILL 22 — Architecture de village et prefab GLB

## Objectif
Construire des bâtiments crédibles, réutilisables, visitables et cohérents avec l’échelle du monde.

## Contrat spatial
- 1 unité Three.js = 1 mètre; glTF Y-up, façade du prefab cottage orientée +Z.
- L’origine du prefab reste au plan de contact (minimum local Y=0), au centre du bâtiment.
- Les variations de taille s’appliquent à un group parent unique; ne pas compenser les erreurs de taille avec un collider séparé ou un offset arbitraire.
- Le manifeste d’asset enregistre bounds, dimensions, nombre de triangles, lots de matériaux, textures, SHA-256 et convention d’axes.

## Pipeline
1. Construire le modèle depuis `tools/build_village_assets.py` vers `public/models/*.glb`.
2. Embarquer les cartes de couleur/albedo, roughness et normal dans le GLB. Les cartes couleur sont en sRGB; les textures de données sont NoColorSpace lors du chargement.
3. Grouper la géométrie par matériau; viser 1 à 2 matériaux par asset quand le niveau de détail le permet, sans fusionner des parties ayant des propriétés physiques différentes.
4. Partager les scènes/geometry/materials via `useGLTF` et `Clone`; ne pas reconstruire les meshes dans un `useFrame`.
5. Vérifier la structure GLB, les index, les bufferViews, les maps, le pivot et les bounds avec `tools/validate_village_assets.py`.

## Intérieurs et visibilité
- Prévoir une ouverture visuelle et un chemin physique cohérents. Les façades avant restent sans collider dans la zone de porte.
- Le mobilier intérieur est attaché au repère du bâtiment et ne traverse ni le sol ni les murs.
- En caméra troisième personne, les toits peuvent utiliser un cutaway lorsque le joueur est à l’intérieur; désactiver alors leur participation au rayon de collision de caméra. À la sortie, restaurer opacité et collision.
- Les objets d’intérieur deviennent interactifs uniquement après ajout d’une action gameplay explicite; ne pas présenter du décor comme une interaction.

## Collisions
- Colliders simplifiés, alignés sur les bounds visuels des murs et soubassements.
- Pas de collider sur le toit décoratif si le joueur ne peut pas monter dessus.
- Vérifier les ouvertures de portes avec un test de passage; contrôler les coordonnées au même facteur d’échelle que le modèle.

## Optimisation et QA
- Réutiliser géométries, matériaux et textures; instancer les éléments répétitifs (tuiles, plantes, pierres, poteaux).
- Éviter les matériaux transparents par défaut; l’état transparent ne s’active que lorsque le cutaway est requis.
- Mesurer draw calls, triangles, ressources GPU et coût CPU dans la scène réelle.
- Le validateur structurel GLB ne remplace jamais une inspection visuelle du rendu dans le navigateur.
