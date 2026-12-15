# NEXT TASK — E2E Chromium des deux coursiers et charrettes physiques

## Base

- Toujours vérifier HEAD/branche réels au démarrage. Base observée avant PR #25 : `main@758bb5cb31a6a276241d81fe2e04d5e572f42bd6`.
- Version déclarée : `0.12.3-preview.49`.
- PlayCanvas Engine 2.24.4 par défaut ; Three/R3F/Rapier rollback explicite uniquement.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.
- PR #21–#24 fusionnées ; les workflows stable et runtime post-merge de #24 sont PASS.
- La tranche catalogue/validation PlayCanvas de la PR #25 est un prérequis de contrôle des assets ; vérifier sa fusion et le HEAD réel avant de commencer ce prochain chantier.

## État déjà implémenté — ne pas refaire

- Poste de recrutement réel `br-coursier`, deux places.
- Un second arrivant réel peut être embauché par l'action publique et devenir résident coursier permanent.
- Une seconde charrette physique possédée est provisionnée après embauche : ID stable dérivé du résident, propriétaire explicite, 80 kg, 160 L, 16 slots, provisioning idempotent.
- Le dispatch peut affecter deux demandes simultanées à deux workers et charrettes distincts ; capacités entrantes réservées, retry idempotent, fallback panier lorsque chariot plein.
- Tests existants : `src/tests/basseRiveSecondCourier.test.ts` et `tools/verify-physical-hauling-scheduler.mjs`. Les lire et étendre, ne pas dupliquer le système.

## Objectif

Prouver dans le navigateur une tournée physique complète avec deux coursiers et leurs deux charrettes, en utilisant les vraies commandes UI et les ItemEntity réellement présentes. Ne pas s'arrêter aux tests de domaine/scheduler.

## Procédure

1. Résoudre le profil réel dans `skills/TASK_ROUTING.json`, lire tous les Skills métier et PlayCanvas utiles ainsi que leurs adaptations projet et le skill de playtest navigateur.
2. Créer un scénario déterministe avec deux arrivants éligibles. Recruter via l'action publique, avancer le calendrier et effectuer l'embauche réelle ; ne pas injecter un faux résident dans le store.
3. Vérifier dans le runtime les deux acteurs, propriétaires, IDs stables, position au sol, colliders et points d'interaction des deux charrettes.
4. Lancer deux demandes depuis des ItemEntity distinctes. Vérifier un seul job par worker, deux sources réservées atomiquement, deux destinations/capacités réservées et aucun doublon.
5. Suivre en Chromium les deux résidents/charrettes sur les trajets A*, contournements et arrivées ; aucun déplacement téléporté ni cargo visuel sans parent métier.
6. Ouvrir chacun des deux inventaires avec le vrai raycast/UI ; transférer un item exact entre stockage, charrette et sac de Bud ; vérifier ID, quantité, provenance, réservation, parent unique et reçu.
7. Couvrir charrette pleine, panier fallback, source vide, destination saturée, route bloquée, annulation et retry.
8. Sauvegarder en cours de trajet et après livraison ; recharger dans un nouveau document Chromium et vérifier résidents, charrettes, transforms, jobs, réservations, cargos et save v14.
9. Terminer deux livraisons réelles et prouver un seul débit/une seule réception par ItemEntity, puis la libération exacte des réservations.
10. Capturer le SHA, seed, viewport/DPR, browser, backend réel, console/réseau, IDs d'items/containers, états avant/après et artefacts. SwiftShader n'est pas un benchmark matériel.

## Critères d'acceptation bloquants

- Deux coursiers recrutés par le flux normal et deux charrettes visibles, distinctes et persistantes.
- Deux jobs simultanés par deux workers différents, sans double réservation ni duplication.
- Les deux inventaires s'ouvrent sur le bon conteneur et respectent les droits/propriétaires.
- Transferts/cargo/livraisons conservent les ItemEntity exactes et leur provenance ; masse, volume et slots respectés.
- Tous les cas d'échec récupérables, idempotents, sans création/disparition de matière.
- Save/load v14 restaure correctement les deux charrettes, propriétaires, transforms, jobs, réservations et cargos.
- Tests domain/store/scheduler, E2E Chromium, stable/Netlify et runtime PlayCanvas PASS sur le HEAD exact de PR.

## Hors périmètre

- Pas de shipments physiques inter-villages avant la preuve E2E complète.
- Pas de nouvelle feature Three/R3F/Rapier, pas de migration save version, pas de dépendance nav externe sans ADR/benchmark.
- Ne pas remplacer le parcours UI/raycast réel par une injection directe Zustand ou DOM.

## Git

Une seule branche courte pour toute la tranche E2E complète (code, tests, capture, mémoire et task update). Examiner les PR/branches ouvertes avant création et réutiliser toute branche équivalente. PR vers main, CI verte sur son SHA exact, merge puis retour sur main. Pas de branches jetables par fichier/sous-étape.
