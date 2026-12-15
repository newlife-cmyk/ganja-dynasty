---
name: persistence-and-transactions
description: "À utiliser pour le ledger matière, les réservations, reçus, batchs, opérations idempotentes, sauvegardes et migrations de GANJA DYNASTY."
---

# Persistance et transactions

## Références de base

- `../../src/simulation/materialLedger.ts`
- `../../src/simulation/workshopLedgerBridge.ts`
- `../../src/systems/save/saveGame.ts`
- Tests `src/tests/materialLedger*.test.ts` et validateurs autonomes associés.
- Contrat cible : `../../docs/architecture/material-lots-and-traceability.md`.

## État observé

`SaveData` v14 contient désormais une propriété additive optionnelle `physicalWorld` dont le sous-schéma est `schemaVersion=1`. `saveGame.ts` sérialise ce snapshot, migre les anciennes entrées ferraille/capsule/kit vers les conteneurs physiques et vérifie `validatePhysicalWorldInvariants` avant chargement. La migration ne change pas `SAVE_VERSION=14`; les autres ressources restent dans le stockage legacy. La verticale Basse-Rive a un round-trip JSON headless ; les tests Vitest de migration sont ajoutés mais doivent encore être exécutés quand les dépendances sont restaurées.

Le ledger matérialise des emplacements (`StorageLocation`), stocks agrégés par `Material`, réservations et reçus. Le bridge connecte les batchs d'atelier aux transactions. La sauvegarde déclare `SAVE_VERSION = 14` et des migrations v1 à v14; la migration v12→v13 normalise l’état des Maisons des Métiers et v13→v14 initialise les ordres atelier sans créer de population ni de matière. Cela ne signifie pas que la généalogie complète des lots existe déjà.

## Invariants transactionnels

- Pré-vérifier toute opération avant mutation; ne pas laisser un état intermédiaire visible.
- Valider quantité, emplacement, capacité, réservation et propriétaire.
- Les opérations rejouées sont idempotentes ou rejetées avec un motif déterministe.
- La quantité disponible tient compte des réservations actives.
- Une matière en transit ne doit pas rester comptée dans le stock source.
- L'historique des reçus ne doit pas être réécrit silencieusement.
- La migration préserve les états historiques et ne crée pas de stock.

## Extension lot-level

Introduire les lots par étapes et derrière une frontière claire. Convertir les anciens stocks agrégés en lots d'ouverture déterministes avec provenance `legacy-migration`, date de migration et qualité inconnue explicite. Ne jamais inventer une parcelle, variété ou humidité pour un ancien stock. Conserver un seul système autoritaire pour chaque matériau pendant une transaction.

## Tests requis

Copie/immutabilité, réservation/release, capacité, transfert, double exécution, split/merge, rollback, sérialisation, migration v13→v14, reprise des ordres par taskId et bilan matière.

## Persistance des identités monde

Sauvegarder IDs d'items/stacks, conteneurs/parents, propriétaires, transforms monde, état/condition, réservations, jobs, cargos, reçus idempotents, événements et versions de schéma. Valider référence orpheline, parent unique, somme des quantités, capacité, cohérence du cargo et absence de duplication avant commit. Les données legacy ont une provenance inconnue explicite. Lire [authoritative-gameplay-backend](../../docs/architecture/authoritative-gameplay-backend.md) et [physical-world-items-and-interactions](../../docs/architecture/physical-items-and-interactions.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Sauvegarder IDs, parentages, réservations, tâches, buffers, cargaisons, états machine et événements nécessaires au replay ; restaurer sans perte ni duplication.


## Sauvegardes résilientes — fusion du pack GPT

Séparer explicitement données persistantes, valeurs dérivées et état transitoire. Persister des IDs stables et versions de schéma ; ne jamais sérialiser Entity PlayCanvas, références GPU, callbacks, handles physiques ou instances runtime.

Procédure : inventorier les propriétaires d'état ; serialiser en format déterministe et taille bornée ; écrire via la stratégie atomique/récupérable du backend réel ; valider le document chargé avant de muter l'état actif ; appliquer des migrations explicites et testables ; gérer IDs inconnus, nombres invalides, données partielles ou corrompues ; reconstruire après chargement index runtime, refs moteur, navigation et projections.

Tests requis : round-trip, interruption de sauvegarde, entrée corrompue, migration multi-version, restauration déterministe des identités et des jobs. Préserver ici le contrat projet `SAVE_VERSION=14` / `physicalWorld.schemaVersion=1` : toute évolution nécessite un chantier dédié et des fixtures de migration ; ne pas changer de version pour ajouter une simple procédure documentaire.
