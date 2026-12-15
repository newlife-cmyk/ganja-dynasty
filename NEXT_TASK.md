# NEXT TASK — Parité gameplay PlayCanvas: habitants autonomes, ateliers et charrettes

## Base

- Version: `0.12.3-preview.49`.
- Tronc unique: `main`; aucune branche longue durée.
- Moteur unique en développement: PlayCanvas 2.24.4. Three.js n'est accessible qu'en rollback explicite, sans nouveau développement.
- Save v14, physicalWorld schema1, inchangés.

## Dernière validation — 15 décembre 2026

Le runtime Chromium a passé WASD, saut/atterrissage, pickup physique, rejeu idempotent, sauvegarde/rechargement v14 et transition de zone sur le run `49448278662`. Le build Netlify a réussi sur le commit précédent `c929b02`; un build complet n'a pas encore été rejoué sur le HEAD courant. La validation GPU CI utilise WebGL2/SwiftShader, pas un GPU matériel.

## Tranche en cours

PR #14 `work/playcanvas-resident-commute`: portage des trajets résidentiels et poses visuelles basées sur les phases métier. Ne pas fusionner avant tests, typecheck, build Netlify et runtime navigateur verts.

## Objectif de la prochaine tranche après PR #14 — charrettes et cargo physique

Porter le chargement visuel des charrettes PlayCanvas à partir des allocations et ItemEntity réels, sans créer de marchandises décoratives qui seraient confondues avec du stock.

1. Auditer les `Shipment.physicalAllocations`, les emplacements `transit`, containers et ItemEntity concernés; identifier les IDs exacts et leurs propriétaires avant de toucher au rendu.
2. Étendre le snapshot renderer-neutral pour exposer les lots réellement en transit (ID item, quantité, définition, provenance, source/destination) sans inventer d'ID ni dupliquer le stock.
3. Projeter le cargo sur le modèle de charrette GLB avec des sockets/instances partagées; garder les quantités et identités visibles dans les diagnostics.
4. Mettre à jour la pose de la charrette depuis le progrès de Shipment et le graphe routier, sans pathfinding ni allocation par frame.
5. Conserver le transfert transactionnel au backend; un échec de route, de capacité, de chargement ou de livraison ne déplace ni ne détruit d'ItemEntity.
6. Ajouter tests positifs/négatifs pour réservation, cargo, retour de charrette, livraison, annulation et save/load; ajouter un scénario navigateur avec deux transports simultanés.

## Critères de sortie de cette tranche

- Les résidents gardent leur identité et leurs routes lors des mises à jour de snapshot et des transitions.
- Les charrettes affichent exactement les lots en transit; aucun cargo visuel ne constitue une source de stock.
- Les jobs restent autoritaires dans TypeScript/Zustand; PlayCanvas ne déclenche aucune recette ou commande de transfert.
- Les tests logistiques, les tests snapshot, Vitest complet, TypeScript strict, audit npm et build Netlify passent.
- Chromium valide deux charrettes, le chargement/déchargement, la sauvegarde/reprise et les erreurs réseau/device sans duplication ni perte.

## Contrats non négociables

- Les snapshots restent read-only; l'ECS PlayCanvas possède uniquement les projections, interpolations, collisions et rendu.
- Les stocks, réservations, monnaie, jobs, décisions Utility AI/HTN, routes et bilans matière restent TypeScript.
- A* et road graph restent les oracles tant que le navmesh/crowd ne passe pas la comparaison de trajectoires.
- Un seul propriétaire par ItemEntity et conteneur; transfert par commande idempotente et mêmes IDs.
- LOD peut réduire la fréquence des animations, jamais supprimer l'identité ou le résultat du job.
- Pas de changement SAVE_VERSION/schema sans migration additive testée.

## Done

- Tests headless positifs/négatifs pour résidents, transitions de phase, cargo, colliders et retries.
- Tests snapshot/layout/A*/hauling et conservation de matière.
- Vitest complet, TS strict, check:skills/docs/imports/npm audit, Netlify build.
- Chromium: PlayCanvas WebGL2 et WebGPU si disponible, Ammo live, 2 charrettes, résidents/jobs réels, pickup idempotent, save/load et device loss/restore; zéro console/network/HTTP error.
- Captures identiques Three/PlayCanvas sur hardware avant toute déclaration de performance ou cutover.
