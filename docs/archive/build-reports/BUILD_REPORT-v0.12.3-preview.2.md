# Rapport de build — GANJA DYNASTY v0.12.3-preview.2

**Date :** 10 décembre 2026  
**Base :** `0.12.3-preview.1` (archive déployée par le joueur)  
**Package :** `0.12.3-preview.2`  
**Sauvegarde :** `SAVE_VERSION = 14` (inchangée)  
**Canal :** preview — build Netlify de cette archive et test navigateur encore requis.

## 1. Analyse du fichier F8 fourni

L'export `ganja-dynasty-diagnostics-2026-12-10T17-15-01-367Z.json` correspond à la version `0.12.3-preview.1`, sur Firefox 162 / Windows, viewport 1920×902, DPR 1 et 8 threads CPU exposés.

Il contient 350 événements (limite du ring buffer) :

- 349 occurrences de `TypeError: can't access property "length", c is undefined` dans `vendor-three-3O6nKn3T.js`, à `4072:6036`, avec une pile qui arrive dans `WebGLRenderer.renderBufferDirect` puis React Three Fiber.
- une alerte de budget image en `zone_verte` : 19 FPS, p50 50 ms, p95 92 ms, 678 draw calls, 562 694 triangles, 894 géométries, 90 textures, 40 PNJ animés, tier adaptatif `low`, LOD 0.82.
- aucune perte de contexte WebGL ni erreur de chargement d'asset n'apparaît dans les 350 événements conservés.

La rafale de `window.error` a saturé le buffer et évincé les traces précédentes de transition. L'absence de transition ou d'échec Rapier dans cet export n'est donc pas une preuve qu'ils ne se sont pas produits.

## 2. Hypothèse technique

La pile atteint `renderBufferDirect`, pendant le chemin de préparation d'un élément WebGL. Une cause plausible est une collection consommée pendant `setProgram`/`renderBufferDirect` qui vaut `undefined`. Les morph targets restent une piste, mais le tableau `ShaderMaterial.uniformsGroups` est une autre lecture de `.length` connue dans ce chemin de rendu; des groupes de géométrie, le draw range ou les clipping planes doivent également être vérifiés. Three.js expose `BufferGeometry.morphAttributes` comme un dictionnaire de collections d'attributs et la préparation de morph targets utilise la collection `position` ; un cas analogue documenté sur Three.js échoue pendant cette mise à jour avant `renderBufferDirect`.

Le code applicatif qui construit explicitement des morph targets se trouve dans `src/entities/player/budMouth.ts`. Il crée position **et** normal pour les géométries de bouche. L'examen statique ne prouve pas que Bud est l'objet fautif : la preview.1 ne journalisait pas le mesh soumis au renderer. La preview.2 ajoute précisément ce snapshot et un audit des buffers. Le rapport n'attribue donc pas le crash à un objet avant de l'avoir capturé.

Le code de Three.js r186 montre notamment que `setProgram` parcourt `uniformsGroups.length` pour `ShaderMaterial`/`RawShaderMaterial`; un cas de panne similaire produit une erreur `.length` dans `setProgram`, puis `renderBufferDirect`. Le projet ne déclare aucun `ShaderMaterial` explicite dans `src`, mais un composant tiers ou un objet injecté peut en fournir un. La preview.2 restaure donc `uniformsGroups=[]` et `uniforms={}` seulement sur ces matériaux quand leurs collections sont invalides. Elle restaure aussi les clipping planes à `null`, les groupes de géométrie à `[]`, et `drawRange` à `{start:0,count:Infinity}` si nécessaire. La garde couvre également `Mesh`, `Line` et `Points`, pas seulement les meshes.

Références externes :
- Three.js — `BufferGeometry.morphAttributes` : https://threejs.org/docs/pages/BufferGeometry.html
- Three.js — `Material.clippingPlanes` (défaut `null`) : https://threejs.org/docs/pages/Material.html
- Discussion Three.js avec une TypeError `length` dans la mise à jour de morph targets avant `renderBufferDirect` : https://discourse.threejs.org/t/updating-morph-targets-does-threejs-geometry-strores-final-positions-or-deltas-for-morph-targets-when-using-gltf-glb-objec/68401
- Exemple d'accès à `geometry.morphAttributes.position.length` dans le chemin WebGL morph targets : https://github.com/mrdoob/three.js/issues/23095

## 3. Modifications de la preview.2

### Journal F8 : agrégation d'erreurs

- Les erreurs globales identiques sont regroupées par message + fichier + ligne + colonne.
- La première occurrence garde le niveau `error` et sa pile ; les répétitions incrémentent un compteur, puis un résumé `warn` est écrit au plus toutes les 4 secondes.
- Le compteur est stocké séparément sous `ganja-dynasty:runtime-errors:v1`, restauré après rechargement et inclus dans le rapport JSON.
- À la première ouverture de la nouvelle version, les anciennes lignes `window.error` identiques du ring buffer de preview.1 sont compactées en un événement résumé. Le journal n'est donc plus rempli par un événement par frame.
- Les utilisateurs conservent les détails de l'erreur initiale et le nombre total de répétitions ; la limite de 350 événements reste en place pour protéger le stockage.

### Identification de l'objet Three fautif

`RenderIntegrityMonitor` est monté dans le Canvas :

- enveloppe `onBeforeRender` pour retenir le dernier mesh soumis à Three sans créer/deep-cloner un diagnostic par draw call ;
- sur une erreur JavaScript, le JSON développe seulement à ce moment le chemin de l'objet, son nom/UUID, la géométrie, les noms d'attributs, les comptes morph, les matériaux/clipping planes, la caméra et les compteurs renderer ;
- audite les typed arrays, item sizes, counts, index et morph collections avant rendu ; accepte les géométries vides valides, `InstancedBufferAttribute` à comptage d’instances distinct et buffers externes `GLBufferAttribute` ;
- retire un morph target invalide et désactive ses influences si les buffers de base restent sains ; reconnaît les morphs `normal` ou `color` sans `position` afin de ne pas les retirer à tort ;
- restaure les `uniformsGroups`/`uniforms` manquants des matériaux shader, les clipping planes invalides, et les collections `groups`/`drawRange` de géométrie ;
- contrôle aussi les objets `Line` et `Points`, et capture les compteurs de groupes, draw range, `uniformsGroups` et uniforms du dernier objet rendu ;
- masque uniquement un mesh dont les attributs/index de base sont structurellement invalides, puis écrit `geometry.quarantined` ;
- restaure `Material.clippingPlanes` à `null` quand le champ est undefined ou n'est pas un tableau.

Le scan est périodique et met en cache le résultat par géométrie pour éviter de reparcourir les buffers à chaque frame. Il accepte également les `InstancedBufferAttribute`, les `GLBufferAttribute` externes et les géométries vides qui sont structurellement valides. Les morph targets `normal`/`color` sans position ne sont pas considérés absents : Three peut sélectionner ces streams. Le snapshot `onBeforeRender` utilise un objet mutable réutilisé pour limiter les allocations dans le chemin chaud ; il comprend l’identité du groupe de rendu Three.js (`THREE.Group`) ainsi que les tailles de backing arrays. Les groupes de géométrie sont consignés séparément depuis `BufferGeometry.groups`.

### Version et intégration

- `package.json`, titre HTML, HUD, initialisation du logger et build stamp benchmark alignés sur `0.12.3-preview.2`.
- `tools/verify-render-integrity.mjs` ajouté et intégré à `npm run check:all`.
- Nouveaux tests Vitest : `src/tests/renderGeometryIntegrity.test.ts` (11 tests : buffers complets et vides, morphs position/normal-only invalides, attributs instanciés/GL externes, index, ShaderMaterial uniformsGroups, clipping planes et draw metadata).
- `SAVE_VERSION = 14`, économies, population, commandes, ledger, stocks et Rapier gameplay inchangés.

## 4. Validations autonomes exécutées

| Commande | Résultat |
|---|---:|
| `node tools/verify-render-integrity.mjs` | 35 assertions PASS |
| `node tools/verify-runtime-diagnostics.mjs` | 66 assertions PASS |
| `node tools/verify-netlify-build-fixes.mjs` | 11 assertions PASS |
| `node tools/verify-brand-rendering.mjs` | 259 assertions PASS |
| `node tools/verify-026-rebuild.mjs` | 2 160 assertions ; 145 TS/TSX transpilés |
| `node tools/validate-agent-skills.mjs` | 14 skills valides |
| `node tools/validate-markdown-links.mjs` | 108 liens dans 134 Markdown ; zéro cassé |
| TypeScript strict ciblé simulation/géométrie | réussi avec TypeScript global 5.8.3 |
| Transpilation syntaxique ciblée | 12 fichiers TS/TSX/Vite réussis |
| `node tools/verify-repair.mjs` | 15 860 assertions PASS |

Ces outils vérifient les contrats ciblés et la syntaxe/structure de ce diagnostic ; ils ne remplacent pas le build complet ni un test WebGL réel.

## 5. Limites et validations requises

- **Build Netlify de cette archive :** non exécuté dans ce conteneur. Le build Netlify confirmé par un log utilisateur concerne `0.12.2-preview.4`, pas cette preview.2.
- **Vitest complet :** non exécuté localement, `node_modules` absent et accès DNS au registre npm indisponible. Le test Vitest `renderGeometryIntegrity.test.ts` est présent mais non exécuté.
- **Firefox / Chromium / WebGL :** le correctif n'a pas été lancé dans le vrai navigateur depuis cette session ; le crash n'est pas déclaré résolu.
- **F3 :** pas de nouvelle mesure de FPS ; le seul baseline mesuré reste 19 FPS / p95 92 ms en Basse-Rive sur preview.1.
- **Cause racine :** le dernier mesh n'était pas journalisé sur preview.1. La preview.2 doit être déployée et rejouée pour obtenir l'identité du mesh en cause si le problème persiste.

## 6. Procédure de validation joueur

1. Déployer la preview.2 sur Netlify.
2. Ouvrir Firefox, entrer dans Basse-Rive, reproduire le trajet/sortie de la grange.
3. Vérifier que l'erreur ne remplit plus le log ; si un événement se produit, il doit contenir `lastRenderObject` et `runtimeErrorSummary`.
4. Appuyer sur F8 → `EXPORTER JSON` et joindre `ganja-dynasty-diagnostics-*.json` si une erreur apparaît encore.
5. Ouvrir F3 et capturer 60–90 s sur le même trajet pour comparer au baseline.

**Statut : preview.** La preview.2 contient un garde-fou ciblé et une télémétrie de rendu plus précise ; seul le test Netlify et le navigateur peuvent confirmer qu'il élimine la boucle observée.


## 5. Hotfix Netlify post-preview.2

Le premier déploiement Netlify de la preview.2 a révélé trois erreurs TypeScript dans `RenderIntegrityMonitor.tsx` : paramètre `zone` inutilisé, puis accès à `start`/`materialIndex` sur le `THREE.Group` fourni par `onBeforeRender`, avec `count` potentiellement undefined. Le correctif retire le paramètre inutilisé et photographie le vrai groupe de rendu (`name`, `type`, `uuid`). Les données `start`/`count`/`materialIndex` appartiennent aux entrées de `geometry.groups` et restent consignées par le diagnostic géométrique.

Vérifications exécutées après correction :

| Commande | Résultat |
|---|---:|
| `node tools/verify-render-integrity.mjs` | 35 assertions PASS |
| `node tools/verify-runtime-diagnostics.mjs` | 66 assertions PASS |
| `node tools/verify-netlify-build-fixes.mjs` | 11 assertions PASS |

Le build complet `npm run build` n’a pas été confirmé localement : l’installation npm a expiré et le dossier ne contient pas de dépendances installées. La compilation Netlify est donc encore à valider avec cette archive. Aucun changement de `SAVE_VERSION`, simulation, économie ou gameplay.
