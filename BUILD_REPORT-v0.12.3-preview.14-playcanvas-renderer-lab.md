# Build report — Ganja Dynasty v0.12.3-preview.14

**Date :** 11 décembre 2026
**Branche prévue :** `feature/playcanvas-engine-migration-preview14`
**Base :** `14185e3` — preview.12
**Nature :** candidat expérimental de migration du renderer, pas un cutover de production.

## Résumé

Preview.14 ajoute un laboratoire PlayCanvas 2.24.4 isolé dans la route `?renderer=playcanvas-preview`. L'entrée sélectionne le moteur avant d'importer la scène de jeu. La route PlayCanvas ne charge pas les dépendances Three.js, React Three Fiber, Rapier ni le composant principal historique. L'URL normale conserve le runtime historique pour protéger les fonctionnalités gameplay.

La décision de migration est motivée par les fonctions natives du moteur (WebGPU/WebGL2, PBR, ciel/IBL, ombres, CameraFrame, batching et gestion ECS/ressources), mais ne signifie pas que le moteur ou cette scène atteignent déjà la fidélité de Medieval Dynasty ou Bellwright.

## Modifications intégrées

- Dépendance `playcanvas` pin exact `2.24.4`.
- Démarrage PlayCanvas isolé et chargé dynamiquement; le jeu historique reste le défaut.
- WebGPU demandé en premier; PlayCanvas ajoute WebGL2 comme fallback. Le backend réellement créé est lu sur `GraphicsDevice.deviceType`.
- Runtime `AppBase` minimal avec systèmes caméra/lumière/rendu et handlers texture/container explicitement enregistrés.
- Manifeste préchargé de 36 cartes PBR PNG et quatre containers GLB avant `app.start()`.
- PBR : cartes color/albedo en sRGB; normales et roughness en data linéaires; `glossMap` + `glossInvert=true` pour le workflow roughness.
- `DynamicSkyEffect` comme ciel atmosphérique / soleil synchronisé / IBL / haze; `CameraFrame` avec tonemapping AGX, TAA, SSAO conditionnel, bloom et vignette discrète.
- Ombres directionnelles conservées sur tous les profils compatibles : Low 1×1024, Balanced 2×2048, High 4×2048.
- Batching statique spatial par groupe de 128 m; la charrette de présentation reste dynamique et hors batch.
- DPR adaptatif plafonné après `AppBase.init`; rapport du ratio cible et du ratio mesuré dans le backbuffer.
- Warm-up de 45 événements `frameend` après préchargement; perte/restauration du device, télémétrie GPU/CPU et libération explicite du contexte WebGL traitées.
- Profils Low/Balanced/High, HUD diagnostic, comparaison du backend/GPU/DPR/FPS/frame p95/draw calls/VRAM quand l'API expose ces compteurs.
- `GAME_VERSION` centralisé; vérification contrat package/runtime/HUD/F3.
- Art direction et bible de production visuelle documentées; ADR 0004 interdit la bascule principale avant critères d'acceptation.
- Skills et mémoire courte actualisés; anciens handoffs et anciens rapports déplacés dans `docs/archive/` sans suppression de leur contenu.

## Assets du laboratoire

Le laboratoire charge :
- le cottage de production `hemp-village-cottage.glb`;
- trois GLB de démonstration générés par `tools/generate_playcanvas_preview_assets.py` : chêne, champ de chanvre et charrette;
- 36 cartes PBR PNG locales (12 ensembles de surface).

Le modèle cottage a passé `tools/validate_village_assets.py` : 8 matériaux, 24 images embarquées (8 albedo, 8 normales, 8 roughness), 2 418 triangles, 3 704 604 octets. Les 24 images se décodent et les bords de textures testés sont raccordables. Les trois autres modèles du laboratoire restent des prototypes procéduraux, pas des assets finaux haute fidélité.

## Vérifications exécutées

| Validation | Résultat |
|---|---:|
| `verify-playcanvas-migration.mjs` | 42/42 |
| `verify-version-contract.mjs` | 5/5 |
| Agent Skills | 17 skills valides |
| Liens Markdown | 73 liens locaux / 55 fichiers, 0 cassé |
| Préchargement | 43 assertions |
| Diagnostics runtime | 76 assertions |
| Sécurité cycle de vie graphique | 11 assertions |
| Graphiques adaptatifs | 28 assertions |
| Budget animation visuelle | 13 assertions |
| Routage routier et parse TS/TSX | 296 assertions / 155 fichiers parsés |
| Géométrie routière | 900 assertions |
| Déplacements résidents | 754 assertions, 40 destinations travail routables |
| Emploi villageois | 110 assertions |
| Workforce autonome | 78 assertions |
| Bâtiments / charrettes / PNJ / UI | 12 assertions |
| Audit capture F3 | 21 assertions |
| Audit rapport runtime | 14 assertions |
| Transpilation syntaxique TS/TSX | 2 160 assertions; 155 fichiers sans erreur de syntaxe |
| Validation GLB cottage | succès |
| `git diff --check` | succès |

Ces chiffres agrègent des audits statiques, des contrôles de contrat et de la transpilation syntaxique. Ils ne constituent pas une suite de tests unitaires ni un test du GPU en navigateur.

## Vérifications non exécutées / bloquantes

- `npm test` n'a pas démarré : `vitest: not found`.
- `npm run build` n'a pas pu compiler : les dépendances locales ne sont pas installées; le premier module manquant est `zustand`, ce qui génère ensuite des erreurs TypeScript en cascade. Le binaire TypeScript global 5.8.3 n'est pas le pin projet 5.9.2.
- Aucun `package-lock.json` validé n'est présent; un lockfile reproductible est encore requis.
- Aucun build Vite, test Vitest, Netlify, navigateur Firefox/Chrome, capture WebGPU/WebGL2, capture FPS ou screenshot PlayCanvas n'a été exécuté dans cette session.
- Les ombres, le ciel, les shaders, le DPR réel, le batching et les compteurs mémoire doivent être vérifiés au runtime sur la machine cible.

## Portée et limites

La scène PlayCanvas est un laboratoire graphique de présentation : huit cottages clonés, arbres, une parcelle de chanvre, une charrette, chemins et props de test. Elle ne contient pas encore le vrai terrain de Basse-Rive, les colliders Rapier, l'A*, les 40 habitants, leurs animations, les métiers, la simulation, les transitions, les sauvegardes ni l'économie. Les données gameplay restent dans le runtime historique.

Aucune hausse de FPS et aucune équivalence visuelle avec les jeux de référence n'est revendiquée. Le moteur ne remplace pas la production d'assets finaux, les riggings, animations, terrain, végétation, météo, audio et le travail d'optimisation.

## Prochaine tranche

1. Installer un environnement Node reproductible et créer/revoir `package-lock.json`.
2. Corriger toute erreur de type/build sous le pin TypeScript 5.9.2 et lancer Vitest.
3. Tester le laboratoire dans Firefox et Chrome, WebGPU puis fallback WebGL2, DPR cible/réel, shaders, ombres, ciel et device loss/recovery.
4. Comparer les performances sur scène et parcours identiques à la preview.10.
5. Porter une première tranche du vrai quartier : heightfield/chunks, cottage et grange GLB, points d'accès et colliders indépendants.
6. Maintenir Three/R3F par défaut jusqu'à ce que l'ADR 0004 passe entièrement.
