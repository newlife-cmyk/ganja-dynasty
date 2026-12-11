# Portes d'acceptation gameplay et production

## Gate 0 — vérité du dépôt

- branche, commit et état de travail confirmés ;
- documents actifs et code/test ciblés inspectés ;
- feature classée selon son statut réel ;
- pas de changement dans une branche ou archive parallèle.

## Gate 1 — boucle jouable

- Bud peut lancer une action, recevoir un feedback et la terminer ;
- les ressources nécessaires sont présentes et consommées correctement ;
- une interruption possède un motif et une possibilité de récupération ;
- la boucle reste jouable à la souris/clavier et sans dépendre d'un debug menu.

## Gate 2 — système métier

- identité stable et données versionnées ;
- entrées/sorties, coûts, réservations, délais et capacités documentés ;
- cas normal, limite, pénurie, annulation et reprise testés ;
- aucune ressource, monnaie ou personne créée gratuitement.

## Gate 3 — autonomie PNJ et logistique

- rôle attribué, point de travail et accès routable ;
- décisions autonomes expliquées et déterministes dans les tests ;
- collisions, accès, crowd, transport et états bloqués contrôlés ;
- LOD distant ne perd ni cargaison ni identité ni échéance.

## Gate 4 — monde et rendu

- assets valides, échelle/matériaux/pivots/colliders vérifiés ;
- ombres/lumières évaluées visuellement ;
- chargement mesuré, cache et libération déterministes ;
- WebGPU testé s'il est disponible et WebGL2 fallback testé ;
- pas de comparaison FPS sans mêmes scène, caméra, population, appareil et durée.

## Gate 5 — sauvegarde

- fixtures de version précédente ;
- migration sans création/destruction implicite ;
- sauvegarde/chargement en cours de tâche, transit et contrat ;
- corruption partielle, stockage indisponible et rollback testés.

## Gate 6 — release

Rapporter séparément : lint/format (si configurés), typecheck, tests ciblés, suite entière, build Vite, build Netlify, test navigateur, benchmark, déploiement. Chaque résultat possède commande, statut, date, environnement et limite.

## Définition de fini

Une fonction est terminée seulement lorsque sa boucle est jouable, ses états sont persistés, les systèmes reliés respectent leurs contrats, les cas négatifs sont testés, le feedback UX existe et les documents de reprise sont à jour.
