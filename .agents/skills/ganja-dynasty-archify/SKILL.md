---
name: ganja-dynasty-archify
description: "Activer Archify uniquement lorsque l'utilisateur demande explicitement « utilise Archify » ou une analyse/cartographie avec Archify du dépôt GANJA DYNASTY. Lance l'analyse statique source-backed, relie les constats au HEAD/à l'état Git et produit un rapport HTML local sans modifier le jeu."
---

# GANJA DYNASTY — Archify interne

## Déclencheur et périmètre

Activer ce Skill uniquement après une demande explicite telle que **« utilise Archify »**. Ne pas lancer Archify automatiquement au début d'une session, d'un build ou d'une tâche de gameplay.

Par défaut, « utilise Archify » signifie : analyser l'architecture réelle du dépôt, les dépendances, les cycles, le couplage, les fonctions complexes et les frontières configurées ; produire le rapport HTML local ; puis expliquer en français les constats les plus utiles avec leurs chemins et lignes.

Ce Skill est d'abord un outil d'analyse en lecture seule. Il ne corrige pas automatiquement les constats, ne crée pas de commit et ne déploie rien. Une demande distincte est nécessaire pour transformer une observation en modification.

## Références obligatoires

1. Lire `docs/ai/ARCHIFY_INTEGRATION.md` et les règles Git de `AGENTS.md`.
2. Lire le Skill amont `vendor/archify/archify/SKILL.md`.
3. Pour l'analyse du code, lire `vendor/archify/archify/modules/code-analysis/docs/USAGE.md`, en particulier « Agent entry and investigation », « Architecture boundaries » et les limites de couverture.
4. Pour une cartographie native, lire `vendor/archify/archify/references/repository-authoring.md`, le schéma du diagramme choisi et les références d'auteur demandées par le Skill amont.
5. Pour une demande qui vise explicitement un diff, une branche ou une PR, lire `vendor/archify/archify-pr/SKILL.md` et sa référence `references/pr-workflow.md`. Une demande d'analyse de dépôt entier n'est pas une demande de diagramme de PR.

Ne recopier ni ne modifier le Skill amont. L'adaptation au projet appartient à ce fichier et à `docs/ai/ARCHIFY_INTEGRATION.md`.

## Préparation locale

Depuis la racine du dépôt :

1. Vérifier `git status --short --branch`, `git rev-parse HEAD`, la branche et `git remote get-url origin`. Retirer tout identifiant ou jeton d'une URL avant de le citer.
2. Vérifier le pin : `git submodule status -- vendor/archify`. Le commit attendu est documenté dans `docs/ai/ARCHIFY_INTEGRATION.md`.
3. Le runner préfère `D:\archify` sur Windows uniquement si son HEAD Git correspond au pin exact et si aucun fichier suivi n'est modifié ; sinon il utilise `vendor/archify`. On peut définir `ARCHIFY_ROOT` explicitement pour un autre emplacement, mais ce clone doit aussi correspondre au pin.
4. Si le sous-module n'est pas initialisé, exécuter `git submodule update --init --recursive vendor/archify`. Ne pas avancer son pointeur.
5. Vérifier Node.js >= 18 et pnpm 12.21.0. Si les dépendances de l'outil sont absentes, installer uniquement celles d'Archify avec `corepack pnpm --dir vendor/archify install --frozen-lockfile` (ou le chemin local choisi). Ne pas modifier le package.json ni le lockfile du jeu pour cette installation.

## Exécuter l'analyse

- TypeScript et JavaScript : `npm run archify:analyze` (adaptateur `ts`).
- Python outillage : `npm run archify:analyze -- py`.
- Autres adaptateurs disponibles : `java`, `go`, `rust`, `c`, `cpp`, sur demande explicite et après vérification des prérequis.

Le rapport est produit sous `.archify/` et s'ouvre localement depuis `.archify/<run>/analysis/repo.analysis.html`. Le processus se termine après préparation ; aucun serveur permanent n'est laissé en arrière-plan.

Le rapport est une capture locale. Conserver le HEAD, la branche, le statut Git, l'adaptateur, les limites de couverture et les commandes exécutées avec le compte rendu. Ne jamais présenter un résultat statique comme une preuve d'exécution ou de panne runtime.

## Règles d'interprétation GANJA DYNASTY

- Les constats Archify sont des pistes à vérifier, pas des verdicts de risque ni des bugs confirmés.
- Suivre les imports et les call sites jusqu'au véritable propriétaire d'un état, d'une écriture ou d'une transaction.
- La simulation TypeScript/Zustand et les commandes métier restent autoritaires ; React possède l'UI ; PlayCanvas ne fait que projeter et gérer le runtime graphique.
- Ne pas déplacer stocks, jobs, paiements, ItemEntity, sauvegardes, règles économiques ou pathfinding métier dans le renderer pour faire disparaître un warning.
- Ne pas déclarer une frontière « propre » si l'adaptateur, la couverture ou la règle n'a pas été exécuté. Les tests et fichiers générés exclus doivent rester visibles dans la portée expliquée.
- Toute correction ultérieure suit le TDD, les Skills métier concernés et la procédure Git habituelle ; refaire ensuite une analyse identique pour comparaison.

## Livrable attendu

Donner le lien local vers le rapport HTML, le SHA analysé, le nombre et les catégories de constats réellement retournés, les principales pistes avec preuves source, les limites de couverture et les tests projet à lancer ensuite. Aucun fichier du rapport contenant des extraits de code ne doit être commité ou partagé publiquement.
