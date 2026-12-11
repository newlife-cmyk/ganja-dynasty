# Ganja Dynasty v0.12.3-preview.5 — synchronisation morph et diagnostic WebGL

## Correctifs

- Ajout de `synchronizeMorphTargetOwner()` dans `renderGeometryIntegrity.ts`. Lorsqu'une géométrie possède des morph attributes pris en charge mais que le mesh n'a pas de tableau de poids ou un dictionnaire à jour, le monitor appelle `updateMorphTargets()` si disponible puis reconstruit les valeurs attendues. Les poids numériques valides sont conservés; les nouveaux sont initialisés à zéro.
- Le garde-fou est appelé dans `onBeforeRender`, avant le passage vers `WebGLRenderer.renderBufferDirect()`, pour les meshes déjà suivis. L'audit complet de scène reste périodique pour ne pas créer une traversal supplémentaire à chaque frame.
- Les diagnostics F8 exposent maintenant les valeurs/longueurs de `morphTargetInfluences`, le dictionnaire des morphs et, lors d'une réparation, l'état du propriétaire avant synchronisation.
- `App.tsx` remplace `THREE.PCFSoftShadowMap` (supprimé) par `THREE.PCFShadowMap`.
- Package, HUD, title HTML et benchmark affichent maintenant `0.12.3-preview.5`.

## Correctifs conservés des versions précédentes

- Preview.3 : ciel Drei `Sky` remplacé par un dôme `MeshBasicMaterial`; morph targets GPU de la bouche procédurale Bud retirés au profit d'une transformation de mâchoire.
- Preview.4 : retrait de `SUN_DIRECTION` inutilisé, qui faisait échouer `noUnusedLocals`.

## Diagnostic à l'origine de cette passe

Le rapport reçu est encore en `0.12.3-preview.2`, et non en `.4` ou `.5`. Il comptabilise 9 812 répétitions de l'erreur Three.js `length ... undefined`; les snapshots montrent le `SkyShader` puis un mesh `BufferGeometry` avec morph attributes `position`/`normal`. Ce rapport ne prouve pas que les correctifs `.3` et `.5` ont été exécutés.

## Limites

La synchronisation morph est une protection ciblée; la cause du crash devra être confirmée par un nouvel export F8 produit par `.5`. Le profil `.2` indique aussi des pointes à 4 FPS, plus de 550 draw calls, environ 550k triangles et 40 PNJ animés. Aucune amélioration de performance n'est revendiquée.
