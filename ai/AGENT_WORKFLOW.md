# Workflow multi-agents — Ganja Dynasty

## Rôles recommandés

- **Producer / Orchestrator :** découpe les objectifs, choisit les dépendances, attribue les tâches, tranche les conflits et vérifie que les branches s'intègrent.
- **Architecte technique :** contrats, frontières, performance, persistance, compatibilité navigateur.
- **Gameplay / RPG designer :** boucles, quêtes, Bud, progression, UX et équilibre.
- **Simulation / économie :** recettes, ledger, marchés, contrats, métiers et bilans.
- **NPC / navigation :** routines, jobs, planning, routes, crowd et animation liée aux états.
- **World / rendering :** monde, assets, lumière, ombres, streaming, LOD et renderer.
- **QA / build :** tests, instrumentation, reproductions, acceptance gates, build et release.

Un seul orchestrateur fusionne et commit. Ne pas laisser plusieurs agents modifier simultanément le même module, la mémoire ou la version.

## Règles de parallélisation

1. Chaque tâche a un propriétaire de fichiers et des critères précis.
2. Les tâches indépendantes peuvent travailler en parallèle sur des branches dédiées.
3. Les changements de schéma, `MEMORY.md`, `NEXT_TASK.md`, `package.json` et les contrats partagés sont séquentiels.
4. Chaque agent rend : état initial, fichiers touchés, décisions, commandes exécutées, tests, limites, commit/patch.
5. L'orchestrateur relit le diff et exécute les tests d'intégration après fusion.

## Répartition par feature

Une verticale « atelier de papier » peut être découpée en :
- simulation/ledger (propriétaire des recettes et lots) ;
- logistique (propriétaire des cargos et trajets) ;
- UI (lecture des états, commandes explicites seulement) ;
- tests (fixtures et assertions indépendantes) ;
- intégration (contrôle du flux bout en bout).

Les agents ne dupliquent pas le même état métier dans le renderer/UI.

## Mode de communication

Chaque proposition indique : `Problem`, `Player value`, `Current evidence`, `Contract`, `Files`, `Risks`, `Tests`, `Rollback`. Les opinions techniques sans mesure sont marquées comme hypothèses.

## Prévention des conflits Git

- Toujours confirmer branche et `git status`.
- Ne pas réinitialiser, rebase destructive ou force-push sans demande explicite.
- Ne jamais écraser une modification non committée.
- Préférer des commits atomiques et réversibles.
- Garder le projet sur sa branche de travail documentée; pas de checkout silencieux vers `main`.

## Definition of done d'un agent

Le code est cohérent, les tests ciblés passent ou les limites sont rapportées, le diff est relu, les docs spécifiques sont mises à jour et l'agent ne prétend pas avoir exécuté ce qu'il n'a pas exécuté.


## Contrat d’intégration de flux physiques

Les domaines gardent un propriétaire unique : items/containers, production, jobs, navigation, monnaie, quêtes et rendu ne modifient pas les mêmes données en parallèle. Une verticale multi-agent s'organise autour d'un ID de job et d'un contrat d'échange :

- simulation/ledger : autorité sur réservations, quantités, lots et résultats ;
- workforce/logistique : autorité sur assignation, route et cargo IDs, sans créditer les stocks ;
- renderer/assets : projection de `entityId` et animation des états confirmés, sans mutation ;
- UI : commandes et affichage des reçus/causes de blocage ;
- quêtes/relations : écoute des DomainEvents confirmés, récompense via commande ;
- QA : vérifie la même chaîne headless et en navigateur, les échecs et save/reload.

Le document de référence est `docs/architecture/world-item-automation-matrix.md`. Aucun agent ne peut créer un stock de confort pour faire fonctionner sa partie ; un fournisseur/dépendance externe doit être déclaré dans `ai/plugins/PLUGIN_REGISTRY.md`, rester optionnel et respecter les permissions minimales.


## Contrôle de production intégré

Le processus complet de session, découverte des outils, routage de Skills, mémoire et permissions est centralisé dans [ai/production-control](production-control/README.md). L'orchestrateur commence par `.agents/skills/ganja-dynasty-production-orchestrator/SKILL.md`; les modifications visibles utilisent `.agents/skills/ganja-dynasty-browser-playtest/SKILL.md`. Les Skills méta guident les rôles, sans simuler de sous-agents si le host n'en propose pas.
