# NEXT TASK — preview.14 : valider PlayCanvas et commencer le portage réel du quartier

## Objectif

Terminer la vérification du laboratoire PlayCanvas 2.24.4, puis préparer une première vraie tranche de portage avec le quartier de référence. Ne pas remplacer le renderer de jeu tant que l'acceptation n'est pas complète.

## Étape A — build et runtime

1. Installer les dépendances de façon déterministe et générer un lockfile (`npm ci` après création/revue du lockfile); vérifier que Netlify utilise la même version Node.
2. Exécuter `npm run check:playcanvas-preview`, `npm run build`, Vitest ciblé et complet.
3. Ouvrir `?renderer=playcanvas-preview` sur Firefox/Chrome, WebGPU si disponible et fallback WebGL2.
4. Vérifier création/refus/perte/restauration de device, 40/40 ressources, 45 événements frameend, DPR réel/cible (après `AppBase.init`), batching (draw calls) et absence de fuite après démontage/remontage.
5. Vérifier la lumière du ciel, le soleil synchronisé, l'IBL PBR et les ombres sur cottage/arbres/charrette dans Low/Balanced/High.

## Étape B — qualité d'image / performance

Comparer sur la GTX 980 et une machine moderne avec même caméra, même viewport, même durée et mêmes objets : FPS moyen, p50/p95 frame, draw calls, CPU render, GPU frame time si disponible, triangles (si build profiler), géométries, textures, DPR, backend et mémoire estimée. Ne pas conclure sur un benchmark de grille ou sur des scènes différentes.

## Étape C — portage de gameplay

- Terrain réel heightfield/chunks et transition du terrain plat de la preview.
- Quartier existant depuis données de zone, bâtiments GLB, points d'accès et colliders indépendants.
- Adapter physique indépendant de R3F; comparer Rapier direct et Ammo.js avant choix.
- A* piéton et routes gardés comme oracle; mesurer Recast/Detour/ crowd seulement dans une tâche séparée.
- PNJ : rig commun, animations et LOD sans déplacer la simulation dans le renderer.
- Conserver les événements, emplois, transactions, ledger et `SAVE_VERSION=14`.

## Critères de sortie

- TSC/Vite/Vitest/Netlify réussis.
- WebGPU et WebGL2 réellement testés sur navigateurs cibles.
- Pas de regression des colliders, roues, routes, trajets, métiers ni sauvegardes.
- PBR et lumière visuellement validés; ombres solaires présentes sur tous les profils compatibles.
- Benchmark équitable qui montre une qualité/performance au moins acceptable par rapport au runtime actuel.
- Mémoire, README, ADR et version mis à jour; commit Git propre.

## À ne pas faire

Ne pas prétendre avoir atteint le niveau d'art Medieval Dynasty avec un moteur seul. Ne pas convertir tous les composants R3F d'un coup. Ne pas retirer Three/Rapier du package avant migration complète. Ne pas ajouter de contenus manquants à la scène en créant de faux stocks ou emplois.
