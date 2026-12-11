# Vérification — TÊTE DE BEUH : ORIGINES v0.10.37.0

Date : 7 décembre 2026  
Base : continuation directe de v0.10.36.0.

## Correction du personnage Bud

### Cause identifiée

Le rendu de la main utilisait `flowerClusterGeometry`, une géométrie d'icosaèdre de rayon unitaire, avec une échelle de `0.78`. Elle produisait donc une masse végétale surdimensionnée au bout de l'avant-bras, visuellement proche d'un bulbe/pustule. Cette géométrie de fleur n'avait pas sa place dans une articulation anatomique.

Les genoux et chevilles utilisaient également des sphères séparées en surépaisseur, ce qui créait des rotules rondes et des changements de silhouette pendant les rotations.

### Changements

- Remplacement de l'ancien amas floral de poignet par une paume compacte, de dimensions anatomiques (`0.039 × 0.052 × 0.027`), avec le matériau de peau cohérent avec l'avant-bras.
- Suppression du tore de manchette placé sur le même volume que la main : il ajoutait un anneau saillant au raccord poignet/main.
- Suppression des sphères autonomes de genou et de cheville.
- Raccord des segments de jambe par recouvrement contrôlé de `0.011 m`, sans boule de rotule. Les rayons de raccord haut/bas sont identiques (`0.049 m`) pour limiter les marches de silhouette.
- Conservation des pivots et de la cinématique existante : la correction ne modifie pas les angles de marche ni les références d'animation.
- Ajout de tests ciblés sur l'enveloppe des articulations et les bornes de la démarche.
- Incrément de version à `0.10.37.0` ; les validateurs de continuation et les métadonnées de build sont alignés.

## Contrôles

- Revue statique des géométries, pivots, matériaux et transformations dans `BudCharacter.tsx` et `budRig.ts`.
- Test Vitest `src/tests/budRig.test.ts` ajouté, mais non exécuté dans cet environnement : `node_modules` absent.
- Le build complet Vite/TypeScript et le rendu WebGL ne sont pas revendiqués ici. Ils doivent être exécutés sur le poste de développement avec Node 26 pour confirmer le raccord visuel en animation.

## Limites restantes

Le correctif élimine la cause certaine du bulbe de poignet et les capuchons sphériques des jambes. Les épaules restent constituées d'une manche de hoodie qui pénètre le torse, stratégie conservée pour éviter une couture flottante. Une inspection en jeu reste nécessaire pour contrôler les ombres et intersections sous plusieurs angles de caméra et pendant les animations.
