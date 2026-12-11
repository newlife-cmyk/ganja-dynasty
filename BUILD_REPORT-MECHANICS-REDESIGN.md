# Rapport — revue des moteurs web et refonte du gameplay

**Date :** 11 décembre 2026  
**Socle de code :** `0.12.3-preview.15`  
**Branche :** `feature/playcanvas-engine-migration-preview14`  
**Commit parent :** `6a0d939`  
**Nature :** recherche externe, audit du code de quêtes et tranche documentaire; aucun changement runtime.

## Résumé décisionnel

1. Ne pas lancer un troisième changement de moteur. Three.js/R3F demeure le renderer de production. PlayCanvas 2.24.4 reste le candidat prioritaire dans le laboratoire opt-in; Babylon.js est un challenger ciblé si sa navigation/crowd réduit le coût d'intégration après test. WebGL2 doit rester le chemin de compatibilité principal; WebGPU est opportuniste.
2. Repenser le jeu autour d'une règle : **profondeur dans les conséquences, simplicité dans les commandes**. Les tâches doivent produire des choix, découvertes, expressions de compétence ou récompenses visibles. Les répétitions maîtrisées deviennent automatisables/déléguables.
3. Prioriser la verticale joueur « La première récolte, le premier marché » avant d'étendre davantage la liste de systèmes. Elle relie BUD, une quête à plusieurs approches, la parcelle, un poste de travail autonome, le stock, le choix du débouché et une livraison réelle.

## Recherche et analyse

- Jeux commerciaux : Bellwright, ASKA, Medieval Dynasty et Farmer's Dynasty. Analyse centrée sur leurs boucles, leur progression et les risques de microgestion, grind, répétition et interfaces opaques.
- Projets web ouverts : Claudeage (Three.js/WebGL2, monde 3D et mobs), Aetheria (Three.js/TypeScript/Colyseus, monde en chunks et systèmes de jeu), WebCraft (Three.js/Socket.IO, synchronisation d'un monde partagé). Ce sont des études de faisabilité, pas des preuves d'un niveau AAA ou d'une simulation de colonie complète.
- Moteurs : PlayCanvas, Babylon.js et Three.js; APIs et support WebGPU/WebGL2; Rapier pour contrôleurs et véhicule; Recast/Detour pour évaluation navmesh/crowd.
- Les sources et URLs, les limites des projets et les critères de benchmark figurent dans `docs/game-design/REFERENCE_ANALYSIS.md` et `docs/research/browser-open-world-engine-review-2026-12.md`.

## Décisions de game design

- Boucles multi-échelles : action avec feedback, petite aventure, résolution communautaire, choix de session entre BUD/village/réseau, renaissance régionale.
- BUD : contrôles troisième personne réactifs, inventaire de voyage lisible, progression qui débloque des verbes, et mécanique sensorielle proposée « Échos de sève » à valider contre le lore et le code actuels.
- Survie : alimentation, hydratation, repos et confort/température, préparation contextualisée; besoins modérés, réglables et non punitifs dans les menus.
- Agriculture : lire la parcelle, arbitrer qualité/débit/risque/rotation, récolter avec gestes courts et déléguer après apprentissage.
- Industrie : apprentissage manuel → assistance → automatisation; décisions de qualité, capacité, coûts, coproduits et débouchés, sans étapes de raffinage ajoutées uniquement pour le grind.
- PNJ : autonomie en trois couches (règles du travailleur, politique du bâtiment, règle logistique); un seul panneau de diagnostic doit dire ce qui bloque et quelle action est pertinente.
- Logistique/commerce : planifier route/charge/risque et vivre les premiers convois; toutes les marchandises et paiements restent traçables.
- RPG : quêtes majeures à plusieurs approches, choix à conséquences visibles, échec récupérable et arcs de personnages.
- Anti-patterns : interactions répétées au-delà de trois fois sans variation/délégation, besoins qui drainent le joueur dans les menus, voyages vides, microgestion journalière des PNJ, chaînes opaques et récompenses magiques.

## Audit de l'état réel du code

- `src/data/quests.ts` expose actuellement un type simple `{ id, title, description, objective, reward }` et quatre entrées.
- `src/core/store.ts` utilise `Record<string, QuestStatus>`, des transitions simples et plusieurs commandes/flags spécifiques.
- `src/data/dialogues.ts` utilise des noeuds et choix typés mais un petit ensemble d'effets codés en dur.
- Conclusion : la structure actuelle est un prototype de quêtes simple/partiel; un graphe générique typé à branches persistées, alternatives, conditions d'événements et conséquences reste une cible non implémentée. Aucun statut ACTIF n'est attribué par la seule présence de ce document.

## Fichiers créés ou modifiés

- Créé `docs/game-design/MECHANICS_REDESIGN.md`.
- Actualisé `docs/game-design/REFERENCE_ANALYSIS.md`.
- Créé `docs/research/browser-open-world-engine-review-2026-12.md`.
- Actualisé `docs/game-design/GAMEPLAY_LOOP_AND_PROGRESSION.md` et `ACCEPTANCE_GATES.md`.
- Créé `skills/gameplay-fun-and-loop-design/SKILL.md`; index total : 25 skills.
- Renforcé le prompt maître et les prompts de rôles monde, industrie, PNJ, RPG; index `AI_PRODUCTION_PACK.md`, docs README, `MEMORY.md`, `NEXT_TASK.md`, `CHECKS.md`, `PROJECT_AUDIT.md` et `SKILLS_REFERENCE.md`.
- Aucun fichier runtime, package, savegame ou version applicative modifié. `SAVE_VERSION=14` inchangée.

## Validations exécutées

| Contrôle | Résultat |
|---|---|
| `npm run check:skills` | PASS — 25 `SKILL.md` valides |
| `npm run check:docs` | PASS — 122 liens Markdown locaux sur 103 fichiers, aucun lien cassé |
| `git diff --check` | PASS — aucun problème d'espacement/patch |

## Non exécuté / limites

- Pas de build Vite, test Vitest, build Netlify ou test navigateur pour cette tranche documentaire.
- Pas de benchmark comparatif Three.js/PlayCanvas/Babylon.js sur le matériel cible. Les benchmarks publics cités dans la recherche ne prédisent pas le résultat de Ganja Dynasty.
- La machine de référence historique (Firefox 162, GTX 980 via ANGLE) rend WebGL2 prioritaire; le support WebGPU doit être détecté à l'exécution et n'est pas présumé.
- Les cibles de fun (20 minutes onboarding, un moment significatif toutes les 5–10 minutes, maximum trois répétitions identiques) sont des hypothèses de playtest, non des résultats de tests joueurs.

## Prochaine tranche recommandée

Construire et tester « La première récolte, le premier marché » sur les systèmes existants. Avant d'implémenter un framework complet de quêtes, écrire une preuve jouable à deux approches et définir les événements métier nécessaires. Ensuite seulement généraliser le modèle de quête, le codex contextuel et les choix persistés.
