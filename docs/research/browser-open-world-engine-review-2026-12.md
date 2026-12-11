# Revue des moteurs et projets 3D open-world dans le navigateur

**Date de vérification :** 11 décembre 2026  
**Contexte matériel :** Windows, Firefox 162 dans les diagnostics précédents, GTX 980 via ANGLE, viewport de référence 1356×727.  
**Décision :** garder Three.js/R3F en production et poursuivre l'évaluation PlayCanvas sur une scène de jeu complète; garder Babylon.js comme troisième candidat de comparaison ciblée. Aucune bascule de renderer n'est autorisée par cette revue seule.

## 1. Résumé exécutif

Il n'existe pas de moteur qui transforme automatiquement un monde ouvert dense, 40 PNJ, une simulation économique, des routes, une physique de chariots et des bâtiments en jeu fluide. Le moteur de rendu ne remplace ni la simulation, ni l'IA des agents, ni le streaming, ni le design des boucles.

**PlayCanvas est aujourd'hui le candidat de migration le plus naturel du dépôt** : la preview.14 l'intègre déjà en laboratoire isolé; son moteur fournit WebGPU/WebGL2, ECS, gestion des assets, animation, PBR, lumières, ombres, batching, post-processing et outils de performance. Sa version `2.24.4` était la dernière release publiée le 9 décembre 2026 lors de cette vérification.

**Babylon.js est l'alternative la plus complète à évaluer** si le gain recherché est une intégration de plusieurs systèmes natifs : les spécifications listent WebGPU/WebGL2, moteur de physique Havok, contrôleur de personnage, navigation mesh et crowd. Il mérite un micro-benchmark ciblé, mais ajouter une deuxième migration maintenant serait prématuré.

**Three.js/R3F demeure le meilleur choix de continuité à court terme** : le jeu existant est déjà construit dessus, l'écosystème est vaste et Rapier est présent via R3F. `WebGPURenderer` apporte WebGPU avec repli WebGL2, mais son manuel officiel le qualifie encore d'expérimental et impose une migration des matériaux/shaders personnalisés vers TSL/Node Materials. Il ne faut donc pas remplacer l'actuel renderer par cette API en une seule opération.

**WebGL2 reste le plancher produit.** Les données de compatibilité disponibles le 11 décembre 2026 indiquent que WebGPU est disponible sur Chrome/Edge récents, partiel sur Safari 26 et non activé/supporté par défaut dans Firefox. Le joueur qui reste sur Firefox doit donc disposer d'un vrai profil WebGL2, pas d'un chemin dégradé inutilisable.

## 2. Comparaison des moteurs

| Candidat | Forces documentées | Limites / coût pour Ganja Dynasty | Rôle recommandé |
|---|---|---|---|
| **PlayCanvas Engine 2.24.4** | WebGPU + WebGL2; ECS; assets et streaming; PBR, IBL, clustered lighting, ombres, TAA/SSAO/bloom, batching/instancing, physique Ammo.js, animation/audio/UI | Lab actuel incomplet; physique Rapier à adapter si on conserve le comportement; portage R3F, shaders, colliders, caméra, UI et cycle de vie GPU | Candidat principal de benchmark et migration progressive |
| **Babylon.js 9.39.0** | WebGPU + WebGL2; pipeline de rendu et PBR; Havok web physics, character controller/ragdoll; navigation mesh/crowd; large-world rendering; optimisation/LOD | Nouveau portage complet; API et conventions différentes; vérifier le coût des plugins et le budget sur la GTX 980; pas de scène Ganja dédiée | Challenger technique si navmesh/crowd intégrés deviennent un avantage décisif |
| **Three.js 0.186 + R3F 9.4** | Base déjà active; contrôle fin; écosystème énorme; glTF; React UI et scènes déjà écrites; Rapier déjà branché | Ce n'est pas un moteur de jeu intégré; il faut maintenir soi-même beaucoup de systèmes; `WebGPURenderer` encore expérimental et migration des shaders vers TSL | Runtime de production à préserver jusqu'à parité d'un candidat |
| **Three.js WebGPURenderer** | WebGPU et repli WebGL2 dans un renderer universel; TSL/Node Materials; pipeline moderne | Le manuel indique état expérimental; `ShaderMaterial`, `RawShaderMaterial`, `onBeforeCompile` et `EffectComposer` historiques ne se migrent pas automatiquement | Essai futur séparé, jamais supposé être un remplacement direct |

### PlayCanvas — vérification spécifique

La documentation officielle présente l'Engine comme open source et multi-backend WebGPU/WebGL2. Les documents listent ECS, chargement/gestion d'assets, caméra, lumière, mesh, animation, physics, UI et optimisation. Le pipeline Graphics annonce PBR, clustered lighting, HDR/IBL, TAA, post-processing, batching et instancing. La release 2.24.4 corrige notamment un problème de rétention mémoire quadratique pendant le chargement de bundles, ce qui rappelle qu'il faut mesurer le cycle de vie et le déchargement, pas seulement le rendu.

- [PlayCanvas Engine manual](https://developer.playcanvas.com/user-manual/engine/)
- [Graphics](https://developer.playcanvas.com/user-manual/graphics/)
- [GitHub Engine](https://github.com/playcanvas/engine)
- [Releases — v2.24.4](https://github.com/playcanvas/engine/releases/tag/v2.24.4)

### Babylon.js — pourquoi le challenger mérite un test

La fiche de spécifications officielle annonce notamment WebGPU/WebGL2, Havok pour la physique web, contrôleur de personnage, ragdoll, large-world rendering, LOD/instances et une navigation mesh avec crowd d'agents. C'est particulièrement intéressant pour évaluer la partie PNJ/crowd. Il faut cependant distinguer la présence d'une API dans le moteur d'une intégration prête pour notre gameplay et nos données persistées.

La release GitHub visible au moment de la vérification était `9.39.0` (8 décembre 2026).

- [Babylon.js Engine Specifications](https://www.babylonjs.com/specifications/)
- [Babylon.js releases](https://github.com/BabylonJS/Babylon.js/releases)

### Three.js — continuité et limites de migration

Le manuel officiel indique que `WebGPURenderer` tente WebGPU et peut se replier sur WebGL2. Il avertit cependant que le renderer reste expérimental et que les matériaux custom historiques, les modifications via `onBeforeCompile` et l'ancien `EffectComposer` doivent être migrés vers la nouvelle architecture TSL/Node Materials. Le renderer WebGL reste maintenu et le manuel le recommande encore pour des applications purement WebGL2.

- [Three.js WebGPURenderer](https://threejs.org/manual/#en/webgpurenderer)
- [Three.js WebGLRenderer](https://threejs.org/docs/#api/en/renderers/WebGLRenderer)

## 3. WebGPU, WebGL2 et matériel cible

Les données de compatibilité consultées pour cette revue montrent :
- Chrome/Edge récents : WebGPU disponible selon version, OS, pilote et GPU;
- Safari 26 : support partiel;
- Firefox : WebGPU non activé/supporté par défaut dans l'état de compatibilité consulté.

La version du navigateur ne suffit pas : la création effective du device, les extensions, la mémoire et le pilote comptent. Le runtime doit afficher l'API réellement créée et son motif de repli.

Pour le profil de référence précédent — Firefox 162 et GTX 980 — **planifier d'abord un parcours WebGL2**. Tester WebGPU avec Chrome/Edge sur une machine compatible en parallèle, sans le rendre obligatoire pour accéder au jeu.

Sources : [WebGPU compatibility explorer](https://web-platform-dx.github.io/web-features-explorer/features/webgpu/) · [Can I Use — WebGPU](https://caniuse.com/webgpu).

## 4. Projets web open-source à étudier

| Projet | Stack / ce qui est décrit | Ce qu'on peut apprendre | Ce qu'il ne prouve pas |
|---|---|---|---|
| [Claudeage](https://github.com/elberacasa/claudeage) | Three.js + WebGL2; monde procédural 2048 m; terrain PBR; 110 mobs animés GPU; navigation A*; vertical slice | terrain, chunks, shaders, animation GPU, audio, séparation des modules et mouvement | production AAA, économie, village persistant ou simulation multi-système |
| [Aetheria](https://github.com/mositron/Aetheria) | TypeScript + Three.js + Colyseus; monde par chunks, biomes, survie, farming, craft, housing, jobs, serveur multijoueur | registres de données, streaming de monde, client/serveur et systèmes de jeu dans un navigateur | profondeur de simulation de colonie/industrie comparable à notre cible |
| [WebCraft](https://github.com/simon-borjeson/WebCraft) | Three.js + Node.js + Socket.IO; monde voxel partagé et états serveur autoritaires | séparation client/serveur, réplication et autorité des entités | monde ouvert réaliste, pipeline PBR avancé ou IA de village autonome |

Ces dépôts sont des bases d'étude, pas des dépendances à importer aveuglément. Vérifier la licence de chaque composant, l'activité, la qualité du code, les tests, les assets et les besoins réels avant toute réutilisation.

## 5. Navigation, foule et physique

### Navigation

Le projet a déjà un graphe routier, un A* piéton local et des destinations d'emploi testées. Conserver ces autorités métier tant qu'une alternative ne les dépasse pas sur le vrai quartier.

Recast Navigation est une option crédible pour une navmesh tuilée : Recast génère la navmesh; Detour fait les requêtes de chemin; TileCache prend en charge les tuiles/streaming; DetourCrowd apporte le mouvement et l'évitement local. Une version WASM demanderait une étape d'intégration, des fixtures de zones et un adaptateur de données; ce n'est pas un import qui remplace automatiquement l'A* métier.

- [Recast Navigation — GitHub](https://github.com/recastnavigation/recastnavigation)

### Physique

Rapier fournit contrôleur de personnage, véhicule à roues raycastées et simulation WASM/JS. Sa documentation de déterminisme rappelle que la reproductibilité dépend aussi de l'ordre de création/destruction, des paramètres et d'un pas de temps identique; des fonctions mathématiques comme `Math.sin`/`Math.cos` peuvent introduire une différence inter-plateformes. Pour les charrettes, privilégier un contrôleur véhicule stable avec chassis, roues raycastées, suspension et friction contrôlées plutôt que plusieurs rigid bodies de roues mal contraints.

- [Rapier JavaScript Controllers](https://rapier.rs/docs/user_guides/javascript/character_controller/)
- [Rapier Determinism](https://rapier.rs/docs/user_guides/javascript/determinism/)

La migration moteur doit préserver les résultats métier des transports. Le visuel des roues, la suspension et l'animation suivent l'état simulé; ils ne décident pas de la livraison d'un cargo.

## 6. Benchmarks publics — usage correct

Le benchmark public `webgpu-webgl-benchmarks` compare Three.js, PlayCanvas et Babylon.js avec des scènes identiques, WebGPU/WebGL2, plusieurs navigateurs, des temps CPU par image, appels GPU, mémoire, taille de bundle et time-to-first-frame. C'est utile pour sélectionner les cas de test. Ses résultats ne représentent pas directement le monde Ganja Dynasty : processeur/GPU, versions, contenu, scripts, ombres, animation et architecture diffèrent.

Un résultat sur Apple M1 Pro ou une scène synthétique à milliers de meshes ne permet pas de prédire le FPS d'une GTX 980 avec 40 PNJ, terrain, routes, chariots et matériaux.

- [WebGPU Engine Bench — méthodologie et tableaux](https://endel.github.io/webgpu-webgl-benchmarks/)

## 7. Matrice de benchmark Ganja Dynasty à exécuter

Comparer trois candidats, si le prototype Babylon est justifié, dans des versions verrouillées et sur la même branche/contenu :

| Scène | Charge à conserver identique | Ce qu'on mesure |
|---|---|---|
| Hameau au repos | terrain, bâtiments, végétation, ciel, soleil, ombres, caméra | FPS, p50/p95/p99 frame, draw calls, triangles, mémoire, temps de démarrage |
| 40 habitants | mêmes rigs, animations, destinations, visibilité et routines | coût CPU animation/IA, draw calls, allocations, frame spikes |
| Atelier et marché | PNJ actifs, 2–5 chariots, props dynamiques, effets et ombres | CPU/GPU, collisions, stabilité, temps de frame |
| Déplacement | même parcours caméra, streaming de deux cellules, chargements/déchargements | hitch, mémoire, temps de reprise, assets visibles manquants |
| Stress | population et végétation progressive, caméra et durée identiques | plafond stable, dégradation adaptative, absence de fuite |

Pour chaque test : machine, navigateur exact, version du moteur, backend créé, pilote, viewport, DPR, tier, population visible, durée, chauffe, runs répétés et logs sont enregistrés. Exécuter au minimum un profil GTX 980 WebGL2/Firefox et un profil GPU récent Chrome WebGPU + WebGL2.

## 8. Critères avant toute bascule principale

Un candidat ne passe pas en production uniquement parce que la scène de démonstration est plus belle.

1. Même zone jouable issue des données de jeu, pas une scène décorative parallèle.
2. Parité du joueur BUD, caméra, UI React, input, interactions, sauvegardes et récupération runtime.
3. Parité des collisions terrain/bâtiments, charrettes, portes et points de travail.
4. Parité des 40 habitants, destinations, animation, évitement local, trajets, livraison et états bloqués.
5. Même simulation et mêmes événements économiques : le moteur ne devient jamais l'autorité du stock, de l'emploi ou de la quête.
6. Profils Low/Balanced/High visuellement validés et stables sur WebGL2; WebGPU traité comme une amélioration facultative.
7. Mesures répétées montrant un avantage démontré sur au moins un goulot critique sans régression de stabilité, de mémoire, de démarrage ou de qualité.
8. Tests de sauvegarde, perte/restauration de contexte, assets manquants, déchargement et rollback.
9. Coût réel de portage, maintenance et licences documentés.

## 9. Décision finale de cette revue

- **Ne pas remplacer Three.js en production immédiatement.** Le runtime actif, les 40 PNJ, la physique Rapier et les systèmes de jeu y sont déjà intégrés.
- **Continuer PlayCanvas comme candidat prioritaire** et porter une vraie verticale complète, pas seulement un village de démonstration graphique.
- **Garder Babylon comme challenger ciblé** si ses fonctionnalités navmesh/crowd réduisent réellement le code d'intégration sans dépasser le budget GPU/CPU.
- **Conserver A*/graphe routier comme oracle/fallback**; faire un test Recast/Detour tuilé avant de choisir une nouvelle navigation.
- **Conserver Rapier tant que ses contrôleurs et tests sont stables**; isoler son accès du renderer et utiliser un timestep fixe.
- **Exiger WebGL2 comme chemin de référence**, avec WebGPU opportuniste et détecté au runtime.

La décision ne promet pas le niveau graphique d'un jeu PC/console AAA dans un onglet. Elle vise une expérience de navigateur dense, belle, cohérente, chargeable, mesurable et évolutive.
