# SKILL 12 — Performance et mesure

## Mesure avant optimisation
Le diagnostic F3 affiche les valeurs du rendu précédent :
- FPS et intervalle entre images ;
- moyenne des draw calls et triangles sur la fenêtre d'échantillonnage ;
- nombre de géométries et textures détenues par le renderer ;
- temps CPU du contrôleur joueur au pas physique (ne pas le confondre avec le temps CPU total de frame).

Lire les compteurs après le rendu correspondant. Le nombre de draw calls n'a pas de seuil universel : mesurer sur les appareils cibles et comparer les mêmes scènes.

## Règles
- Aucun setState par frame ; aucun objet/vector créé inutilement dans `useFrame`.
- Géométries, matériaux et textures partagés ; `InstancedMesh` pour les éléments répétés.
- Pas un AnimationMixer complet par membre de foule sans LOD ou stratégie batch documentée.
- Charger les zones et assets à la demande ; libérer les ressources non utilisées.
- LOD de modèle et d'animation selon distance et visibilité.
- Textures couleur en sRGB ; cartes de données (normal, roughness, AO) dans l'espace linéaire.
- GLB + Meshopt/Draco pour géométrie ; KTX2/Basis pour textures GPU quand le pipeline de build est disponible.

## Acceptation
- [ ] Mesures initiales et post-optimisation consignées pour une même scène.
- [ ] Pas de fuite de géométries ou textures après transitions répétées.
- [ ] Compteurs de foule et stratégie d'animation documentés.
- [ ] Test d'un appareil desktop et d'un appareil mobile représentatif.
