# Mémoire technique courante — Ganja Dynasty

> Source unique de l'état courant. L'historique détaillé demeure dans `GIT_HISTORY.md` et dans le graphe Git.

## État stable cible

- Version de travail: `0.12.3-preview.49` (PlayCanvas par défaut; Three.js uniquement rollback explicite `?renderer=three-legacy`).
- Branche canonique unique: `main`; PR #13 PlayCanvas intégrée le 2026-12-15 au commit `3bb47e278da73c8c2f3c3b42c6d45fd092b322fb`. Les branches temporaires doivent être supprimées après intégration.
- Renderer de production par défaut: PlayCanvas Engine 2.24.4. Three.js/R3F/Rapier est désactivé du parcours normal et conservé uniquement comme rollback explicite `?renderer=three-legacy` pendant la fermeture des écarts.
- Sauvegarde: `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`; aucune migration de schéma n'est requise pour le changement de renderer.
- Autorité: TypeScript/Zustand dans `src/simulation` et `src/core/store.ts`; les commandes transactionnelles, stocks, ItemEntity, réservations, jobs, navigation A*, économie et sauvegardes restent indépendants du renderer.
- CI et versions: package.json, package-lock.json, src/version.ts et index.html doivent rester alignés; installation reproductible avec `npm ci --include=dev`.

## Dernier état vérifié — 15 décembre 2026

- Tronc `main`: `4cd4eafbc48146180f5ad81ba621b633fb825660`; PR #14 résidents PlayCanvas squash-mergée et certifiée.
- PR #15 `work/playcanvas-cart-cargo` ouverte : charrette physique Mireille + projection du cargo ItemEntity.
- Migration additive crée `mireille-push-cart` (80 kg / 160 L / 16 slots), propriétaire `resident:mireille-mendiante`. Le panier historique est conservé comme fallback; les jobs déjà liés à ce panier ne sont pas migrés.
- Dispatcher cart-first puis panier/sac; réservation des capacités entrantes à l'affectation. Le chariot suit le travailleur avec un offset arrière de 0,85 m et un point d'interaction au porteur.
- Snapshot PlayCanvas expose owner, heading, job actif et chaque ItemEntity contenu avec ID, définition, quantité, quantité réservée, condition/qualité/lot. Le renderer crée un cargo mesh par item réel sans en faire un world drop.
- Tests ajoutés/étendus : migration/idempotence, cart-first/fallback capacité, livraison, blocage/reprise, JSON save/load, split d'ItemEntity, snapshot et non-duplication, télémétrie Chromium.
- **État CI PR #15 non certifié** : les workflows PR n'ont pas encore fourni de run consultable. Ne pas annoncer TypeScript, Vitest, build Netlify ou Chromium verts tant qu'un run exploitable ne les confirme.
- PR #14 reste la dernière release certifiée : run navigateur `49451323445` et workflow stable `49451323447`; preuves et empreintes dans `CHECKS.md`.
- Chromium des preuves antérieures utilise WebGL2/SwiftShader; pas un benchmark GPU matériel ni preuve de WebGPU.
- Vite avertit encore sur les chunks volumineux (>500 kB); le code-splitting différé reste à traiter.
- Ne pas déclarer la parité complète ni supprimer le rollback Three tant que charrettes multi-workers, shipments physiques, toutes zones, colliders détaillés, device loss/restore et benchmarks GPU matériel ne sont pas validés.

## PlayCanvas déjà présent

- WebGPU demandé en premier, WebGL2 fallback sur le même canvas; backend réellement créé reporté.
- Monde régional projeté depuis les layouts et snapshots autoritaires: routes, bâtiments, ateliers, cultures, parcelles, forêt, obstacles, acteurs, habitants, workstations, containers, ItemEntity et shipments.
- Bud possède capsule Ammo, déplacement WASD/gamepad relatif à la caméra, sprint, saut avec buffer 200ms, caméra tierce et sauvegarde de la position.
- Le picking des objets remonte vers les commandes autoritaires de collecte; le retry idempotent est couvert par tests.
- HUD/dialogue/sauvegarde/travel shell React est disponible dans la route PlayCanvas.
- Verrou v14/schema1 conservé.

## Correctifs preview48 retenus

- Régression React #185 réparée par des sélecteurs dérivés stables via useShallow dans les projections d'habitants.
- Profil GPU logiciel SwiftShader/llvmpipe/WARP, DPR plafonné à 0.60, ombres/TAA/IBL/bloom coûteux réduits; fallback Low après fenêtres de frame lentes si l'identité GPU est masquée.
- Three rollback conserve les améliorations de terrain PBR, brume, ciel atmosphérique et silhouettes de canopées.
- Économie/navigation physique: A* obstacle-aware, main-d'œuvre autonome, hauling, compost, chaîne graines de chanvre et audit économique déterministe validés sur le socle preview48.

## Limites honnêtes

- PlayCanvas n'est pas encore en parité complète: rig/animations et états de travail résidents, charrettes/colliders détaillés, interactions de bâtiments, transitions de toutes les zones, streaming/LOD et validation GPU matériel restent à terminer.
- Les captures CI historiques tournent sur SwiftShader; leurs FPS/DPR ne sont pas un benchmark GPU matériel.
- Aucun benchmark Three vs PlayCanvas valable avant même scène, mêmes snapshots, population, tâches, transports, caméra, qualité, résolution et matériel.
- Ne pas développer de nouvelles fonctionnalités Three/R3F/Rapier. Supprimer le rollback et les dépendances uniquement après certification PlayCanvas complète et vérification de toutes les sauvegardes.

## Règles Git

- Une seule branche longue durée: `main`.
- Une branche courte par tranche, `work/*` ou `fix/*`, PR vers main, CI verte puis merge et suppression après intégration.
- Pas de branche longue durée par preview, moteur ou sous-système.

## Preuves de base (avant l'arbre commun)

- Migration PlayCanvas: workflow `49325805325` SUCCESS sur la branche production.
- Runtime React/rendering preview48: workflow `49434033657` SUCCESS sur le commit de version `4b07682b7065d08591ed91dba6451c490d41debd`.
- Le présent arbre d'intégration doit rejouer les validations après résolution des collisions; ne pas reporter automatiquement les statuts historiques.


## Tranche en cours — 15 décembre 2026

- Branche courte: `work/playcanvas-cart-cargo`, base `main@4cd4eafbc48146180f5ad81ba621b633fb825660`.
- Objectif: transformer le transporteur de Mireille en vrai `ContainerEntity(kind=cart)` persistant (80 kg / 160 L / 16 slots), tout en gardant son panier comme fallback et compatibilité.
- Changements en cours: priorité de sélection cart > basket > backpack avec fallback capacité; transform de charrette trailing 0,85 m derrière le worker; `interactionPosition` reste au worker; snapshot expose propriétaire, heading, job actif, ItemEntity exact et quantité réservée; PlayCanvas projette le GLB, cargo, interpolation et collider cinématique.
- Les tests backend vérifient le même ItemEntity du pickup à la livraison, le split de stack, la migration ancienne sauvegarde, la capacité et le fallback panier. Le test snapshot vérifie que le cargo contenu n'est pas dupliqué dans les items du monde. Le workflow Chromium vérifie la présence du cart dans Basse-Rive.
- Ne pas considérer cette tranche validée avant Vitest, scripts de logistique, TypeScript strict, audit npm, build Netlify, runtime Chromium et audit 120 jours verts.
