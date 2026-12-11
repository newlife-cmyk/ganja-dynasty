# Vérification — TÊTE DE BEUH : ORIGINES v0.10.42.0

## Base et périmètre
- Base : archive `v0.10.41.0`.
- Version : `0.10.42.0`.
- Ajout ciblé d'un registre de stocks localisés et de primitives de réservation/transfert.
- Aucun changement au format de sauvegarde existant : le nouveau registre est autonome et n'est pas encore intégré à `VillageWorld`.

## Implémentation
- `src/simulation/materialLedger.ts` : emplacements typés (dépôt, atelier, marché, aire de chargement), capacité, quantités par matière.
- Réservation sans déplacement physique, prévention du sur-engagement et libération explicite.
- Transfert atomique entre deux emplacements, avec validation de capacité et de réservation.
- Reçus de transaction idempotents liés à la charge utile : un retry identique est accepté, mais réutiliser un identifiant pour un autre transfert est refusé.
- Validation des snapshots avant future intégration à la persistance.
- `src/tests/materialLedger.test.ts` : tests ciblés couvrant les cas nominaux et les échecs atomiques.

## Contrôles exécutés
- `tools/verify-logistics-layout.mjs` : réussi.
- `tools/verify-workshop-economy.mjs` : 41 assertions réussies.
- `tools/verify-shipment-motion.mjs` : 22 assertions réussies.
- `tools/verify-repair.mjs` : 15 841 assertions réussies.
- `tools/verify-026-rebuild.mjs` : 2 137 assertions ; 106 fichiers TypeScript/TSX transpilés sans erreur de syntaxe.
- TypeScript strict ciblé sur `src/simulation/*.ts` et `src/world/architecture/houseGeometry.ts` : réussi.
- Exécution Node 22 d'un banc de vérification du registre : 12 assertions réussies (réservation, sur-réservation, transfert, retry identique, collision d’identifiant, capacité, libération, validation).
- Intégrité de l'archive source : réussie.

## Limites
- Le module n'est pas encore connecté aux tâches `workTask`, aux `Shipment`, au rendu des caisses ou aux sauvegardes. Il constitue le noyau métier de l'étape suivante, pas encore un système d'entrepôt visible en jeu.
- Vitest (y compris le nouveau fichier `materialLedger.test.ts`), le build Vite et l'observation WebGL n'ont pas été exécutés : les dépendances du projet ne sont pas installées ici.
- Runtime utilisé pour les contrôles : Node 22.16.0 ; validation Node 26 à faire localement.

## Suite
1. Ajouter une migration de sauvegarde versionnée et rétrocompatible pour le registre.
2. Instancier les emplacements du monde à partir des dépôts/ateliers/étals existants.
3. Faire réserver les entrées par `workTask`, puis transférer les matières lors des phases de transport.
4. Lier les quantités d'emplacements à la représentation visuelle des caisses et palettes.
5. Connecter les arrivées de convois au même mécanisme atomique.
