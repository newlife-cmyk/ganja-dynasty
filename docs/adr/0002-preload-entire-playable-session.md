# ADR 0002 — Précharger la session jouable avant le Canvas

- **Statut :** accepté, runtime en cours de validation
- **Date :** 2026-12-11

## Décision
La page ne monte pas le Canvas interactif avant d'avoir chargé les modules des deux zones jouables, les assets 3D référencés par le manifeste, les éléments d'interface locaux et les polices déclarées. Une erreur/expiration maintient le sas ouvert ; l'utilisateur peut choisir explicitement un mode de secours. Après montage, compiler les shaders et attendre quelques vraies frames avant d'accepter les commandes.

## Portée
Précharger tout ce qui appartient au contenu actuel, pas les ressources futures/non utilisées. Le cache Drei/Three est mémoire de session ; CacheStorage offline est une décision future distincte.

## Conséquences
Temps d'attente initial plus long, mais moins de chargements inattendus en cours de jeu. Prévoir manifeste auditable, progression, timeout, fallback et tests. Le WebGL context reste un composant séparé : le preloader ne peut pas garantir qu'un navigateur crée un contexte valide.
