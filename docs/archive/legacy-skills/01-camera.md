# SKILL 01 — Caméra troisième personne

Caméra orbitale avec yaw libre, pitch borné (-30° à +45°), recentrage doux uniquement pendant le déplacement, collision par raycast/sphère et mode épaule lors des dialogues. Mise à jour dans `useFrame`, sans setState à chaque frame. Souris, axe droit de manette et tactile.

## Acceptation
La caméra ne traverse pas les murs; le recentrage ne s'active pas à l'arrêt; transition exploration/dialogue fluide (<0,4 s); tests clavier/souris/manette.
