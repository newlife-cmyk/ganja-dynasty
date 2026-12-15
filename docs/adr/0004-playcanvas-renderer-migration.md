# ADR 0004 — PlayCanvas comme moteur graphique cible de production

- **Statut :** décision cible acceptée. PlayCanvas remplace Three.js comme moteur graphique de production après parité complète. Portage en cours; bascule du renderer par défaut activée en preview.49; retrait du rollback soumis à parité complète.
- **Version courante :** 0.12.3-preview.49 (décision initiale établie en preview.14).
- **Candidat :** PlayCanvas Engine 2.24.4, version épinglée.
- **Branche de migration :** feature/playcanvas-production-migration.
- **Route de production :** `/` (PlayCanvas par défaut). **Rollback :** `?renderer=three-legacy`.
- **Sauvegarde :** SAVE_VERSION=14 et physicalWorld.schemaVersion=1, inchangées.

## Décision

Faire de PlayCanvas Engine 2.24.4 le renderer de production et porter l'intégralité du runtime visuel et interactif aujourd'hui associé à Three.js/R3F. La migration est progressive et pilotée par une matrice de parité, des tests automatisés et des tests en navigateur.

React reste propriétaire de l'interface et Zustand/TypeScript des règles métier. PlayCanvas prend en charge le canvas, la scène visible, les contrôles, la caméra, les avatars, les colliders, l'animation, le picking, les interactions graphiques et le cycle de vie GPU. Les transactions, jobs, stocks, transports, économie, navigation A*, ItemEntity et sauvegardes restent autoritaires et indépendants du renderer.

Three.js/R3F/Drei/Rapier restent temporairement présents pour comparaison, validation et rollback. Le renderer PlayCanvas est maintenant le défaut sur main. Three.js/R3F/Drei/Rapier restent temporairement présents uniquement pour rollback explicite et comparaison diagnostique; aucune fonctionnalité nouvelle n'y est développée. La version de sauvegarde ne change pas : la migration moteur ne doit pas créer de nouveau schéma gameplay.

## Évolution depuis le laboratoire initial

Le laboratoire initial chargeait un cottage GLB, des arbres, un champ et une charrette de présentation. Il ne représentait pas le monde complet. La branche de migration actuelle projette les routes A*, placements des bâtiments, ateliers, parcelles, forêt déterministe, acteurs physiques, items, conteneurs, postes, cultures, habitants et transports depuis les données autoritaires réelles.

Bud possède maintenant une capsule dynamique Ammo, les contrôles clavier/gamepad, sprint/saut et une caméra orbitale troisième personne. La position physique est renvoyée dans le même acteur persistant bud du GameState. Cette étape reste incomplète : le rig final, les animations, les interactions, les portes/colliders détaillés, les véhicules, l'UI complète, les transitions de zones et le save/load doivent encore être portés et validés.

## Pourquoi PlayCanvas

- Moteur web intégré : ECS, composants caméra/lumière/rendu, gestion des assets, animation, audio et outils d'optimisation.
- WebGPU et WebGL2; le runtime demande WebGPU en premier et conserve un repli WebGL2.
- PBR metallic/roughness et specular/gloss, IBL, clustered lighting, HDR, tone mapping, cascades de shadow mapping, TAA, SSAO, bloom, batching et instancing.
- Intégration React officielle disponible; le projet conserve un runtime direct pour contrôler le cycle de vie GPU et limiter l'indirection.
- Licence MIT. Le pin 2.24.4 est fixé dans package.json; toute montée exige validation des APIs, shaders, build et benchmarks.
- Les comparatifs publics de moteurs web sont synthétiques : ils ne prouvent pas un gain FPS sur la carte complète ni sur la GTX 980 des mesures précédentes.

## Frontières à préserver

| Sous-système | Décision |
|---|---|
| React UI / HUD / dialogues | Conserver; superposer et connecter au canvas PlayCanvas. |
| Zustand / commandes métier | Conserver; adapter les inputs, ne pas réécrire les règles métier. |
| Simulation économique / emplois / stocks | Conserver intégralement; indépendante du framerate et du renderer. |
| Sauvegarde v14 | Conserver; aucune migration de schéma dans la tranche renderer. |
| Routes et A* | Conserver comme oracle et fallback; pas de pathfinding métier dans la boucle graphique. |
| Physique | PlayCanvas utilise Ammo via Collision/RigidBody pour la tranche de migration. R3F Rapier reste le comparatif/rollback. Évaluer un backend Rapier standalone ou autre backend compatible uniquement si des exigences de déterminisme, véhicules ou performance le justifient. |
| Assets GLB | Conserver les sources; contrôler échelle, pivots, matériaux, rigs, animations et colliders séparément. |
| Diagnostics | Ajouter backend/device/GPU/DPR/draws/triangles/ressources/VRAM et erreurs de device. |

## Pipeline graphique

1. Device WebGPU prioritaire avec fallback WebGL2. Afficher le backend réellement utilisé; ne pas prétendre WebGPU sur la seule base de sa présence dans le navigateur.
2. DynamicSkyEffect : ciel atmosphérique analytique, soleil, IBL/env atlas, nuages et haze. Toute absence d'API obligatoire doit faire échouer la route de test plutôt que de présenter un ciel incomplet comme actif.
3. CameraFrame, tone mapping AGX, gamma sRGB; TAA principal, SSAO adaptatif et bloom discret.
4. Ombres directionnelles avec profils qualité. Réduire le nombre de casters distants avant de retirer la lumière.
5. Albedo en sRGB; normal/roughness en data linéaire. Vérifier les propriétés glossMap/glossInvert et l'import des matériaux PBR glTF.
6. Précharger textures/modèles avant app.start; attendre des événements frameend réels avant le statut ready. Distinguer download, décodage CPU, upload GPU et shader warm-up.
7. Les maillages statiques sont groupés spatialement; objets dynamiques et véhicules restent hors batching statique.
8. La télémétrie publie DPR réel/cible, draw calls, CPU render, GPU frame time si disponible, mémoire estimée et état de perte/restauration de device.

## Physique PlayCanvas

La physique est opt-in dans l'AppBase minimal : CollisionComponentSystem et RigidBodyComponentSystem sont explicitement ajoutés à AppOptions. Ammo doit être chargé avant app.start et le rigidbody system doit confirmer que le physicsWorld existe. Un composant Collision/RigidBody sans backend initialisé est considéré comme un échec bloquant, jamais comme une simulation valide.

Le joueur utilise un corps dynamique avec capsule. Le sol, les limites régionales et les obstacles authorés utilisent des corps statiques. La collision détaillée des maisons, portes, ateliers, charrettes, roues et cargos reste à porter. L'autorité de l'itinéraire et de l'état joueur demeure dans le backend gameplay.

## Art direction et limites

Objectif : village médiéval rural riche et atmosphérique, identité chanvre/CBD/fibres/graines/matériaux, ambitions comparables aux références visuelles du projet. Changer de moteur ne transforme pas des modèles ou textures existants en contenu AAA.

Le niveau final dépend aussi de :
- terrain heightfield détaillé, chunks et transitions;
- bâtiments modulaires haute qualité avec intérieurs, ouvertures, charpente et variantes;
- végétation haute qualité, saisons, transparence, wind shader et LOD/HLOD;
- personnages riggés, animations locomotion/travail, vêtements/atlas, IK et poses d'outils;
- météo, eau, VFX, particules, audio spatial et éclairage intérieur;
- lightmaps/bakes pour les structures statiques et streaming spatial.

Les silhouettes actuelles de Bud/PNJ/cultures/workstations sont des proxies temporaires. Elles ne sont pas des assets finals et ne constituent pas une preuve de parité.

## État de portage constaté au 14 décembre 2026

### Présent sur feature/playcanvas-production-migration

- AppBase, GraphicsDevice WebGPU->WebGL2, BatchManager, chaîne PBR/IBL/ombres/post-process.
- Snapshot read-only Zustand/PhysicalWorld des acteurs, items, containers, workstations, crops, résidents et transports.
- Adaptateur du layout régional depuis ROAD_EDGES, VILLAGE_BUILDINGS, BASSE_RIVE_WORKSHOPS, VILLAGE_PLOTS, BASSE_RIVE_SOLID_OBSTACLES, WORLD_REGIONS et OPEN_WORLD_BOUNDS.
- Forêt déterministe via createWorldForestLayout.
- Bud : capsule Ammo dynamique, déplacement clavier, sprint/saut tamponné, caméra troisième personne et retour de position dans le même acteur persistant. Chromium/WebGL2 SwiftShader a validé marche (0,3573 m), saut (+0,7327 m), atterrissage (erreur 0,1084 m), transitions Serre 7/Basse-Rive et reprise v14.
- Tests ciblés de snapshot, layout, obstacles, mouvement et persistance de position.

### Encore incomplet / non certifié (PlayCanvas reste le seul moteur en développement)

- Rig final de Bud, vêtements/outils et animations locomotion/idle/jump/interactions.
- Avatars PNJ complets, animations de travail, conversations, crowd avoidance et interpolation des trajets A*.
- Colliders détaillés de tous les murs, portes/ouvertures, bâtiments et intérieurs; shells de bâtiments encore proxies.
- Le raycast PlayCanvas a réussi le ramassage positif réel de `basse-rive-scrap-pile-01` : Bud à 3.31494 m (<3.5 m), transfert de 2 unités vers `bud-backpack`, compteur monde 3 → 2. La sauvegarde v14 puis un document neuf restaurent le même ID/quantité/provenance/condition avec une seule référence. Restent à prouver explicitement : rejeu idempotent de la même commande, occlusion, familles d'entités supplémentaires, interaction E, HUD/dialogues/inventaire/menus.
- Charrettes, roues, cargo ItemEntity et logistique physique; parité véhicules/physique non faite.
- Terrain heightfield, chunks, HLOD/streaming, végétation finale, météo/VFX/audio spatial.
- Transitions de zones et cycle save/load v14 validés sur Chromium : position Bud restaurée, yaw caméra dérivé et nombre d'ItemEntity préservé. Récupération après perte/restauration device encore à tester.
- WebGPU et WebGL2 sur GPU matériels, Firefox/Chrome hardware et benchmarks reproductibles sur les GPUs cibles.
- Parité fonctionnelle du monde complet : la migration actuelle n'autorise pas le switch par défaut.

## Critères d'acceptation avant bascule principale

1. npm ci, npm audit, TypeScript strict, Vitest, npm run build:netlify et smoke HTTP reproductibles.
2. Test navigateur PlayCanvas : Ammo non nul, acteur bud présent, déplacement écrit dans Zustand, saut/atterrissage et collisions vérifiés.
3. Contrôles clavier/gamepad, capsule, mouvement, caméra, colliders et interactions équivalents au runtime actuel, sans mutation locale des stocks/jobs.
4. Roster PNJ complet, animations, routines, destinations, A*, crowd, horaires et emplois sans duplication ni position artificielle.
5. Monde complet : maisons, ateliers, routes, parcelles, bâtiments, colliders, portes, végétation, intérieurs, LOD/chunks.
6. Interactions, dialogues, HUD, inventaires, menus, transitions, charrettes/cargo, physique, économie et commandes métier vérifiés de bout en bout.
7. Save/load v14, zones, état joueur, ItemEntity, réservations et work orders préservés après rechargement, perte/restauration device.
8. Firefox/Chrome, WebGPU/WebGL2, GPU hardware, refus/perte/restauration device.
9. Benchmarks scènes/caméras identiques : FPS, p50/p95 frame, draw calls, triangles, assets, DPR, backend, VRAM et CPU/GPU timings.
10. Rapport de comparaison visuelle et fonctionnelle validé. Aucun switch tant que les systèmes essentiels ne sont pas tous PASS.

## Risques assumés

- Le portage courant ne prouve pas encore une hausse FPS ni l'équivalence gameplay.
- L'intégration physique et les composants R3F doivent être portés séparément.
- Les silhouettes temporaires ne représentent pas le niveau de contenu final.
- Un WebGPU refusé par un pilote doit pouvoir basculer vers WebGL2 sans perte de partie.
- Aucun gain FPS ni qualité AAA ne sera déclaré sans captures et contrôle sur matériel cible.

## Références techniques officielles

- PlayCanvas Engine : https://github.com/playcanvas/engine
- Graphics / PBR / WebGPU / WebGL2 : https://developer.playcanvas.com/user-manual/graphics/
- Physics basics : https://developer.playcanvas.com/user-manual/physics/physics-basics/
- RigidBody/Collision : https://developer.playcanvas.com/user-manual/physics/
- Dynamic Sky : https://developer.playcanvas.com/user-manual/graphics/posteffects/cameraframe/dynamic-sky/
- DynamicSkyEffect API : https://api.playcanvas.com/engine/classes/DynamicSkyEffect.html
- CameraFrame API : https://api.playcanvas.com/engine/classes/CameraFrame.html
- StandardMaterial API : https://api.playcanvas.com/engine/classes/StandardMaterial.html
- Standalone Engine : https://developer.playcanvas.com/user-manual/engine/standalone/
- GLB assets : https://developer.playcanvas.com/user-manual/assets/supported-formats/
- Browser engine benchmark : https://github.com/mvaligursky/web-engines-compare

## Preuves CI actuelles — 14 décembre 2026

Code et runtime certifiés sur `feature/playcanvas-production-migration`, HEAD `5cd7e1e03cb857a9ce1c05bcbb4476f19c082d92` :
- Migration `49278316440` : PASS — install lockfile, audit, validation Skills/router, snapshots/layout, Vitest, TypeScript strict, build Netlify et smoke HTTP/SPA.
- Browser runtime `49278316474` : PASS — Chromium WebGL2 SwiftShader + Ammo, mouvement, ramassage autoritaire positif, nouveau document même contexte et restauration v14.
- Ramassage exact `basse-rive-scrap-pile-01`, distance 3.31494 m (<3.5 m), 2 unités de ferraille, nombre monde 3 → 2 ; même ItemEntity, provenance, condition 100 et unique parent `bud-backpack` après reprise.
- Zéro erreur JavaScript, requête échouée ou réponse HTTP >=400. Artefact : `16747922506`.
- Limites : SwiftShader/WebGL2, pas de GPU matériel, Firefox, WebGPU matériel, benchmark comparatif ou déploiement Netlify hébergé. L'idempotence par rejeu, les autres entités/interactions et la parité générale restent incomplètes.

PlayCanvas reste **non validé en production** tant que les dix critères d'acceptation ci-dessus ne sont pas tous PASS. Three/R3F **demeure le chemin de jeu par défaut** et le rollback jusqu'à cette acceptation. Aucun switch tant que les systèmes essentiels ne sont pas tous PASS.


## Corrections de compatibilité GPU logiciel et contenu — preview.48

Le manifeste PBR doit charger 27 textures effectivement utilisées et quatre conteneurs GLB (31 ressources). Le générateur de normal gravel est versionné; aucune ressource runtime ne peut rester uniquement dans le workspace CI.

Le renderer PlayCanvas reconnaît SwiftShader, llvmpipe, softpipe, WARP et Microsoft Basic Render Driver; le profil Low plafonne le DPR à 0,60 et réduit les ombres et post-effets coûteux. Un nom GPU masqué déclenche le même profil après deux fenêtres lentes. Le warm-up de 45 images est reporté séparément du téléchargement des assets.

Ce profil ne modifie ni simulation, ni physique, ni stocks, ni cadence du tick autoritaire. Les GPU matériels conservent les ombres et les profils graphiques normaux.
