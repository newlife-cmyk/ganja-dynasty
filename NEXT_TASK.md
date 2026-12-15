# NEXT TASK — Parité gameplay PlayCanvas: habitants autonomes, ateliers et charrettes

## Base

- Version: `0.12.3-preview.49`.
- Tronc unique: `main`; aucune branche longue durée.
- Moteur unique en développement: PlayCanvas 2.24.4. Three.js n'est accessible qu'en rollback explicite, sans nouveau développement.
- Save v14, physicalWorld schema1, inchangés.

## Dernière validation — 15 décembre 2026

PR #14 (résidents) reste intégrée sur main. La nouvelle PR #15 est ouverte pour la charrette physique de Mireille et son cargo réel. Aucune certification de la PR #15 n'est encore revendiquée : attendre ses runs CI, le build Netlify et le runtime Chromium avant squash-merge.

## Tranche en cours — PR #15

- Branche courte : `work/playcanvas-cart-cargo`.
- PR : https://github.com/newlife-cmyk/ganja-dynasty/pull/15
- Ajoute `mireille-push-cart` comme `ContainerEntity kind=cart`, possédé par Mireille, 80 kg / 160 L / 16 slots.
- Le panier reste une compatibilité de sauvegarde et un fallback déterministe si la charrette est pleine. Les jobs déjà attachés au panier ne sont pas migrés en cours de route.
- Le dispatcher priorise la charrette, réserve la capacité entrante et retombe sur le panier en cas de saturation.
- Le déplacement logique place le chariot à 0,85 m derrière Mireille et conserve le point d'interaction au travailleur.
- Le snapshot expose le propriétaire, le heading, les IDs exacts de chaque ItemEntity, les quantités, réservations, état qualité et job de transport.
- PlayCanvas réutilise le GLB de charrette. Un mesh cargo correspond à chaque ItemEntity contenu. Les cargo meshes ne sont pas des world drops et ne sont pas ramassables séparément.
- Les tests couvrent migration/idempotence, cart-first/fallback, livraison, blocage/reprise, save JSON, split d'une stack et snapshot sans duplication. Le workflow navigateur attend la charrette et vérifie les compteurs de cargo.

## Prochaine tranche après certification de la PR #15

Étendre le transport physique des charrettes à d'autres travailleurs et bâtiments, puis raccorder progressivement les allocations physiques des shipments inter-villages. Garder les shipments économiques abstraits distincts tant que chaque ItemEntity source, lot, réservation, transfert, capacité et save/load n'est pas porté.

## Critères de sortie de la PR #15

- Migration additive SAVE_VERSION=14; cart créé une seule fois; contenus existants et jobs legacy préservés.
- Le même ItemEntity est porté, sauvegardé, bloqué, repris, livré et éventuellement fractionné avec un ID enfant déterministe.
- Les réservations de capacité source/destination sont conservées; aucun double dispatch ou dépassement de slots.
- Snapshot stable et trié : owner, heading, ItemEntity, quantité, réservations et job.
- PlayCanvas affiche le GLB et un mesh par item contenu; aucune identité/quantité inventée, aucun proxy-container en double.
- TypeScript strict, Vitest, scripts logistiques, audit npm, build Netlify et Chromium verts avant merge.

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
- PlayCanvas affiche le GLB `medieval-cart.glb`, un collider cinématique filtré de la caméra et les cargaisons ItemEntity depuis le snapshot; interpolation visuelle entre ticks, aucun stock synthétique ni doublon dans les items du monde.
- Valider migration/save-load, pickup/livraison/rejeu, capacité/fallback, projection Chromium, build Netlify et audit économique.

