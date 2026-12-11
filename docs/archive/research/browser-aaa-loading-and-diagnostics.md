# Recherche technique — pipeline navigateur pour GANJA DYNASTY

**Date de recherche :** 10 décembre 2026  
**Base étudiée :** v0.12.2-preview.4 (build Netlify vérifiée)  
**Cible de travail :** v0.12.3-preview.2  
**Moteur conservé :** React 19 + Three.js + React Three Fiber + Rapier + Vite

## Décision d'architecture

Ne pas remplacer immédiatement le moteur 3D du jeu par Babylon.js, PlayCanvas ou Aholo Viewer. La base existante possède déjà des scènes React Three Fiber, une physique Rapier, un monde économique déterministe, des contrôleurs et un pipeline de sauvegardes. Un remplacement de moteur demanderait de réécrire le rendu, les contrôleurs, la physique et l'intégration métier en même temps, sans preuve qu'il corrigerait les erreurs observées.

Adopter les architectures éprouvées par couche :

1. **Chargement hiérarchisé** : seuls les modules nécessaires à Serre 7, au joueur, aux PNJ initiaux et à la caméra sont prioritaires. Le chunk Basse-Rive est réchauffé après 1,8 s et les 24 textures PBR/route + le GLB cottage après 2,4 s, dans une fenêtre idle avec timeout. Les 24 cartes sont réparties en cinq groupes correspondant exactement aux appels `useTexture([...urls])` des composants ; cela réutilise les clés de cache Drei. Les cartes de route sont en 1024×1024 et les cartes de grange en 256/512×512 ; elles sont chargées en arrière-plan plutôt que de bloquer l’entrée en jeu. Le joueur peut entrer en jeu avant que ces ressources régionales non critiques soient terminées ; les composants ont leurs fallbacks Suspense.
2. **Cache partagé et budget mémoire** : les textures passent par le cache Drei/Three et les matériaux PBR de la grange sont partagés entre instances. Éviter les clones de textures par bâtiment.
3. **Code-splitting** : les grandes zones et composants lourds sont importés avec `React.lazy`. Les modules du départ sont réchauffés avant le premier rendu ; Basse-Rive est préchargé en arrière-plan. Les dépendances du renderer sont séparées dans des chunks vendor, sans neutraliser l’avertissement de taille.
4. **Observabilité locale** : erreurs globales, rejets de promesses, console.warn/error, échecs d'assets, changements WebGL, limites de frame et transitions sont écrits dans un buffer local borné. L'export JSON est déclenché par le joueur avec F8 ; aucune télémétrie n'est envoyée automatiquement.
5. **Profilage reproductible** : F3 garde les captures FPS/frame p50/p95, draw calls, triangles, mémoire GPU exposée par Three, renderer et tier adaptatif. Des captures séparées doivent être réalisées sur Serre 7 et Basse-Rive avec le même parcours.

## Projets et pratiques étudiés

Snapshot de popularité GitHub consulté le 10 décembre 2026 : Three.js autour de 120,7 k étoiles, React Three Fiber autour de 34,1 k, Babylon.js autour de 26,6 k et PlayCanvas Engine autour de 17,3 k. Les étoiles signalent l'adoption et l'activité de la communauté, pas une mesure de performance ni une preuve qu'un moteur conviendrait mieux à ce dépôt. Source de comparaison : <https://github.locker/topics/webgl2> et <https://osscharts.com/topic/threejs/>.

### React Three Fiber — scaling performance

Le guide officiel de `pmndrs/react-three-fiber` présente le rendu à la demande (`frameloop="demand"`) pour les scènes qui peuvent rester immobiles, l'appel à `invalidate()` lorsque des contrôles mutent directement la caméra, et la régression temporaire de qualité pendant les mouvements coûteux. Le jeu contient une simulation vivante, Rapier et plusieurs animations continues ; passer tout le Canvas en `demand` serait donc incorrect aujourd'hui. Nous conservons une boucle continue et utilisons les principes de régression DPR/LOD et de découpage des composants.

Référence : <https://github.com/pmndrs/react-three-fiber/blob/master/docs/advanced/scaling-performance.mdx> · <https://github.com/pmndrs/react-three-fiber>

### PlayCanvas — asset preload, groupes et unload

La documentation PlayCanvas distingue les ressources critiques préchargées avant le démarrage, les assets référencés chargés ensuite et le contenu non critique streamé quand il devient nécessaire. Elle recommande de regrouper les ressources par niveau/zone et de libérer les ressources quand elles ne sont plus utiles. Le manifeste `preloadGameAssets.ts` et le préchargement de modules des zones appliquent cette séparation dans le cache Drei/Three existant.

Références :
- <https://github.com/playcanvas/engine>
- <https://developer.playcanvas.com/user-manual/assets/preloading/>
- <https://developer.playcanvas.com/user-manual/assets/loading-unloading/>

### glTF-Transform et meshoptimizer

`glTF-Transform` fournit une pipeline reproductible pour simplifier/comprimer la géométrie avec Meshopt/Draco et compresser les textures pour le Web. Les formats KTX2/Basis Universal permettent de réduire la mémoire GPU par rapport à des textures PNG/JPEG décodées en RGBA. Cette étape n'est pas appliquée automatiquement à l'archive actuelle : elle nécessite une conversion contrôlée des GLB/textures, une configuration `KTX2Loader` compatible avec les plateformes et des comparaisons visuelles. Le modèle cottage actuel reste l'asset GLB source.

Référence : <https://github.com/donmccurdy/glTF-Transform/tree/main/packages/cli> · <https://github.com/zeux/meshoptimizer>

### Spector.js — inspection WebGL

Spector.js fournit l'inspection/capture des commandes WebGL/WebGL2, des programmes shader, textures et draw calls. Il complète F3 : F3 indique les tendances et métriques agrégées, Spector aide à identifier une passe ou commande GPU anormalement coûteuse. Il est un outil de développement, pas une dépendance à intégrer dans le build joueur.

Référence : <https://github.com/BabylonJS/Spector.js>

### OpenTelemetry Browser SDK

Le SDK navigateur OpenTelemetry offre un modèle d'instrumentation pour erreurs, navigation et ressources, mais sa documentation avertit des différences entre les APIs/versions d'instrumentation. Nous ne l'ajoutons pas comme dépendance pour l'instant : les journaux locaux suffisent à ce diagnostic, restent exportables et n'ajoutent pas de trafic télémétrique ni de consentement réseau implicite.

Référence : <https://github.com/open-telemetry/opentelemetry-js>

## Préchargement actuel — périmètre

**Palier immédiat :** modules Greenhouse, Player, Botanist, Scavenger et FollowCamera.

**Palier arrière-plan :** module GreenDistrict après un délai initial puis, séparément, les 24 textures PBR/route et le GLB cottage. Les fallbacks gardent la scène visible si un asset reste en retard ou échoue.

**Pas chargé en mémoire sans besoin :** contenus de roadmap, futurs bâtiments/assets non référencés dans les scènes jouables, futurs environnements 3DGS, outils de développement optionnels et captures Spector. Cela évite de remplir la RAM/VRAM sur les navigateurs à mémoire limitée.

La progression du chargement ne signifie pas qu'une texture est déjà téléversée en mémoire GPU : les ressources sont d'abord chargées/décodées/cacheées par Three/Drei et peuvent être envoyées au GPU lors du premier rendu qui les utilise. Le benchmark F3 et les mesures réelles restent nécessaires.

## Prochaines étapes techniques

- Relancer `npm run build` sur Netlify avec les chunks vendor et les imports dynamiques, puis enregistrer la taille réelle de chaque chunk.
- Lancer Vitest et un essai navigateur (Chromium/Firefox) pour reproduire la transition Serre 7 → Basse-Rive et retour.
- Demander au joueur un export F8 si le crash persiste ; corréler `transition.requested/started/committed`, erreurs Rapier/console et `context.lost`.
- Mesurer F3 sur les deux scènes et comparer les captures.
- Passer ensuite le GLB et les textures dans glTF-Transform (Meshopt + KTX2) sur une copie, vérifier la qualité et la compatibilité WebGL2 avant de remplacer les sources.
- Étudier instancing et LOD des meshes réellement identifiés par Spector/F3, sans sacrifier collisions ou simulation.
