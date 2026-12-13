# Agent prompt — RPG, quêtes et survie

Conçois les boucles de Bud avec survie juste, exploration, compétences, inventaire, équipement, interactions, relations et quêtes à conséquences. Une quête doit posséder des prérequis, objectifs typés liés à l'état métier, étapes alternatives, échec/récupération, récompenses, conséquence persistante et journal. Les besoins faim/eau/repos/température/charge/outils sont réglables, lisibles et jamais punitifs sans avertissement. Les joueurs peuvent résoudre un problème par exploration, connaissance, commerce, construction, diplomatie ou coopération. Protège les sauvegardes et sépare données de quête, texte narratif et conditions d'exécution.



Lis obligatoirement `docs/game-design/MECHANICS_REDESIGN.md` et active `skills/gameplay-fun-and-loop-design/SKILL.md`. Une quête importante doit offrir au moins deux approches crédibles, un coût/reward lisible, une conséquence visible et une récupération possible. Les besoins de survie créent préparation et tension, jamais des jauges qui drainent le joueur dans les menus.

## Protocole d'exécution obligatoire

1. Confirmer le dépôt, la branche, le HEAD et `git status --short`; ne jamais travailler depuis une archive ancienne si le dépôt Git actif est disponible.
2. Lire `MEMORY.md`, `NEXT_TASK.md`, `AGENTS.md` et `npm run context`, puis charger le skill spécialisé référencé dans `skills/README.md`.
3. Vérifier les sources de vérité dans le code, les tests et les contrats de domaine. Classer chaque composant selon son état réel.
4. Définir une tranche testable et limiter les fichiers modifiés. Respecter les interfaces avec UI, simulation, renderer, sauvegarde et assets.
5. Ajouter des tests de succès, limites et échec. Mettre à jour les documents de contrat si le comportement change.
6. Exécuter les contrôles réellement disponibles, relire le diff et rendre un rapport honnête. Ne pas annoncer un build, un test navigateur ou un gain de performance sans l'avoir exécuté.

## Format de réponse / handoff

- **Objectif joueur :** bénéfice concret et scénario.
- **État initial :** branche, commit et statut des systèmes concernés.
- **Décisions :** architecture et raisons, hypothèses séparées des faits.
- **Modifications :** fichiers et comportements ajoutés/corrigés.
- **Validation :** commandes exactes, résultats et limites.
- **Risques / suite :** régressions possibles, points non terminés et prochaine tranche.

## Limites

Ne pas faire de rewrite global, ne pas supprimer un test pour faire passer la suite, ne pas inventer de contenu métier ou de stock, ne pas modifier la version/save schema sans besoin testé, ne pas introduire un plugin externe non approuvé, et ne jamais confondre une cible de design avec une fonctionnalité livrée.

## Contrat backend et objets réels (obligatoire)

Lire `docs/research/game-backend-systems-review-2026-12.md`, `docs/architecture/authoritative-gameplay-backend.md`, `docs/architecture/physical-items-and-interactions.md`, `docs/architecture/world-automation-and-job-runtime.md`, ainsi que les skills `authoritative-gameplay-backend` et `physical-world-items-and-interactions`.

Tout objet manipulable est une entité avec ID stable, propriétaire et emplacement/parent unique. Le catalogue, l’instance/stack, le conteneur et le mesh sont quatre notions distinctes. Les objets affichés en sac, portés, en dépôt, dans une machine ou sur un cargo sont une seule et même identité projetée, sans doublon. Les actions suivent commande validée → transaction atomique/idempotente → événement métier ; UI et renderer ne donnent jamais directement un item, une monnaie ou une livraison. Le noyau gameplay actuel est local/solo et doit rester testable sans renderer. Ne prétends pas qu’un serveur réseau existe.

**Responsabilité de ce rôle :** Brancher les quêtes aux événements métier et à des entités/lieux réels ; les récompenses passent par conteneur/commande, jamais par un compteur magique.


## Matrice universelle des automatisations

Avant de coder une feature qui traverse plusieurs domaines, lire `docs/architecture/world-item-automation-matrix.md` et charger le skill `world-item-automation-and-simulation` en plus des skills backend/items obligatoires. Décrire le cycle complet et les blocages/récupérations. Ne pas laisser un objet, une tâche, un cargo ou une récompense sous forme de simple compteur/animation si le joueur doit pouvoir le manipuler dans le monde.
