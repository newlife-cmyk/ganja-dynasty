---
name: data_driven_design
description: Modéliser objets, recettes, quêtes et tables de jeu dans des données versionnées et validées.
domain: production
version: 0.1
last_checked: 2026-12-12
confidence: 5
license_notes: Sources référencées dans references.md ; auditer licences/version avant toute intégration.
---
# Conception data-driven et schémas

## Objectif
Créer des schémas, validateurs, outils d’import et règles de migration sans disperser les valeurs dans le code.

L’agent doit livrer : (1) un contrat de données et responsabilités, (2) une tranche fonctionnelle, (3) des tests de non-régression et de sauvegarde, (4) une note d’architecture incluant limites et décisions différées.

## Quand l’utiliser
Quand designers et programmeurs doivent itérer sans recompilation complète ou quand des mods sont prévus.

## Prérequis
JSON/Resources/ScriptableObjects, identifiants stables, schémas et gestion de versions.

Avant d’écrire du code, lire `references.md`, repérer l’architecture existante et vérifier les interfaces déjà disponibles. Ne pas créer une seconde source de vérité si le projet possède déjà un système équivalent.

## Procédure
1. **Observer et cadrer.** Reproduire le comportement actuel, définir l’utilisateur, le scénario cible, les contraintes de moteur, les dépendances et les risques. Relever ce qui est déjà implémenté.
2. **Définir le contrat.** Documenter les entités, états, transitions, IDs stables, événements, erreurs, ownership, sauvegarde et budgets. Les règles gameplay doivent être data-driven lorsque les designers sont amenés à itérer.
3. **Prototyper la tranche.** Lister entités, enums, références et invariants. Définir un schéma strict par type de contenu. Ajouter validation à l’import et erreurs lisibles avec chemin/champ. Séparer données auteur, données runtime et état sauvegardé. Écrire des migrations explicites et des tests de compatibilité.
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
**Scénario :** Une recette `hemp_lime_block` référence `hemp_hurd`, `binder`, `water`, station, durée fictive et outputs ; un validateur échoue si un ItemDef est absent.

**Assertion minimale :** après l’action, l’état autoritaire correspond à la règle décrite ; un doublon ou une action invalide ne produit aucun effet secondaire ; le résultat reste cohérent après save/load. Ajouter un test de performance lorsque le skill touche une boucle fréquente.

## Références
Voir `references.md` pour l’URL, le type, la licence/condition, la date de consultation et le score de confiance de chaque source.

## Alternatives
Resources moteur, JSON Schema ou base SQLite : choisir selon édition humaine, hot reload et taille ; garder une couche d’API stable.

Décider à partir d’un prototype comparatif, de la maintenabilité, du support moteur, du profiling, de la licence et du coût d’outillage — pas uniquement des étoiles GitHub.

## À vérifier
`TO_VERIFY` : TO_VERIFY : format définitif, stratégie des IDs, validation des assets tiers et éventuel hot-reload en build.
