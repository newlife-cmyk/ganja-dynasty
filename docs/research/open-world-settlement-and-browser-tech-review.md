# Recherche de conception — monde ouvert, colonie, agriculture et runtime navigateur

**Date de veille :** 11 décembre 2026  
**Projet audité :** Ganja Dynasty `0.12.3-preview.11` (candidat source, build complet non encore validé)  
**Décision générale :** conserver React 19 + TypeScript + Three.js + React Three Fiber + Rapier + Zustand + Vite. Ajouter des systèmes et des optimisations ciblés, pas un nouveau moteur.

## 1. Ce que les jeux de référence font bien

Cette analyse relève des boucles de conception à adapter, pas des éléments à copier. Les jeux comparés ont des échelles, des budgets et des plateformes différents.

| Référence | Systèmes remarquables | Leçon à appliquer à Ganja Dynasty |
|---|---|---|
| **ASKA** | Village vivant, horaires quotidiens, besoins, compétences/perks, postes de travail, affectation des rôles et travail en équipe. Ses mises à jour ajoutent des règles de priorité, des tâches, des plages d'activité et des corrections de colliders/nav. | Le PNJ doit être un travailleur autonome avec un métier, un lieu, un horaire, un état et une file de tâches. Les postes doivent exposer capacité, priorité, filtres de travailleurs et restrictions d'intrants. |
| **Bellwright** | Champs et vergers dessinés librement, labour, alimentation spécifique des animaux, fumier, chariots, limites de production au niveau du camp, optimisation des expéditions. | Faire de l'agriculture un vrai système spatial et logistique. La production doit être bornée par les besoins, les réserves, la capacité des entrepôts et les transports disponibles. |
| **Ostriv** | Implantation organique non strictement quadrillée, nombreuses familles de bâtiments, rotation des cultures, labour, routes en terre qui évoluent, saisons et commerce. | La planification du village doit respecter le terrain, les voies et les accès. Les champs et routes ne sont pas de simples décorations : ils modifient rendement, coûts, déplacement et maintenance. |
| **Farmer's Dynasty** | Simulation agricole mêlée à un RPG/life sim, rénovation, outils/machines, relations, quêtes, exploration de l'environnement et progression personnelle. | Ganja Dynasty doit garder le joueur au centre de son domaine : construire, réparer, travailler, rencontrer, explorer et progresser en parallèle de la simulation des habitants. |

Sources officielles : [ASKA — page Steam et actualités](https://store.steampowered.com/app/1898300/news/) ; [ASKA — description](https://store.steampowered.com/app/1898300/ASKA/) ; [Bellwright — The Noble Steeds / mise à jour agricole](https://store.steampowered.com/news/app/1812450/view/694279538276829397) ; [Ostriv — site officiel et feuille de route](https://ostrivgame.com/home/) ; [Farmer's Dynasty — page Steam](https://store.steampowered.com/app/678900/Farmers_Dynasty/).

### Boucle de jeu à construire

1. **Explorer et établir :** découvrir un territoire, choisir les zones d'habitat, d'agriculture et d'industrie, construire les bâtiments et assurer leurs accès.
2. **Produire la matière première :** semer, entretenir, récolter, trier et stocker les cultures, avec météo, saison, sol, rotation et qualité.
3. **Transformer :** acheminer les matières vers les ateliers, réserver les intrants, exécuter des recettes, stocker les produits et évacuer les déchets ou coproduits.
4. **Contrôler la qualité :** mesurer la qualité des lots, simuler les analyses et les certifications, documenter la conformité des produits et des bâtiments.
5. **Vendre et distribuer :** satisfaire la demande locale, honorer les contrats, organiser des caravanes et réguler les niveaux de stock.
6. **Faire grandir la communauté :** recruter, loger, former et fidéliser les habitants ; débloquer de nouveaux métiers, ateliers et services.
7. **Jouer le personnage :** accomplir des quêtes, réparer, commercer, explorer, participer aux tâches et tisser des relations.

## 2. Identité propre : culture du chanvre et filières CBD

Le chanvre ne doit pas être une simple ressource « plante verte » qui alimente un atelier unique. Il doit être la matière structurante du monde et relier agriculture, artisanat, construction, commerce et science.

### Filière à représenter

- **Agriculture :** semences/cultivars fictifs, parcelles, qualité du sol, météo, rotation, calendrier, irrigation, entretien, récolte et tri.
- **Tige et fibres :** séparation des fractions, fibres longues/courtes, fil, corde, toile, vêtements, sacs, papier et matériaux composites.
- **Chènevotte et biomasse :** matériaux de construction à base de chanvre, isolation, litières, amendements, compost et énergie de biomasse.
- **Graines :** tri, alimentation, huiles et produits artisanaux fictifs.
- **Filière cannabinoïdes/CBD :** cultivars à profils de qualité distincts, contrôle agronomique abstrait, lots tracés, analyses de laboratoire, étiquetage, autorisations, stockage sécurisé et conformité par territoire.
- **Recherche et biotechnologie :** laboratoires, équipement, recherche, compétences, amélioration de procédés, certification et réputation.

Les recettes de laboratoire et les cannabinoïdes doivent rester des mécaniques fictives, économiques et de conformité. Les paramètres réglementaires varient selon les territoires et évoluent dans le temps : les règles légales ne doivent pas être codées en constantes globales présentées comme un conseil juridique réel.

### Principe d'autorité matière

Chaque production physique future doit suivre le même contrat : `lot source → réservation → déplacement → transformation → lot résultat → stockage → vente/usage`. Un lot doit conserver au minimum identifiant, matière, quantité, qualité, origine, date de production, propriétaire et statut. Les transactions sont idempotentes et traçables. Un affichage économique agrégé ne doit jamais être confondu avec un stock physique réel.

**État actuel :** cette architecture est seulement partielle. Le ledger atelier a des sorties physiques autoritaires pour `fibre`, `fil` et `toile` dans les recettes correspondantes. `materialLots.ts` est un prototype distinct ; les autres matières et filières ne constituent pas encore une chaîne complète et physiquement traçable.

## 3. Projets open source à étudier

Ces dépôts servent de références d'architecture et d'expérimentation. Aucun ne doit être copié directement dans le runtime sans revue de licence, de qualité, de sécurité, de compatibilité et de maintenance.

| Projet | Ce qu'il illustre | Utilisation possible |
|---|---|---|
| [Crittermoor](https://github.com/cskwork/crittermoor) | Colony sim jouable dans le navigateur, A* exécuté dans un worker, carte en chunks, tick fixe et interpolation d'affichage, RNG déterministe, tests et sauvegarde versionnée. | Référence forte pour séparer simulation, pathfinding et rendu ; étudier l'architecture worker/cache/tick, pas ses sprites ou son moteur 2D. |
| [Cimulity](https://github.com/zeikar/cimulity) | Simulation urbaine navigateur où main-d'œuvre et postes sont appariés par réseau routier ; les trajets deviennent congestion. | Référence pour la relation emploi ↔ réseau routier ↔ trafic et les simulations agrégées. |
| [Autonomous World](https://github.com/gddickinson/autonomous_world) | Grand monde simulé par horaires, métiers et besoins ; une version web simplifie et vérifie certaines routines sans reproduire tout le moteur principal. | Inspiration pour séparer l'existence logique des habitants de leur représentation détaillée à l'écran. Ne pas adopter son stack Python/Pygame. |

Le principe commun à retenir : simuler le monde à une cadence maîtrisée, ne rendre que ce qui est visible, effectuer le pathfinding hors du render tick, utiliser des seeds déterministes et couvrir les systèmes par tests reproductibles.

## 4. Bibliothèques techniques — décisions

| Bibliothèque / API | Apport | Décision pour le projet |
|---|---|---|
| **Three.js `InstancedMesh` / `BatchedMesh`** | Réduire les draw calls pour les objets répétés et mutualiser la géométrie/matériaux. | **Priorité d'implémentation.** Appliquer aux herbes, fleurs, pierres, clôtures, accessoires, outils, palettes et props répétées après un benchmark visuel. Garder les objets interactifs importants séparés si nécessaire. |
| **Recast Navigation JS / Detour** | Navmesh, requêtes de chemin, tiles, obstacles et simulation de foule en WebAssembly ; support Three.js dans son écosystème. La release amont vérifiée la plus récente pendant cette veille est 0.43.0 (24 septembre 2026), avec paquets core/wasm/three/generators synchronisés. | **Candidat long terme.** Prototyper un adaptateur et comparer à l'A* local actuel. Garder le système actuel comme fallback tant que le navmesh n'est pas validé avec portes, escaliers, bâtiments dynamiques et foules. |
| **Navcat** | Navmesh 3D en JavaScript pur, multi-tuiles, structures sérialisables en JSON, intégration indépendante du moteur. | **Candidat comparatif.** Benchmarker génération, requêtes, taille mémoire, temps de démarrage, streaming et évitement d'agents face à Recast. Ne pas maintenir deux systèmes en parallèle en production. |
| **`three-mesh-bvh`** | Accélérer raycasts et requêtes spatiales sur géométries denses. | **Conditionnel.** Ajouter uniquement si les mesures montrent que les raycasts ou tests d'intersection dominent. Ce n'est pas un substitut à un navmesh pour les PNJ. |
| **glTF Transform CLI** | Pipeline offline pour joindre des meshes, réduire la géométrie, quantifier, Meshopt/Draco et convertir les textures en WebP/KTX2/Basis. | **Priorité pipeline d'assets.** Tester sur copie, comparer qualité et poids, garder une source non destructrice. KTX2 est important pour la consommation VRAM ; WebP/AVIF servent surtout le transfert. |
| **`vite-plugin-pwa` + Workbox** | Service worker, précache versionné, CacheStorage, mode hors-ligne et stratégie d'update. | **Évolution ultérieure.** Précharger maintenant le cache mémoire de session ; ajouter la persistance offline dans une tranche distincte. Préférer une mise à jour proposée à l'utilisateur pour ne pas recharger en pleine partie. |
| **Rapier** | Moteur physique déjà intégré avec pas fixe. | **Conserver.** Le pas physique reste indépendant des routines, du commerce et de l'économie. Ne pas lancer le pathfinding dans le callback physique. |
| **React Three Fiber / Drei** | Intégration React/Three, `useLoader` avec cache automatique, `preload`, `Suspense` et helpers. | **Conserver.** Les préchargements doivent utiliser exactement les mêmes URL et clés de loader que les composants consommateurs. |

Documentation de référence : [R3F — performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance) ; [Three.js — InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) ; [Three.js — WebGLRenderer / `info` / `compileAsync`](https://threejs.org/docs/pages/WebGLRenderer.html) ; [Three.js — GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) ; [Recast Navigation JS](https://github.com/isaac-mason/recast-navigation-js) ; [Navcat](https://navcat.dev/docs/) ; [glTF Transform CLI](https://github.com/donmccurdy/glTF-Transform/tree/main/packages/cli) ; [vite-plugin-pwa — injectManifest](https://vite-pwa-org.netlify.app/guide/inject-manifest).

### Pourquoi ne pas changer de moteur ?

Le stack actuel sait déjà porter le monde 3D, la physique, l'économie, les PNJ, les ateliers, le système d'emploi, le diagnostic et les transitions de zone. Une migration vers Babylon.js, PlayCanvas ou PixiJS ferait réécrire les systèmes et les outils qui fonctionnent déjà. La priorité n'est pas un autre renderer, mais la réduction des draw calls, une meilleure organisation des actifs, la simulation indépendante du rendu et la fiabilité des données.

## 5. Architecture cible à privilégier

1. **Simulation déterministe :** horloge et tick fixes, besoins, horaires, tâches, économie et commandes ; aucune dépendance au nombre de FPS.
2. **Planification du travail :** chaque bâtiment déclare les métiers, postes, compétences, outils, recettes, intrants, capacité et points d'entrée ; le gestionnaire assigne les travailleurs disponibles.
3. **Logistique réelle :** réservation d'intrants, transport, dépôt, transformation, sortie, stock et expédition ; les travailleurs et véhicules utilisent les mêmes contrats de capacité et de route.
4. **Navigation :** graphe routier régional + navmesh local par zone + liens d'entrées ; cache de chemins versionné ; recalcul sur changement d'obstacle, pas à chaque frame ; séparation et évitement local pour les foules.
5. **Fidélité par distance :** PNJ proches animés et interactifs ; PNJ moyens en animation réduite ; PNJ éloignés simulés par états/horaires sans meshes actifs ; économie des villages hors écran maintenue à faible fréquence.
6. **Rendu :** instances et batches pour les objets répétitifs, LODs, occlusion raisonnée, ombres adaptatives, texture streaming et instrumentation.
7. **Assets :** manifeste central, compression offline, préchargement avant entrée, cache mémoire de session, précompilation shaders et cycle de libération des ressources lors des transitions.
8. **Persistance :** sauvegarde versionnée, migrations testées, transactions idempotentes, aucun update automatique du service worker en pleine session sans sauvegarde/consentement.

## 6. Pipeline de préchargement du jeu

La preview.11 introduit une barrière stricte avant de monter le Canvas :

- **Code :** modules des deux zones jouables, joueur, PNJ initiaux et caméra.
- **Three/Drei :** 24 textures extérieures en groupes identiques à ceux des composants, plus le GLB de cottage et ses 24 images incorporées.
- **Interface HTML :** logo SVG décodé en mémoire et attente bornée des polices déclarées dans CSS.
- **GPU :** après le cache mémoire, le Canvas est créé, les shaders sont compilés par `compileAsync`, puis quatre images réelles sont rendues sous le cache-écran avant d'activer les commandes.
- **Échec :** si un asset manque ou dépasse le délai, le joueur reste sur l'écran de démarrage ; il peut recharger ou choisir explicitement de continuer avec les solutions de secours.

Cette mémoire de session n'est pas un cache hors-ligne permanent. CacheStorage/Workbox pourra conserver les ressources entre deux visites, mais c'est une couche différente. Le refus intermittent de création WebGL observé au premier montage est aussi distinct : le préchargement ne peut pas forcer Firefox ou un pilote à créer un contexte WebGL valide.

## 7. Références et limites

La veille est datée et doit être rafraîchie avant toute décision de dépendance. Les dépôts communautaires changent vite et leur README ne garantit ni qualité de production ni compatibilité avec notre code. Vérifier toujours licence, date de publication, maintenance, taille du bundle, conditions Vite/Netlify et comportement navigateur.

Aucune dépendance Recast, Navcat, BVH ou PWA n'est ajoutée dans cette tranche. Les choix sont des pistes à mesurer dans un bac à sable isolé avant toute intégration.

## Mise à jour de veille — décembre 2026

La mise à jour Bellwright « The Noble Steeds » publiée le 7 décembre 2026 décrit un vrai remodelage agricole : parcelles libres en rangées/splines, rotations de cultures, labour par charrue, alimentation spécialisée, fumier réutilisé comme fertilisant, chariots tirés et limites d'articles à l'échelle du camp. Le changelog corrige aussi des placements bâtiments/voies incohérents, des bâtiments accessibles au joueur mais inatteignables aux PNJ, et la lecture des routes de caravanes (prévisualisation du trajet et signalement de rupture). Ces éléments sont particulièrement pertinents pour notre problème de bâtiments qui empiètent sur les routes : validation réciproque de l'emprise, accessibilité des points de travail et diagnostic de la route doivent faire partie du même contrat de placement. C'est un repère concret pour concevoir chez nous une boucle champ → animal/outil → matière → fertilisation → transport → stockage ; il faut adapter le concept au chanvre et à notre économie, sans recopier l'implémentation. Voir [annonce Steam Bellwright](https://store.steampowered.com/news/app/1812450/view/694279538276829397).

La documentation R3F rappelle que `useLoader` met les ressources en cache automatiquement et que les meshes correspondent à des draw calls ; les instances sont essentielles quand de nombreux objets répétitifs sont présents. Elle indique que l'objectif pratique est quelques centaines de draw calls ou moins, sans faire d'un seuil arbitraire une règle universelle : [R3F scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance).

Pour le préchauffage GPU, Three fournit `WebGLRenderer.compileAsync(scene, camera)` qui utilise l'extension parallèle de compilation des shaders quand disponible : [Three.js WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html). Cette étape ne garantit pas un contexte WebGL si le navigateur le refuse.

La comparaison des navmeshes reste ouverte. Navcat documente la possibilité d'utiliser un format de navigation externe, des structures JS inspectables et l'absence de gestion manuelle de mémoire WASM pour ses propres structures ; Recast Navigation JS suit l'écosystème Recast/Detour mais demande une gestion explicite de certains objets. Ce sont les affirmations de la documentation du projet Navcat, à confronter à un benchmark et à la maintenance réelle des dépôts : [Navcat docs](https://navcat.dev/docs/) ; [Recast Navigation JS](https://github.com/isaac-mason/recast-navigation-js).

Pour un cache hors-ligne distinct du cache mémoire de session, `vite-plugin-pwa` propose une stratégie `injectManifest` où l'application possède son service worker et son manifeste Workbox : [Vite PWA injectManifest](https://vite-pwa-org.netlify.app/guide/inject-manifest). Toute mise à jour devra être proposée après sauvegarde, pas appliquée au milieu d'une partie.
