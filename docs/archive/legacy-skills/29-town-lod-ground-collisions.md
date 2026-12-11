# SKILL 29 — Stabilité ville, LOD spatial et surfaces de contact

## Objectif
Prévenir les crashs React à l'entrée d'une zone dense, éviter les raycasts coûteux sur tous les meshes de bâtiments et conserver une cohérence stricte entre les surfaces visibles, les colliders et les origines GLB.

## Règles
- Les sélecteurs Zustand 5 renvoient des valeurs stables; les filtres de collections sont calculés dans `useMemo`.
- Les habitants hors du rayon local sont masqués et leurs animations procédurales suspendues; la simulation économique continue indépendamment.
- Les cottages distants sont masqués au-delà du rayon d'architecture.
- La caméra utilise des proxies invisibles simples alignés sur les cinq murs, pas les dizaines de sous-meshes du GLB.
- Les proxies restent visibles pour le raycaster (ne pas utiliser `visible=false`); leur matériau n'écrit aucune couleur ni profondeur.
- Le plan de sol visible coïncide avec le sommet des colliders Rapier. Les chemins décoratifs sont à quelques millimètres du plan de référence, pas plusieurs centimètres au-dessus.
- Les fondations GLB du cottage (Y=0 à 0,20 m) sont incluses dans le volume de collision des murs, en laissant le passage central de 1,20 m.
- Chaque changement de LOD doit conserver les points d'interaction et les données de simulation.

## Validation
- Tests purs de rayon de visibilité, ouverture de porte et alignement sol/collider.
- Vérifier le nombre de draw calls au centre de Basse-Rive et dans les deux autres villages.
- Contrôler en navigateur que la caméra ne traverse pas les murs et que les intérieurs restent visibles lors de l'entrée.
