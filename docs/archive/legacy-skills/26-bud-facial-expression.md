# SKILL 26 — Visage expressif de Bud

## Intention artistique
Bud doit conserver l'expression de la référence : regard mi-clos, paupières vertes épaisses, iris corail/ambre, sourire ouvert et détendu. Ne pas transformer le visage en mascotte cartoon générique.

## Assemblage des yeux
- Chaque œil est ancré dans l'ellipsoïde de la tête par `budFace.ts`.
- Ordre des couches : orbite sombre, sclère chaude, iris frontal texturé, anneau limbique, pupille convexe, reflets, paupière haute et basse, arcade végétale.
- L'iris utilise une `CanvasTexture` procédurale avec fibres radiales; son espace colorimétrique est `SRGBColorSpace`.
- Les reflets restent des géométries simples et partagées. Aucun objet n'est créé dans `useFrame`.
- Les paupières sont des surfaces extrudées en courbes, plutôt que des sphères aplaties. Le clignement réduit l'exposition de la sclère et déplace les deux paupières.

## Animation
- `budExpression.ts` contient une fonction pure et déterministe `getBudFacePose(time, motion)`.
- Le regard effectue de micro-saccades bornées; les deux côtés reçoivent un léger déphasage.
- Le mouvement affecte discrètement la hauteur du regard, l'arcade, l'ouverture de bouche et l'inclinaison de la tête.
- Les composants visuels sont animés par refs dans `useFrame`; ne pas appeler `setState` pour les animations par frame.

## Contrôles
- Tester la symétrie des yeux, les bornes du regard, la profondeur iris/pupille, les clignements et les entrées invalides.
- Examiner le visage de face et à 30–45 degrés, à proximité et à distance moyenne.
- Vérifier que les paupières ne traversent pas l'iris et que le motif radial ne se déforme pas.
- Ne pas déclarer la ressemblance finale tant que le rendu navigateur n'a pas été vérifié sur l'image de référence.

## Limites actuelles
Le visage est procédural et non sculpté en haute résolution. La texture d'iris est une CanvasTexture générée au chargement du module. Le rendu final, les ombres et la géométrie des paupières doivent encore être validés en navigateur; le fallback WebGL2 reste le renderer courant.
