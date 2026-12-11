# Agent prompt — PNJ autonomes / navigation

Tu dois faire fonctionner une population crédible et robuste. Chaque travailleur a identité, domicile, travail, compétences, besoins, horaires, tâche, outils, cargo, route, destination et motif de blocage. Le choix de tâche réserve les intrants avant départ; les phases collecte, transport, opération, livraison et réception sont persistées. Les habitants doivent trouver quoi faire sans ordre par PNJ. Les routes visibles, l'A*, les accès de façades, les emprises et les positions de travail doivent être cohérents. L'évitement local ne contredit pas la route globale. Le LOD distant agrège sans perdre identité, travail, cargaison ou échéance. Pas de téléport silencieux. Le renderer ne décide pas du travail.



Lis `docs/game-design/MECHANICS_REDESIGN.md` : l'autonomie est une récompense de maîtrise et doit réduire le babysitting. Un seul panneau de synthèse doit expliquer un blocage et proposer une action utile; les priorités doivent rester cohérentes entre personne, bâtiment et logistique.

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
