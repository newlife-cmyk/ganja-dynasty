# NEXT TASK — Migration complète du renderer vers PlayCanvas

## Décision actuelle

- Version applicative : `0.12.3-preview.47`.
- Branche dédiée : `feature/playcanvas-production-migration`.
- Moteur cible de production : **PlayCanvas Engine 2.24.4**.
- Three.js/R3F/Drei/Rapier restent temporairement intégrés comme référence visuelle et solution de repli ; aucune nouvelle fonctionnalité graphique ne doit être développée uniquement pour Three pendant cette migration.
- Le renderer par défaut reste Three sur `main` jusqu'à la matrice de parité complète. Ne pas fusionner ni basculer le démarrage public avant acceptation.
- Sauvegardes : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`, inchangées.

## État réel de la migration

<badge>Partielle — non certifiée production</badge>

Déjà porté dans la branche :
- Runtime PlayCanvas autonome, WebGPU puis fallback WebGL2, AppBase, BatchManager, CameraFrame, DynamicSky/IBL, PBR, ombres, TAA/SSAO/Bloom, DPR adaptatif, qualité Low/Balanced/High et métriques.
- Pont de snapshots read-only depuis Zustand et `PhysicalWorldState`, sans création de stocks, jobs, résidents ou positions fictives.
- Projection des vrais acteurs physiques, objets au sol, conteneurs, workstations et réservations.
- Projection du roster PNJ depuis les mêmes postes et affectations validés que le monde R3F ; positions de foyer/travail dérivées de `residentTravel`.
- Projection des cultures depuis leurs `PhysicalCropEntity` et les vraies positions `PhysicalCropPlot`.
- Layout régional repris depuis `ROAD_EDGES`, `VILLAGE_BUILDINGS`, `BASSE_RIVE_WORKSHOPS`, `VILLAGE_PLOTS`, `OPEN_WORLD_BOUNDS` et `WORLD_REGIONS`.
- Forêt régionale déterministe reprise de `createWorldForestLayout`, qui respecte le graphe de routes et les noyaux de villages.
- Tests de parité des snapshots et du layout régional ; CI dédiée.

Pas encore reproduit ou pas encore certifié :
- Ramassage positif d'une ItemEntity réelle via raycast PlayCanvas : **PASS sur la palette authorée** `basse-rive-scrap-pile-01`, même acteur `bud`, portée 3.31494 m < 3.5 m, compteur monde 3 → 2, transfert des 2 unités vers `bud-backpack`, sauvegarde et reprise v14 dans un document Chromium neuf. Le refus hors portée reste non-mutant.
- Picking avec obstruction/occlusion, interaction souris/touche E et feedback complet vérifiés pour toutes les familles d'entités.
- Gamepad complet, sprint/accélération sur parcours long, collisions contre l'ensemble des bâtiments/portes et occlusion de caméra sur monde complet.
- Rig final Bud, vêtements/outils, animations idle/locomotion/travail, IK et transitions d'animation.
- Avatars PNJ complets, animations de travail, conversations, routines interpolées A*, crowd avoidance et LOD d'animation.
- Colliders détaillés des maisons, murs, portes et ateliers ; charrettes, roues, cargo ItemEntity et physique des véhicules.
- HUD complet, dialogues, inventaire, menus et progression.
- Terrain heightfield, chunks/HLOD/streaming, végétation finale, intérieurs, météo, VFX et audio spatial.
- Tests Firefox, WebGPU matériel, WebGL2 matériel, perte/restauration de contexte et benchmarks sur GPU cible.
- Parité visuelle et fonctionnelle de l'ensemble du monde ; le renderer par défaut reste Three/R3F.

## Tranche terminée — ramassage physique positif via PlayCanvas

Résultat certifié :
HEAD certifié : `5cd7e1e03cb857a9ce1c05bcbb4476f19c082d92`.
- CI migration `49278316440` : PASS — `npm ci --include=dev`, audit, validation skills, tests snapshots/layout, Vitest complet, TypeScript strict, `npm run build:netlify`, build Vite et smoke HTTP/SPA.
- CI navigateur `49278316474` : PASS — PlayCanvas/Ammo dans Chromium WebGL2 SwiftShader, mouvement physique, raycast de ramassage positif et nouveau document dans le même contexte navigateur.
- Bud atteint la palette sans téléportation à `3.31494 m` (portée autorisée 3.5 m) ; cible raycast exacte `basse-rive-scrap-pile-01`. La commande métier confirme `Objet récupéré · 2 unité(s) de ferraille dans la sacoche.`; le compteur monde passe de 3 à 2 et l'acteur reste `bud`.
- Sauvegarde v14 puis document neuf et rechargement : même ID/definition `ferraille`, quantité 2, provenance `world-node:basse-rive-scrap-pallet` + `quest:district-relay`, condition 100, localisation `bud-backpack`, une seule référence. Bud revient à `(0, 0.65, 2)`, yaw dérivé 0, deux ItemEntity au sol après reprise ; aucun champ caméra ajouté au JSON.
- Aucune erreur console/page JavaScript, requête échouée ou réponse HTTP >=400. Artefact navigateur : `16747922506` (`ganja-dynasty-playcanvas-bud-runtime`). Captures d'écran non obtenues à cause des délais de rendu/chargement des polices ; non bloquant pour les assertions fonctionnelles.
- Limite : Chromium utilise SwiftShader/WebGL2. GPU matériel, Firefox, WebGPU matériel et déploiement Netlify hébergé ne sont pas certifiés. Cette réussite ne signifie pas que la migration entière est finie : Three/R3F reste le renderer par défaut tant que la parité complète n'est pas atteinte.

La chaîne réelle `raycast -> entityId -> commande store -> executeTransferItem -> sacoche` est exécutée par le même acteur et le même ItemEntity, sans mutation locale du renderer ni déplacement artificiel de l'objet. La sauvegarde v14 et la restauration depuis un document neuf sont vérifiées.

À ne pas présenter comme terminé : le rejeu explicite de la même commande pour vérifier l'idempotence n'a pas encore été exercé ; le picking des autres familles d'entités, l'occlusion et l'interaction par touche E restent à tester.

Garde-fous :
- La simulation/Zustand et `executeTransferItem` restent seules autorités.
- Aucun stock, item, job ou résultat de production n'est créé par PlayCanvas.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés.
- Le renderer Three/R3F reste le défaut tant que la matrice de parité complète n'est pas verte.

## Tranches suivantes

B. PNJ, itinéraires et animations :
- importer le roster complet et les routines; interpolation visuelle du trajet A* persisté; crowd/LOD; poses de travail.
- garder jobs, destinations, rendez-vous et horaires dans la simulation.

C. Monde et interactivité :
- colliders bâtiments/portes/obstacles, picking d'entités par `entityId`, raycast d'interaction, fenêtres HUD/dialogues.

D. Logistique et physique :
- Rapier standalone après étude des APIs; charrettes, roues, cargo/ItemEntity et collision, sans réutiliser `@react-three/rapier` via R3F.

E. UI, transitions et persistance :
- overlay HUD, menus, interactions, sauvegardes v14, transitions et récupération device.

F. Performance et contenu final :
- terrain/chunks/HLOD, végétation, intérieur, PBR, animation, lumière, audio, profiling matériel, comparaison frame time/VRAM/draws.

## Commandes de validation

```bash
npm ci --include=dev
npm run context
npm run check:skills
npm run check:playcanvas-world-snapshot
npm run check:playcanvas-world-layout
npm test -- --reporter=dot
npx tsc -b --pretty false
npm run build:netlify
```

CI : `.github/workflows/playcanvas-production-migration.yml`.

## Règles strictes

- Aucun switch par défaut, suppression de Three/R3F ou merge sur `main` sans parité de toutes les fonctions essentielles.
- Ne jamais déplacer un bâtiment ou un objet gameplay pour arranger uniquement le rendu.
- Ne jamais inventer de positions de résidents, stocks, états de cultures ou véhicules.
- Toute transaction, récolte, transport, interaction et progression reste portée par les commandes métier.
- Garder `SAVE_VERSION=14`, tests et migration de sauvegarde compatibles.
- Une preview Chromium/SwiftShader n'est pas une certification sur GPU matériel.
