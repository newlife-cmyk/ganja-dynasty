# Skill 30 — Continuité des épaules et des bras

## Bud
- Les deux bras sont enfants du groupe `torso` : les épaules suivent exactement les micro-mouvements du sweat.
- Les manches supérieures suivent un axe unique défini dans `budClothing.ts` (rayon, longueur, centre et inclinaison). Le bord interne est encastré d’au moins 6 cm dans le volume du torse.
- Le pivot du coude est calculé depuis l'extrémité de l'axe de la capsule de manche avec `getUpperArmElbowPivot(side)` ; les côtés gauche et droit sont des miroirs exacts.
- Les avant-bras reprennent la même inclinaison locale que les manches ; leurs poignets et mains restent enfants du pivot du coude.
- L'amplitude du balancement est limitée afin d'éviter que l'épaule et le haut du bras ne traversent le torse aux changements de direction.

## PNJ
- Les pivots d'épaules des villageois sont enfants du groupe `torso`, avec une coordonnée Y locale de 0,36 m correspondant à l'ancien Y monde de 1,32 m.
- Le balancement et le travail gardent un mouvement procédural léger sans AnimationMixer individuel.

## Vérifications
- Test des dimensions de manche, de l’encastrement dans le torse, des bornes d’animation et de la symétrie des pivots.
- Contrôle TSX de BudCharacter et VillagerAvatar.
- Essai navigateur recommandé : idle, marche, course, rotation rapide, travail PNJ et observation des coutures aux épaules/coudes.
