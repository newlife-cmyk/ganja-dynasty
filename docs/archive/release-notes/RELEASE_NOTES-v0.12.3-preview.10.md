# Ganja Dynasty v0.12.3-preview.10 — correctif de rendu adaptatif

## Diagnostic d’origine

La capture navigateur de preview.8 (Firefox 162, Windows (Win32), WebGL 2, NVIDIA GeForce GTX 980, viewport 1356 × 727) a mesuré 37,04 FPS moyens sur 30,864 secondes, une médiane de frame à 26 ms, un p95 à 32 ms, un p95 de 717 draw calls et 568 637 triangles. Le tier adaptatif était `low` pendant les 60 fenêtres mesurées, mais le renderer restait à `pixelRatio = 1.3`.

## Correctifs

- Synchronisation explicite du DPR adaptatif dans l’état R3F et sur `WebGLRenderer.setPixelRatio()`. Le tier low doit donc ramener le pixel ratio à 1.0 lorsque le gouverneur le décide.
- LOD des habitants : avatar complet à proximité, silhouette à quatre meshes à distance; les géométries simplifiées sont partagées. Les calculs de pose détaillée sont ignorés pour les silhouettes éloignées.
- Distance de LOD monde abaissée à 0,68 en tier low et 0,88 en balanced.
- Remplacement du booléen `shadows` par `shadows={{ type: THREE.PCFShadowMap }}` : les ombres restent activées et le mode PCFShadowMap est explicite.
- Mise à jour du numéro de build dans le package, le HUD, le logger runtime, les captures de performance, les outils d’audit et le wrapper Netlify.

## Systèmes préservés

Aucun changement à Rapier, au pathfinding, aux trajets PNJ, à l’emploi autonome, aux recettes, aux stocks, aux transports ou à l’économie. Les habitants restent simulés et autonomes même lorsque leur modèle visuel est simplifié. `SAVE_VERSION = 14` reste inchangée.

## Validation et limites

Les vérifications ciblées du rendu, des diagnostics, de la navigation, de l’emploi et du pathfinding ont réussi dans l’archive; le détail des assertions est consigné dans le rapport technique. Neuf fichiers TypeScript/TSX modifiés ont été transpilés sans erreur de syntaxe. Cela ne remplace pas `tsc -b`, Vitest complet ni un essai du rendu dans Firefox. Le build complet et la mesure F3 de preview.10 doivent encore être validés dans Netlify. Les avertissements `THREE.Clock` et « deprecated parameters » ne sont pas supprimés, faute d’identification certaine de leur origine dans les dépendances. Les chargements lents du GLB et de quelques textures PBR restent un sujet distinct; le préchargement rapportait 42/42 ressources sans erreur.
