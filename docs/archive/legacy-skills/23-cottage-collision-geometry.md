# Skill 23 — Géométrie de collision des cottages

## Convention
- Unité : mètre.
- Repère : Y vers le haut, façade vers +Z.
- Les murs visibles sont des boîtes chanvrelime de 0,18 m d'épaisseur.
- Le soubassement pierre commence à Y=0 et culmine vers Y=0,20 m. Les colliders des murs commencent à Y=0,21 m.
- Le mur visible s'étend jusqu'à Y=2,83 m à l'échelle 1.
- La façade a deux pans symétriques et une porte centrale de 1,20 m.

## Source unique
`src/world/architecture/houseGeometry.ts` est la seule source des volumes physiques des cottages. Ne pas redéfinir les cinq segments dans les scènes. Les scènes doivent mapper `cottageWallColliders()` en `CuboidCollider`.

## Tests d'acceptation
- Exactement cinq volumes : arrière, gauche, droite, façade gauche, façade droite.
- Ouverture centrale de 1,20 m.
- Aucun collider au milieu de l'entrée.
- Positions et demi-extensions multipliées uniformément par le scale.
- Bas/haut verticaux alignés sur la géométrie murale.
- Rejet des échelles non positives et coordonnées non finies.
