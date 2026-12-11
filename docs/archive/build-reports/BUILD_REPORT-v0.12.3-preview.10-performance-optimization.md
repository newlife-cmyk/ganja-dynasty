# Rapport technique — Ganja Dynasty v0.12.3-preview.10

## 1. Données utilisateur analysées (preview.8)

Environnement : Firefox 162, Windows, WebGL 2, ANGLE/NVIDIA GeForce GTX 980, 8 threads CPU exposés, viewport 1356 × 727, DPR navigateur 1.

| Indicateur | Valeur observée |
|---|---:|
| Durée du benchmark | 30,864 s |
| Fenêtres de mesure | 60 |
| FPS moyens | 37,04 |
| Frame médiane | 26 ms |
| Frame p95 | 32 ms |
| Draw calls p95 | 717 |
| Triangles p95 | 568 637 |
| Controller p95 | 1 ms |
| PNJ enregistrés | 40 |
| Tier adaptatif | low sur 60/60 fenêtres |
| Pixel ratio mesuré | 1,3 malgré le tier low |

Le timer GPU n’est pas disponible dans cette capture. Les intervalles de frame ne sont pas une mesure isolée du CPU ou du GPU.

## 2. Lecture du journal F8

- La première tentative de montage de Serre 7 a échoué avec `WebGL is currently disabled` / `Error creating WebGL context`. Une seconde session a monté la scène et la capture F3 expose ensuite un contexte WebGL 2 valide. Le journal ne montre donc pas un défaut permanent du renderer; cette erreur initiale est probablement liée à l’état du navigateur/pilote ou à une tentative de création de contexte indisponible. Si elle se répète, vérifier l’accélération matérielle et les autres onglets WebGL.
- `runtimeErrorSummary` est vide, mais cela ne signifie pas que le démarrage initial était sans erreur : le plantage est présent comme `console.error` et `application.boundary.crash`, et non comme erreur globale non interceptée.
- Le préchargement initial aboutit à 42 ressources sur 42, zéro erreur. Le GLB de cottage (~3,7 MB) et quelques textures normal PBR, dont une texture de route d’environ 1,5 MB, sont signalés lents. C’est une latence de chargement, distincte du temps de frame une fois les ressources chargées.
- Les 8 événements `barn.pbr.ready` correspondent à huit instances de FarmBarn; le champ `sharedMaterialSet: true` indique que le jeu réutilise le set PBR partagé. Les logs seuls ne montrent pas une duplication des matériaux.
- Le nombre de géométries monte pendant le chargement de la zone puis se stabilise autour de 975 dans les dernières fenêtres. Ces seules données ne prouvent pas une fuite mémoire; elles suggèrent surtout que la scène régionale contient beaucoup de ressources/meshes actifs.
- Le rendu coûte le plus lorsque le joueur voit le cœur du village : les draw calls passent de ~129 sur certains échantillons à plus de 700 en vue dense. Les 40 PNJ ajoutent beaucoup de sous-meshes détaillés.

## 3. Correctifs dans preview.10

1. `applyAdaptivePixelRatio()` synchronise `setDpr()` de R3F et `gl.setPixelRatio()` sur le renderer vivant. Cela corrige l’incohérence mesurée entre `adaptiveTier: low` et `pixelRatio: 1.3`; le ratio cible du low est 1.0.
2. Les habitants utilisent un rig complet à courte distance, mais une silhouette de quatre meshes à distance. Les géométries low-detail sont créées une fois au niveau du module et partagées entre les PNJ. Les calculs détaillés des doigts, membres, expressions et mouvements de métier sont sautés lorsque la silhouette est utilisée.
3. Les distances d’activation monde passent à 0,68 du rayon nominal en low et 0,88 en balanced. C’est un budget visuel seulement; la simulation et les déplacements ne sont pas réduits.
4. Le prop booléen `shadows` de R3F est remplacé par `shadows={{ type: THREE.PCFShadowMap }}`. La forme objet active les ombres tout en imposant le type pris en charge; le booléen `true` sélectionnait le mode PCFSoft déprécié dans la version Three.js du projet.
5. Les métadonnées de version F3/F8/HUD/Netlify sont alignées sur `0.12.3-preview.10`.

## 4. Éléments non modifiés

La simulation autonome, les horaires, les stocks, les recettes, les trajets, les collisions Rapier, les interactions PNJ, les marchés et les sauvegardes ne sont pas modifiés. `SAVE_VERSION = 14` reste inchangée.

## 5. Validation effectuée dans cette archive

- Transpilation syntaxique TypeScript/TSX de 9 fichiers modifiés : aucune erreur de syntaxe. Ce contrôle ne remplace pas un `tsc -b` sémantique.
- Contrôles ciblés du rendu/adaptatif : 21 + 22 + 13 + 16 assertions passées.
- Contrôles diagnostics/Netlify/intégrité/captures : 68 + 14 + 16 + 11 + 43 assertions passées.
- Non-régression des systèmes de jeu : navigation piétonne 29, emploi villageois 110, main-d’œuvre autonome 78, trajets résidents 754, routage routier 296, géométrie des routes 900 assertions passées; vérification de mise en page logistique passée.
- Contrôle des 14 skills Markdown et des 118 liens locaux : aucun lien cassé.
- **Le build complet `tsc -b && vite build`, Vitest complet et le benchmark Firefox n’ont pas été exécutés pour preview.10.** Les contrôles Node et la transpilation ne prouvent pas le typage sémantique complet, le bundling ni le comportement visuel réel. Ne pas annoncer de gain FPS avant une nouvelle capture avec la même route caméra, le même viewport et le même navigateur.

## 6. Prochain relevé demandé

Déployer preview.10, lancer la scène Serre 7, entrer dans `zone_verte`, attendre que tous les bâtiments et habitants soient chargés, puis enregistrer au moins 30 secondes F3. Comparer FPS moyen, p95 frame, p95 draw calls, p95 triangles, géométries, textures, tier adaptatif et pixel ratio. Exporter F8 après le parcours.
