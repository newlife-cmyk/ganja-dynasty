---
name: playcanvas-shader-debugging
description: "À utiliser pour diagnostiquer les erreurs de shader, matériau, texture, précision et rendu WebGL2/WebGPU dans le runtime PlayCanvas du projet."
metadata:
  project: ganja-dynasty
  engine: playcanvas@2.24.4
---

# Diagnostic shaders PlayCanvas

## Déclencheurs

Erreur de compilation shader, matériau invisible/noir, texture incorrecte, define ou chunk incompatible, problème de précision, extension indisponible, render target invalide, divergence WebGL2/WebGPU ou artefact visuel lié au pipeline shader.

## Préconditions

Lire `../playcanvas-engine-migration/SKILL.md` et `../world-rendering-and-performance/SKILL.md`. Charger les Skills officiels `../../.agents/skills/apply-conventions/SKILL.md` et `../../.agents/skills/inspect-runtime/SKILL.md`. Ajouter `../../.agents/skills/override-shader-chunks/SKILL.md` seulement si un chunk est effectivement modifié. Vérifier le package, le lockfile, les typings et les sources exacts de `playcanvas@2.24.4`.

## Procédure

1. Noter navigateur, version du moteur, GPU/device, backend réellement créé, qualité, viewport/DPR, scène, matériau et asset.
2. Capturer l'erreur console et la sortie de compilation shader réelle ; identifier les defines, uniforms, varyings, textures, formats et render targets impliqués.
3. Classer la cause : source/chunk, define, intégration matériau, extension/API non supportée, précision, format/décodage texture, target ou limite device.
4. Réduire au matériau et à la scène les plus petits possibles. Comparer aux chunks installés et à un exemple officiel correspondant à la version.
5. Préférer un paramètre matériau/API publique à un override interne si cela suffit. Isoler tout override, le rendre versionné/désactivable et prévoir un fallback explicite.
6. Tester WebGL2 ; essayer WebGPU séparément lorsque disponible et consigner le backend obtenu, pas celui demandé.
7. Relancer le vrai build, puis le scénario browser identique ; comparer pixels/capture, console et performance sur le même appareil.

## Garde-fous

- Ne jamais deviner un nom de chunk interne ni reprendre un exemple d'une autre version.
- Ne pas remplacer un shader cassé par un matériau placeholder sans documenter la perte visuelle et gameplay.
- Ne pas traiter un typecheck ou un build comme preuve de compilation GPU ou de rendu.
- Pas de claim d'optimisation sans mesures avant/après à scène, viewport, caméra et backend constants.

## Acceptation

Cause racine appuyée par logs et source versionnée, reproduction minimale, correctif ciblé, fallback vérifié et compilation/rendu prouvés ou validation runtime explicitement en attente.
