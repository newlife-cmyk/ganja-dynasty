---
name: bud-character-art
description: "Préserve et améliore le personnage Bud : silhouette, tête-fleur, détails botaniques, yeux, paupières, bouche, expressions, rig, articulations, hoodie, casque et locomotion. À activer pour toute modification du personnage ou de ses animations."
metadata:
  project: ganja-dynasty
  skill_version: "1.0"
---

# Bud Character Art

## Quand activer ce skill

Toute modification de la silhouette, tête, visage, bouche, yeux, botanique, rig, bras/épaules, vêtements, animation ou locomotion de Bud.

## Référence visuelle et sources

- `../../references/character/bud-closeup.webp` : référence visage/gros plan.
- `../../references/character/bud-full-body.webp` : référence de silhouette/corps.
- `../../src/entities/player/BudCharacter.tsx` : assemblage principal.
- `../../src/entities/player/budGeometry.ts`, `budRig.ts`, `budFace.ts` : géométrie et repères.
- `../../src/entities/player/BudEye.tsx`, `budMouth.ts`, `budExpression.ts` : éléments faciaux.
- `../../src/entities/player/budBotany.ts`, `budClothing.ts` : tête végétale et vêtements.
- `../../src/entities/player/Player.tsx`, `movement.ts` : intégration et déplacement.

## Règles visuelles

1. La tête reste une fleur dense et lisible, avec des trichomes et détails botaniques cohérents.
2. Les yeux, paupières et bouche gardent leurs points d'ancrage dans le volume facial lors des expressions.
3. Le casque noir et son accent vert, le hoodie noir à logo vert et la silhouette trapue sont des éléments d'identité.
4. Les proportions, la séparation des volumes, les normales et intersections géométriques doivent être vérifiées sur plusieurs poses.
5. Pas de rotules vertes grossières, de raccords visibles, d'excroissances ni de boules primitives sans intention artistique.
6. Préserver le rig et les identifiants utilisés dans les animations; un changement de géométrie ne doit pas casser la locomotion.
7. Garder les fonctions d'expression et de géométrie déterministes lorsque possible.

## Procédure

1. Inspecter les références et les modules existants avant de redessiner.
2. Lire le contrat métier précis pour le visage, les articulations ou les vêtements.
3. Modéliser les modifications de géométrie séparément de la logique d'animation.
4. Ajouter/adapter les tests purs disponibles.
5. Contrôler proportions et intersections sur corps entier et gros plan; si le navigateur n'est pas disponible, le préciser.

## Vérifications utiles

- `npm run check:mouth` (Vitest requis)
- `node tools/verify-project-regressions.mjs` (syntaxe et assertions incluses, pas rendu)
- `npm test -- src/tests/budFace.test.ts src/tests/budRig.test.ts src/tests/budMouth.test.ts` (dépendances requises)
- inspection navigateur/capture réelle pour tout changement visuel.

## Références

- [Direction artistique du personnage](../../docs/archive/legacy-skills/19-character-art-direction.md)
- [Assemblage des yeux](../../docs/archive/legacy-skills/24-bud-face-eye-assembly.md)
- [Détails botaniques](../../docs/archive/legacy-skills/25-bud-botanical-detail.md)
- [Expression faciale](../../docs/archive/legacy-skills/26-bud-facial-expression.md)
- [Hoodie et transition](../../docs/archive/legacy-skills/27-bud-hoodie-and-safe-zone-transition.md)
- [Rig épaules/bras](../../docs/archive/legacy-skills/30-shoulder-arm-rig.md)

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Chaque objet tenu, équipé ou porté par Bud doit être attaché au même `entityId`/slot que le conteneur métier ; l’animation ne peut ni donner ni retirer un item.
