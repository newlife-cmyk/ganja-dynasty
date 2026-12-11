# Build report — Ganja Dynasty v0.12.3-preview.11

**Nature de la livraison :** candidat source / stabilisation du démarrage, audit technique, documentation et mémoire Git.  
**Date :** 11 décembre 2026  
**Build complet :** NON EXÉCUTÉ dans cet environnement (pas de `node_modules`; tentative d'installation précédente interrompue par timeout).  
**Runtime browser preview.11 :** NON TESTÉ. Les seules captures navigateur fournies sont celles de preview.8 et preview.10.

## 1. Résumé

La session jouable est désormais préchargée avant l'ouverture du Canvas : les modules des deux zones actuelles, toutes les ressources externes de leur manifeste, le modèle GLB et ses textures intégrées, le logo SVG et les polices Manrope/DM Mono. Le sas attend ensuite la compilation asynchrone des shaders et quatre frames réellement rendues avant de débloquer les contrôles.

Le préchargement utilise les caches Drei/Three communs avec les composants consommateurs. Il ne précharge pas des contenus futurs ou non jouables et ne constitue pas un cache hors-ligne persistant CacheStorage. Le contexte WebGL reste soumis au navigateur, au pilote et à ses quotas.

## 2. Changements techniques

- `preloadGameAssets.ts` : préchargement des cinq groupes de textures (24 fichiers PNG) et du GLB via les mêmes API/cache `useTexture` et `useGLTF` que les composants; observation de `THREE.DefaultLoadingManager`, erreurs et timeout.
- `preloadWorldModules.ts` : imports des deux zones jouables, du joueur, des deux PNJ initiaux et de la caméra avant le montage de la scène.
- `preloadDomAssets.ts` : récupération/décodage du logo et demande explicite des familles Manrope et DM Mono via `document.fonts.load()`, attente bornée et fallback explicite.
- `startupPreloader.ts` et `main.tsx` : orchestration des préchargements avant `createRoot`/Canvas et état de disponibilité.
- `App.tsx` : écran de démarrage, dégradation sur choix de l'utilisateur, `compileAsync(scene, camera)` et quatre frames de warm-up avant activation des commandes.
- `AdaptiveGraphicsController.tsx` : réconciliation entre la cible adaptative, le store R3F et le `WebGLRenderer` réel.
- F3/F8 : champ `targetPixelRatio` ajouté à la capture, affichage réel/cible et alerte en cas de divergence. L'auditeur continue d'accepter les anciennes captures v1 qui ne contiennent pas le champ.
- Refactor documentaire : documents actifs condensés, historique préservé dans `docs/archive/`, 16 Agent Skills canoniques, mémoire `MEMORY.md`, tâche `NEXT_TASK.md` et commande `npm run context`.

## 3. Recherche / choix d'architecture

- Le stack React 19 / TypeScript / Vite 7 / Three.js / R3F / Drei / Rapier / Zustand est conservé. Aucune migration moteur et aucune nouvelle dépendance runtime de navigation ou PWA dans cette tranche.
- Références de conception : ASKA (besoins, rôles, horaires, affectation), Bellwright (champs libres, rotations, semences, labour, alimentation animale, fumier, stockage et transports), Ostriv (implantation organique/économie agricole), Farmer's Dynasty (boucle agricole/RPG).
- Recast Navigation JS/Detour et Navcat restent des candidats à bench, pas des dépendances décidées. L'A* existant reste le fallback.
- Instancing/BatchedMesh, glTF Transform, KTX2/Basis et Workbox sont des pistes à mesurer avec la scène réelle, le poids de bundle, les licences et la maintenance.
- La filière CBD est conçue comme un système abstrait de lots, qualité, analyse et licences par territoire/produit/date/activité. Aucun statut général « CBD légal » ne doit être codé.

## 4. Correctifs du pipeline de diagnostic

Le champ `targetPixelRatio` est additif au schéma F3 v1. Les captures historiques sans ce champ utilisent leur `pixelRatio` mesuré comme cible de repli afin de ne pas être invalidées rétroactivement. Le contrôle automatisé couvre les deux formes.

## 5. Vérifications exécutées

Tous les contrôles ci-dessous ont renvoyé un code de sortie 0 dans cet environnement :

| Contrôle | Résultat |
|---|---:|
| `validate-agent-skills.mjs` | 16 skills validés |
| `validate-markdown-links.mjs` | 79 liens locaux / 51 fichiers Markdown / 0 lien cassé |
| `verify-startup-preload.mjs` | 43 assertions |
| `verify-adaptive-graphics.cjs` | 28 assertions |
| `verify-runtime-diagnostics.mjs` | 76 assertions |
| `verify-render-integrity.mjs` | 43 assertions |
| `verify-performance-benchmark.cjs` | 16 assertions |
| `verify-performance-capture-audit.mjs` | 21 assertions |
| `verify-visual-animation-budget.cjs` | 13 assertions |
| `verify-autonomous-workforce.mjs` | 78 assertions |
| `verify-pedestrian-pathfinding.mjs` | 29 assertions |
| `verify-resident-travel.mjs` | 754 assertions |
| `verify-road-routing.mjs` | 296 assertions; 150 fichiers TS/TSX syntax-parsed |
| `verify-road-geometry.mjs` | 900 assertions |
| `verify-netlify-build-fixes.mjs` | 11 assertions |
| `npm run check:simulation-types` | succès (scope limité aux modules simulation `.ts` et house geometry) |
| `python tools/validate_village_assets.py` | GLB valide, 24 PNG décodés, 8 matériaux, 2 418 triangles, bords textures répétables |

## 6. Non exécuté / limites

- `npm test` (suite Vitest complète) : NON EXÉCUTÉ.
- `npm run build` (`tsc -b && vite build`) : NON EXÉCUTÉ.
- Déploiement Netlify preview.11 : NON EXÉCUTÉ.
- Démarrage Firefox/Chrome et parcours du monde après le préchargement : NON EXÉCUTÉ.
- DPR preview.11 et absence de chargement tardif : non mesurés dans le navigateur à ce stade.
- Le dépôt n'a actuellement aucun `package-lock.json`; prévoir une tranche dédiée de génération/validation du lockfile avant de passer à `npm ci`.

Les validateurs statiques et tests ciblés ne démontrent ni la compilation Vite complète, ni le runtime WebGL. Ne pas annoncer preview.11 comme build stable tant que ces étapes ne sont pas faites.

## 7. Mesures de référence utilisateur — preview.10

La capture F3 fournie pour Serre 7 affiche 49,90 FPS moyens, une médiane de 19 ms et un p95 de 21 ms sur 32,365 secondes. Le `pixelRatio` réel reste 1,3 alors que `adaptiveTier=low`. Les compteurs de géométries montent au fil du chargement jusqu'à environ 967; cette observation nécessite un audit de propriété/disposal, mais ne prouve pas une fuite. Le journal F8 reproduit un refus intermittent de création de contexte WebGL puis un second démarrage fonctionne. Ce défaut est indépendant du préchargement des assets.

## 8. Prochaine tranche

Déployer preview.11 et contrôler avec F3/F8 : `pixelRatio` contre `targetPixelRatio`, progression des assets, erreurs de contexte WebGL, géométries/draw calls avant/après transitions et arrivée des 40 PNJ. Après validation, construire une vertical slice agricole chanvre (parcelle, rotation, récolte de fractions, atelier, travailleur autonome, transport et transaction physique).
