# Mémoire technique courante — Ganja Dynasty

> Décrire l'état courant sans recopier l'historique des previews. La source de vérité de l'historique reste Git et `GIT_HISTORY.md`.

## État du dépôt

- Application : `0.12.3-preview.47`.
- Branche de migration moteur : `feature/playcanvas-production-migration`.
- Décision moteur : **PlayCanvas Engine 2.24.4 est le renderer cible de production**.
- `main` et le renderer par défaut ne sont pas encore basculés : Three.js/R3F/Drei/Rapier restent le moteur de référence/rollback tant que la matrice de parité n'est pas satisfaite. Aucun retrait de dépendances ni merge de migration avant validation.
- Sauvegardes : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`, inchangées.
- Backend métier : TypeScript/Zustand sous `src/simulation` et `src/core/store.ts`. Les commandes métier, transactions, jobs, réservations, stocks, A*, ItemEntity et sauvegardes restent autoritaires et indépendants du renderer.
- Renderer PlayCanvas : `src/engine/playcanvas`; le canvas reçoit des snapshots read-only et ne crée jamais de stock, de job, de position d'habitant, de résultat de récolte ou de transaction.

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

- Dernier pipeline migration : `npm ci`, `npm audit`, validateurs de skills, snapshots, layout, contrôleur Bud et suite Vitest ont passé. Le dernier strict TypeScript est en cours dans le workflow migration.
- Workflow navigateur indépendant : `npm ci`, `npm audit`, tests mouvement/persistance et strict TypeScript ont passé ; le build Vite/Netlify est en cours, puis Chromium vérifiera l'état PlayCanvas, la marche, le saut et l'atterrissage.
- Une preuve Chromium précédente du renderer de production Three/R3F ne vaut pas preuve du renderer PlayCanvas.
- Un lancement PlayCanvas précédent a atteint un défaut du BatchManager, puis un défaut de texture PNG tronquée; ces corrections ont été traitées dans la branche d'audit. Un test SwiftShader a aussi échoué avec WebGPU; les nouveaux tests ciblent explicitement le repli WebGL2.
- Ne pas déclarer le runtime physique PASS avant les artefacts Chromium confirmant Ammo, déplacement, saut et atterrissage.

## Parité encore incomplète — ne pas masquer

- Terrain heightfield, chunks, streaming/HLOD, portes, murs détaillés et colliders complets des bâtiments.
- Rig complet Bud, vêtements/outils, locomotion/idle/jump/IK et transitions d'animations.
- Avatars PNJ complets, animations de travail, conversations, routine interpolée A*, crowd avoidance et LOD d'animation.
- Picking/raycast d'interaction relié aux commandes métier autoritaires, HUD/dialogues/inventaire, menus et transitions de zones.
- Charrettes et cargo ItemEntity physiques ; portage complet de Rapier/R3F vers physique PlayCanvas/Ammo ou backend standalone compatible.
- Save/load, transitions, restauration de device et recovery vérifiés depuis le parcours PlayCanvas.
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
1. Lire `AGENTS.md`, `NEXT_TASK.md`, `ARCHITECTURE.md` et l'ADR 0004.
2. Vérifier branche, HEAD, travail non commité et branches distantes.
3. Lire le profil de `skills/TASK_ROUTING.json`, charger les skills canoniques/modules source pertinents et mettre à jour `skills/ACTIVE_TASK.json`.
4. Exécuter `npm run context`, `npm run check:skills`, tests ciblés, suite complète, TypeScript strict et `npm run build:netlify`.
5. Aucune bascule de moteur ou suppression Three/R3F tant que la matrice de parité n'est pas entièrement PASS.

## Documents de continuité

- `NEXT_TASK.md` : priorité et critères détaillés de la prochaine tranche.
- `ARCHITECTURE.md` : couches, frontières et état de migration.
- `docs/adr/0004-playcanvas-renderer-migration.md` : décision moteur et critères de bascule.
- `skills/TASK_ROUTING.json` / `skills/ACTIVE_TASK.json` : skills retenus et reçu de lecture.
- `GIT_HISTORY.md` : journal de l'historique Git.
- `PROJECT_AUDIT.md` / `CHECKS.md` / `TECHNICAL_RISKS.md` : preuves et risques.
