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
- Ramassage positif d'une ItemEntity réelle à portée et ligne de vue depuis PlayCanvas ; le sac de graines éloigné est correctement refusé et le monde reste inchangé.
- Picking avec obstruction/occlusion, interaction souris/touche E et feedback complet vérifiés pour toutes les familles d'entités.
- Gamepad complet, sprint/accélération sur parcours long, collisions contre l'ensemble des bâtiments/portes et occlusion de caméra sur monde complet.
- Rig final Bud, vêtements/outils, animations idle/locomotion/travail, IK et transitions d'animation.
- Avatars PNJ complets, animations de travail, conversations, routines interpolées A*, crowd avoidance et LOD d'animation.
- Colliders détaillés des maisons, murs, portes et ateliers ; charrettes, roues, cargo ItemEntity et physique des véhicules.
- HUD complet, dialogues, inventaire, menus et progression.
- Terrain heightfield, chunks/HLOD/streaming, végétation finale, intérieurs, météo, VFX et audio spatial.
- Tests Firefox, WebGPU matériel, WebGL2 matériel, perte/restauration de contexte et benchmarks sur GPU cible.
- Parité visuelle et fonctionnelle de l'ensemble du monde ; le renderer par défaut reste Three/R3F.

## Prochaine priorité — ramassage physique positif via PlayCanvas

Objectif :
- Compléter la chaîne réelle `raycast -> entityId -> commande store -> executeTransferItem -> sacoche`, sans transfert local dans le renderer.
- Conserver le test de refus hors portée (zéro mutation) et ajouter un ramassage réussi d'un item authoré à portée.
- Utiliser la palette de ferraille `basse-rive-scrap-pile-01` ou un autre item monde existant après examen des positions/obstacles. Ne pas déplacer l'item, modifier sa portée, téléporter Bud ni créer de ressource de test.
- Piloter le même acteur `bud` avec les contrôles PlayCanvas et confirmer distance, ligne de vue et collision contre le layout authoré.
- Après transfert, prouver que le même ID unique quitte le monde et entre dans `bud-backpack`, avec quantité, provenance et condition conservées, un seul parent et un seul événement de commande.
- Rejouer la commande et vérifier l'idempotence ; sauvegarder/recharger v14 et vérifier que l'item n'est ni cloné ni perdu.
- Tests ciblés store/physical-world, navigateur Chromium, TypeScript strict et build Netlify PASS.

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
