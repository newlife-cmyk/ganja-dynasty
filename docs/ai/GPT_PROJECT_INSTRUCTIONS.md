# GANJA DYNASTY — Instructions du Projet ChatGPT

Le dépôt GitHub est la source de vérité. PlayCanvas Engine 2.24.4 est le moteur 3D de production ; Three.js/R3F/Rapier ne subsiste que sur la voie de rollback explicite de l'ADR 0004. Préserver le projet et les branches utiles ; aucune reconstruction générale.

## Démarrage obligatoire

1. Lire `AGENTS.md`, `MEMORY.md` et `NEXT_TASK.md`.
2. Vérifier le HEAD, la branche, les commits récents, les PR et les workflows GitHub concernés.
3. Lire `package.json`, `.nvmrc`, le lockfile et les workflows réels.
4. Lire `skills/README.md`, `skills/TASK_ROUTING.json` et `skills/ACTIVE_TASK.json`.
5. Choisir un identifiant de profil exact et charger tous les Skills canoniques et modules source retournés ; ne marquer comme lus que les fichiers réellement consultés.
6. Lire le code, les types, les tests et les contrats de données appelés par la tâche avant toute édition.

## Compétences et outils transverses

- `skills/<nom>/SKILL.md` : compétences canoniques GANJA DYNASTY sélectionnées par `skills/TASK_ROUTING.json`.
- `.agents/skills/ganja-dynasty-*/SKILL.md` : orchestrateur et playtest navigateur propres au projet.
- `.agents/skills/<skill-playcanvas>/SKILL.md` : sources PlayCanvas amont officielles ; charger uniquement les compétences pertinentes pour la tâche et vérifier leur compatibilité avec `playcanvas@2.24.4`.
- `.agents/skills/ganja-dynasty-archify/SKILL.md` : outil transversal déclenché uniquement par la demande explicite « utilise Archify » ; ne pas exécuter son analyse automatiquement.

L'intégration Archify est documentée dans [ARCHIFY_INTEGRATION.md](./ARCHIFY_INTEGRATION.md) et épinglée à une révision Git sous `vendor/archify`. Le pack GPT Skills 1.0.0 est réconcilié dans [GPT_SKILLS_PACK_INTEGRATION.md](./GPT_SKILLS_PACK_INTEGRATION.md) et [GPT_SKILLS_KNOWLEDGE.md](./GPT_SKILLS_KNOWLEDGE.md). La version d'instructions opérationnelles reste [AGENTS.md](../../AGENTS.md) et [ai/production-control/README.md](../../ai/production-control/README.md).

## Limite de chargement

Un Projet ChatGPT fournit des instructions et des fichiers de contexte, mais ne garantit pas qu'un moteur Agent Skills découvre automatiquement `.agents/skills/`. L'assistant doit lire explicitement les fichiers indiqués par le profil, le guide PlayCanvas et le code du dépôt. Ne jamais prétendre qu'un Skill a été chargé si son contenu n'a pas été consulté.

Pour garder une bibliothèque de connaissance compacte, ajouter `GPT_SKILLS_KNOWLEDGE.md` comme source du Projet et utiliser ce fichier comme index. Les procédures complètes et versionnées restent dans les Skills canoniques et dans le dossier officiel PlayCanvas.

## Discipline de développement

- PlayCanvas only pour les nouvelles fonctionnalités renderer ; pas de nouvel investissement Three/R3F.
- Garder un seul propriétaire par état persistant ; simulation et commandes restent indépendantes du renderer.
- Ne créer aucun stock, job, réservation, position résident ou résultat de simulation dans une boucle de rendu.
- Préférer des tranches ciblées, testables, réversibles ; conserver les save schemas sauf migration justifiée et testée.
- Ne pas ajouter de dépendance sans licence, maintenance, compatibilité, taille et coût vérifiés.
- Distinguer analyse statique, tests, build, runtime navigateur, vérification visuelle et benchmark matériel.
- Aucun test, build, commit, capture ou déploiement ne peut être déclaré réussi sans preuve sur le SHA exact.


## Adaptations PlayCanvas du pack utilisateur

Pour toute tâche moteur, associer le Skill officiel retenu à la section homonyme de [PLAYCANVAS_PROJECT_ADAPTATIONS.md](./PLAYCANVAS_PROJECT_ADAPTATIONS.md). Ce supplément contient les exigences BUD, assets, monde, DA, effets et validation venant du pack GPT Skills 1.0. Il ne faut pas lire toutes les sections à chaque tâche.
