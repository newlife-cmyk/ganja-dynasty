# Mémoire technique courante — Ganja Dynasty

> Source unique de l'état courant. L'historique détaillé demeure dans `GIT_HISTORY.md` et dans le graphe Git.

## État stable cible

- Version de travail: `0.12.3-preview.49` (PlayCanvas par défaut; Three.js uniquement rollback explicite `?renderer=three-legacy`).
- Branche canonique unique: `main`; PR #15 charrette/cargo intégrée par squash le 2026-12-15 au commit `c68ed1d739d74f679a8bade7e454c4ef7f8cfb27`. Les branches temporaires doivent être supprimées après intégration lorsque l'API GitHub le permet.
- Renderer de production par défaut: PlayCanvas Engine 2.24.4. Three.js/R3F/Rapier est désactivé du parcours normal et conservé uniquement comme rollback explicite `?renderer=three-legacy` pendant la fermeture des écarts.
- Sauvegarde: `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`; aucune migration de schéma n'est requise pour le changement de renderer.
- Autorité: TypeScript/Zustand dans `src/simulation` et `src/core/store.ts`; les commandes transactionnelles, stocks, ItemEntity, réservations, jobs, navigation A*, économie et sauvegardes restent indépendants du renderer.
- CI et versions: package.json, package-lock.json, src/version.ts et index.html doivent rester alignés; installation reproductible avec `npm ci --include=dev`.

## Dernier état vérifié — 15 décembre 2026

- Tronc `main`: `c68ed1d739d74f679a8bade7e454c4ef7f8cfb27`; PR #15 squash-mergée. PR #14 et PR #15 sont intégrées.
- PR #15: [feat(playcanvas): project Mireille's physical cart and real cargo](https://github.com/newlife-cmyk/ganja-dynasty/pull/15), merge à 04:00 UTC. Branche de travail `work/playcanvas-cart-cargo`, head validé `2f8b4146497c43360fd295fbe73cf71880364af8`.
- Chariot persistant `mireille-push-cart`: ContainerEntity cart, propriétaire `resident:mireille-mendiante`, capacité 80 kg / 160 L / 16 slots. Migration additive et idempotente en save v14/schema1. Ancien panier conservé comme fallback; aucun job déjà affecté au panier n'est déplacé.
- Dispatcher cart-first et réservation de capacité entrante; panier fallback lorsque le chariot est plein. Le chariot suit le worker à 0,85 m, avec point d'interaction au porteur et transform logique mis à jour sur ticks.
- Snapshot PlayCanvas read-only: propriétaire, heading, haulingJob et ItemEntity exacts contenus (ID, définition, quantité, réservation, condition, provenance/lot/qualité). Le renderer crée un cargo mesh dérivé de chaque ID réel, sans dupliquer l'item comme world drop.
- Le GLB de charrette reçoit un collider cinématique du monde. Le chariot est filtré de l'orbite caméra et du picking générique tant que l'UI de conteneur dédiée n'existe pas; les meshes cargo ne sont pas ramassables séparément.
- CI PR #15: workflow stable `49459028073` PASS; workflow runtime `49459028053` PASS. Vitest complet, TS strict, audit npm, A*, workforce, audit économie/matières 120 jours, build/smoke Netlify, paquet Drop, PlayCanvas par défaut et rollback Three validés sur le merge ref de PR. Les deux workflows post-merge sur le commit main `c68ed1d` ont été lancés en push (`49459494549` stable, `49459494521` runtime) et étaient en file d'attente au dernier contrôle.
- Runtime browser Chromium/WebGL2: 40 résidents projetés; marche Bud 0,322 m; saut +0,650 m; erreur d'atterrissage 0,012 m; yaw caméra 0 → 1,46 rad pour viser la ferraille; pickup ferraille delta monde -1; replay idempotent; sauvegarde/reprise v14 garde le même ItemEntity, une seule parenté sacoche, un reçu et un événement. 0 erreur console/page/réseau/HTTP. Le cart vide apparaît avec un collider cinématique; cargo visuel non vide pendant une tournée non prouvé par le scénario navigateur.
- Artefacts PR: Netlify Drop `16842108203`; preuve moteur/renderer `16842476745`; runtime Bud/item `16840673714`. SHA-256 du ZIP Netlify Drop: `93f48fdfc6e84b6139e8aea12bc7c2d966f06ab7b853a4bebeace312389c30de`.
- Le ZIP livré est généré depuis le merge ref PR #15 `15/merge` (`b21ce7fb544c1adb3af4bf9251a56129bdb5bdd1`), dont l'arbre de fichiers a ensuite été intégré par squash sous `c68ed1d`. Toujours attendre les workflows post-merge avant de déclarer l'artefact comme certification finale de `main`.
- Environnement Chromium = WebGL2/SwiftShader; pas un benchmark GPU matériel ni preuve d'activation WebGPU. Vite émet toujours un avertissement de chunks volumineux (>500 kB); le code-splitting différé reste un chantier d'optimisation.
- Ne pas déclarer la parité complète ni supprimer le rollback Three tant que l'UI/interactions de chariot, les autres travailleurs/charrettes, shipments physiques inter-villages, toutes zones, device loss/restore et benchmarks GPU matériels ne sont pas certifiés.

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


## PR #15 terminée et prochaine tranche

La charrette de Mireille et sa projection cargo sont intégrées sur `main` via PR #15. La suite à traiter est l'interaction de conteneur cart dans PlayCanvas: inspecter puis transférer des Items physiques via commandes idempotentes, sans ouvrir la route de transfert générique à un conteneur non autorisé.


## PR #16 terminée — inventaire physique du chariot (15 décembre 2026)

- PR #16 fusionnée sur `main` à `5ee60b0d64ac98ee7c8ab3e9397f7e2afe1865ba`; head de la PR: `ab4b02110a183c406eaef0666a6d83251ad09ffd`.
- Bud dispose d'un accès délégué explicite au chariot appartenant à Mireille; l'identité du propriétaire reste inchangée. Les nouvelles parties et les sauvegardes v14 hydratées reçoivent cette politique d'accès.
- Le root collider cart est une cible PlayCanvas `container`; les meshes cargo restent non-pickables.
- Panneau read-only alimenté par les ItemEntity réelles: ID, définition, quantités libres/réservées, condition, lot/provenance, masse/volume/slots et capacité de transport entrante réservée.
- Transferts sacoche ↔ charrette via `executeTransferItem`, avec commandId, expectedWorldVersion, accès, portée, owner, réservations et capacité validés dans l'action/backend.
- Tests unitaires et store sur migration, accès, refus sans mutation, aller/retour, réservation partielle et fermeture hors-portée/zone.
- CI PR #16 sur le head `ab4b021`: stable `49463192614` PASS; runtime `49463192624` PASS. Les workflows post-merge `49463931714` stable et `49463931706` runtime sont à vérifier séparément.
- SAVE_VERSION 14 et physicalWorld.schemaVersion 1 inchangés.

## Tranche active — preuve E2E Chromium du chariot

- Branche courte créée depuis `main@5ee60b0`: `work/playcanvas-cart-browser-e2e`.
- Elle ajoute seulement le contrat E2E de QA et ses sélecteurs: projection écran du root cart, clic réel par raycast PlayCanvas, panneau, chargement/reprise de la même ItemEntity restaurée du save v14, deux événements de transfert avec parent unique, puis fermeture hors portée.
- Aucun stock de test n'est créé; le scénario réutilise la ferraille déjà ramassée et sauvegardée par le test runtime.
- Ne pas commencer le second transporteur ni les shipments physiques inter-villages avant la preuve E2E cart et les deux workflows verts.

## Limites / suite après certification E2E

- Chromium: root raycast -> inventaire réel -> transfert backpack/cart/backpack -> ledger v14 -> fermeture hors-portée; zéro erreur console, réseau ou HTTP.
- Après fusion de la preuve E2E: second résident réellement recruté et seconde charrette persistante; dispatcher multi-worker avec réservation unique; ensuite shipments inter-villages physiques sans stocks fictifs.


## Mise à jour tronc et Skills — 15 décembre 2026

- `main` a intégré la PR #21 par squash au commit `963dae09dad69cbb00b505b8921996290dd276e5`. Les 16 Skills officiels PlayCanvas et leurs 18 références sont épinglés au dépôt upstream `252866cbe3b0ce5061e62f8292c84e73a17c2560`, version `@playcanvas/skills 0.7.1`, licence MIT. Ils restent sous `.agents/skills/` sans dépendance npm.
- Les workflows PR #21 ont réussi sur son HEAD exact `181ca42189bcf0288b7d2d4769aa572c24920b0a`: stable `49476798707` (tests complets, audit, Netlify build/smoke, PlayCanvas par défaut et rollback explicite) et runtime `49476798693` (TypeScript, build et runtime Chromium PlayCanvas). Ces preuves ne remplacent pas une vérification post-merge sur le squash `963dae0`, qui reste à rejouer.
- Le ZIP utilisateur GPT Skills 1.0.0 contient 31 compétences : 16 adaptations PlayCanvas + 15 compétences spécifiques GANJA DYNASTY. Son README mentionne « 10 » compétences spécifiques, mais le manifeste et les sections détaillées en listent 15. Les adaptations moteur ne remplacent pas les 16 sources officielles : les procédures métier sont fusionnées dans les Skills canoniques, avec un seul ajout dédié `playcanvas-shader-debugging`.
- Les fichiers `docs/ai/GPT_SKILLS_PACK_INTEGRATION.md`, `GPT_SKILLS_KNOWLEDGE.md` et `GPT_PROJECT_INSTRUCTIONS.md` définissent la provenance, la carte de fusion et le mode de chargement explicite. Aucun package runtime ou service payant n'est ajouté.
- PR #16 (inventaire de charrette), #17 (parcours E2E Chromium), #18 (diagnostic raycast) et #20 (cadrage caméra/pickup) sont fusionnées. Les vérifications de PR #20 stable `49476085608` et runtime `49476085548` sont PASS sur le head testé `ae25ed3c4d`. Les runs push de main `280f669` ont été annulés/supplantés ; ne pas les présenter comme un PASS post-merge.
- Prochaine tranche gameplay après cette intégration : recruter un second résident transporteur, lui attribuer une seconde charrette persistante et prouver le dispatch concurrent sans double réservation ni duplication d'ItemEntity.
