# ADR 0004 — Migration progressive du renderer 3D vers PlayCanvas

- **Statut :** accepté pour migration progressive; laboratoire expérimental, non validé en production.
- **Version source :** `0.12.3-preview.14`.
- **Date :** 11 décembre 2026.
- **Candidat :** PlayCanvas Engine `2.24.4` (pin exact).
- **Route :** `?renderer=playcanvas-preview`.
- **Décision de sécurité :** l'ancien renderer Three.js/R3F demeure le chemin de jeu par défaut jusqu'à passage de la matrice d'acceptation.

## Décision

Migrer progressivement la couche de rendu vers PlayCanvas Engine, plutôt que réécrire en une seule fois les systèmes du jeu. React reste propriétaire de l'interface et Zustand/TypeScript des règles métier. Le nouveau moteur possède uniquement le canvas, la scène visible et le cycle de vie GPU. Les sauvegardes restent `SAVE_VERSION=14`.

Le premier laboratoire charge le cottage GLB existant, des arbres et une parcelle de chanvre et une charrette de présentation, plus un atelier d'essai et les surfaces régionales PBR. Cette scène est un test de renderer et de matériaux, pas encore le monde complet avec colliders, navigation, économie, jobs, animation des 40 PNJ ou transitions métier.

## Pourquoi PlayCanvas

- Moteur web intégré : ECS, composants caméra/lumière/rendu, gestion des assets, animation, audio et outillage d'optimisation.
- WebGPU et WebGL2; la création du device tente WebGPU puis WebGL2 et le runtime rapporte l'API effectivement utilisée.
- PBR metallic/roughness et specular/gloss, IBL, clustered lighting, HDR, tone mapping, cascades de shadow mapping, TAA, SSAO, bloom, batching et hardware instancing.
- Intégration React officielle disponible; le projet utilise volontairement le runtime direct pour limiter l'indirection et contrôler le cycle de vie GPU.
- Licence MIT. Le pin `2.24.4` est fixé dans `package.json`; toute montée de version exige validation API, shader, build et benchmark.
- Le benchmark public `mvaligursky/web-engines-compare` montre un coût de soumission CPU par draw call compétitif sur un scénario synthétique. Il ne prouve pas à lui seul un meilleur FPS dans Ganja Dynasty et ne prédit pas la performance sur la GTX 980 utilisée pour les mesures précédentes.

## Frontières à préserver

| Sous-système | Décision |
|---|---|
| React UI / HUD / dialogues | Conserver; superposer sur le canvas PlayCanvas. |
| Zustand / commandes | Conserver; adapter les entrées, pas les règles métier. |
| Simulation économique / emplois / stocks | Conserver intégralement; indépendant du framerate et du renderer. |
| Sauvegarde v14 | Conserver; aucune migration de schéma dans cette tranche. |
| Routes et A* | Conserver comme oracle et fallback; le renderer ne possède pas le pathfinding métier. |
| Physique Rapier | `@react-three/rapier` est couplé à R3F. Étudier Rapier standalone avant tout choix Ammo/Havok; ne pas basculer au hasard. |
| Assets GLB | Conserver les sources; contrôler échelle, pivots, matériaux, animations et colliders séparément. |
| Diagnostics | Conserver les rapports communs; ajouter backend/device/GPU/DPR/draws/triangles/ressources. |

## Pipeline graphique preview.14

1. Device WebGPU prioritaire, WebGL2 fallback. Afficher le backend réel; aucun moteur ne doit prétendre WebGPU sur une simple détection d'API navigateur.
2. DynamicSkyEffect requis : ciel atmosphérique analytique, soleil, IBL/env atlas, nuages et haze. L'absence de cette API fait échouer explicitement la route preview plutôt que de présenter un ciel incomplet comme actif.
3. Caméra `CameraFrame`, tone mapping AGX et gamma sRGB. TAA actif; SSAO désactivé sur Low et activé sur Balanced/High; bloom discret, vignette légère.
4. Dynamic sky : atlas 256/384/512; résolution de génération IBL 512/768/1024; nuages plats sur Low/Balanced et volumétriques uniquement sur High.
5. Ombres directionnelles solaires conservées pour les trois profils compatibles : Low 1 cascade/1024/PCF1; Balanced 2/2048/PCF3; High 4/2048/PCF5. Réduire les casters distants avant de supprimer la lumière.
6. PBR : albedo en sRGB; normal et roughness en data linéaire. PlayCanvas utilise `glossMap` avec `glossInvert=true` pour interpréter une texture de roughness. Les matériaux importés glTF conservent leurs matériaux PBR importés.
7. Les 27 textures PNG PBR effectivement utilisées + 4 GLB containers sont préchargés avant `app.start()`. Le runtime attend 45 événements `frameend` avant `ready`, donc des images terminées et non des callbacks `update`. L'upload GPU reste distinct du téléchargement/décodage CPU.
8. Les maillages statiques du quartier utilisent le `BatchManager` avec des groupes spatiaux de 128 m; la charrette reste hors batch afin de pouvoir devenir dynamique. En mode standalone `AppBase`, le gestionnaire doit être fourni explicitement via `options.batchManager = pc.BatchManager` avant `app.init(options)`, puis contrôlé avant `addGroup`.
9. Les profils ajustent DPR, résolution de rendu, cascades, SSAO, nuages, IBL et bloom; la télémétrie publie DPR réel/cible, draw calls, CPU render, GPU frame time si disponible et VRAM estimée. Le runtime signale perte/restauration de device. Le plafond `GraphicsDevice.maxPixelRatio` est défini après `AppBase.init`, puis la taille du canvas est recalculée; le rapport mesure le ratio réel depuis `GraphicsDevice.width / canvas.clientWidth`.

## Art direction et limites

Objectif : village médiéval rural riche, atmosphérique et lisible, identité chanvre/CBD/fibres/graines/matériaux, avec ambitions visuelles comparables en direction aux jeux de référence. Un moteur ne transforme pas des modèles ou textures existants en assets AAA.

Le niveau final dépend aussi de :
- terrain heightfield détaillé, chunks et transitions;
- bâtiments modulaires haute qualité avec intérieur, ouvertures, charpente et variantes;
- végétation haute qualité, saisons, transparence, wind shader et LOD/HLOD;
- personnages riggés, animations locomotion/travail, vêtements/atlas et morphs;
- météo, eau, VFX, particules, audio spatial et éclairage intérieur;
- lightmaps/bakes pour structures statiques et streaming spatial propre.

Les trois GLB supplémentaires du laboratoire sont des assets procéduraux de présentation, non des assets finaux haute fidélité.

## Critères d'acceptation avant bascule principale

1. Build TypeScript/Vite, tests et déploiement Netlify reproductibles.
2. Matrice Firefox/Chrome, WebGPU, WebGL2, création de device refusée, perte/restauration de contexte et écran de récupération.
3. Cottage GLB, 24 images incorporées, matériaux PBR, 27 cartes PBR externes et trois GLB d'essai sans texture noire/manquante.
4. Soleil, ciel, IBL et ombres visibles sur terrain, cottages, arbres et chariot dans Low/Balanced/High.
5. Comparatif de la scène gameplay identique à la preview.10 : mêmes 40 PNJ, routes, bâtiments, caméra, viewport, durée et GPU; FPS, p50/p95 frame, draw calls, triangles, ressources, DPR, backend et mémoire estimée.
6. Terrain régional et cellules/chunks streamés; culling et LOD sans disparition d'entités métier.
7. Portage des colliders, pivots, charrettes, portes et navmesh/crowd sans régression de trajets ou transactions.
8. HUD, input, caméra, sauvegardes et récupération runtime complets.

## Risques assumés

- Le prototype ne prouve pas encore une hausse de FPS ni l'équivalence gameplay.
- L'intégration physique et les nombreux composants R3F devront être portés en étapes séparées.
- La scène de test utilise quelques primitives d'atelier et assets temporaires; elle ne représente pas encore un quartier complet.
- Un WebGPU refusé par un pilote ou un navigateur doit pouvoir basculer vers WebGL2 sans perdre le jeu.
- Aucun gain de FPS ni qualité AAA ne sera déclaré sans captures et contrôle visuel sur matériel cible.

## Références techniques officielles

- [PlayCanvas Engine](https://github.com/playcanvas/engine)
- [Graphics / PBR / WebGPU / WebGL2](https://developer.playcanvas.com/user-manual/graphics/)
- [Dynamic Sky](https://developer.playcanvas.com/user-manual/graphics/posteffects/cameraframe/dynamic-sky/)
- [DynamicSkyEffect API](https://api.playcanvas.com/engine/classes/DynamicSkyEffect.html)
- [CameraFrame API](https://api.playcanvas.com/engine/classes/CameraFrame.html)
- [StandardMaterial API](https://api.playcanvas.com/engine/classes/StandardMaterial.html)
- [Physical Materials: roughness and glossiness](https://developer.playcanvas.com/user-manual/graphics/physical-rendering/physical-materials/)
- [Standalone Engine](https://developer.playcanvas.com/user-manual/engine/standalone/)
- [GLB assets](https://developer.playcanvas.com/user-manual/assets/supported-formats/)
- [Public browser engine benchmark](https://github.com/mvaligursky/web-engines-compare)


## Correctif bootstrap et préchargement — preview.47

Le renderer est initialisé avec `AppBase` directement, et non avec le wrapper `Application`. Les systèmes optionnels ne sont donc pas implicitement installés. Le `BatchManager` doit être déclaré dans `AppOptions`; sans cela `app.batcher` vaut `null` et la création du groupe régional échoue sur `addGroup`.

La carte gravel normal est régénérée depuis `gravel-color.png` par `tools/generate-gravel-normal.py`, validée comme PNG RGB 1024×1024 puis committée dans le dépôt. Le runtime conserve le manifeste de 27 cartes PBR + 4 GLB, soit 31 ressources. La validation Chromium vérifie leur chargement et le backend réel ; le préchauffage shader des 45 événements `frameend` reste un statut séparé.
