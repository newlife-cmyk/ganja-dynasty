# NEXT TASK — Rejeu idempotent du ramassage physique PlayCanvas

## Décision actuelle

- Projet : `0.12.3-preview.47`.
- Branche de migration renderer : `feature/playcanvas-production-migration`.
- Branche de travail de cette tranche : `fix/playcanvas-pickup-command-replay` (PR vers la branche de migration).
- Moteur cible : PlayCanvas Engine 2.24.4 ; migration partielle.
- Renderer de production par défaut : Three.js/R3F/Rapier jusqu'à preuve complète de parité.
- Sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.
- Cette tâche est volontairement une seule tranche. Les autres domaines restent dans `BACKLOG.md`.

## État initial vérifié

Le ramassage positif réel de `basse-rive-scrap-pile-01` est PASS sur Chromium/WebGL2 SwiftShader :
- acteur `bud`, distance 3.31494 m pour 3.5 m de portée ;
- raycast vers l'ID exact, 2 unités de ferraille transférées, nombre monde 3 → 2 ;
- même ItemEntity, provenance, quantité 2 et condition 100 conservées dans `bud-backpack` ;
- sauvegarde v14 restaurée dans un nouveau document du même contexte navigateur ;
- CI migration/browser PASS sur les commits/run enregistrés dans `MEMORY.md` et `CHECKS.md`.

La preuve ne couvre pas encore le rejeu explicite de la même commande pour l'idempotence, la sélection d'autres familles d'entités, l'occlusion et l'interaction E.

## Objectif de la tranche

À partir d'un état de Basse-Rive avec la même palette authorée, exécuter la commande de transfert deux fois avec le même ID/command ID et prouver qu'il n'existe qu'un seul transfert métier :
- premier appel accepté ;
- deuxième appel reconnu comme doublon/no-op ou rejet idempotent conformément au contrat existant ;
- aucune baisse supplémentaire d'item count, aucun deuxième crédit de sac, aucun DomainEvent/récompense/ledger double ;
- save/reload après les deux appels garde une seule entité et le même résultat.

Ne pas inventer une deuxième API ou une clé de déduplication sans lire le contrat actuel. Si les commandes existantes ne possèdent pas de clé de rejeu, définir la stratégie additive compatible avec les commandes/transactions et tester avant implémentation.

## Skills et sources

Résoudre le profil ciblé `playcanvas-pickup-command-replay` via `npm run skills:resolve -- --task=playcanvas-pickup-command-replay`. Ce profil charge `project-onboarding`, `playcanvas-engine-migration`, `engine-runtime-device-and-renderer-parity`, `authoritative-gameplay-backend`, `physical-world-items-and-interactions`, `world-item-automation-and-simulation`, `persistence-and-transactions`, `gameplay-ui-and-progression` et `quality-engineering-and-release`, plus les modules source `architecture_jeu`, `tests_et_debug`, `persistance_monde`, `interaction_3d_et_inspection` et `sauvegarde`.
- `authoritative-gameplay-backend`
- `physical-world-items-and-interactions`
- `world-item-automation-and-simulation`
- `persistence-and-transactions`
- `quality-engineering-and-release`

Lire les contrats `authoritative-gameplay-backend.md`, `physical-items-and-interactions.md`, `world-automation-and-job-runtime.md`, `world-item-automation-matrix.md`, la logique `executeTransferItem`, ses tests, les commandes store et le workflow navigateur actuel.

## Invariants / hors périmètre

- Pas de mutation d'autorité côté PlayCanvas/UI/animation.
- Même ItemEntity ID ; parent unique à chaque instant.
- Aucun changement SAVE_VERSION 14 sans migration dédiée.
- Ne pas rapprocher artificiellement les objets, changer la portée, téléporter Bud ou désactiver l'occlusion.
- Pas de refonte du picking multi-entités dans cette tranche.
- Ne pas changer le renderer par défaut ni retirer Three/R3F/Rapier.

## Validation et critères de Done

- Test RED de rejeu exact sur le contrat métier.
- Tests headless store/physical world et tests commande.
- Test navigateur PlayCanvas : mouvement réel → raycast → transfert → rejeu → sac/monde/event counts → sauvegarde → page neuve → reprise.
- `npm run check:skills`, tests ciblés, Vitest complet pertinent, TypeScript strict, `npm run build:netlify`, workflow navigateur.
- Zéro duplication/perte, zéro erreur console/réseau ; rapport de preuve mis à jour.

La tranche ne passe à Done que quand les valeurs avant/après et le rejeu sont prouvés. Aucun autre chantier n'est commencé avant cette clôture.
