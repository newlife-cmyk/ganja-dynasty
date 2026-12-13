# Calcination thermique physique du four à chaux — preview.46

## Objectif

Relier le travail du four à des lots physiques de calcaire calibré et de combustible biomasse qualifié. La température, l'énergie, le rendement, les émissions, la masse de chaux vive et le refroidissement proviennent des quantités et profils des `ItemEntity` réservées au work order. Le modèle est déterministe et calibré pour le gameplay ; il ne constitue ni une simulation CFD, ni un modèle de conception, ni un outil de conduite ou de sécurité d'un four réel.

## Autorité et transaction

- Le work order réserve les matières et le combustible existants avant le début du cycle. Les allocations pointent vers les mêmes identifiants d'items que le système de stock et de transport.
- Le modèle ne consomme pas les ressources à chaque tick. Il projette l'avancement thermique depuis le work order, ses pauses et les réservations. L'annulation ne brûle pas le combustible.
- À `RecipeCompleted`, le commit transactionnel consomme les allocations et crée la chaux vive avec sa masse et son profil calculés. Le cycle terminé et son bilan sont enregistrés une seule fois.
- L'avancement est idempotent par tick logique et lié à l'événement de fin correspondant ; une boucle d'automation ne duplique pas une complétion déjà enregistrée par la commande autoritaire.

## Modèle thermique

`physicalLimeKilnThermalProcess.ts` agrège la masse humide, la matière sèche, l'eau à évaporer, le pouvoir calorifique inférieur, l'énergie brute et l'énergie utile de chaque lot de biomasse. Les profils d'humidité et de matière sèche doivent être cohérents avec la masse physique de l'item ; un écart anormal fait refuser le modèle au lieu de créer une énergie fictive.

Le calcaire apporte la masse carbonatée, siliceuse/alumineuse, magnésienne, l'humidité et les contaminants. Le bilan estime l'énergie de traitement, la température cible, le rapport énergie/besoin, la résidence au-dessus des seuils thermiques, la conversion du carbonate, la qualité et les émissions CO₂. Les paramètres sont des constantes de gameplay documentées dans le module.

Le cycle garde une courbe échantillonnée et les phases de chauffe, calcination et palier. Après production, le lot se refroidit de manière déterministe. Le démarrage du slaker sur un lot quicklime est interdit tant que la température reste au-dessus de 80 °C ; le diagnostic et le HUD exposent cet état.

## Héritage matière en aval

- La chaux vive hérite du profil minéral et des valeurs du lot thermique ; la masse produite inclut la perte de CO₂ calculée.
- L'extinction consomme l'identité du lot quicklime et l'eau réellement réservée ; elle hérite des champs minéraux pertinents et marque le stade hydraté.
- Le broyage partage la masse réellement consommée entre liant et fines selon les proportions de recette, et le profil sec du liant correspond à la masse de l'item créé.
- Les validations de bilan vérifient l'absence de masse nominale imposée qui ferait apparaître ou disparaître de la matière.

## Sauvegardes et compatibilité

`kilnThermal` est un bloc optionnel/additif de l'état de la filière. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés. Une ancienne sauvegarde v14 sans bloc thermique est valide ; aucun ancien lot n'est rétroactivement réécrit ou reseedé. Les vérifications chargent explicitement un état ancien.

## Validation

`npm run check:physical-lime-kiln-thermal-process` exécute le scénario thermique intégré de la carrière au lot refroidi, y compris idempotence, événements, émissions, masse, interlock de démarrage slaker, héritage du profil, bilan du broyage et compatibilité v14. `npm run check:physical-lime-diagnostics` vérifie que le HUD/diagnostic lit le même état, sans modifier le monde.
