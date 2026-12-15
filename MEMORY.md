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

- Tronc `main`: `eae80835d54c4783234312ac790f6d6bf622f907`; PR #14 intégrée par squash-merge.
- PR #14 porte les trajets résidents vers PlayCanvas: routes piétonnes calculées/cachées hors boucle frame, projection des phases de tâches, animations centralisées et filtrage des collisions résidents pour l'orbite caméra. Les snapshots restent read-only; aucune commande économique n'est déclenchée par le renderer.
- Workflow navigateur `PlayCanvas Bud and physical-item browser runtime`: run `49451323445` PASS. 40 résidents projetés; marche Bud 0,263 m; saut +0,437 m; atterrissage erreur 0,109 m; pickup ferraille delta -1; replay idempotent; 0 erreur console/page/réseau/HTTP.
- Workflow stable `Stable gameplay, engine migration and Netlify release`: run `49451323447` PASS. Vitest 66 fichiers / 405 passés / 4 ignorés; A* 29 assertions; géométrie route 1 095; workforce 78; Physical World Commands 143; maintenance 76; audit économique/matières 120 jours; build Netlify, SPA smoke, packaging et tests Chromium PlayCanvas + rollback Three.
- Netlify Drop `GANJA_DYNASTY_PLAYCANVAS_NETLIFY.zip`: 78 fichiers, 16 835 776 octets, `unzip -t` PASS; SHA-256 `5cf76d8ce52008e2dc5aa9c273d9770215d1ff727c13b9d685f793cf057d23e7`.
- Artefacts: Netlify `16839600115`; navigateur Bud/résidents `16838262023`; preuve moteur/rollback `16838003609`.
- Backend CI navigateur: WebGL2 Chromium/SwiftShader. Ne pas confondre avec benchmark GPU matériel ni preuve de WebGPU.
- Vite build avertit encore sur les chunks volumineux (>500 kB; PlayCanvas ~2,87 MB, Ammo ~1,91 MB, physics ~2,26 MB non gzippés). Build validé, code-splitting différé à traiter.
- Échantillon résidentiel: 40 acteurs projetés (19 bloqués, 18 repos, 3 idle au snapshot); les tests unitaires couvrent marche, portage, travail, blocage et repos. Les scénarios workforce autonomes passent leurs assertions dédiées.
- Audit Git: 29 branches visibles. Huit branches n'ont aucun commit unique et sont strictement derrière `main`: `docs/record-water-contention-and-compost-quarantine-next`, `feat/preview48-engine-audit-react-recovery`, `feature/playcanvas-engine-migration-preview47-netlify-build-repair`, `feature/playcanvas-production-migration`, `fix/preview47-full-project-audit`, `fix/preview47-playcanvas-bootstrap-recovery`, `integration/playcanvas-stable`, `ops/netlify-renderer-compare-preview47-once`. Vingt branches sont divergentes: `work/playcanvas-resident-commute` est la branche de PR #14 déjà squash-mergée (ahead 32/behind 5) et peut être supprimée; 19 autres ont des commits uniques à examiner avant toute suppression. L'intégration GitHub connectée ne fournit pas de suppression de refs distantes; effectuer le nettoyage manuel via GitHub UI/Git local, sans suppression aveugle.
- Ne pas déclarer la parité complète ni supprimer le rollback Three tant que charrettes/cargo réel, toutes zones, device loss/restore et benchmarks GPU matériel ne sont pas validés.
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
