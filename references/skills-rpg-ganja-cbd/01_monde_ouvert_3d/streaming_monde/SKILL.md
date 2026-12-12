---
name: streaming_monde
description: Découper le monde en cellules streamables avec dépendances, préchargement et déchargement sûrs.
domain: monde_ouvert
version: 0.1
last_checked: 2026-12-12
confidence: 5
license_notes: Sources référencées dans references.md ; auditer licences/version avant toute intégration.
---
# Streaming de monde et cellules

## Objectif
Éviter pop-in excessif, hitch disque et références invalides pendant les déplacements.

L’agent doit livrer : (1) un contrat de données et responsabilités, (2) une tranche fonctionnelle, (3) des tests de non-régression et de sauvegarde, (4) une note d’architecture incluant limites et décisions différées.

## Quand l’utiliser
Pour un monde plus grand que la mémoire confortable ou des transitions rapides cheval/caravane.

## Prérequis
Coordonnées monde, graphe de cellules, budgets streaming, système d’assets async et points d’intérêt.

Avant d’écrire du code, lire `references.md`, repérer l’architecture existante et vérifier les interfaces déjà disponibles. Ne pas créer une seconde source de vérité si le projet possède déjà un système équivalent.

## Procédure
1. **Observer et cadrer.** Reproduire le comportement actuel, définir l’utilisateur, le scénario cible, les contraintes de moteur, les dépendances et les risques. Relever ce qui est déjà implémenté.
2. **Définir le contrat.** Documenter les entités, états, transitions, IDs stables, événements, erreurs, ownership, sauvegarde et budgets. Les règles gameplay doivent être data-driven lorsque les designers sont amenés à itérer.
3. **Prototyper la tranche.** Choisir taille de cellule à partir du contenu et du déplacement. Définir états unloaded/loading/active/unloading. Précharger selon vitesse/direction et portes de visibilité. Garder un cache borné et prioriser joueur/quête. Décharger les scènes visuelles sans perdre l’état persistant. Tester téléportation, retour arrière et faible débit disque.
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
**Scénario :** Le joueur traverse une vallée : cellule voisine se charge avant le seuil, PNJ locaux apparaissent depuis leurs snapshots, le village hors champ reste simulé à faible fréquence.

**Assertion minimale :** après l’action, l’état autoritaire correspond à la règle décrite ; un doublon ou une action invalide ne produit aucun effet secondaire ; le résultat reste cohérent après save/load. Ajouter un test de performance lorsque le skill touche une boucle fréquente.

## Références
Voir `references.md` pour l’URL, le type, la licence/condition, la date de consultation et le score de confiance de chaque source.

## Alternatives
World Partition moteur si mature ; streaming custom par coordonnées si besoin de contrôle fin et outils suffisants.

Décider à partir d’un prototype comparatif, de la maintenabilité, du support moteur, du profiling, de la licence et du coût d’outillage — pas uniquement des étoiles GitHub.

## À vérifier
`TO_VERIFY` : TO_VERIFY : taille cellule, délai de préchargement, budget de cache et support des mods.
