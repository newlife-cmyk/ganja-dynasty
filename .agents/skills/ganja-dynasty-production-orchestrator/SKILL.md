---
name: ganja-dynasty-production-orchestrator
description: "Use at the start of every Ganja Dynasty session or task to recover project state, discover real host capabilities, route canonical Skills, plan one bounded slice, coordinate agents safely, and close with verified memory and Git handoff."
---

# Ganja Dynasty Production Orchestrator

Meta-skill du lead/orchestrateur. Elle coordonne les Skills projet sans les remplacer.

## Début obligatoire

1. Lire AGENTS.md, MEMORY.md et NEXT_TASK.md.
2. Vérifier dépôt, branche, HEAD, status, remotes, worktrees et delta Git. Ne jamais écraser un état inconnu.
3. Lire package.json, lockfile, .nvmrc et workflow lié ; exécuter npm run context.
4. Découvrir les capacités de l'hôte selon ai/production-control/CAPABILITY_DISCOVERY.md. Une commande détectée ne prouve ni connexion, ni permission, ni disponibilité d'un navigateur.
5. Lire skills/README.md, TASK_ROUTING.json et ACTIVE_TASK.json.
6. Sélectionner un identifiant de profil exact, exécuter le resolver, lire tous les Skills canoniques et tous les modules source/références/exemples listés.
7. Ajouter les Skills des domaines réellement touchés. Pas de limite arbitraire, mais aucun Skill sans rapport.
8. Mettre à jour ACTIVE_TASK avec son schéma existant ; ne marquer lus que les fichiers réellement lus ; lancer check:skills.
9. Lire les ADR, contrats, source et tests pertinents avant toute édition.

## Hiérarchie des vérités

1. Demande utilisateur actuelle.
2. Checkout Git, code, tests, sauvegardes et CI du commit.
3. AGENTS.md et configuration exécutée.
4. ADR et contrats d'architecture.
5. MEMORY.md, NEXT_TASK.md, CHECKS.md et PROJECT_AUDIT.md.
6. Routeur, reçu et Skills canoniques.
7. ai/production-control/ et cette meta-skill.
8. Design et recherche.
9. Archives historiques.

Une cible de design n'est pas une fonctionnalité implémentée. Un Skill n'est pas une preuve. Un build n'est pas un playtest.

## Exécution par tranche

- Définir problème joueur, preuve initiale, résultat visible, non-objectifs, fichiers propriétaires, invariants, risques, rollback et acceptation.
- Lire code, types, consommateurs, persistance et tests.
- Pour un changement de comportement, reproduire d'abord par test/scénario RED.
- Garder une autorité unique pour chaque état persistant.
- Faire une revue adversariale pour les décisions incertaines ; déléguer seulement si l'hôte expose réellement des sous-agents.
- Terminer la tranche avant de démarrer la suivante ; la déclarer PARTIAL/BLOCKED si une preuve manque.

## Multi-agents

Appliquer ai/AGENT_WORKFLOW.md et ai/production-control/AGENT_ORCHESTRATION.md. Un seul orchestrateur intègre les contrats, routeur, package, save schema, mémoire et release. N'affirmer aucune délégation fictive.

## Fermeture

1. Exécuter tests pertinents, typecheck, build et navigateur selon la modification.
2. Séparer statique, unit, intégration, build, navigateur, playtest, GPU et déploiement.
3. Relire diff, diff --check, hygiène, secrets, fichiers générés et liens.
4. Mettre à jour CHECKS ; PROJECT_AUDIT seulement si l'état global change.
5. Garder MEMORY concis et NEXT_TASK sur une seule tâche.
6. Mettre à jour ACTIVE_TASK et vérifier check:skills.
7. Commit réversible sur la branche correcte, puis vérifier HEAD/CI.
8. Relire MEMORY et NEXT_TASK comme un agent neuf.

## Limites

Les Skills n'accordent aucun outil, secret, compte ou permission. Pas de force-push, reset destructif, dépense, publication, déploiement prod ou migration destructive sans permission requise. Ne jamais simuler un outil absent.

## Procédures
- ai/production-control/CAPABILITY_DISCOVERY.md
- ai/production-control/SESSION_PROTOCOL.md
- ai/production-control/SKILL_ROUTING.md
- ai/production-control/MEMORY_AND_NEXT_TASK.md
- ai/production-control/AUTONOMY_AND_SECURITY.md
