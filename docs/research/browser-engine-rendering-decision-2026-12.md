# Recherche moteur graphique navigateur — décision du 11 décembre 2026

## Conclusion exécutive — état de la recherche

**Candidat graphique de recherche : PlayCanvas Engine 2.24.4 ; moteur de production non encore tranché.** Les microbenchmarks disponibles donnent un avantage au coût CPU de soumission des draws, mais aucune mesure ne couvre encore le quartier Ganja complet, les PNJ, les charrettes, la simulation, la navigation et le GPU cible. Le laboratoire PlayCanvas de preview.47 ne rend pas la scène gameplay : son succès de bootstrap ne constitue pas une parité moteur.

L'ADR 0005 du 14 décembre 2026 remplace toute interprétation de « candidat retenu » par une décision conditionnelle : Three.js reste en continuité, PlayCanvas demeure candidat prioritaire à tester, Babylon.js devient challenger complet (Havok + Recast), et un protocole de scène identique doit départager les trois avant suppression d'une branche moteur.

- Correctif PlayCanvas AppBase / BatchManager et asset gravel : certifiés par CI 49350914107.
- Warm-up PlayCanvas : la capture validée était encore à 1/45 ; certification de warm-up complet et test GPU matériel restent ouverts.
- Three.js : reste le seul runtime gameplay intégré ; son visuel et ses performances de zone_verte doivent être reconstruits.
- Référence normative actuelle : [ADR 0005 — choix du moteur et remise à niveau visuelle](../adr/0005-browser-engine-selection-and-visual-reset.md).

## 1. Versions réellement publiées au 11/12/2026

- **PlayCanvas Engine 2.24.4** — publiée le 9 décembre 2026. Correctifs récents sur multi-draw WebGPU, chargement des attributs glTF non alignés, gestion des ressources de bundles. Licence MIT.
- **Babylon.js 9.39.0** — publiée le 8 décembre 2026. Moteur très complet : WebGL2/WebGPU, Node Render Graph, Frame Graph, Havok, audio, animation, large-world rendering.
- **Three.js r186 / 0.186** — actuellement dans le projet.
- **Godot 4.x web** — la documentation officielle actuelle indique WebAssembly + WebGL 2 avec le renderer Compatibility; Forward+ / Mobile ne sont pas disponibles sur la cible web et WebGPU n'est pas encore le backend web de Godot. Cela limite son intérêt pour l'objectif graphique browser-first.

## 2. Comparaison des moteurs

| Critère | PlayCanvas | Babylon.js | Three.js + R3F | Godot Web |
|---|---|---|---|---|
| Positionnement | Moteur web natif | Moteur web complet | Bibliothèque + renderer React | Moteur général exporté vers Web |
| Backends | WebGPU + WebGL2 fallback | WebGPU + WebGL2 | WebGL2/WebGPU selon renderer et versions | WebGL2 Compatibility |
| PBR | Metallic/roughness, clearcoat, sheen, transmission | PBR complet, Node Material | MeshStandard/Physical, système à composer | PBR mais renderer web Compatibility |
| Lumière | Clustered, IBL, area lights | PBR/clustered, Node Render Graph | Beaucoup d'extensions à composer | Pipelines Forward+ non disponibles sur web |
| Ombres | Directionnelles 1–4 cascades, PCF/VSM/PCSS | CSM, PCF/PCSS/VSM, options fines | Shadow maps + CSM à composer | Ombres dépendantes du renderer Compatibility |
| Post | CameraFrame : TAA, SSAO, bloom, DoF, grading, fog | Pipeline post riche, Frame/Node Render Graph | postprocessing stack additionnel | limité par Compatibility |
| Batching / instancing | Batching statique/dynamique, hardware instancing | Thin instances, instances, SPS | InstancedMesh/BatchedMesh | MultiMesh et système moteur |
| Physics | Ammo.js optionnel | Havok/physique | Rapier via plugin actuel | physique moteur compilée en WASM |
| React | Intégration officielle disponible; runtime direct choisi pour le contrôle | wrapper communautaire courant | intégration native R3F | embedding web distinct |
| Réserve majeure | LOD/HLOD et occlusion à architecturer; physique actuelle à découpler de R3F | Coût CPU par draw plus élevé dans le benchmark relevé; intégration React différente | Trop de plomberie moteur à entretenir; profil CPU moins bon dans benchmark | cible web sans les backends Forward+/WebGPU |

## 3. Benchmark public des moteurs web

Source : projet `mvaligursky/web-engines-compare`, mesures du 1 octobre 2026 sur Chrome 154, macOS Apple M4 Max, Windows i7-10700F + RTX 2070, Android Google Pixel 8 Pro. Le test utilise des grilles de cubes, des matériaux PBR simples/texturés/complexes et une ombre directionnelle à une cascade.

**CPU moyen estimé par draw call (µs, lower is better)**

| Moteur / version | Windows WebGL2 | Windows WebGPU |
|---|---:|---:|
| PlayCanvas 2.23.0 | 1.66 | 1.22 |
| Three.js r186 | 2.10 | 4.68 |
| Babylon.js 9.29 | 4.83 | 7.34 |

**Limites de la preuve :** cette métrique isole coût CPU de soumission des commandes de rendu; ce n'est pas un FPS global, un test avec végétation/PNJ/terrain, ni un test GTX 980. Le benchmark est un indice sérieux en faveur de PlayCanvas pour les scènes à nombreux draws, pas une preuve que le jeu sera plus rapide sans migration/optimisation d'assets.

## 4. Capacités PlayCanvas pertinentes

### Device et compatibilité

Le laboratoire demande WebGPU en premier avec `deviceTypes: [DEVICETYPE_WEBGPU]`. PlayCanvas ajoute WebGL2 en fallback et gère le choix sur le même canvas; ne pas lancer une seconde création manuelle après un échec WebGPU, car le type de contexte du canvas peut déjà être verrouillé. Le backend réellement créé est publié via `GraphicsDevice.deviceType`. Sur le démontage, `AppBase.destroy()` est suivi de `WEBGL_lose_context` pour libérer les contextes WebGL du navigateur. Les événements de perte/restauration sont observés et déclenchent un nouveau warm-up.

### Rendu

Le moteur documente metallic/roughness PBR, clearcoat, anisotropy, sheen, transmission, clustered lighting, IBL HDR, area lights, tonemapping ACES/Neutral/Linear, depth prepass, TAA, bloom HDR, SSAO, DoF et color grading par CameraFrame.

### Ombres

Les DirectionalLight peuvent utiliser une à quatre cascades. Les ombres ont un vrai coût : chaque cascade implique une nouvelle passe pour les shadow casters. PCF est le choix de repli; VSM peut donner des ombres plus souples; PCSS exige des capacités float render/filter et retombe vers PCF sur du matériel qui ne les supporte pas. Le profil faible garde une ombre solaire mais baisse map size et cascades.

### Réduction des draw calls

Batching statique/dynamique pour modèles qui partagent le même matériau, hardware instancing pour végétation, outils et assets répétés. Ne pas fusionner tout le quartier en un seul mesh : garder des lots/chunks qui conservent le frustum culling et les interactions.

### Assets

GLB est le format runtime recommandé. Le loader de containers importe hiérarchie, matériaux, skinning, morph targets, animations et textures incorporées; extensions Draco/Meshopt sont à configurer explicitement.

### Physique et navigation

PlayCanvas propose Ammo.js par WASM, optionnel, mais l'API physique R3F du jeu est couplée à Three. Le choix immédiat est de préserver le modèle de simulation et d'abstraire la physique; étudier un adapter Rapier autonome avant une décision Ammo. Pour navigation, garder A* actuel comme oracle/fallback et benchmarker Recast/Detour séparément.

## 5. Direction graphique cible — Ganja Dynasty

Objectif réaliste : une identité de jeu de gestion/RPG médiéval riche, cohérente et fluide dans le navigateur, avec les qualités visibles de Medieval Dynasty / Bellwright sans prétendre copier leur budget console/PC ou leurs assets.

1. **Lumière** : soleil directionnel, ombres cascaded proches, ambiance ciel/IBL, heure du jour et météo; lanternes locales sans ombres temps réel massives.
2. **Matériaux** : PBR cohérent sur torchis chanvre, pierre, bois ancien, chaume, fer, verre, fibres, terre, chemins et eau. Albedo sRGB; normales/roughness data non-color.
3. **Terrain** : matériau par couche, variation macro, chemins intégrés à la surface, talus, fossés, zones humides, herbe et limites de parcelle.
4. **Végétation** : arbres avec LOD, canopy cluster/instancing, herbe par patch, plantes de chanvre par stade de culture, wind shader seulement pour la proximité.
5. **Architecture** : vrais bâtiments modulaires avec fondations, charpente, toits et ouvertures; pivots et collisions gameplay séparés; variantes visuelles et LOD propres.
6. **Habitants** : rig commun, animations locomotion et travail, vêtements texturés atlases, accessoires instanciés, ombres proches, silhouettes HLOD distantes.
7. **Post-processing** : TAA/SSAO/bloom de façon mesurée; pas de DOF permanent en gameplay; grading par saison/heure.
8. **World streaming** : cellules de quartier, preload CPU/GPU, LOD/HLOD, batch par matériau, culling, disposal ownership-safe.
9. **Audio** : soundscape spatial et météo; aucun système de son ne doit bloquer le chargement du canvas.
10. **UI** : React conserve le HUD; le renderer ne possède aucune règle métier ou action de jeu.

## 6. Cibles matérielles et qualité adaptative

- Le joueur actuel teste Firefox 162, Windows, GTX 980 déclarée par ANGLE, viewport 1356×727. Le ratio GPU/driver et le support WebGPU doivent être détectés au runtime, pas supposés.
- WebGL2 reste le fallback obligatoire. WebGPU ne sera activé que si device creation + premier shader compile passent.
- Profil Low : DPR plafonné à 1.0, ombres solaires 1 cascade/1024, culling fort, détails de décor réduits, pas de suppression aveugle des ombres.
- Balanced : DPR plafonné autour de 1.15–1.25, 2 cascades/2048, SSAO ou TAA selon budget.
- High : DPR borné par un benchmark, 3–4 cascades/2048, TAA, SSAO, bloom mesuré, anisotropy accrue.
- Mesurer la mémoire et le frame pacing avant d'augmenter les map sizes ou les textures. Pas de promesse 60 FPS sans capture réelle.

## 7. Références officielles et projets

- PlayCanvas Engine / moteur web : https://github.com/playcanvas/engine
- Dernière version PlayCanvas : https://github.com/playcanvas/engine/releases
- Standalone Engine / Vite / TypeScript / fallback device : https://developer.playcanvas.com/user-manual/engine/standalone/
- Graphics / PBR / HDR / clustered / batching : https://developer.playcanvas.com/user-manual/graphics/
- Shadows / cascades / PCF / VSM / PCSS : https://developer.playcanvas.com/user-manual/graphics/lighting/shadows/
- Clustered lights : https://developer.playcanvas.com/user-manual/graphics/lighting/clustered-lighting/
- CameraFrame post-processing : https://developer.playcanvas.com/user-manual/graphics/posteffects/
- GLB formats : https://developer.playcanvas.com/user-manual/assets/supported-formats/
- Asset loading / container GLB : https://developer.playcanvas.com/user-manual/assets/loading-unloading/
- Runtime DPR : https://developer.playcanvas.com/user-manual/optimization/runtime-devicepixelratio/
- Batching : https://developer.playcanvas.com/user-manual/graphics/advanced-rendering/batching/
- Engine benchmark methodology and raw results : https://github.com/mvaligursky/web-engines-compare
- Babylon releases : https://github.com/BabylonJS/Babylon.js/releases
- Babylon feature specification : https://www.babylonjs.com/specifications/
- Godot web export limits : https://docs.godotengine.org/en/4.x/tutorials/export/exporting_for_web.html

## 8. Implémentation de laboratoire — preview.14

Le laboratoire PlayCanvas est accessible uniquement avec `?renderer=playcanvas-preview`; l'application historique reste le défaut. La séparation évite de couper le gameplay pendant qu'on vérifie le moteur candidat.

### Atmosphère, IBL et ombres

Le prototype utilise `DynamicSkyEffect` pour le gradient atmosphérique, le soleil synchronisé, l'env atlas de la scène et la perspective atmosphérique. L'effet est attaché explicitement à `CameraFrame`; l'API précise que le sky n'est pas ajouté automatiquement au camera frame. Son haze remplace le fog de caméra et ne doit pas être combiné sans précaution avec le volumetric fog de CameraFrame. Référence : [Dynamic Sky](https://developer.playcanvas.com/user-manual/graphics/posteffects/cameraframe/dynamic-sky/) et [DynamicSkyEffect API](https://api.playcanvas.com/engine/classes/DynamicSkyEffect.html).

Le système de lumière garde un soleil directionnel et des ombres dans tous les profils compatibles. Les cascades augmentent le coût GPU (une passe de rendu shadow par cascade); on choisit donc 1/2/4 cascades avec résolutions 1024/2048/2048, avant d'étudier des casters proximaux/HLOD. La présence d'une ombre dans un profil low doit être contrôlée visuellement, pas inférée du seul flag `castShadows`.

### PBR réellement chargé

Le manifeste preview charge 12 ensembles de surface, chacun avec albedo, normal et roughness : packed earth, cobble, gravel, service track, stone, weathered timber, dark timber, thatch, hemp plaster, iron, linen/clay et glass. Les 36 PNG sont décodés avant `app.start()`. Les GLB statiques sont affectés à un groupe de batching spatial de 128 m, séparé du chariot de présentation qui reste non-batché pour pouvoir devenir dynamique. Les maps albedo sont sRGB; les maps normal/roughness sont non-color data. PlayCanvas stocke la rugosité dans le canal gloss avec `glossInvert`, la texture source n'a donc pas à être destructivement inversée. Référence : [StandardMaterial](https://api.playcanvas.com/engine/classes/StandardMaterial.html) et [Physical Materials](https://developer.playcanvas.com/user-manual/graphics/physical-rendering/physical-materials/).

Les 4 containers GLB chargés sont le cottage de production existant et trois assets de test procéduraux (chêne, parcelle chanvre, charrette). Les trois modèles procéduraux sont uniquement des substituts de benchmark; il faut encore des assets artistiques finaux et des rig/animations complets.

### CameraFrame

Le prototype utilise AGX tone mapping, gamma sRGB, TAA, SSAO conditionnel et bloom discret. La doc officielle CameraFrame expose ces effets et les fonctions `addEffect`, `update` et `destroy`; les effets ajoutés sont possédés par l'appelant, ils doivent donc être détruits explicitement après le CameraFrame.

### Démarrage GPU

Les 40 ressources explicites (36 textures + 4 GLB) sont chargées avant `app.start()`. Le moteur attend 45 événements `frameend` (images effectivement terminées), pas de simples callbacks `update`. La télémétrie lit les compteurs natifs draw calls, CPU render, GPU frame time (si le timer GPU est supporté) et VRAM estimée; elle publie aussi le DPR réel (back buffer / clientWidth) et cible. Le plafond DPR est appliqué après `AppBase.init`, point à vérifier dans la prochaine capture navigateur. Le préchargement HTTP/CPU n'est pas synonyme d'upload GPU; l'échauffement reste nécessaire.

### Ce qui reste non démontré

- API de shader validée statiquement mais pas encore buildée avec `tsc`/Vite dans cette session.
- Aucun lancement du moteur dans Firefox/Chrome, aucun screenshot de rendu, aucune capture de FPS PlayCanvas preview.14.
- Aucun test de qualité de ciel, cascade, roughness, transparence, texture streaming ou memory pressure.
- Le batching spatial est configuré mais son gain réel en draw calls doit être mesuré dans le navigateur.
- Aucun portage de terrain complet, collision/physique, pathfinding, agents ou sauvegardes vers PlayCanvas.

**Conclusion de la tranche :** la preview.14 installe un socle de rendu PlayCanvas cohérent avec PBR, ciel/IBL et ombres, mais la bascule principale est interdite jusqu'à la matrice d'acceptation de l'ADR 0004.
