# GANJA DYNASTY — v0.12.3-preview.2

**Sauvegarde :** v14 · **Canal :** preview

## Correctif diagnostique Three.js

- Agrège les `window.error` identiques au lieu d'écrire une entrée par frame.
- Persiste les compteurs runtime et les inclut dans le JSON F8.
- Compresse les répétitions déjà stockées par la preview.1 au prochain démarrage.
- Capture le dernier mesh passé à `WebGLRenderer.renderBufferDirect` via `onBeforeRender` ; l'export contient l'objet, la géométrie, les attributs, les morph targets, les matériaux et la caméra.
- Audite les attributs/index/morph targets et met à l'écart uniquement un objet prouvé invalide ; accepte les géométries vides, buffers GL externes et attributs instanciés valides ; ne confond pas les morphs normal-only avec des données manquantes.
- Restaure les `uniformsGroups`/`uniforms` des ShaderMaterial, les `clippingPlanes` des matériaux, les groupes de géométrie et `drawRange` si leurs structures sont invalides.

## Validation

- `verify-render-integrity.mjs` : 35 assertions.
- `verify-runtime-diagnostics.mjs` : 66 assertions.
- `verify-netlify-build-fixes.mjs` : 11 assertions.
- `verify-brand-rendering.mjs` : 259 assertions.
- `verify-repair.mjs` : 15 860 assertions.

Le build Netlify de cette archive et l'essai navigateur réel restent requis. La cause précise du crash aperçu en preview.1 reste inconnue : les protections sont défensives. Le champ `lastRenderObject` du nouvel export contient les attributs et tailles de buffers, les groupes de géométrie, le groupe de rendu Three.js (identité de l’objet `THREE.Group`), les morphs et les `uniformsGroups` pour désigner l’objet si l’erreur persiste.


## Hotfix Netlify — 10 décembre 2026

- Corrige le type du paramètre `group` reçu par `Object3D.onBeforeRender` : c’est un `THREE.Group`, pas une entrée de `BufferGeometry.groups`. Le snapshot enregistre maintenant `name`, `type` et `uuid` du groupe de rendu. Les entrées de géométrie (`start`, `count`, `materialIndex`) restent capturées depuis `geometry.groups` dans le diagnostic géométrique.
- Supprime le paramètre `zone` inutilisé de `installRenderSnapshot`; la zone continue d’être suivie par le moniteur et les diagnostics.
- Vérifications autonomes : render-integrity 35/35, runtime-diagnostics 66/66, netlify-build-fixes 11/11.
- Le build complet `tsc -b && vite build` n’a pas pu être exécuté dans cet environnement, car les dépendances npm n’ont pas pu être installées. Le déploiement Netlify reste la validation finale.
