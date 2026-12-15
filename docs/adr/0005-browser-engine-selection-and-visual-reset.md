# ADR 0005 — Choix du runtime 3D navigateur et remise à niveau visuelle

- Date : 14 décembre 2026
- Statut : complément à ADR 0004 ; PlayCanvas 2.24.4 est le renderer cible accepté, bascule bloquée jusqu'à parité complète
- Complète ADR 0004 ; la migration PlayCanvas est maintenant un portage de production progressif
- Tronc stable : main ; les branches de preview ne sont pas des lignes durables

## Décision

1. PlayCanvas est le moteur cible de production, conformément à ADR 0004. Le portage actuel n'est plus un simple laboratoire: il projette les layouts régionaux, routes, bâtiments, ateliers, cultures, forêt, acteurs, ItemEntity, conteneurs, postes, habitants et transports depuis les snapshots autoritaires. Bud est piloté par Ammo, sa position est persistée, et le ramassage physique est relié à la commande autoritaire idempotente. Il manque encore la parité complète des résidents animés, des tâches, des charrettes/colliders détaillés, des interactions de toutes les machines, de toutes les transitions, du streaming/LOD et du cycle complet sur GPU matériel.
2. Garder Three.js/R3F/Rapier comme runtime par défaut et rollback jusqu'à validation des portes ADR 0004. Le correctif React #185 et la refonte de ciel/terrain/végétation y sont conservés comme voie de continuité; ils ne créent pas un deuxième backend métier.
3. Ne pas entretenir Babylon comme une troisième voie de migration. Le benchmark public de coût CPU/draw call est une référence historique, pas un score Ganja. La prochaine mesure compare d'abord Three et PlayCanvas, scène identique et matériel identique.
4. Une réouverture d'étude Babylon demanderait une ADR séparée et une justification chiffrée; aucune intégration Babylon parallèle n'est autorisée pendant la migration PlayCanvas.
5. Aucun moteur ne devient propriétaire de la simulation économique. Stocks, lots, monnaie, contrats, ordres de production, travailleurs, transports, réservations, besoins et persistance restent dans les modules TypeScript autoritaires. Le renderer et l'adaptateur physique ne font que projeter/exécuter les décisions validées.

Le choix stratégique est PlayCanvas; la décision de bascule opérationnelle reste conditionnée à la parité et au benchmark commun. Si la qualité, la stabilité ou la performance ne satisfont pas les objectifs, Three reste la voie de rollback jusqu'à correction.

## État observé avant benchmark

Le diagnostic navigateur du 14 décembre 2026 indique :
- une première initialisation Three.js qui échoue lorsque Firefox refuse de créer un contexte WebGL (WebGL is currently disabled) ;
- une seconde initialisation qui charge les 42 ressources de contenu demandées sans URL échouée ;
- serre7 à environ **31 FPS**, frame P50 **32 ms**, P95 **62 ms**, 141 draw calls et environ 180 184 triangles ;
- zone_verte à environ **7 FPS**, avec P95 pouvant atteindre **250 ms**, juste avant React minifié #185 ;
- React #185 correspond à « Maximum update depth exceeded ». Il s'agit d'une boucle d'updates React distincte du problème de création de contexte WebGL.

La branche de réparation extrait les cinq sélecteurs dérivés de AnimatedVillager et stabilise leurs snapshots Zustand via useShallow. Les objets physiques et acteurs retournés restent les références métier existantes ; seule la structure d'affichage de l'avatar est reconstruite en bordure UI. Les tests unitaires et le smoke test de transition navigateur doivent réussir avant de déclarer la régression résolue.

## Comparaison des moteurs

| Moteur | Positionnement web | Physique | Navigation / foule | Rendu | Coût spécifique à Ganja |
|---|---|---|---|---|---|
| **Three.js + R3F + Rapier** | Renderer WebGL2 ; WebGPURenderer avec fallback WebGL2, encore indiqué expérimental dans le guide officiel | Rapier déjà intégré via R3F | A* et graphe routier maison ; navmesh/crowd externe à évaluer | Très libre, mais pipeline complet à composer | **Le plus faible à court terme** : vraie scène et gameplay déjà branchés |
| **PlayCanvas 2.24.4** | Moteur web natif, WebGPU et WebGL2 | Ammo.js/Bullet via runtime PlayCanvas pour Bud ; intégration corps/charrettes restante | A* / graphe et navigation piétonne autoritaires projetés; crowd visuel avancé restant | PBR, IBL, éclairage clusterisé, batching/instancing et CameraFrame | Portage en cours; monde régional réel et Bud jouable déjà présents |
| **Babylon.js 9.39** | Étude comparative historique uniquement | Havok | Recast | Pipeline complet | Pas une cible de développement active |
| **Godot 4.x Web** | Moteur généraliste exporté vers le web | Physique intégrée | Navigation intégrée au moteur | Export web actuellement limité à Compatibility/WebGL2 ; Forward+/Mobile et WebGPU non disponibles sur le web selon les docs | Très élevé : réécriture du runtime et du pont web |
| **Unity Web** | Moteur complet avec export Web/WASM/WebGL | Physique intégrée | AI Navigation/NavMesh côté moteur | Pipeline complet, mais contraintes spécifiques à la plateforme Web | Très élevé : réécriture C#, pipeline, données et pont TypeScript |

### Ce que les moteurs apportent réellement

- **Babylon** réduit le plus le travail d'assemblage autour d'un moteur : l'API Recast peut générer/charger un navmesh, créer une crowd et conduire les agents ; le plugin Havok apporte l'intégration physique. Il ne possède toutefois pas l'économie chanvre, les ordres métier ou le bilan matière de Ganja.
- **PlayCanvas** est compétitif pour le rendu web et fournit un moteur complet de scène, animation, physique et GUI. La navigation avancée reste un assemblage avec Recast ou le système maison ; la physique moteur ne remplace pas les invariants de simulation du jeu.
- **Three.js** n'est pas un moteur de simulation complet. Il fournit une couche de rendu flexible ; Rapier et l'IA sont intégrés séparément. Mais le runtime jouable existe déjà.
- **Godot** et **Unity** sont complets, mais la livraison directement dans le navigateur/Netlify est déterminante. Godot Web reste borné à WebGL2 Compatibility. Unity Web a des limites WASM/Web et de threading qui rendent la migration très coûteuse.

## Benchmark public — indice, pas verdict

Le benchmark tiers historique mvaligursky/web-engines-compare a comparé PlayCanvas 2.23.0, Three.js r186 et Babylon.js 9.29.0 sur Chrome 154, dont Windows i7-10700F / RTX 2070. Le test mesure le coût CPU de soumission des appels de rendu sur des cubes PBR et des ombres ; il ne mesure pas le coût GPU complet, la physique, le pathfinding ou l'économie.

| Temps CPU par draw call (µs) | WebGL2 | WebGPU |
|---|---:|---:|
| PlayCanvas 2.23.0 | **1,66** | **1,22** |
| Three.js r186 | 2,10 | 4,68 |
| Babylon.js 9.29.0 | 4,83 | 7,34 |

Ces valeurs suggèrent une meilleure efficacité CPU de soumission pour PlayCanvas dans ce benchmark précis. Elles ne prouvent pas que le jeu sera plus rapide : les assets, shaders, terrain, végétation, foule, ombres, GPU et backend modifient le résultat.

## Scénario comparatif obligatoire

La comparaison Ganja doit exécuter le même snapshot de simulation et le même scénario dans Three et PlayCanvas :

- Zones et vues : entrée/sortie de Serre 7, puis Basse-Rive et zone verte ; mêmes trajectoire caméra et positions du joueur.
- Contenu actif : mêmes bâtiments/GLB, routes, terrain, matériaux, végétation, objets, accès, éclairage et distances de vue.
- Simulation : mêmes habitants/PNJ, animations, deux transports/charrettes, ateliers actifs et réservations. Seed, entrées et état initial figés.
- Affichage : même navigateur, GPU/driver, viewport 1440×900, DPR 1, qualité Balanced, mêmes ombres et anticrénelage.
- Exécution : 10 s de préchauffage, 60 s de scénario, cinq répétitions, navigateur relancé entre moteurs. Séparer mesures à froid et cache chaud. Ne pas lancer deux contextes GPU simultanément.
- Collecter : FPS médian/1% low, frame P50/P95/P99, temps CPU, temps GPU si timer query disponible, draw calls, triangles, géométries, textures/mémoire estimée, JS heap, temps première image, assets, CPU des ticks simulation, pas physique, calculs A*, évitement et foule.
- Livrer : captures identiques, JSON brut, versions moteur, backend GPU réellement créé, navigateur, matériel, configuration et script reproductible.

**Règle de sélection :** le moteur doit réussir build, tests, transitions et perte/restauration de contexte, préserver les résultats métier, atteindre P95 inférieur à 33,3 ms sur le matériel minimum convenu, puis démontrer une qualité d'image supérieure ou égale. Pour le profil haute qualité, viser P95 à 16,7 ms sur un GPU de référence performant. Ce sont des cibles, pas des résultats déjà mesurés.

## Architecture économique et IA : décision indépendante du moteur

Une économie « réelle » pour le jeu signifie des résultats cohérents et auditables, pas une connexion à une bourse réelle :

1. Chaque stock manipulable a un ID, une quantité, une unité, une provenance/lot et un emplacement autoritaire. Le même objet traverse monde, sac, panier, atelier, chariot, dépôt et marché.
2. Les transformations ont un bilan matière fermé : intrants, produits, coproduits, résidus, pertes déclarées et reçus idempotents. Aucune ressource ni monnaie n'est créée par une animation ou un renderer.
3. Les métiers utilisent une chaîne persistée : demande → job → réservation → worker/outil → route → collecte → transport → opération → livraison → événement et audit.
4. Les transactions de marché déplacent les vrais lots, modifient portefeuilles et caisses, enregistrent prix, propriété et historique.
5. Les PNJ choisissent parmi des jobs valides via Utility AI/scoring et hystérésis ; une state machine exécute le travail, HTN décompose les séquences, A* reste l'oracle jusqu'à validation d'un navmesh/crowd. Le LOD adapte la fréquence, jamais les quantités ou résultats.

Le moteur peut changer ; contrats, commandes, transactions, snapshots et événements ne changent pas. La physique moteur ne devient pas le ledger ; la navigation moteur ne décide pas des jobs ou des stocks.

## Direction artistique — reconstruction, pas couche d'effets

Le rendu plat n'est pas une limite de Three.js. Les causes observées sont le ciel uniforme, l'éclairage réduit à une ambiance et un soleil, les textures procédurales basse résolution et les formes primitives utilisées pour beaucoup de bâtiments.

1. **Identité régionale :** vallée rurale humide et tempérée, architecture chanvre/chaux/bois/pierre, routes de terre et gravier, eau, haies et parcelles. Éviter le style plastique vert.
2. **Terrain et matériaux :** couches macro/micro, variation de roughness, normal maps, transitions chemin/sol, bordures, boue, pierres, mousses et végétation adaptée.
3. **Architecture réelle :** cottage, grange, atelier, séchoir, teillage, presse, marché, stockage et serre en modules GLB ; fondations, charpente, toits, ouvertures, intérieurs partiels, LOD et colliders séparés. Les boîtes ne servent que de blockout.
4. **Végétation :** arbres à silhouettes crédibles, buissons, herbes et cultures par stade, variations par seed, instancing/LOD et vent seulement à proximité.
5. **Lumière :** ciel atmosphérique en gradient ou HDRI licencié, soleil directionnel, fill, IBL, fog de distance et météo synchronisée au snapshot de simulation.
6. **Habitants :** rig partagé, animations de marche/travail, portage et outils liés aux jobs réels, variations textiles, animation distante agrégée.
7. **Post-processing :** tone mapping cohérent, anti-aliasing et occlusion légère selon profil ; pas de DoF permanent, bloom excessif ou SSAO coûteux avant le budget de base.
8. **Pipeline :** sources éditables, GLB versionnés, manifests, source/licence, UV, matériaux, pivots en mètres, KTX2/Meshopt seulement après captures et mesures.

La première cible est un quartier cohérent de qualité jeu de gestion/RPG riche, pas une promesse « AAA » fondée sur un screenshot. Chaque tranche doit livrer une capture runtime avant/après sur la vraie scène et les profils Low/Balanced/High.

## Plan de remise à plat

### A — Stabiliser les deux builds
- Corriger et certifier React #185 et les transitions de zone.
- Vérifier Three.js sur création WebGL, échec de device et contexte perdu/restauré.
- Vérifier PlayCanvas AppBase/BatchManager, 31 assets, warm-up complet 45/45, destruction/restauration GPU.
- Build Netlify, tests, types simulation stricts et contrats.

### B — Établir la base comparative
- Extraire une définition de scène et transforms communs aux adaptateurs.
- Brancher PlayCanvas à des snapshots identiques, pas sa scène d'exemple.
- Construire un adapter Babylon de test pour Havok/Recast, sans changer le jeu principal.
- Mesurer les trois moteurs selon le protocole ; conserver les données brutes.

### C — Reconstruire l'expérience graphique
- Stabiliser le profil bas et la caméra avant les effets lourds.
- Remplacer le ciel plat et l'éclairage minimal par une atmosphère cohérente et mesurable.
- Produire quatre assets de référence : cottage, grange, atelier de transformation et serre.
- Remplacer terrain/routes/végétation et établir une bibliothèque PBR.
- Lier les assets aux bâtiments/items réels ; ajouter LOD, instancing, HLOD et QA des collisions.

### D — Choisir et nettoyer
- Retenir un seul moteur après parité, tests et benchmark.
- Archiver ou supprimer les adaptateurs non retenus après décision.
- Garder skills, ADR, tests et données benchmark comme trace ; ne pas entretenir deux jeux partiellement fonctionnels.

## Références techniques
- [Three.js WebGPURenderer](https://threejs.org/manual/en/webgpurenderer).
- [Babylon Havok](https://doc.babylonjs.com/features/featuresDeepDive/physics/), [Recast Navigation](https://doc.babylonjs.com/features/featuresDeepDive/crowdNavigation/).
- [PlayCanvas Engine](https://developer.playcanvas.com/user-manual/), [Physics](https://developer.playcanvas.com/user-manual/physics/).
- [Godot Web export](https://docs.godotengine.org/en/latest/tutorials/export/exporting_for_web.html).
- [Unity Web limitations](https://docs.unity3d.com/Manual/webgl-technical-overview.html).
- [Benchmark public du 1 octobre 2026](https://github.com/mvaligursky/web-engines-compare/tree/main/results/2026-10-01).
- Contrats internes : [backend gameplay autoritaire](../architecture/authoritative-gameplay-backend.md), [objets physiques](../architecture/physical-items-and-interactions.md), [automation jobs](../architecture/world-automation-and-job-runtime.md), [pipeline visuel](../architecture/visual-world-and-assets.md), [skill rendering](../../skills/world-rendering-and-performance/SKILL.md).


## État d'intégration preview48 — 15 décembre 2026

- PlayCanvas production: monde régional et snapshots métier, Ammo Bud, movement/sprint/jump avec jump buffer, save position, picking et commande idempotente sont déjà intégrés; la preuve exacte du commit PlayCanvas est dans `GIT_HISTORY.md`.
- Correction GPU: le nom SwiftShader/llvmpipe/softpipe/WARP déclenche le profil Low et DPR <=0.60; si le nom GPU est masqué, deux fenêtres terminées FPS<=10 et P95>=80ms forcent Low. Cela réduit ombres/TAA/IBL/bloom, jamais la simulation. Les GPU physiques conservent les ombres.
- CI historique preview48: 355 tests / 55 fichiers, 4 ignorés; build Netlify, pathfinding, workforce, audit économique 120 jours et smoke navigateur PASS. PlayCanvas headless tournait sous SwiftShader; ses FPS ne sont pas un résultat hardware.
- L'arbre commun intégrant trois historiques doit encore repasser sa CI; aucun statut passé n'est reporté automatiquement.
