# Instrumentation physique de la filière chaux

## Autorité et persistance

Les mesures sont une extension additive de `PhysicalLimeIndustryState.instrumentation` dans le snapshot du monde physique. Elles sont mises à jour par la simulation à chaque tick logique et ne dépendent pas de la fréquence de rendu. Le format de sauvegarde reste `SAVE_VERSION=14` : les anciennes parties peuvent omettre entièrement `instrumentation`, auquel cas aucun historique rétroactif n'est inventé.

`advancePhysicalLimeInstrumentation` est idempotent pour un même `worldTick` au moyen de `lastProcessedTick`. Il observe les ordres actifs sans réserver, déplacer, consommer ou produire d'items. `recordPhysicalLimeWorkOrderCompletion` ne relève les mesures d'un lot qu'à partir de son événement métier `RecipeCompleted` réussi et des mêmes `ItemEntity` qui ont participé à la transaction.

## Four à chaux

Le compteur de fonctionnement ne progresse que pendant les ticks où un ordre est en cours d'exécution. À la fin d'un lot, la télémétrie mémorise l'identifiant du vrai lot de chaux vive, son profil de température de recette, son temps de résidence, sa conversion de calcination et la durée active du cycle (durée écoulée moins les ticks de pause). La température enregistrée décrit le profil du lot terminé ; elle ne prétend pas être une sonde de température instantanée ni un historique de température dans le temps.

## Extincteur (slaker)

Le relevé d'eau s'appuie sur les quantités d'items eau dont l'événement `RecipeCompleted` confirme la consommation. Le débit par tick est `eau réellement consommée / durée active du work order`. Les totaux cumulés et la moyenne sont persistés. La réserve partagée, les quantités réservées et les stocks restent gouvernés par les transactions et réservations physiques existantes. Aucune pression hydraulique ni fuite n'est simulée par un compteur fictif.

## Broyeur

Le roulement et la courroie disposent d'un modèle de condition indépendant, dégradé uniquement pendant les ticks opérés. Les valeurs de vibration RMS et de désalignement sont des estimations déterministes dérivées de l'usure de ces composants pour le gameplay ; elles ne sont pas présentées comme des mesures de capteurs physiques. La procédure de maintenance spécialisée restaure l'état du roulement au niveau de condition réellement réparé et retend la courroie.

## HUD et diagnostic

Le diagnostic lit les enregistrements persistés et reste une projection en lecture seule. Il présente les compteurs, le cycle courant, le dernier lot du four, les débits observés du slaker et les estimations du broyeur. Les capteurs instantanés de température, de tirage, de pression, de fuite, de vibration directe et de tension/alignement directs restent signalés comme non instrumentés.

## Validation

Le script `npm run check:physical-lime-instrumentation` vérifie le tick unique, les pauses, les données du lot réel du four, la consommation réelle d'eau, les estimations du broyeur, la réinitialisation à la maintenance et la compatibilité des sauvegardes v14 avant instrumentation.
