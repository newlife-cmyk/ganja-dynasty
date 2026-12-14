# Risques techniques actifs — migration PlayCanvas preview.47

| Risque | Gravité | Preuve actuelle | Action |
|---|---|---|---|
| Parité gameplay incomplète | Critique release | PlayCanvas affiche le layout régional et des projections snapshot; toutes les interactions/UI/systèmes ne sont pas encore portés | compléter la matrice de parité avant bascule default ou retrait Three |
| Runtime physique Ammo/Bud | Critique release | npm ci, audit, tests, TypeScript et Netlify build passent; test Chromium marche/saut/atterrissage en cours | exiger preuve navigateur, collisions sol/obstacles, atterrissage et synchronisation avec acteur bud |
| Rig/animations Bud et PNJ | Haute | Bud et habitants sont des proxies; aucune parité rig/outils/IK/poses de travail démontrée | porter rig/animations, transitions et tests visuels |
| Colliders du monde | Haute | sol, limites régionales et obstacles statiques authored présents; murs détaillés, portes/ouvertures et intérieurs non intégrés | adapter les footprints et colliders du monde source; tester portes et traversées de routes |
| NPC navigation/crowd | Haute | positions d'habitation/travail dérivées du système existant; agents animés/interpolations A*/crowd non portés | porter les routines/path A* vers des proxies animés, garder la simulation autoritaire |
| Interactions/HUD/dialogues | Critique gameplay | snapshots visibles, mais picking/raycast et commandes métier depuis PlayCanvas non portés | interaction par entityId reliée aux commandes existantes; HUD, dialogue, inventaire et menus |
| Véhicules/logistique physique | Haute | aucune charrette/cargo physique PlayCanvas | porter charrette/roues/colliders, mêmes ItemEntity et réservations; comparer Ammo et Rapier standalone |
| Transitions et sauvegardes | Critique release | SAVE_VERSION=14 inchangée, acteur bud synchronisé au store; parcours complet save/reload/device recovery PlayCanvas non testé | tester chargement/reprise, zones, items, work orders, perte/restauration device |
| Streaming/HLOD/terrain | Haute | plan régional et forêt repris; heightfield, chunks/HLOD/intérieurs/VFX/audio spatial non portés | implémenter par étapes, valider culling/LOD sans masquer les entités gameplay |
| WebGPU/WebGL2 matériel | Haute | CI Chromium logiciel cible WebGL2; aucun benchmark matériel Firefox/Chrome GPU n'est certifié | tester pilotes matériels, WebGPU, WebGL2, context loss et fallback |
| Performance mémoire/draws | Haute | instrumentation runtime présente; pas de comparaison gameplay identique avec Three sur GPU matériel | mesurer FPS, p50/p95, draw calls, triangles, VRAM et CPU/GPU temps |
| Dépendance Ammo | Moyenne/haute | sync-ammo 0.1.2 installée et le typecheck/build passent; runtime browser test encore actif | vérifier backend physicsWorld, comportement capsule, restitution et mémoire WASM |
| PBR/VRAM et assets finaux | Moyenne | PBR/IBL et assets courants portés, modèles provisoires et shells de bâtiments | assets finaux, LOD, licence, pivots, animation, compression et benchmark |
| Sauvegarde historique | Haute gameplay | SAVE_VERSION=14 et physicalWorld.schemaVersion=1 restent inchangées | pas de migration renderer; vérifier save/reload et acteur bud après transitions |
| Cache offline/audio | Moyenne | cache offline et audio spatial complets absents | CacheStorage/service worker versionné; audio de zone/outil/atelier |

## Contrats qui ne changent pas

- Zustand/commandes TypeScript reste la source de vérité.
- Le renderer ne crée pas de stocks, ItemEntity, jobs, récoltes ou transactions.
- Identité unique des ItemEntity, réservations avant production/transport, A* oracle, tick déterministe indépendant du framerate.
- SAVE_VERSION=14 et physicalWorld.schemaVersion=1.
- Three/R3F est conservé jusqu'à validation de la matrice PlayCanvas.

## Distinctions importantes

- Build Netlify PASS ne prouve pas le runtime graphique.
- Chromium SwiftShader PASS ne prouve pas le comportement sur GPU matériel.
- WebGPU API détectée ne signifie pas WebGPU exécuté avec succès; vérifier le backend réellement reporté.
- Téléchargement/parse CPU ≠ upload GPU ≠ shader warm-up.
- Un asset décodé partiellement n'est pas considéré comme valide.
- Un proxy visuel n'est pas un personnage gameplay complètement porté.
