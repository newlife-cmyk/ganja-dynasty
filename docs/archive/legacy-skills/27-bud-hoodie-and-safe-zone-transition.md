# Skill 27 — Silhouette du hoodie de Bud et transitions de zones sûres

## Contrat visuel de Bud
- Garder une seule poche frontale de petite taille, attachée au groupe du torse.
- Les manches supérieures doivent épouser les bras sans former deux grosses boules/pochettes autour du personnage.
- Ne pas ajouter de sphère de joint sur l'épaule si elle dépasse la silhouette textile.
- Les volumes d'épaule suivent le pivot du bras, tandis que la poche de poitrine reste enfant direct du torse et n'hérite pas des pivots des membres.
- Contrôler le diamètre et la longueur des manches via BUD_HOODIE_CHEST et getUpperSleeveDimensions().

## Contrat de transition Rapier
- Ne jamais démonter/remonter une scène contenant des colliders Rapier directement dans useFrame ou pendant useBeforePhysicsStep.
- Depuis un événement de frame, demander une transition via requestWorldTransition et programmer son exécution hors du frame courant (setTimeout(task, 0)).
- Le verrou WorldTransitionGate empêche les portails de lancer plusieurs remplacements avant que le premier soit commis.
- Libérer le verrou après le commit React en surveillant [zone, playerKey] : playerKey change également lors d'un voyage entre villages sans changement de zone.
- Les composants de portail gardent un verrou local pendant leur durée de vie pour éviter les répétitions à chaque frame.

## Critères d'acceptation
- La silhouette de Bud présente une manche de diamètre inférieur à 11 cm (avant échelle globale), sans deux sphères d'épaule visibles.
- La poche de poitrine mesure moins de 24 × 12 cm et reste enfant du torse.
- Un portail traversé pendant plusieurs frames ne programme qu'une transition.
- Les transitions serre → village, village → serre et village → village peuvent être répétées après chaque commit.
- Le test de runtime doit franchir les deux arches et les trois destinations sans erreur Rapier. La validation unitaire du verrou ne remplace pas ce test navigateur.
