# SKILL 05 — Quêtes et réputation

Définir les quêtes dans `data/quests` avec états `not_started`, `active`, `complete`, `turned_in`, objectifs, conditions, récompenses et embranchements. Réputation initiale : botanistes, réseau, collectif, sanitaire. Les conséquences affectent dialogues, prix et accès.

## Acceptation
Ajouter une quête par données sans changer le moteur; choix moral persistant; échec possible si une condition est manquée.

Tranche 0.3.0 : `district_relay` est la quête de référence pour une boucle complète. Nora la déclenche; la réparation du relais la passe à `complete` et attribue +2 Réseau et +5 jetons une seule fois.
