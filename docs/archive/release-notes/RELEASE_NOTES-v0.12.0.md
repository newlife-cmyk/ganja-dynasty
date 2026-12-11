# GANJA DYNASTY — Notes de version v0.12.0-preview

**Date :** 9 décembre 2026  
**Statut :** aperçu de développement; build Vite et suite Vitest non exécutés avec succès dans l'environnement disponible.  
**Provenance historique :** v0.10.61.0 · **Code courant :** v0.12.0-preview  
**Sauvegarde :** v13 (migration additive v12 → v13)

## La promesse de cette version

Le joueur commence à passer d'exécutant à fondateur et gestionnaire. Il construit une Maison des Métiers, accueille des voyageurs, embauche des profils existants et délègue une partie des tâches répétitives à des habitants simulés de façon autonome.

## Nouveautés

- Maison des Métiers gérée séparément dans chacun des trois villages, avec trois niveaux.
- Recrutement ouvert par le premier niveau et trois couchages supplémentaires.
- 16 postes définis, notamment culture, teillage, herboristerie, papeterie, meunerie, boulangerie, textile, cordage, couture, entretien routier, taverne, construction et commerce.
- Embauche d'un itinérant déjà présent : identité conservée, conversion en résident permanent, prime, salaire hebdomadaire et logement pris en compte.
- Une caravane peut apporter un nouveau candidat après un délai déterministe; le système évite les doublons de candidat par village.
- Priorités individuelles (pause, haute, normale, basse) appliquées au classement des travailleurs.
- Progression de compétence : XP à la fin d'une tâche; les employés de niveau 5 ou plus avancent deux phases de travail par cycle valide.
- Maison visible dans le monde 3D et panneau de recrutement intégré à l'économie.
- Nouvelle migration de sauvegarde v12 → v13.
- Nouveau skill d'agent `recruitment-and-village-employment` et documentation de conception/recherche.

## Fonctionnement de l'IA des employés

Les employés utilisent une simulation déterministe, locale et hors ligne. Les décisions dépendent des horaires, des besoins, des compétences, des priorités, des postes et des tâches de production existantes. Aucun LLM distant ni service cloud ne contrôle les stocks, les réservations, les salaires ou les habitants.

## Limites connues

- Les commandes de fabrication persistantes par atelier (quantité cible, seuil de stock, arrêt à la limite, file et causes de blocage) ne sont pas encore intégrées. Le moteur utilise toujours ses tâches atelier automatiques existantes.
- La construction de la Maison prélève des jetons, mais ne consomme pas encore des matériaux du registre physique.
- Le pressier n'a pas encore de lieu de travail matérialisé dédié dans cette boucle de recrutement.
- Les collisions physiques et l'interaction de porte de la Maison restent à faire.
- La simulation n'a pas été profilée sur un navigateur réel; aucun Web Worker n'a été ajouté sans mesure.
- Vitest et le build Vite sont bloqués par les dépendances non présentes dans l'environnement.

## Suite prévue

La prochaine tranche unique est v0.12.1 : les ordres de travail persistants par atelier, intégrés aux réservations et reçus idempotents du ledger. Voir `NEXT_TASK.md`.
