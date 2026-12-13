# Skill 30 — Stabilité de la scène de ville et géométrie des ateliers

## Règles
- Tous les symboles utilisés dans un composant de scène doivent être importés ou déclarés explicitement. Les composants partagés reçoivent leurs références (`playerPosition`, callback, état) par props typées; aucune variable globale implicite.
- Les murs visibles, leurs proxies de raycast caméra et les colliders Rapier doivent provenir d'un même contrat géométrique pur.
- Pour un atelier ouvert, ne collisionner que les trois murs présents. Ne pas ajouter de mur frontal qui fermerait l'entrée.
- Le bas du mur et du collider doit coïncider avec le haut du soubassement. Pour le prefab actuel, le soubassement fait 0,20 m; le mur mesure 2,45 m.
- Les meshes proxies de caméra sont invisibles au rendu (`colorWrite=false`, `depthWrite=false`) mais restent raycastables. Le raycast ne doit pas parcourir les outils et le mobilier intérieur.
- Le LOD visuel peut masquer un atelier à distance; à proximité de son empreinte et de ses colliders, l'atelier doit obligatoirement redevenir visible.
- Les animations des PNJ doivent vérifier toute la hiérarchie de visibilité avant de toucher leurs refs.

## Contrôles
- Vérifier que les références caméra et playerPosition sont déclarées et transmises depuis GreenDistrict.
- Vérifier la parité dimensions/positions entre `WORKSHOP_CAMERA_WALLS` et `workshopWallColliders`.
- Tester plusieurs échelles : 0,88 / 0,92 / 0,96 / 1,04 / 1,18.
- Tester que le passage frontal est libre et que le personnage ne peut pas traverser les côtés ni le mur arrière.
- Tester l'entrée Basse-Rive dans un navigateur avec console ouverte; aucun `ReferenceError`, `Maximum update depth exceeded` ou message de monde Rapier verrouillé ne doit apparaître.
- Vérifier les distances F3, draw calls, triangles et durée CPU dans la place puis près des ateliers.

## Limites de validation
Une analyse syntaxique ou des tests de géométrie purs ne remplacent pas le test navigateur. Les volumes doivent encore être vérifiés visuellement et en collision dans la scène réellement rendue.
