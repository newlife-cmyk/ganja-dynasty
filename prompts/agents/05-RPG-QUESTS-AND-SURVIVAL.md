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
