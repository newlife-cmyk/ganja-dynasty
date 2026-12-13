# SKILL 20 — Audit d'échelle du monde et des collisions

## Convention globale
- 1 unité Three.js / Rapier = 1 mètre.
- Axes glTF : +Y vers le haut, +Z vers l'avant.
- Plan de contact actuel des zones Serre 7 et Basse-Rive : `WORLD_SURFACE_Y = -0.08`.
- Le point de sauvegarde désigne l'origine physique du joueur. Ne pas déplacer cette origine sans migration de sauvegarde.

## Références de hauteur
| Élément | Dimensions de référence |
|---|---:|
| Bud, fleur + casque + chaussures | 1,22 m |
| Humain adulte | 1,75 m |
| Porte maison | 0,90 × 2,10 m |
| Porte taverne | 1,05 × 2,10 m |
| Table de marché | plateau à environ 0,75 m du sol |
| Comptoir de service | environ 0,95 m |

Ces valeurs sont des contraintes d'intégration. Les dimensions visuelles doivent être confirmées sur la bounding box du modèle final.

## Contrat de collider
- Le collider de Bud doit protéger le volume de la fleur et du casque sans empêcher le passage d'une porte de 0,90 m.
- Les colliders de bâtiments doivent suivre le volume structurel, pas les détails de décoration.
- Les marches, seuils et pentes sont validés avec le contrôleur Rapier, pas uniquement avec les dimensions des meshes.
- Les roues, pieds, racines et bases d'objets doivent toucher le plan de contact sans pénétration excessive.

## Audit à chaque asset
1. Mesurer X/Y/Z après toutes les transformations parentales.
2. Vérifier `minY` / `maxY` et le point de contact attendu.
3. Vérifier le pivot, l'axe avant et les transformations locales.
4. Comparer le collider et la silhouette graphique.
5. Vérifier l'échelle des accessoires tenus par un personnage.
6. Répéter à distance et à l'intérieur d'un bâtiment.

## Tests bloquants
- Le joueur traverse une porte standard sans coincer son casque.
- Les pieds de Bud et des PNJ ne flottent pas et ne s'enfoncent pas pendant idle/walk/run.
- Les portes restent à leur taille de référence malgré les variantes de taille des maisons.
- Les charrettes touchent le sol par leurs roues; les charges reposent sur le plateau.
- Une échelle héritée d'un parent ne masque pas une erreur d'échelle locale non documentée.
- `inspectAssetScale` accepte un asset seulement si la hauteur et le plan de contact sont tous deux conformes.

## État de couverture
Le build 0.8.0 corrige les principaux props du hub jouable et fournit le validateur générique. Il ne valide pas encore chaque modèle final GLB : les futurs assets et toutes les scènes secondaires devront être audités individuellement.
