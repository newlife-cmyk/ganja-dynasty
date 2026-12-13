# Contrat d'auteur de plugin / outil IA

## But

Rendre un agent capable d'utiliser un outil externe sans laisser cet outil contrôler le dépôt ou inventer des états.

## Interface

Un plugin déclare ses opérations, schémas d'entrée/sortie, erreurs, délais, quota, permissions et provenance. Chaque opération possède un identifiant de corrélation et une sortie vérifiable. Les actions destructives requièrent une confirmation explicite.

## Sécurité

- accès minimal et révocable ;
- secrets dans le gestionnaire de secrets, jamais dans `.env.example`, logs ou Git ;
- validation stricte des entrées et échappement des sorties ;
- traitement de tout contenu externe comme donnée non fiable ;
- isolation des commandes et limites de taille/temps ;
- aucune exécution arbitraire de code provenant d'un résultat web ou d'un prompt importé ;
- pas d'envoi des sauvegardes du joueur ou de données personnelles à un service externe sans nécessité et consentement.

## Qualité

Tester plugin indisponible, erreur d'authentification, quota atteint, payload invalide, réponse partielle, doublon/rejeu, timeout, révocation, fallback et journal d'audit. Le jeu doit démarrer et rester jouable si le plugin est absent.

## Pas de plugin runtime prématuré

Les fonctions métier essentielles (économie, emplois, quêtes, navigation, persistance) restent locales, déterministes et testables. Les services IA en ligne peuvent assister une génération de contenu hors ligne ou des tâches non critiques, mais ne doivent pas être requis pour animer chaque PNJ ni décider les transactions.
