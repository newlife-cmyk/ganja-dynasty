# Intégration Archify — analyse interne de GANJA DYNASTY

## Décision

Archify est intégré comme outil de développement transversal à la demande, pas comme dépendance du jeu.

- Dépôt amont : https://github.com/tt-a1i/archify
- Version constatée : `3.3.5`
- Révision épinglée : `3383334ae2d443457af080e4f611e94c26cf12a6`
- Emplacement Git : sous-module `vendor/archify`
- Skill interne : `.agents/skills/ganja-dynasty-archify/SKILL.md`
- Déclencheur : demande explicite « utilise Archify »
- Rapports : `.archify/` (local, ignoré par Git)

Le sous-module est épinglé sur un commit, pas sur la branche amont mobile. Ne pas le mettre à jour automatiquement. Le code amont reste intact ; les règles de projet sont dans le Skill interne et cette page. La racine Archify est sous Apache-2.0 ; le module Code Analysis déclare MIT. Conserver les licences et notices présentes dans le sous-module.

Le dossier Windows déjà disponible chez l'utilisateur, `D:\archify`, peut servir à exécuter l'outil sans seconde copie. Le runner l'utilise seulement si son `HEAD` est identique à la révision épinglée et si aucun fichier suivi n'est modifié. Sinon il retombe sur `vendor/archify`. Pour choisir un autre clone, définir `ARCHIFY_ROOT`, qui doit également être au commit épinglé.

## Pourquoi cette adaptation

Archify fournit deux fonctions différentes qu'il faut garder distinctes :

1. **Code Analysis** : lecture statique du dépôt, extraction des dépendances, regroupement en modules, cycles/couplage, complexité de fonctions, règles de couches optionnelles, Atlas navigable et tâches d'investigation appuyées par des extraits source.
2. **Diagrammes natifs** : architecture, workflow, séquence, flux de données, cycle de vie, ERD, classes, arbre, chronologie et waterfall, à construire à partir de faits réellement observés dans le code.

Pour une première demande « utilise Archify », lancer d'abord Code Analysis. Ne pas générer d'emblée plusieurs diagrammes redondants : choisir ensuite un diagramme ciblé uniquement s'il répond à une question concrète.

## Activer l'analyse

Depuis la racine de GANJA DYNASTY :

```bash
git submodule update --init --recursive vendor/archify
npm run archify:analyze
```

Le runner choisit :
- sur Windows, `D:\archify` si la révision est exacte et si aucun fichier suivi n'est modifié ;
- sinon, le sous-module Git `vendor/archify`.

Il vérifie le commit avant d'exécuter l'outil. TypeScript/JavaScript est l'adaptateur par défaut. Pour le code d'outillage Python :

```bash
npm run archify:analyze -- py
```

Adaptateurs supplémentaires exposés par Archify : `java`, `go`, `rust`, `c`, `cpp`. Leur usage doit être justifié par des sources correspondantes et leurs prérequis vérifiés. Un run analyse un seul adaptateur ; ne pas agréger ses totaux comme s'il s'agissait d'une couverture multi-langage exhaustive.

Si le clone n'a pas ses dépendances et que Node.js >= 18 / pnpm 12.21.0 sont disponibles :

```bash
corepack pnpm --dir vendor/archify install --frozen-lockfile
```

Cette installation concerne le sous-module uniquement ; ne pas ajouter de dépendance au `package.json` racine, au lockfile npm du jeu ou au bundle Netlify.

Le résultat est écrit sous `.archify/analysis-<langue>-<horodatage>/analysis/repo.analysis.html`. Ouvrir ce fichier dans un navigateur local. La commande `prepare` termine sans laisser de serveur. Le rapport contient des extraits du dépôt : il ne doit ni être commité, ni téléversé publiquement.

## Configuration propre au projet

La configuration `ARCHIFY_ANALYSIS_CONFIG.json` active une règle de frontière limitée et vérifiable :

- `authoritative-gameplay` : `src/core`, `src/simulation`, `src/data`, `src/systems/economy`, `src/systems/inventory`.
- `persistence` : `src/systems/save`.
- `playcanvas-runtime` : `src/engine/playcanvas`.
- `react-ui` : `src/ui`.

Les règles interdisent aux couches gameplay et persistance d'importer directement le runtime PlayCanvas ou l'interface React. Le périmètre évite volontairement `src/systems/**` en bloc : `assets`, `camera`, `diagnostics`, `input` et `rendering` contiennent aussi des adaptateurs et systèmes de présentation, pas uniquement de l'autorité métier. Les classer tous comme gameplay créerait des constats trompeurs.

Cette règle ne décrit pas tous les sous-systèmes. `src/world`, `src/entities`, les systèmes de présentation, les modules de tests et l'outillage restent hors de ces couches tant que leurs contrats précis ne sont pas cartographiés. Les imports en dehors des couches sont donc hors de ce contrôle. Archify affiche les comptes de couverture par couche ; un résultat « non vérifié » n'est jamais un résultat PASS.

## Procédure d'analyse

1. Capturer `git rev-parse HEAD`, `git status --short --branch`, la branche et le commit Archify exact.
2. Exécuter `npm run archify:analyze` depuis le checkout de travail.
3. Lire le résumé, la couverture/adaptateur, les cycles, les frontières et les principales pistes de complexité/couplage.
4. Ouvrir les findings prioritaires et extraire leurs tâches/extraits source ; lire les fichiers réels et leurs consommateurs avant toute recommandation.
5. Vérifier les constats importants contre les contrats canoniques du jeu, notamment ADR 0004/0006, `docs/architecture/current-system-map.md`, les commandes autoritaires, les items physiques, jobs, transactions et persistance.
6. Proposer une seule tranche de correction cohérente, si un défaut réel est confirmé. Utiliser TDD, les Skills métier concernés, les tests et la revue Git normaux.
7. Relancer exactement le même adaptateur et la même configuration après les changements. Comparer les constats avec prudence si le périmètre ou la version de l'analyseur a changé.

## Limites et garde-fous

- Analyse statique uniquement : aucun test de jeu, build Netlify, navigateur, playtest, benchmark GPU ou validation de sauvegarde n'est exécuté par Archify.
- Les cycles et warnings sont des signaux à examiner ; ils ne prouvent pas à eux seuls un bug ni qu'un refactoring est souhaitable.
- Les règles de frontières reposent sur les imports résolus de l'adaptateur. Tout code non sélectionné, non résolu, exclu ou situé hors des globs peut être absent du contrôle.
- Archify traite un adaptateur de langage par run. TypeScript couvre aussi JavaScript ; Python reste un run séparé.
- Le HTML contient du texte source capturé. Garder les sorties localement dans `.archify/`.
- Archify ne possède aucune autorité de gameplay et ne doit jamais créer, transférer ou corriger des stocks, jobs, monnaies, ItemEntity, bâtiments, routes, états de sauvegarde ou résultats de production.
- Ne pas utiliser le diagramme Archify comme contrainte implicite de dépendances : seules les règles de frontière déclarées dans la configuration font foi.

## Source amont et maintenance

Le sous-module Git est la source de vérité pour le code amont et sa révision. Pour une mise à jour, proposer une tranche indépendante : examiner le diff amont, les licences, la compatibilité Node/Windows et les dépendances, lancer les tests Archify si disponibles, puis avancer explicitement le gitlink. Ne jamais suivre automatiquement `main`.

Références amont épinglées : [Skill Archify](https://github.com/tt-a1i/archify/blob/3383334ae2d443457af080e4f611e94c26cf12a6/archify/SKILL.md), [Code Analysis — Usage](https://github.com/tt-a1i/archify/blob/3383334ae2d443457af080e4f611e94c26cf12a6/archify/modules/code-analysis/docs/USAGE.md), [Repository authoring](https://github.com/tt-a1i/archify/blob/3383334ae2d443457af080e4f611e94c26cf12a6/archify/references/repository-authoring.md), [Archify PR skill](https://github.com/tt-a1i/archify/blob/3383334ae2d443457af080e4f611e94c26cf12a6/archify-pr/SKILL.md).
