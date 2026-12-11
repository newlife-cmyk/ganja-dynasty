# Simulation du monde à fidélité adaptative

**Statut :** contrat de conception pour les futures mises à jour; seule une partie des outils et systèmes existants est déjà capable de supporter ces règles.

## Les trois échelles

| Échelle | Fidélité | Autorité conservée |
|---|---|---|
| Joueur | Agents importants individualisés, horaires, interaction, stocks accessibles et feedback visible | Simulation métier et transactions existantes |
| Village actif | Tâches, files, réservations et trajets agrégés; PNJ nommés préservés quand ils comptent pour le récit | Identifiants de tâches, livraisons, capacités et bilans |
| Région lointaine | Pas de temps déterministes, bilans de production et événements explicables | Totaux matière/monnaie, commandes et résultats persistants |

Changer d'échelle ne doit jamais créer ou supprimer une ressource, une transaction, un emploi, un trajet ou une progression. Les tâches doivent reprendre avec le même identifiant après sauvegarde.

## Contrôle joueur

- **Assisté** : diagnostic, conseils, alertes dédupliquées et propositions; aucune dépense ni commande automatique sans consentement.
- **Standard** : bâtiments, priorités, budgets, recettes et routes.
- **Expert** : contrats, marges, calendriers, stocks de sécurité et paramètres fins.

Le joueur peut changer de niveau sans perdre les commandes en cours. Pause, accélération, accessibilité, taille UI et notifications sont des paramètres de présentation/rythme, pas des contournements économiques.

## Règles de rythme et de tolérance

Une seule mécanique majeure est introduite à la fois. Les tutoriels sont jouables, utiles, désactivables et rejouables. Chaque blocage indique sa cause (stock, personnel, capacité, route, horaire, énergie ou conformité) et propose au moins une issue raisonnable lorsque c'est possible. Les besoins essentiels ne doivent pas provoquer une spirale punitive irréversible.

## Preuves attendues

- Même graine et mêmes commandes : bilans matière/monnaie équivalents entre fidélités.
- Aucun doublon ou perte lors de pause, sauvegarde, reprise ou changement de région.
- Les PNJ importants conservent identité, relation, tâche et destination.
- Les animations de travail suivent les états de l'atelier.
- Temps CPU et nombre d'agents actifs mesurés sur une scène reproductible.

Skill associé : [`adaptive-world-simulation`](../../skills/adaptive-world-simulation/SKILL.md).
