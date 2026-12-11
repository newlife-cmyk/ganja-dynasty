# Rapport de build — GANJA DYNASTY v0.12.1-preview.1

**Date :** 10 décembre 2026  
**Version npm :** `0.12.1-preview.1` · **Sauvegarde :** `SAVE_VERSION = 14`  
**Canal :** preview (build navigateur et Vitest complet non validés)  
**Base source :** `ganja-dynasty-v0.12.0-audited-clean.zip`  
**SHA-256 de l’archive source :** `5b593c45c503a90651ec66c5a038e5760ec9bc110b6cfb920f74570de572eaf0`

## 1. Synthèse

La v0.12.1-preview.1 ajoute la première version intégrée des ordres de travail persistants par atelier. Le joueur peut choisir un employé, une recette de son métier, un objectif en nombre de lots (1 à 999) et une priorité, puis suspendre, reprendre ou annuler l’ordre. Le moteur de simulation décide du démarrage effectif, réserve les intrants via les flux atelier existants et suit chaque lot par identifiant de tâche jusqu’à sa clôture.

Cette version reste une **preview**. Les contrôles ciblés du domaine et un scénario manuel d’intégration sont réussis. Les nouvelles suites Vitest ont été écrites, mais Vitest, le build Vite et le runtime navigateur n’ont pas pu être exécutés, car l’installation des dépendances a expiré dans l’environnement de travail.

## 2. Provenance et contenu

- Archive de référence : `ganja-dynasty-v0.12.0-audited-clean.zip` (14 119 466 octets), archive ZIP d’origine testée avec `unzip -t`.
- La version de travail conserve la base 0.12.0 et ses systèmes; elle ne remplace pas le projet par un nouveau scaffold.
- Inventaire du répertoire livré : 362 fichiers, 122 fichiers Markdown, 125 sources TypeScript/TSX, 44 suites Vitest, 34 outils autonomes et 14 skills Agent.
- `package-lock.json` absent; aucun lockfile artificiel n’a été généré.

## 3. Fonctionnalités ajoutées

### 3.1 Domaine des ordres

Nouveau module `src/simulation/workshopOrders.ts` :

- 19 recettes actuellement exposées, filtrées par profession et métier.
- Identifiant stable, village, lieu de travail, recette, priorité, objectif en nombre de lots, état, historique et motif de blocage.
- États `queued`, `active`, `paused`, `blocked`, `completed`, `cancelled`.
- Objectif limité de 1 à 999 lots par ordre; file bornée à 300 entrées, avec retrait prioritaire des entrées fermées si nécessaire.
- Sélection déterministe des ordres compatibles par atelier, en respectant le besoin essentiel des travailleurs et les règles horaires déjà en place.
- Mise en pause, reprise et annulation. Les lots déjà engagés peuvent terminer; aucun nouveau lot ne démarre après pause ou annulation.
- Un atelier avec ordre géré ne retombe pas sur la sélection automatique d’une recette pour contourner un ordre suspendu ou bloqué.

**Limite connue :** l’objectif est un nombre de lots, pas encore un seuil de stock. Les commandes ne permettent pas encore de dire « produire jusqu’à ce que le stock atteigne X » ou « maintenir un minimum de X ».

### 3.2 Réservation et clôture idempotentes

- `WorkshopTask.orderId` lie un lot d’exécution à son ordre source.
- Chaque lot reçoit un `taskId` enregistré dans `reservedTaskIds`; une clôture valide déplace exactement cet identifiant dans `completedTaskIds`.
- Une répétition de la même clôture ne peut pas décompter la réservation d’un autre lot ni dépasser l’objectif.
- La réconciliation après chargement compare les réservations d’ordre aux tâches actives réellement persistées.
- Les intrants, sorties et reçus restent confiés au bridge `workshopLedgerBridge.ts` et au ledger existant; le nouveau module d’ordre ne crée pas une seconde comptabilité de stock.
- Le stock minimal de semences du moulin est protégé lors de la nouvelle sélection des ordres de mouture.

**Limite connue :** la couverture physique du ledger reste celle déjà présente : les sorties physiques autoritaires atelier demeurent limitées à fibre, fil et toile dans les recettes et destinations couvertes. Les autres produits restent dans le chemin agrégé de compatibilité; la présence d’une recette dans la liste ne signifie pas qu’elle est entièrement physical-ledger-backed.

### 3.3 Interface joueur et store

- Nouveau panneau `src/ui/WorkshopOrdersBoard.tsx`, intégré au HUD.
- Sélection d’un employé qualifié, d’une recette, d’un nombre de lots et d’une priorité.
- Vue des commandes, progression, village/atelier, statut, motif de blocage et actions de contrôle.
- Les commandes sont séparées visuellement du tableau des tâches réellement actives.
- Les opérations métier sont exposées par le store Zustand; aucun stock n’est modifié directement par l’interface.

### 3.4 Sauvegardes

- `SAVE_VERSION` passe de 13 à 14; clé courante `tdbo-save-v14`.
- Migration additive v13→v14 initialisant une file vide et le prochain identifiant.
- Les tâches historiques, résidents et stocks ne sont pas artificiellement créés ni remplacés par la migration.
- Tests de migration ajoutés dans `src/tests/saveGame.test.ts`.

## 4. Fichiers principaux modifiés

- `src/simulation/workshopOrders.ts` — nouveau domaine des ordres.
- `src/simulation/workshopProduction.ts` — liaison `orderId` et règle de réserve minimale.
- `src/simulation/villages.ts` — état persistant, sélection, réservations, tâches et clôture.
- `src/core/store.ts` — actions de création et de contrôle.
- `src/systems/save/saveGame.ts` — version 14 et migration v13→v14.
- `src/ui/WorkshopOrdersBoard.tsx` — nouveau panneau joueur.
- `src/ui/HUD.tsx`, `src/ui/EmploymentBoard.tsx`, `src/ui/styles.css`, `index.html` — intégration, présentation et étiquette de version.
- `src/tests/workshopOrders.test.ts` — nouvelle suite domaine/intégration.
- `src/tests/saveGame.test.ts` et tests existants — attente de version courante mise à jour.
- `tools/verify-village-employment.mjs`, `tools/verify-repair.mjs` — contrôles de version de sauvegarde adaptés.
- `README.md`, `AI_HANDOFF.md`, `NEXT_TASK.md`, `AGENTS.md`, `ARCHITECTURE.md`, `PROJECT_AUDIT.md`, `PRESERVED_SYSTEMS.md`, `BACKLOG.md`, `CHECKS.md`, `docs/README.md`, `docs/architecture/current-system-map.md` — documentation de reprise mise à jour.

## 5. Vérifications exécutées dans cette session

| Contrôle | Résultat |
|---|---|
| `node tools/validate-agent-skills.mjs` | 14 skills valides |
| `node tools/validate-markdown-links.mjs` | 107 liens locaux contrôlés dans les 122 fichiers Markdown; zéro lien cassé |
| `node tools/verify-village-employment.mjs` | 102 assertions |
| `node tools/verify-workshop-ledger-selection.mjs` | 52 assertions |
| `node tools/verify-workshop-economy.mjs` | 47 assertions |
| `node tools/verify-repair.mjs` | 15 860 contrôles statiques |
| `node tools/verify-026-rebuild.mjs` | 2 160 assertions; 125 fichiers TS/TSX transpilés sans erreur de syntaxe |
| TypeScript strict ciblé des modules de simulation avec le compilateur global 5.8.3 | réussi |
| Transpile/parse TSX/TS des fichiers modifiés | aucun diagnostic syntaxique |
| Scénario manuel de domaine et d’intégration | réussi : commande de filage Yuna, tâche `yuna:1:9:spinning`, progression 1/1, commande terminée et reçu ledger présent |
| Rejeu de clôture / limites de réservation | réussi dans le scénario manuel; pas de double comptage |

Ces résultats sont ciblés. Ils ne remplacent pas l’exécution de l’ensemble des tests ni un build de production.

## 6. Vérifications bloquées ou non exécutées

- `npm install --ignore-scripts --no-audit --no-fund` : expiré après 300 secondes. Aucun `node_modules` applicatif utilisable et aucun `package-lock.json` créé.
- `npm test -- --reporter=dot` : non exécuté; `vitest` absent. Les 44 suites présentes, y compris la nouvelle suite d’ordres, ne sont pas déclarées passées.
- `npm run build` : non exécuté faute des dépendances React/Zustand/Three/Vite installées. Aucun bundle `dist/` revendiqué.
- Test navigateur, Playwright, montage du panneau, interactions clavier/souris/tactile, WebGL, rendu 3D et profilage GPU : non exécutés.
- `npm run check:all` : non exécuté sur cette preview.

## 7. Impacts et compatibilité

- **Sauvegarde :** schéma 14, migration additive v13→v14.
- **Économie / matières :** les ordres organisent les tâches existantes; les transactions restent sous contrôle du bridge/ledger. Pas de seconde source de stock ajoutée.
- **Population :** aucun résident, itinérant ou candidat artificiel créé par les ordres.
- **Rendu :** nouveau panneau HUD; montage navigateur non vérifié.
- **Performance :** pas de profilage; file limitée à 300 ordres, historique à 24 événements par ordre et affichage UI limité aux entrées récentes.
- **Compatibilité :** les migrations ascendantes sont conservées jusqu’à v14; test Vitest de migration écrit mais non exécuté dans cette session.

## 8. Verdict et suite unique

**Verdict : `0.12.1-preview.1` — preview, non stable.** La tranche d’ordres en nombre de lots est raccordée au domaine, au store, au HUD, au cycle de simulation et au mécanisme de réservation/clôture. Les contrôles `verify-repair` et `verify-026-rebuild` ont aussi été adaptés pour accepter le suffixe SemVer de préversion et afficher la version de build courante dans le titre HTML et le HUD. L’intégration complète doit encore être validée sous Vitest, par un vrai build Vite et dans un navigateur avec WebGL.

**Tâche suivante unique :** `v0.12.1-preview.2` — ajouter les objectifs de stock seuil, en distinguant explicitement l’autorité agrégée et le ledger physique, et en tenant compte des lots déjà réservés avant d’engager une nouvelle tâche. Voir `NEXT_TASK.md`.
