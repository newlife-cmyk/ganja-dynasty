# NEXT TASK — priorité de conception : première boucle réellement fun

## Priorité 0 — vertical slice « La première récolte, le premier marché »

La revue du 11 décembre 2026 recommande de valider le fun et la lisibilité avant d'étendre encore l'inventaire de systèmes. Le prochain chantier visible joueur est une boucle courte et complète, construite sur les systèmes déjà présents sans les réécrire :

1. Auditer l'état réel des quêtes : `src/data/quests.ts` contient actuellement des objectifs/récompenses textuels et `src/core/store.ts` maintient des statuts simples et des actions spécifiques; ce n'est pas encore un graphe de quêtes générique multi-branches.
2. Sélectionner une quête fondatrice avec deux approches crédibles (ex. réparation technique avec pièces récupérées ou aide d'un spécialiste/échange), sans ajouter de ressources fictives.
3. Relier la quête à une décision agricole lisible, un poste de travail autonome, le stock réel, un choix de débouché local/contrat, puis une livraison et un reçu vérifiables.
4. Ajouter un tutoriel contextuel, les feedbacks de monde/UI/audio et une conséquence visible dans Basse-Rive.
5. Faire tester le parcours 20 minutes sans explication développeur; mesurer les répétitions, les incompréhensions, le rythme et la compréhension des blocages.

**Skills :** `gameplay-fun-and-loop-design` + un skill métier ciblé (`open-world-quest-and-faction-design`, `hemp-value-chain`, `npc-ai-and-navigation` ou `global-trade-network`).

**Documents :** `docs/game-design/MECHANICS_REDESIGN.md`, `REFERENCE_ANALYSIS.md`, `GAMEPLAY_LOOP_AND_PROGRESSION.md`, `ACCEPTANCE_GATES.md`.

Cette priorité n'annule pas les tâches transactionnelles de l'industrie et du commerce déjà listées ci-dessous; elle fixe l'ordre joueur : valider une boucle amusante avec les systèmes présents, puis étendre les filières de façon compatible.

---

## Tâches techniques restantes — chaîne industrielle physique et commerce multi-produits

## État livré dans preview.15

La fibre, la poussière de teillage, le fil et la toile restent dans le registre physique sans duplication dans le stock agrégé. La chènevotte demeure dans le stock agrégé tant que le cycle écologique de compostage la consomme directement; la recette de papeterie combine donc chènevotte agrégée et poussière physique. L'audit économique déterministe de 120 jours doit rester à 13 320 repas et zéro pénurie. `SAVE_VERSION=14` est conservé.

## Étape A — fermer les branches industrielles

1. Migrer la consommation de chènevotte par `circularCycle` vers une transaction physique atomique (compost + matière organique), puis seulement basculer la sortie `chenevotte` dans le ledger; conserver l'audit 120 jours vert.
2. Migrer la sortie `papier` vers le ledger uniquement après avoir raccordé ses consommateurs, stocks de marché, achats ménages, construction, transport et export; aucun double stock.
3. Auditer et migrer ensuite les sorties `corde`, vêtements, huile/tourteau et matériaux de construction avec une verticale testée chacune.
4. Garantir les allocations d'intrants physiques et agrégés explicites, réservation préalable, transfert, capacité, recette, reçu idempotent et sérialisation/reprise.
5. Étendre le bilan matière avec quantités déclarées, coproduits et pertes, sans inventer des mesures de qualité ou la généalogie de lots qui n'existent pas.
6. Préserver les données historiques et `SAVE_VERSION=14` tant qu'une migration de schéma n'est pas justifiée par une preuve et des tests de sauvegarde.

## Étape B — commerce régional puis global

1. Remplacer le cas codé en dur `basse_rive/toile` par une matrice déclarative des matières réellement ledger-backed, villages, acheteurs, réserves, quantités, fenêtres de marché et règles de prix.
2. Ajouter contrats offre/demande, volumes, échéances, qualité, propriété, prix négociés, frais/taxes explicites, acompte/solde et états d'exécution.
3. Faire passer les ventes par des lots réservés, des trajets de fret, réception et reçu de paiement; distinguer livraison, réception, transfert de propriété et règlement.
4. Ajouter destinations/acheteurs externes par étapes, avec délais, capacités, risques et demandes déterministes; pas de marché mondial qui génère des ressources ou de l'argent.
5. Tester concurrence entre ateliers, ménages et commandes, stocks insuffisants, trésorerie insolvabilité, retards, doublons et reprise après sauvegarde.

## Étape C — moteur et monde 3D

1. Rendre reproductible l'installation : revoir l'absence de lockfile, créer et vérifier `package-lock.json`, aligner Node local/Netlify.
2. Exécuter Vitest, TSC/Vite et build Netlify pour preview.15; ouvrir le laboratoire `?renderer=playcanvas-preview` dans Firefox/Chrome, WebGPU puis WebGL2 fallback.
3. Comparer les moteurs avec la même scène/caméra/viewport/durée/40 PNJ sur GTX 980 et machine moderne; aucune promesse de FPS avant mesure.
4. Après critères renderer acceptés, porter un vrai quartier issu des données de zone : heightfield, bâtiments GLB, points d'accès, colliders séparés, charrettes et rigs partagés.
5. Garder A* et graphe routier comme oracle/fallback; évaluer Recast/Detour/crowd sur une tâche séparée. Découpler Rapier de R3F avant décision physique.

## Invariants non négociables

- React reste propriétaire du HUD et des commandes; simulation/ledger sont propriétaires des stocks, métiers et transactions; renderer = projection visuelle.
- Pas de logique économique ou pathfinding métier dans le render loop.
- Pas de stock gratuit, téléportation de marchandises, paiement non financé, vente de stock réservé ou doublon agrégé/physique.
- Pas de bascule PlayCanvas par défaut ni suppression Three/R3F/Rapier avant validation complète.
- Tout livrable indique précisément les validateurs, tests, builds et parcours navigateur réellement exécutés.
