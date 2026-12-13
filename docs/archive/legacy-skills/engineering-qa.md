# SKILL — ENGINEERING, PERFORMANCE & QUALITY ASSURANCE

Version : 1.0

## OBJECTIF

Protéger la stabilité du jeu et garantir que chaque évolution est réellement intégrée et mesurée.

## 1. AUDIT

Avant toute modification :

- identifier la version ;
- vérifier les dépendances ;
- examiner les scripts concernés ;
- analyser les consommateurs des modules ;
- examiner les tests ;
- rechercher les doublons ;
- identifier les risques de régression.

## 2. ARCHITECTURE

- TypeScript strict lorsque possible.
- Pas de logique métier dans les composants visuels.
- Fonctions pures pour les règles métier.
- Interfaces stables.
- État sérialisable.
- Dépendances explicites.
- Pas de références de rendu dans les sauvegardes.

## 3. PERFORMANCE RENDU

Mesurer :

- draw calls ;
- triangles ;
- géométries ;
- matériaux ;
- textures ;
- mémoire GPU ;
- temps de rendu.

Optimiser :

- instancing ;
- LOD ;
- atlas ;
- matériaux partagés ;
- frustum culling ;
- occlusion culling ;
- gestion des ombres ;
- chargement progressif.

## 4. PERFORMANCE SIMULATION

Mesurer :

- coût par agent ;
- coût par système ;
- coût des itinéraires ;
- fréquence des décisions ;
- nombre d'agents détaillés ;
- temps de mise à jour des stocks ;
- coût de l'économie.

Utiliser :

- mises à jour par événements ;
- files de tâches ;
- caches ;
- fréquences différenciées ;
- simulation distante agrégée.

Ne pas recalculer tout le monde pour une seule modification locale.

## 5. TESTS

### Tests unitaires

Fonctions métier et règles de calcul.

### Tests spatiaux

Routes, parcelles, bâtiments, accès et collisions.

### Tests de navigation

Trajets, blocages, réservations et circulation.

### Tests économiques

Stocks, recettes, flux, transport et prix.

### Tests de persistance

Sauvegardes, migrations et récupération.

### Tests d'intégration

Interactions entre plusieurs systèmes.

Les simulations longues sont réservées aux jalons qui justifient leur coût.

## 6. MESURES DE RÉFÉRENCE

Créer des scénarios reproductibles :

- village calme ;
- marché actif ;
- journée de production ;
- trafic de pointe ;
- livraison régionale ;
- pénurie ;
- route bloquée ;
- forte densité de PNJ.

Comparer les résultats avant et après modification.

## 7. FIABILITÉ

- Aucune perte silencieuse de ressources.
- Aucune réservation permanente sans propriétaire valide.
- Aucun bâtiment inaccessible.
- Aucun itinéraire sans destination valide.
- Aucun objet de rendu conservé après destruction sans raison.
- Aucune migration non idempotente.
- Aucune sauvegarde partiellement écrite.

## 8. VALIDATION

Ordre :

1. contrôles statiques ;
2. tests ciblés ;
3. tests de non-régression ;
4. tests complets ;
5. TypeScript ;
6. build Vite ;
7. validation des assets ;
8. tests de sauvegarde ;
9. exécution réelle ;
10. vérification visuelle.

Indiquer les contrôles non exécutés.

## 9. LIVRAISON

Chaque build doit inclure :

- numéro de version ;
- archive propre ;
- documentation mise à jour ;
- journal des modifications ;
- résultats de validation ;
- SHA-256 ;
- limites restantes.

Ne jamais présenter une validation statique comme une validation visuelle.

Ne jamais présenter une compilation comme une preuve de gameplay fonctionnel.
