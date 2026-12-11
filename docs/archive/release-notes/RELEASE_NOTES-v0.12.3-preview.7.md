# Release notes — Ganja Dynasty v0.12.3-preview.7

## Autonomous Workforce 1.0

- Ajout d'une recommandation automatique de poste fondée sur le stock local, la demande, les intrants, les traits du candidat et la capacité du site.
- Ajout du recrutement automatique : le travailleur obtient un métier, un bâtiment, une destination de navigation et un état de déplacement.
- Ajout d'états de main-d'œuvre persistants avec raisons lisibles pour le joueur et les outils de diagnostic.
- L'Employment Board affiche la meilleure affectation et une commande « recruter et affecter » en un clic; l'affectation manuelle reste disponible.
- Les pannes, pauses, besoins critiques, transports et attentes de production remontent désormais dans les états de travail.
- Compatibilité additive avec les sauvegardes existantes; sauvegarde version 14 conservée.

## Vérifications

- 110 assertions recrutement/emploi.
- 25 assertions système de main-d'œuvre autonome.
- Vérification TypeScript stricte de la simulation réussie.
- Build Vite complet, Vitest et rendu navigateur restent à confirmer.
