# Vérification — TÊTE DE BEUH : ORIGINES v0.10.43.0

## Base et périmètre
- Base : archive `v0.10.42.0`.
- Version : `0.10.43.0`.
- Durcissement ciblé du registre de stocks localisés ; aucune modification du moteur économique ou des sauvegardes.

## Modifications
- Validation des identifiants avec une liste de caractères sûre ; refus des clés spéciales de prototype.
- Validation stricte des villages, types d'emplacement et matières connues.
- Vérification des objets de stock, capacités, réservations et reçus de transaction.
- Calcul des réservations actives cumulées par lieu/matière ; rejet des snapshots qui réservent davantage que le stock disponible.
- Validation défensive : un objet malformé renvoie `false` au lieu de faire échouer le chargement par exception.
- Motif de réservation borné à 240 caractères pour rester cohérent avec le validateur de sauvegarde.

## Contrôles exécutés
- TypeScript strict ciblé : `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution Bundler --skipLibCheck src/simulation/*.ts src/world/architecture/houseGeometry.ts` — réussi.
- `tools/verify-026-rebuild.mjs` — 2 137 assertions ; 106 fichiers TS/TSX transpilés sans erreur de syntaxe.
- Banc Node compilé depuis `materialLedger.ts` — 13 assertions runtime réussies : création, réservation, disponibilité, retry, transfert, idempotence, sur-réservation persistée, clé `__proto__`, structures malformées et village invalide.
- Intégrité ZIP source : réussie avant modification.

## Limites
- Vitest complet, build Vite et rendu navigateur/WebGL non exécutés (dépendances absentes).
- Le registre n'est toujours pas connecté au schéma `SaveData`, au `workTask`, aux convois `Shipment` ou aux quantités affichées en 3D. Aucune conversion automatique des stocks historiques n'est effectuée.
- Runtime de contrôle : Node 22.16.0, pas Node 26.

## Suite
1. Introduire le registre dans le store et le schéma de sauvegarde par migration rétrocompatible.
2. Définir une migration explicite des stocks historiques pour éviter tout double comptage.
3. Connecter réservation/consommation des matières aux tâches d'atelier.
4. Connecter le transfert aux trajets et livraisons.
5. Projeter les quantités persistées sur les palettes et caisses visibles.
