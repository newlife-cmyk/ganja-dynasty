# SKILL 03 — Contrôleur joueur Rapier

## Convention monde
- 1 unité Three.js / Rapier = 1 mètre.
- +Y est vertical ; le joueur regarde initialement vers +Z.
- Spawn et sauvegarde référencent le pivot physique, distinct du pivot du modèle visuel.
- La physique est réglée explicitement sur un pas fixe de 1/60 s.

## Entrées
- `KeyboardEvent.code` : `KeyW/KeyA/KeyS/KeyD` correspondent aux positions Z/Q/S/D sur AZERTY.
- Flèches directionnelles en alternative ; Maj pour courir ; Espace pour sauter ; E pour interagir ; I pour inventaire ; Échap pour fermer/libérer.
- Une action ponctuelle (saut, interaction) est consommée sur front montant via `justPressed` ; les répétitions système ne créent pas de nouvelles actions.
- Les touches sont nettoyées à `keyup`, `blur`, `visibilitychange` et à l'annulation des contrôles tactiles.
- Manette : stick gauche avec deadzone radiale 0,15 et normalisation de la diagonale.

## Mouvement
- Avant et droite sont calculés depuis le vecteur caméra projeté sur XZ.
- Droite caméra : `(-forward.z, 0, forward.x)` ; D va à droite, Q à gauche.
- Normaliser le vecteur final : la diagonale ne doit jamais dépasser la vitesse axiale.
- La vitesse et la gravité sont calculées au pas fixe, indépendamment du taux de rafraîchissement.
- Accélération/décélération progressives ; rotation visuelle vers la vitesse réelle, pas vers une touche brute.
- Les mises à jour physiques passent par `useBeforePhysicsStep` et `useAfterPhysicsStep`, pas par `useFrame`.
- `useFrame` est réservé aux animations visuelles, sans allocation par image ni setState.

## Physique
- Corps `kinematicPosition` avec capsule simple.
- Le contrôleur Rapier calcule la translation corrigée avant de la transmettre via `setNextKinematicTranslation`.
- La gravité et la rotation sont gérées explicitement par le gameplay ; Rapier ne tourne pas le personnage automatiquement.
- Autostep, snap-to-ground et pente maximale sont mesurés dans les scènes réelles.
- La capsule doit être alignée au point de contact au sol ; les colliders de bâtiments/props sont indépendants du maillage décoratif.

## Acceptation
- [ ] ZQSD AZERTY / WASD physique et flèches.
- [ ] D à droite, Q à gauche ; mouvement relatif à la caméra.
- [ ] Diagonale normalisée et vitesse indépendante du framerate.
- [ ] Saut sur front montant ; aucun maintien intempestif après perte de focus.
- [ ] Contrôle manette, deadzone et tactile.
- [ ] Glissement le long des murs, marches, pentes et snap-to-ground testés en runtime.
- [ ] Aucun dépassement de sol et aucun flottement du modèle.
