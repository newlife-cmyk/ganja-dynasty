# Ganja Dynasty v0.12.3-preview.3

## Correctif runtime WebGL

- Retrait du composant `Sky` de Drei, qui injectait un `ShaderMaterial` personnalisé dans le pipeline WebGL associé aux erreurs runtime répétées. Remplacement par un dôme de ciel `MeshBasicMaterial` natif, sans shader custom ni uniforms.
- Suppression des morph targets GPU des deux géométries procédurales de la bouche de Bud. L'ouverture de la mâchoire utilise maintenant une transformation `Object3D` bornée et centrée, ce qui évite le chemin d'upload morph de Three.js.
- Ajout de tests vérifiant que les géométries de bouche ont des attributs position/normale valides et aucune collection morph.
- Conservation du correctif TypeScript Netlify précédent.

## Diagnostic d'origine

Le rapport navigateur du 10/12/2026 indiquait une exception Three.js répétée (`TypeError: ... length ... undefined`) pendant `renderBufferDirect`, d'abord avec le matériau `SkyShader`, puis avec les meshes procéduraux de Bud (géométrie de 481 sommets). Les deux chemins suspects ont été retirés du rendu pour supprimer ces sources de fragilité. La confirmation définitive nécessite un nouveau test sur le déploiement Netlify et un nouveau rapport F8.
