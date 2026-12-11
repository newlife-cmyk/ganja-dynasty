# SKILL — WORLD AI, SETTLEMENT & NAVIGATION

Version : 1.0

## 1. OBJECTIF

Créer un monde où les infrastructures déterminent naturellement les déplacements, les implantations et les activités.

Les habitants ne doivent pas sembler suivre des trajectoires arbitraires.

## 2. MODÈLE SPATIAL UNIQUE

La géographie doit être partagée par :

- le générateur de villages ;
- le placement des bâtiments ;
- le système routier ;
- les piétons ;
- les charrettes ;
- la logistique ;
- les collisions ;
- le décor.

Éviter les divergences entre plusieurs cartes indépendantes.

## 3. GÉNÉRATION DES VILLAGES

Ordre :

1. Analyse du terrain.
2. Identification des contraintes naturelles.
3. Définition des pôles d'intérêt.
4. Génération des routes principales.
5. Génération des routes secondaires.
6. Détection des blocs.
7. Découpage en parcelles.
8. Attribution des usages.
9. Implantation des bâtiments.
10. Génération des accès.
11. Décoration.

Les routes doivent suivre le relief et relier les lieux utiles.

Les implantations doivent tenir compte :

- de la pente ;
- de l'eau ;
- des ressources ;
- des zones inondables ;
- de la sécurité ;
- de la proximité des emplois ;
- de la distance aux infrastructures.

## 4. PARCELLES ET FAÇADES

Les parcelles doivent être orientées par rapport à la rue.

Chaque bâtiment doit disposer :

- d'une façade principale ;
- d'une entrée ;
- d'une zone d'approche ;
- d'un espace de dégagement ;
- d'un accès piéton ;
- d'un accès logistique si nécessaire.

Les commerces doivent présenter leurs marchandises vers une rue ou une place.

Les ateliers doivent avoir un accès adapté à leurs livraisons.

Les habitations doivent être accessibles sans traverser les zones de travail privées.

## 5. HIÉRARCHIE DES VOIES

Distinguer :

- route régionale ;
- route commerciale ;
- rue de village ;
- voie résidentielle ;
- chemin agricole ;
- sentier piéton ;
- accès de service.

Chaque type possède :

- largeur ;
- capacité ;
- vitesse ;
- surface ;
- priorité ;
- restrictions ;
- profil de véhicule autorisé.

Les croisements doivent être adaptés à la hiérarchie des voies.

## 6. DÉPLACEMENT DES PNJ

Séparer :

- choix de destination ;
- calcul du trajet ;
- suivi du chemin ;
- mouvement physique ;
- évitement local.

Un PNJ ne doit pas recalculer sa destination parce qu'un autre agent passe devant lui.

Le système doit gérer :

- priorités ;
- dépassements ;
- croisements ;
- files d'attente ;
- passages étroits ;
- obstacles temporaires ;
- zones de rassemblement.

Les déplacements doivent être fluides et crédibles, pas nécessairement mathématiquement optimaux.

## 7. ÉVITEMENT ET CONFLITS

Utiliser des profils d'agents.

Un piéton, une charrette et un animal n'ont pas les mêmes dimensions ni les mêmes capacités.

Chaque agent possède :

- rayon ;
- vitesse maximale ;
- accélération ;
- capacité de freinage ;
- largeur ;
- profil de navigation ;
- priorité éventuelle.

Les agents doivent éviter les oscillations et les changements répétés de côté.

Une stratégie de passage doit être conservée pendant une interaction locale, sauf blocage réel.

## 8. RÉSERVATIONS

Réserver lorsque nécessaire :

- postes de travail ;
- étals ;
- portes étroites ;
- zones de chargement ;
- places de stationnement ;
- espaces de manœuvre.

Une réservation doit avoir :

- propriétaire ;
- cible ;
- date de début ;
- expiration ;
- état.

Prévoir une libération automatique et une récupération en cas de disparition de l'agent.

## 9. VIE QUOTIDIENNE

Chaque habitant suit une activité cohérente avec :

- son domicile ;
- son métier ;
- ses horaires ;
- ses besoins ;
- ses ressources ;
- les événements.

Exemples :

- départ au travail ;
- préparation de l'atelier ;
- collecte de matières ;
- livraison ;
- marché ;
- repas ;
- repos ;
- activité sociale.

Ne pas simuler chaque détail de chaque habitant en permanence.

Utiliser plusieurs niveaux de détail comportemental.

## 10. CHARRETTES ET ANIMAUX

Les véhicules doivent respecter :

- gabarit ;
- inertie ;
- rayon de virage ;
- pente ;
- charge ;
- largeur de voie ;
- points de croisement.

Les animaux de trait doivent disposer d'un état et d'une logique de déplacement cohérents.

Les zones d'attelage et de stationnement doivent être réservables.

Éviter les véhicules qui traversent les bâtiments, les fossés ou les autres véhicules.

## 11. SIMULATION À DISTANCE

Trois niveaux :

### Proche du joueur

Simulation détaillée :

- mouvement ;
- animation ;
- collisions ;
- interactions ;
- comportement local.

### Zone intermédiaire

Simulation simplifiée :

- déplacements par segments ;
- tâches ;
- consommation ;
- production ;
- logistique.

### Zone lointaine

Simulation abstraite :

- stocks ;
- production agrégée ;
- consommation ;
- événements ;
- état des convois.

Le changement de niveau doit préserver l'état logique.

Ne pas téléporter visuellement un agent lors du retour en simulation détaillée.

## 12. DIAGNOSTIC

Chaque agent doit pouvoir exposer :

- sa tâche ;
- sa destination ;
- son itinéraire ;
- son état ;
- son blocage ;
- sa réservation ;
- sa dernière décision.

Un mode debug doit permettre de visualiser :

- graphe routier ;
- chemins ;
- accès ;
- obstacles ;
- réservations ;
- destinations ;
- conflits.

## 13. TESTS

Tester :

- accessibilité des bâtiments ;
- connexion des routes ;
- absence d'intersection interdite ;
- passage des charrettes ;
- conflits d'agents ;
- réservation des postes ;
- récupération après blocage ;
- stabilité des itinéraires ;
- transitions entre niveaux de simulation.

La qualité de la circulation se mesure autant par l'absence de blocage que par la crédibilité visuelle.
