# SKILL 02 — Animation de Bud et des personnages

## Identité officielle de Bud
Bud est une mascotte anthropomorphe dont **la tête est une grosse fleur de cannabis**. Ce n'est jamais un humain portant un masque ou un bonnet végétal. Son identité visuelle est fixée par :
- tête volumineuse composée de fleurs compactes, calices, feuilles et trichomes ;
- visage directement intégré à la fleur (yeux mi-clos, paupières expressives, bouche et mâchoire) ;
- casque audio noir avec emblème vert ;
- petit corps trapu, sweat noir à logo vert, membres végétalisés et baskets noires/vertes.

Références visuelles conservées dans `references/character/` : `bud-closeup.webp` et `bud-full-body.webp`. La première fixe la matière et le visage ; la seconde fixe les proportions et la silhouette complète.

## Rig de Bud
Un seul squelette d'acteur, organisé en deux sous-systèmes :

### Corps
- root / bassin ;
- colonne et torse ;
- épaules, bras, coudes, poignets et doigts ;
- hanches, jambes, genoux, chevilles et pieds ;
- pivots de chaussures distincts pour les appuis.

### Tête-fleur
- groupe principal de la fleur ;
- amas de fleurs secondaires et feuilles souples ;
- yeux gauche/droit, iris, pupilles et paupières ;
- mâchoire, bouche, langue et joues ;
- casque et coussinets attachés à la tête.

## Machine à états
- Locomotion : Idle, Walk, Run, Start, Stop, Turn, Jump, Land.
- Interaction : Talk, Listen, Inspect, PickUp, Craft, Trade.
- Social : Smile, Laugh, Annoyed, Curious, Tired.
- Réaction : HitLight, Stumble, Recover, Stun.

Utiliser `AnimationMixer` (un par acteur si clips GLTF disponibles), blending directionnel et crossfade. Les animations procédurales doivent rester pilotées dans `useFrame`, avec `delta` et sans `setState` à chaque image.

## Principes de déformation
- boucles de topologie autour des épaules, coudes, genoux et bouche ;
- weight painting corrigé manuellement ;
- formes correctives pour les expressions et les articulations extrêmes ;
- casque, lacets et chaussures conservent leur rigidité ;
- feuilles et petites fleurs utilisent des os secondaires ou une oscillation légère ;
- aucun mouvement de roulis qui remplace la marche bipède : Bud a bien des bras et des jambes.

## Acceptation
- [ ] Le personnage garde la tête-fleur volumineuse et les proportions de référence.
- [ ] Les yeux et paupières bougent indépendamment.
- [ ] La bouche s'ouvre sans traverser les fleurs environnantes.
- [ ] Les bras et jambes ont des poses crédibles en marche et en course.
- [ ] Les chaussures restent en contact avec le sol.
- [ ] Pas de pop entre Idle, Walk, Run, Jump et Land.
