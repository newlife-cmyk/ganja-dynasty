# NEXT TASK — playtest navigateur des deux coursiers et charrettes physiques

## Base

- Tronc courant au départ : `main@5bea3835efd6e9b4a85352c909630595639e771b`.
- Version déclarée : `0.12.3-preview.49`.
- PlayCanvas Engine 2.24.4 est le renderer de production ; Three.js/R3F/Rapier reste un rollback explicite.
- Persistance : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.
- PR #21 (skills PlayCanvas officielles), #22 (pack GPT Skills et routage) et #23 (deuxième coursier + charrette) sont fusionnées.
- Les PR #22 et #23 ont chacune des workflows stable et runtime PASS sur leurs HEAD exacts. Sur le main courant, le workflow runtime post-merge est PASS ; le workflow stable termine encore ses derniers contrôles Chromium/renderer.

## État déjà implémenté — ne pas refaire

- Le poste réel `br-coursier` autorise deux recrutements.
- Le deuxième résident est issu d'un véritable arrivant itinérant ; l'action publique d'embauche le transforme en résident permanent coursier.
- Une entité physique et une charrette possédée lui sont provisionnées après embauche, avec IDs dérivés du résident, position au domicile, 80 kg, 160 L et 16 slots.
- Le dispatch A* peut lancer deux demandes simultanées avec deux workers et leurs charrettes propres ; les destinations réservent la capacité entrante, les retries sont idempotents et une charrette pleine retombe sur le panier.
- Tests existants : `src/tests/basseRiveSecondCourier.test.ts` et `tools/verify-physical-hauling-scheduler.mjs`. Les lire et les étendre, ne pas dupliquer leur logique.

## Objectif de la prochaine tranche

Prouver dans le navigateur une tournée physique complète avec les deux coursiers et les deux charrettes, en utilisant les vraies commandes UI et les vraies données du jeu. La validation domaine/scheduler existe déjà ; le manque principal est l'E2E visuel/runtime du flux complet.

## Procédure

1. Lire les Skills ciblés via `skills/TASK_ROUTING.json` : recrutement/emploi, IA/navigation PNJ, logistique physique, ItemEntity, persistance, UI gameplay, migration/runtime PlayCanvas et qualité/playtest. Charger aussi `ganja-dynasty-browser-playtest` et, pour le rendu, les Skills PlayCanvas upstream `inspect-runtime`, `assemble-scene`, `verify-pixels` et leurs sections correspondantes de `docs/ai/PLAYCANVAS_PROJECT_ADAPTATIONS.md`.
2. Créer une fixture déterministe de village avec deux résidents réellement éligibles ; recruter via l'action publique, avancer le calendrier jusqu'à l'arrivée du second itinérant, puis embaucher. Ne pas injecter directement un faux résident dans le store.
3. Vérifier visuellement le deuxième acteur et sa charrette, le propriétaire affiché, l'ID stable, la séparation spatiale des deux charrettes, l'ancrage au sol, les colliders et les points d'interaction.
4. Déclencher deux demandes de transport réelles depuis des ItemEntity distinctes et suivre leur affectation : un job actif par worker, sa propre charrette, source et destination réservées atomiquement.
5. Observer le déplacement du résident et de la charrette le long du trajet A*, les arrêts, files/obstacles et l'arrivée. Aucun déplacement téléporté, cargo dupliqué ou item visuel sans propriétaire métier.
6. Ouvrir chaque inventaire de charrette depuis le joueur avec le vrai raycast/UI ; transférer le même ItemEntity entre stockage, charrette et sac de BUD. Vérifier ID, quantité, provenance, parent unique et réservation à chaque étape.
7. Tester capacité pleine (masse, volume et slots), panier de fallback, source vide, destination saturée, chemin bloqué, annulation et retry. Les jobs et réservations doivent se terminer dans un état récupérable et idempotent.
8. Sauvegarder pendant un trajet et après chargement ; recharger dans un nouveau document navigateur, vérifier les deux résidents, propriétaires, transforms, jobs, réservations, cargaisons et versions v14.
9. Terminer une livraison physique et vérifier une seule consommation/débit de source, une seule réception et la libération exacte des réservations.
10. Archiver les preuves Chromium : commit, seed, navigateur, viewport/DPR, backend réellement créé, captures, console/réseau, IDs ItemEntity/ContainerEntity, états avant/après et résultats du workflow. Le SwiftShader CI ne vaut pas benchmark GPU matériel.

## Critères d'acceptation bloquants

- Deux coursiers recrutés par le flux normal et deux charrettes visibles, distinctes et persistantes.
- Deux jobs simultanés exécutés par deux workers distincts, sans double réservation ni duplication.
- Les deux charrettes rendent leur propriétaire réel ; les interactions ouvrent le bon inventaire.
- Transferts, cargo et livraisons conservent les ItemEntity exactes et leur provenance ; la capacité promise est respectée.
- Les cas d'échec (source/destination pleine ou vide, chemin bloqué, annulation, retry) libèrent les ressources et n'altèrent pas le bilan matière.
- Save/load v14 restaure les deux chariots, propriétaires, transforms, jobs, réservations et cargos.
- Tests domaine/scheduler, E2E Chromium, stable/Netlify et runtime PlayCanvas passent sur le SHA exact de la PR.

## Hors périmètre

- Ne pas commencer les shipments physiques inter-villages tant que cette preuve n'est pas terminée.
- Ne pas développer de nouvelle fonctionnalité Three/R3F/Rapier.
- Ne pas changer le save version ou ajouter une dépendance de navigation avant étude de compatibilité, benchmark et ADR.
- Ne pas remplacer les tests réels par des injections directes dans Zustand ou le DOM.

## Git

Une branche courte `work/*` ou `fix/*`, tests déterministes d'abord, preuve navigateur réelle, PR vers `main`, CI verte sur le HEAD exact avant merge. Aucun force-push, reset destructif ou suppression de branche sans vérification des développements uniques.
