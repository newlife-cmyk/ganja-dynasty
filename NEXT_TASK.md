# NEXT TASK — Parité gameplay PlayCanvas: habitants autonomes, ateliers et charrettes

## Base

- Version: `0.12.3-preview.49`.
- Tronc unique: `main`; aucune branche longue durée.
- Moteur unique en développement: PlayCanvas 2.24.4. Three.js n'est accessible qu'en rollback explicite, sans nouveau développement.
- Save v14, physicalWorld schema1, inchangés.

## Dernière validation — 15 décembre 2026

PR #14 a été squash-merge sur `main` au commit `eae80835d54c4783234312ac790f6d6bf622f907`. Run navigateur `49451323445` et workflow stable `49451323447` sont verts. Build Netlify, paquet, Chromium PlayCanvas par défaut et rollback Three validés. Détails et SHA-256 dans `CHECKS.md`. Le backend Chromium est WebGL2/SwiftShader, pas un benchmark GPU matériel.

## Tranche terminée

Les habitants utilisent les trajets piétons pré-calculés et les phases de tâches persistées. Les animations sont purement visuelles et centralisées; les commandes, stocks et emplois restent autoritaires dans TypeScript/Zustand.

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


## Tranche en cours — charrette physique et cargo PlayCanvas

Branche: `work/playcanvas-cart-cargo`
Base: `main@4cd4eafbc48146180f5ad81ba621b633fb825660`

- Ajouter le `ContainerEntity(kind=cart)` persistant de Mireille (80 kg / 160 L / 16 slots), en migration additive et idempotente; conserver le panier comme fallback des anciennes sauvegardes.
- Le dispatcher choisit le cart en premier si sa capacité est disponible, puis retombe sur basket/backpack.
- Le cart suit le worker avec un décalage arrière autoritaire de 0,85 m; `interactionPosition` reste au point de chargement.
- Le snapshot PlayCanvas expose le propriétaire, le heading, l'état du job et chaque ItemEntity réellement contenu (ID, définition, quantité).
- PlayCanvas affiche le GLB `medieval-cart.glb` et les cargaisons depuis le snapshot; aucun stock synthétique ni doublon dans les items du monde.
- Valider migration/save-load, pickup/livraison/rejeu, capacité/fallback, projection Chromium, build Netlify et audit économique.

