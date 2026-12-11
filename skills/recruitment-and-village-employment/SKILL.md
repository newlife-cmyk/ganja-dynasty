---
name: recruitment-and-village-employment
description: "Conçoit le recrutement, les métiers, les logements, les priorités, les salaires et l'autonomie des habitants en respectant les stocks et la simulation déterministe."
metadata:
  project: ganja-dynasty
  skill_version: "1.0"
---

# Recruitment and Village Employment

## Quand activer ce skill

À utiliser pour la Maison des Métiers, les candidatures itinérantes, l'embauche, les logements, les salaires, les compétences, les apprentis, les priorités, les files de travail et les événements sociaux liés à l'emploi.

## Sources de vérité

- Simulation emploi : `../../src/simulation/villageEmployment.ts`.
- Monde villageois, besoins, métiers et tâches : `../../src/simulation/villages.ts`.
- Actions de jeu : `../../src/core/store.ts`.
- Interface : `../../src/ui/EmploymentBoard.tsx`.
- Migration : `../../src/systems/save/saveGame.ts`.
- Contrat de conception : `../../docs/simulation/autonomous-workforce.md` et `../../NEXT_TASK.md`.

Le code et les tests priment sur la roadmap. Le terme « IA locale » désigne un moteur de décisions déterministe, pas un LLM externe.

## Invariants obligatoires

1. Un recrutement convertit un itinérant existant en résident permanent; ne pas cloner l'identité ni fabriquer un nouvel individu.
2. Pas d'embauche sans bureau actif, place de logement, trésorerie suffisante, candidat disponible et poste vacant.
3. Un seul candidat itinérant en attente par village; identifiants d'arrivée déterministes et uniques.
4. La population permanente augmente une seule fois lors de la conversion. L'arrivée d'un visiteur ne doit pas gonfler les résidents.
5. La prime d'installation est transférée de la trésorerie au portefeuille; les paies doivent respecter le barème économique existant.
6. La Maison des Métiers augmente la capacité d'hébergement; elle ne crée pas de stocks. Tant que le pont de construction n'existe pas, le coût est explicitement monétaire et ne prétend pas consommer du bois/pierre/fibre.
7. Le poste, le métier et le lieu de travail sont liés; l'ordre de production reste une entité distincte qui doit vérifier atelier, capacité, outil et intrants.
8. Les priorités ne contournent jamais besoins, horaires, santé, réservations, ledger ou reçu idempotent.
9. La progression de compétence peut modifier le temps de travail, jamais le bilan matière ou monnaie d'une recette.
10. Les résultats restent déterministes pour les mêmes sauvegardes, commandes et heures simulées.
11. Toute nouvelle donnée persistée nécessite une migration testée; aucune normalisation ne doit inventer emploi, salaire, lit ou stock dans les sauvegardes anciennes.
12. Le rendu 3D représente les états du domaine; il ne valide ni embauche ni paie.

## Procédure de changement

1. Identifier la personne candidate et vérifier ses états (permanent/itinérant, village, emploi, vie).
2. Identifier le lieu de travail et le métier dans le registre des postes.
3. Vérifier trésorerie, prime, lit libre, capacité du poste, horaire, besoins et accès.
4. Faire muter l'état par une fonction domaine pure; ne pas modifier directement depuis le composant UI.
5. Journaliser une seule fois la transition et maintenir les compteurs population/logement cohérents.
6. Brancher l'action store, l'interface, la scène et la migration séparément.
7. Ajouter tests sur succès, refus, doublon, paie, migration, pause, priorité et reprise de sauvegarde.
8. Vérifier la conservation des stocks, salaires, population et logement dans des simulations multi-jours.

## Contrat futur des commandes

Une commande atelier doit avoir un identifiant stable, une cible, une recette, une quantité/condition, une priorité, un état, une échéance, les besoins d'outils/intrants et un journal d'événements. La réservation est transactionnelle, idempotente et annulable avant commit. Un affichage de commande ne consomme rien. Un employé ne prend la tâche qu'une fois qu'il est éligible et que la réservation est acceptée.

## Critères d'acceptation

- Une seule personne convertie, pas de clone.
- Refus explicite et non destructif des embauches impossibles.
- Postes, salaires et logements cohérents avec l'économie réelle.
- Priorités stables et répartition déterministe.
- Les besoins vitaux interrompent le travail au bon moment.
- La montée de niveau change la cadence sans altérer les sorties.
- Migrations versionnées et données legacy conservées; la version courante est `SAVE_VERSION = 14`.
- Les tests de simulation, audits économiques, tests Vitest et build complet sont exécutés avant d'annoncer une version stable.

## Références

- `../../docs/research/open-world-settlement-and-browser-tech-review.md`
- `../../docs/architecture/adaptive-world-simulation.md`
- `../../docs/architecture/regional-economy-and-contracts.md`

## Outils, équipement et charge des travailleurs

Un poste déclare les tags d'outils, compétences, capacité et conteneur de travail. Un worker utilise un outil réellement détenu ou assigné au poste ; la durabilité évolue selon les actions. Il porte les matières dans ses conteneurs ou utilise un chariot assigné. Le visuel des mains/cargo suit ces possessions. Un tool missing ou une capacité insuffisante bloque le job sans stock magique. Lire [world-automation-and-job-runtime](../../docs/architecture/world-automation-and-job-runtime.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Un poste ouvre des jobs seulement si le bâtiment, accès, capacité, horaires, outils, stockage et demande sont valides ; l’employé porte les mêmes items que le stock source.
