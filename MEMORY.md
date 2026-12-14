# Mémoire technique courante — Ganja Dynasty

> Décrire l'état courant sans recopier l'historique des previews. La source de vérité de l'historique reste Git et `GIT_HISTORY.md`.

## État du dépôt

- Application : `0.12.3-preview.47`.
- Branche courante : `feature/playcanvas-production-migration`; système de production IA v3 fusionné par PR #5 (`249037f` squashé en `f4b8f448`). PR #6 (rejeu idempotent du pickup) fusionnée par squash en `7e5ca3ade4389aa2ddf70400a5b8945d8c4f1b15`; PR #7 (plancher hydrique source partagé) fusionnée par squash en `bcd988434dacb660a09e5b2462b27d426447e3c7`; PR #8 (réconciliation docs/backlog) fusionnée en `80cdee61e6e892133d2f20649d45e13ca0c664fb`; PR #9 (concurrence déterministe du puits) fusionnée en `951b4bd0530a0e58c4909668be1fed23dd725236`.
- Décision moteur : **PlayCanvas Engine 2.24.4 est le renderer cible de production**.
- `main` et le renderer par défaut ne sont pas encore basculés : Three.js/R3F/Drei/Rapier restent le moteur de référence/rollback tant que la matrice de parité n'est pas satisfaite. Aucun retrait de dépendances ni merge de migration avant validation.
- Sauvegardes : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`, inchangées.
- Backend métier : TypeScript/Zustand sous `src/simulation` et `src/core/store.ts`. Les commandes métier, transactions, jobs, réservations, stocks, A*, ItemEntity et sauvegardes restent autoritaires et indépendants du renderer.
- Renderer PlayCanvas : `src/engine/playcanvas`; le canvas reçoit des snapshots read-only et ne crée jamais de stock, de job, de position d'habitant, de résultat de récolte ou de transaction.

## Système de production IA intégré

Le kit autonome v3 est fusionné dans `ai/production-control/` ; le ZIP n'est pas une dépendance du dépôt. Deux Skills méta hôte vivent sous `.agents/skills/`; 40 Skills métier sont indexées sous `skills/` (39 fusionnées historiquement et une Skill moteur dédiée). Les 60 modules source sont conservés sous `references/skills-rpg-ganja-cbd/`.

Le pack autonome v3 est fusionné dans la branche de migration par PR #5 : `249037fd812460a46c565198ece18fa594ab4a49` → `f4b8f4482d4b4b3afca02e3209a215624024660c`. Validation PR : migration `49284604476` PASS, navigateur `49284604663` PASS. Validation post-merge : migration `49286027524` PASS sur `a911faaee00db1c5ea4bacaa490bc9632bd6c5db`, navigateur `49285669344` PASS sur `f4b8f4482d4b4b3afca02e3209a215624024660c`, artefact `16750888075` vérifié. Le système contient deux Skills méta sous `.agents/skills/`, 40 Skills métier (39 issues des 60 modules source + 1 Skill moteur/parité), et les outils/prompt/procédures sous `ai/production-control/`. Aucun ZIP, runtime dependency ou secret n'est ajouté. Aucune logique gameplay, dépendance moteur, renderer par défaut ou version de sauvegarde n'est changée.

Le routeur unique est `skills/TASK_ROUTING.json`, le reçu unique `skills/ACTIVE_TASK.json`, la mémoire unique `MEMORY.md` et la tâche suivante unique `NEXT_TASK.md`. Le workflow migration lance explicitement `doctor:agent`, `check:production-control`, `audit:agent-skills`, `check:skills` et `check:docs`. Cette dernière passe : 491 liens locaux valides sur 371 fichiers Markdown, zéro cassé.
 

## Dernière tranche gameplay clôturée — rejeu idempotent du ramassage PlayCanvas

- PR #6 fusionnée vers `feature/playcanvas-production-migration`, commit `7e5ca3ade4389aa2ddf70400a5b8945d8c4f1b15`.
- Le store expose un `commandId` optionnel pour `collectWorldItem`; un rejeu n'est accepté que si le reçu persistant et l'événement `ItemPickedUp` correspondent au même item. Le noyau `executeTransferItem` retourne son reçu antérieur sans mutation.
- Tests ciblés : 4/4 PASS. Migration CI `49290393471` PASS (Skills, suite Vitest complète, TypeScript strict, build Netlify et smoke HTTP/SPA). Navigateur CI `49290393208` PASS, artefact `16753588403` inspecté.
- Chromium/WebGL2 SwiftShader + Ammo : Bud marche 0.3574 m, saut 0.4373 m, erreur d'atterrissage 0.0113 m; vraie palette `basse-rive-scrap-pile-01` atteinte à 3.2037 m, 2 unités transférées, items monde 3→2.
- Même `commandId` rejoué avant et après une page neuve : statut accepté/no-op, pas de changement de world item count ni de world version, un seul reçu, un seul événement, le même ItemEntity dans `bud-backpack`, une seule référence. Sauvegarde v14 intacte. 0 erreur console/page/réseau/HTTP.
- Limites : environnement CI SwiftShader/WebGL2 uniquement; pas de GPU matériel, WebGPU matériel, Firefox ou déploiement hébergé certifiés.





## Dernière tranche gameplay clôturée — concurrence déterministe sur le puits partagé

- PR #9 fusionnée le 14 décembre 2026, commit `951b4bd0530a0e58c4909668be1fed23dd725236`; branche source `fix/shared-water-source-contention`.
- Nouveau vérificateur `check:physical-water-contention`, 48 assertions. La commande manuelle de BUD prélève 1 000 ml sur une source à 2 500 ml, en laissant 1 500 ml. Une commande basée sur l'ancienne version échoue avec `STALE_WORLD_VERSION`; une commande revalidée échoue atomiquement sous le plancher. Aucun item, reçu ou événement de réussite n'est créé pour les échecs.
- Le worker résident d'eau de la cour de chaux conserve le même job et le même seau lorsqu'il bloque au puits; cet état survit au round-trip JSON. Après un tick d'automatisation complet et 125 ml de seep naturel, le même job reprend, tire un lot physique de 125 ml, le livre au réservoir réel et rend le même seau au rack. Le bilan final reste au-dessus du plancher; 1 750 ml à la fin à cause du seep naturel pendant le trajet de livraison.
- Migration CI run `49322525565` PASS : 48 assertions de concurrence, validateurs de production, 60 fichiers Vitest / 357 passés / 4 ignorés, TypeScript strict, Netlify production build + HTTP/SPA, audit npm zéro vulnérabilité, Skills 40 canoniques et docs 496 liens / 372 fichiers / 0 cassé.
- Runtime browser run `49322525591` PASS, artefact `16773293135` inspecté : PlayCanvas/Ammo sur Chromium WebGL2 SwiftShader, marche Bud 0.4094 m, saut 0.3751 m, erreur d'atterrissage 0.0108 m, ramassage réel de deux ferrailles puis rejeu du même `commandId` avant et après rechargement v14 dans un nouveau document, un événement, un reçu, un parent unique, zéro erreur JS/réseau/HTTP.
- Limites : pas de GPU matériel/WebGPU matériel, Firefox ou déploiement Netlify hébergé certifiés; PlayCanvas reste le renderer cible mais pas le renderer par défaut; `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.

## Dernière tranche industrielle clôturée — réserve d'eau physique partagée

- PR #7 fusionnée le 14 décembre 2026, commit `bcd988434dacb660a09e5b2462b27d426447e3c7`; branche source `fix/shared-water-source-reserve`.
- `drawPhysicalCompostWater` impose désormais 1 500 ml minimum au puits partagé à l'intérieur de la transaction, y compris lorsque le joueur omet le plancher ou tente de passer zéro. Un consommateur peut demander plus. Le worker de chaux référence la même constante; le slaker conserve distinctement 500 ml dans son réservoir aval pour le mélangeur.
- Test de la réserve source : 30 assertions. Chaîne minérale complète : 85; papeterie : 19; chaîne nettoyage/construction/mur/bâtisseurs : 27 + 30 + 24; approvisionnement atelier : 27; quarantaine combustible : 95; traitement combustible : 60; réparation concasseur : 79; procédures correctives four/slaker/broyeur : 190; préventif des quatre machines : 76. Total ciblé : 742 assertions.
- CI migration #7 run `49316008638` PASS : 60 fichiers Vitest, 357 réussis, 4 ignorés; TypeScript strict; build production Netlify et smoke HTTP/SPA. Les liens docs du commit PR #7 : 495 liens locaux sur 372 fichiers Markdown, 0 cassé; Skills : 40 canoniques, 0 erreur.
- Limites : seuil hydrique et filières documentés pour la verticale Basse-Rive seulement. Pas de budget hydrique global/multi-région, de circuit fermé de récupération, de lavage/regrading générique du combustible, de flotte multi-mécaniciens ni de certification GPU matériel/Firefox/déploiement hébergé.

## État réel du portage PlayCanvas

### Déjà présent dans la branche de migration

- Runtime AppBase PlayCanvas 2.24.4, GraphicsDevice WebGPU avec fallback WebGL2, BatchManager, caméra, ciel/IBL, PBR, soleil/ombres, TAA/SSAO/Bloom, DPR adaptatif et profils qualité.
- Dépendance `sync-ammo@0.1.2`, systèmes Collision/RigidBody enregistrés dans AppOptions et initialisation du backend Ammo avant création des corps.
- Snapshot déterministe depuis le GameState : acteurs, items en monde, conteneurs et contenus réels/réservations, workstations, cultures physiques, habitants, transports, tick/version et métriques.
- Positions des résidents dérivées de `getResidentHomePoint`, `getResidentStation`, `assignResidentWorkSlots` et `getResidentDestination`, comme dans le renderer R3F. Aucun transform résidant n'est inventé/persisté par le moteur.
- Adaptateur de layout régional issu de `ROAD_EDGES`, `VILLAGE_BUILDINGS`, `BASSE_RIVE_WORKSHOPS`, `VILLAGE_PLOTS`, `BASSE_RIVE_SOLID_OBSTACLES`, `WORLD_REGIONS` et `OPEN_WORLD_BOUNDS`. Forêt déterministe issue de `createWorldForestLayout`.
- Projections graphiques temporaires des items, conteneurs, postes, cultures et habitants, avec IDs source conservés. Les silhouettes Bud/PNJ/cultures sont des proxies, pas les modèles finals.
- Acteur joueur persistant `bud` projeté dans une capsule Ammo dynamique, sol/bords/obstacles Basse-Rive dans des corps statiques et caméra troisième personne orbitale.
- Contrôles clavier ZQSD/flèches, sprint, saut, gamepad gauche; accélération, vitesse de marche/course, saut, gravité et orientation réutilisent le contrat de mouvement existant. La position physique est renvoyée au même acteur `bud` dans Zustand avec seuil de synchronisation, sans mutation des items, conteneurs ou work orders.
- Tests Vitest pour snapshots, layout, obstacles, mouvement Bud, sauvegarde de position et absence d'effets de bord.

### Vérifications CI connues

HEAD validé : `5cd7e1e03cb857a9ce1c05bcbb4476f19c082d92` sur `feature/playcanvas-production-migration`.

- Workflow complet `49278316440` : PASS — `npm ci --include=dev`, audit sécurité, validation skills/routeur, snapshots/layout, Vitest complet (55 fichiers, 336 réussis, 4 ignorés), TypeScript strict, build Netlify/Vite et smoke HTTP/SPA.
- Workflow navigateur `49278316474` : PASS — Chromium/WebGL2 SwiftShader, Ammo, acteur persistant `bud`, mouvement et saut, ramassage positif réel de la palette Basse-Rive, document neuf dans le même contexte, puis reprise v14.
- Mesures navigateur : marche `0.3573 m`; montée du saut `0.7327 m`; erreur de hauteur à l'atterrissage `0.1084 m`.
- Reprise v14 : retour de Bud à `(0, 0.65, 2)`, yaw caméra dérivé à `0`, nombre d'ItemEntity inchangé (`3`), aucune propriété caméra enregistrée. L'artefact de preuve est `16732909096`.
- Ramassage positif prouvé : Bud atteint `basse-rive-scrap-pile-01` à 3.31494 m (<3.5 m), raycast sur l'ID exact, toast de collecte de 2 unités, compteur monde 3 → 2. En sauvegarde v14 puis document neuf, le même ItemEntity (`ferraille`, quantité 2, provenance conservée, condition 100) revient dans `bud-backpack` avec une seule référence. Le refus hors portée reste non-mutant. Le rejeu explicite du même `commandId` est PASS (PR #6, navigateur CI `49290393208`, artefact `16753588403`); restent l'occlusion, les autres familles d'entités et l'interaction E.
- Artefact navigateur : `16747922506`. Aucune erreur console/page JavaScript, requête échouée ou réponse HTTP >=400. Les captures d'écran ont échoué sur des délais de rendu/chargement de polices, non bloquants pour les assertions fonctionnelles.
- Cette preuve utilise SwiftShader/WebGL2, pas un GPU matériel. Pas de déploiement hébergé Netlify, de comparaison FPS matérielle, de bascule du renderer par défaut ni de parité complète certifiés.

## Parité encore incomplète — ne pas masquer

- Terrain heightfield, chunks, streaming/HLOD, portes, murs détaillés et colliders complets des bâtiments.
- Rig complet Bud, vêtements/outils, locomotion/idle/jump/IK et transitions d'animations.
- Avatars PNJ complets, animations de travail, conversations, routine interpolée A*, crowd avoidance et LOD d'animation.
- Raycast et ramassage positif d'une palette de ferraille via PlayCanvas certifiés, avec identité ItemEntity et reprise v14. Restent à certifier : occlusion et familles d'entités supplémentaires, touche E, dialogues, inventaires et menus.
- Charrettes et cargo ItemEntity physiques ; portage complet de Rapier/R3F vers physique PlayCanvas/Ammo ou backend standalone compatible.
- Transitions de zones et save/load v14 testés sur Chromium (position Bud, yaw dérivé, ItemEntity count préservé). Perte/restauration du device reste à tester.
- Intérieurs, météo/VFX/audio spatial, végétation finale, lumière bake et comparaison de performance sur GPU matériel.

## Systèmes gameplay à préserver

Agriculture et récolte, filière chanvre graines/huile/beurre/farine/protéines, tiges/fibres/fil/cordage/papier, compost et eau, besoins/achats des foyers, marchés, emplois/horaires PNJ, production ateliers, transport A*, construction chanvre-chaux, carrière, concassage, combustible qualifié, calcination, extinction, broyage, instrumentation et maintenance industrielle.

Ne pas supprimer un système sur la seule base d'un graphe d'import statique : tests, sauvegardes, scripts et points d'entrée dynamiques peuvent l'utiliser.

## Contrats de sauvegarde et de simulation

- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.
- ItemEntity conserve une identité/localisation unique ; aucun stock magique ; réservation avant production/transport ; A* reste l'oracle de navigation.
- Le renderer ne change jamais une transaction, récolte, ordre de travail, achat, emploi ou résultat de mission localement.
- La synchronisation de position du joueur utilise la commande `setPlayerPosition` sur l'acteur persistant existant `bud`, en seuilisant les micro-échantillons pour éviter churn/écriture à chaque frame.

## Reprise obligatoire

Avant chaque tranche :
1. Lire `AGENTS.md`, `MEMORY.md`, `NEXT_TASK.md` et l'ADR/contrats concernés.
2. Découvrir les capacités réellement exposées ; vérifier branche, HEAD, worktree, remotes et delta Git.
3. Charger `.agents/skills/ganja-dynasty-production-orchestrator/SKILL.md`, résoudre le profil exact de `skills/TASK_ROUTING.json`, lire tous les Skills/modules requis et mettre à jour `skills/ACTIVE_TASK.json`.
4. Exécuter `npm run context`, `npm run check:production-control`, `npm run check:skills`, tests ciblés, suite pertinente, TypeScript strict, build Netlify et navigateur selon le besoin.
5. Clôturer une tranche complète avant d'en démarrer une nouvelle. Aucune bascule de moteur ou suppression Three/R3F tant que la matrice de parité n'est pas entièrement PASS.

## Documents de continuité

- `NEXT_TASK.md` : priorité et critères détaillés de la prochaine tranche.
- `ARCHITECTURE.md` : couches, frontières et état de migration.
- `docs/adr/0004-playcanvas-renderer-migration.md` : décision moteur et critères de bascule.
- `skills/TASK_ROUTING.json` / `skills/ACTIVE_TASK.json` : skills retenus et reçu de lecture.
- `GIT_HISTORY.md` : journal de l'historique Git.
- `PROJECT_AUDIT.md` / `CHECKS.md` / `TECHNICAL_RISKS.md` : preuves et risques.
