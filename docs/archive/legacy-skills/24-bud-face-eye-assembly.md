# SKILL 24 — Assemblage facial et yeux de Bud

## Référence visuelle
Utiliser `references/character/bud-closeup.webp` pour le visage : yeux mi-clos, paupières végétales épaisses, iris rouge corail, pupilles foncées et expression détendue. La tête reste une fleur de cannabis, pas une tête humaine.

## Repère et ancrage
- La tête de base est une sphère de rayon 0,36 m, mise à l'échelle `[1.02, 1.06, 0.9]` dans son groupe.
- `budFace.ts` calcule le Z de surface de l'ellipsoïde et sa normale à l'emplacement de chaque œil.
- Le centre de l'assemblage est reculé de 0,022 m dans la surface; l'axe local +Z est orienté selon la normale.
- Les positions gauche/droite doivent être symétriques en X et les angles yaw de signes opposés.

## Ordre des couches (arrière vers avant)
1. Socle orbital vert sombre, légèrement plus large que la sclère.
2. Sclère crème rosée, aplatie horizontalement.
3. Iris corail placé en chevauchement avec la sclère.
4. Pupille sombre, chevauchant l'iris.
5. Deux reflets discrets.
6. Paupière supérieure végétale épaisse, couvrant naturellement la partie haute au repos.
7. Bourrelet sourcilier végétal distinct.

Les couches doivent se chevaucher légèrement : aucun iris ou pupille ne doit sembler flotter à distance de la sclère. Éviter les surfaces exactement coplanaires qui produisent du z-fighting.

## Animation
- Clignement bref, lissé, quasi synchrone entre les yeux.
- Le contenu oculaire se comprime sur l'axe Y pendant la fermeture; la paupière descend et augmente légèrement son épaisseur.
- La fermeture doit atteindre une quasi-disparition de la sclère et de l'iris, sans laisser un globe visible au travers de la paupière.
- Animer via refs et `useFrame`, jamais via `setState` à chaque frame.

## Acceptation
- [ ] Les deux yeux sont symétriques et restent ancrés sous la surface florale.
- [ ] L'iris et la pupille ne flottent pas devant la sclère.
- [ ] Les paupières donnent l'expression mi-close de la référence au repos.
- [ ] Un clignement ferme complètement les deux yeux et revient à l'état initial sans saut.
- [ ] Aucun scintillement/z-fighting sous caméra frontale ou oblique.
- [ ] Les tests purs de position, normale et clignement passent.
- [ ] Le rendu doit être confirmé dans le navigateur avant de qualifier le visage de final.
