---
name: construction_et_colonie
description: Transformer plans de bâtiments en chantiers avec slots, matériaux, ouvriers et progression.
domain: npc
version: 0.1
last_checked: 2026-12-12
confidence: 5
license_notes: Sources référencées dans references.md ; auditer licences/version avant toute intégration.
---
# Construction autonome et gestion de colonie

## Objectif
Faire construire, interrompre, reprendre, réparer et démonter des structures avec consommation réelle.

L’agent doit livrer : (1) un contrat de données et responsabilités, (2) une tranche fonctionnelle, (3) des tests de non-régression et de sauvegarde, (4) une note d’architecture incluant limites et décisions différées.

## Quand l’utiliser
Pour maisons, ateliers, fortifications, routes et aménagements de villages.

## Prérequis
Construction site modules, sockets, recipes, foundations, permissions, jobs and nav obstacles.

Avant d’écrire du code, lire `references.md`, repérer l’architecture existante et vérifier les interfaces déjà disponibles. Ne pas créer une seconde source de vérité si le projet possède déjà un système équivalent.

## Procédure
1. **Observer et cadrer.** Reproduire le comportement actuel, définir l’utilisateur, le scénario cible, les contraintes de moteur, les dépendances et les risques. Relever ce qui est déjà implémenté.
2. **Définir le contrat.** Documenter les entités, états, transitions, IDs stables, événements, erreurs, ownership, sauvegarde et budgets. Les règles gameplay doivent être data-driven lorsque les designers sont amenés à itérer.
3. **Prototyper la tranche.** Décomposer blueprint en modules et sockets. Valider terrain/fondation. Réserver chaque matériau et slot. Affecter bâtisseurs selon skill/tool. Consommer item au placement autoritaire. Recalculer navigation/collision. Gérer météo, interruption et salvage.
4. **Intégrer proprement.** Garder simulation, rendu, UI et outils séparés ; toute mutation durable passe par une commande/transaction validée. Ajouter migration additive ou versionnement explicite.
5. **Valider les cas difficiles.** Tester succès, échec, double exécution, contention, interruption, rechargement, absence de données, version précédente et performance cible.
6. **Documenter la livraison.** Ajouter changelog, métriques avant/après, limites connues, sources/licences et `TO_VERIFY` résiduels.

## Checklist
- [ ] Le résultat attendu et les critères d’acceptation sont vérifiables.
- [ ] Les données, IDs, statuts et invariants ont un propriétaire unique.
- [ ] Les cas d’échec, contention, interruption et reprise sont testés.
- [ ] Le rendu et l’UI ne créent jamais d’état gameplay autoritaire.
- [ ] La compatibilité de sauvegarde, la version moteur et les migrations sont vérifiées.
- [ ] Le coût CPU/GPU/mémoire/disque est mesuré sur une scène représentative.
- [ ] Les dépendances, assets, code et références respectent les licences et attributions.
- [ ] Les décisions incertaines sont marquées `TO_VERIFY` et assorties d’une action.

## Pièges fréquents
- Ajouter des abstractions ou dépendances avant de profiler le besoin réel.
- Stocker un compteur UI qui diverge des objets ou événements réellement présents.
- Coupler la mutation à une animation, un collider, un timer de rendu ou une scène chargée.
- Oublier les cas simultanés : deux NPC, deux commandes, un stock restant, un chemin bloqué.
- Faire évoluer un schéma sans test de sauvegarde ancienne et sans migration idempotente.
- Copier un système d’un jeu cité au lieu de comprendre le problème qu’il résout.
- Faire passer un exemple, un prototype ou un test headless pour une validation production complète.

## Exemples minimaux
**Scénario :** Un mur 4×2 requiert huit blocs ; huit IDs installés pilotent la progression, le renderer ne fabrique aucun bloc.

**Assertion minimale :** après l’action, l’état autoritaire correspond à la règle décrite ; un doublon ou une action invalide ne produit aucun effet secondaire ; le résultat reste cohérent après save/load. Ajouter un test de performance lorsque le skill touche une boucle fréquente.

## Références
Voir `references.md` pour l’URL, le type, la licence/condition, la date de consultation et le score de confiance de chaque source.

## Alternatives
Placement joueur avec ouvriers auto ou full blueprint AI ; délivrer par phases verticales.

Décider à partir d’un prototype comparatif, de la maintenabilité, du support moteur, du profiling, de la licence et du coût d’outillage — pas uniquement des étoiles GitHub.

## À vérifier
`TO_VERIFY` : TO_VERIFY : structure/physique des bâtiments, règles de stabilité et nombre de modules par blueprint.
