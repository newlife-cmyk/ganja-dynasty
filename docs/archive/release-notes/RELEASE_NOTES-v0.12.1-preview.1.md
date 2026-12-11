# GANJA DYNASTY — Notes de version 0.12.1-preview.1

**Canal :** preview · **Date :** 10 décembre 2026 · **Sauvegarde :** v14

## Nouvelle fonctionnalité : ordres persistants par atelier

Le joueur peut maintenant donner des consignes de production au lieu de dépendre uniquement du choix autonome des ateliers :

- choisir un employé qualifié et une recette compatible;
- définir un objectif de 1 à 999 lots;
- régler la priorité de la commande;
- suivre la progression, le statut et le motif d’un blocage;
- suspendre, reprendre ou annuler une commande.

Les commandes restent distinctes des tâches d’exécution visibles. Un lot en cours est rattaché à un identifiant de tâche; sa réservation et sa clôture sont suivies individuellement afin qu’un rejeu ne consomme pas le lot d’un autre travailleur.

## Sauvegarde

Le schéma passe à v14. La migration v13→v14 initialise une file vide et un compteur d’identifiants; elle ne modifie pas les stocks ni la population existants.

## Limites connues

- Les objectifs par seuil de stock ne sont pas encore implémentés.
- La couverture du ledger physique reste partielle; fibre, fil et toile gardent leur chemin physique existant, les autres sorties peuvent utiliser les projections agrégées.
- Les ordres ne simulent pas encore tous les prérequis de bâtiments et d’outils.
- La build Vite, Vitest complet, le navigateur, WebGL et le profilage GPU n’ont pas été validés dans cette livraison. Cette version n’est donc pas déclarée stable.

## Prochaine étape

`v0.12.1-preview.2` : objectifs de stock seuil, calcul du besoin net tenant compte des réservations, et source d’autorité explicite entre stocks agrégés et ledger physique.

Voir `BUILD_REPORT-v0.12.1-preview.1.md`, `CHECKS.md` et `NEXT_TASK.md`.
