# Runtime hotfix — Ganja Dynasty v0.12.3-preview.5

## Objectif

Traiter la piste indiquée par les diagnostics F8 historiques : un objet rendu peut porter des `morphAttributes` sur sa géométrie alors que `morphTargetInfluences` et/ou `morphTargetDictionary` sont absents ou désynchronisés sur l’objet propriétaire.

## Changements

- Ajout de `synchronizeMorphTargetOwner()` dans `src/systems/diagnostics/renderGeometryIntegrity.ts`.
- Le monitor vérifie l’état morph dans `onBeforeRender`, avant l’appel natif vers `renderBufferDirect`. Il privilégie `updateMorphTargets()` de Three.js lorsqu’elle existe, puis applique un fallback borné aux nombres de cibles présents.
- Les poids numériques préexistants compatibles sont conservés; les nouvelles entrées sont initialisées à zéro. Les noms des cibles sont copiés vers le dictionnaire du mesh.
- Le snapshot F8 expose maintenant la taille et les premières valeurs de `morphTargetInfluences`, le dictionnaire et l’événement de réparation enregistre l’état avant correction.
- La traversal complète de la scène reste limitée à une passe périodique de 1,25 s; aucun parcours complet supplémentaire à chaque frame n’est ajouté.
- `THREE.PCFSoftShadowMap` est remplacé par `THREE.PCFShadowMap`, enum maintenu par la version Three déclarée.
- Les estampilles de version runtime, HUD, package, index HTML et benchmark passent à `0.12.3-preview.5`.

## Diagnostic d’origine et limite de preuve

Le JSON joint par le joueur a été généré par `0.12.3-preview.2`, pas par `.4` ou `.5`. Il rapporte 9 812 occurrences cumulées de deux signatures `length ... undefined` dans `renderBufferDirect`. Les snapshots de l’ancienne build mentionnent le `SkyShader`, puis un mesh standard possédant des morph attributes `position` et `normal`. Le rapport ne capturait pas directement les poids ni le dictionnaire du mesh; la piste morph est donc plausible mais non prouvée comme cause racine unique.

Les correctifs `.3` remplaçaient déjà le ciel shader et retiraient les morph targets GPU de la bouche procédurale de Bud. La `.5` ajoute une synchronisation générique pour les autres objets rendus. Le crash ne doit pas être déclaré résolu avant un nouvel export F8 de la `.5` après reproduction en navigateur.

## Vérifications réalisées

- `node tools/verify-render-integrity.mjs` — 43 assertions.
- `node tools/verify-runtime-diagnostics.mjs` — 67 assertions.
- `node tools/verify-netlify-build-fixes.mjs` — 11 assertions.
- `node tools/verify-brand-rendering.mjs` — 259 assertions.
- `node tools/verify-adaptive-graphics.cjs` — 15 assertions.
- `node tools/verify-visual-animation-budget.cjs` — 13 assertions.
- `node tools/verify-performance-benchmark.cjs` — 16 assertions.
- `node tools/verify-graphics-quality.cjs` — 22 assertions.
- `node tools/verify-graphics-safety.mjs` — 11 assertions.
- `node tools/validate-agent-skills.mjs` — 14 skills.
- `node tools/validate-markdown-links.mjs` — 108 liens locaux, 141 Markdown, zéro lien cassé.
- `node tools/verify-026-rebuild.mjs` — 2 160 assertions, 145 fichiers TS/TSX transpilés sans erreur syntaxique.

## Non exécuté

- Pas de `npm run build` complet (`tsc -b && vite build`) : les dépendances ne sont pas installées et aucun `package-lock.json` n’est présent; la tentative d’installation précédente a expiré.
- Pas de Vitest complet, ni de lancement Firefox/Chromium/WebGL.
- Pas de nouvelle capture F3; aucune amélioration FPS n’est revendiquée.

## Validation après déploiement

Déployer cette archive. Confirmer `appVersion: 0.12.3-preview.5` dans l’export F8, reproduire Serre 7 → zone verte → Basse-Rive, examiner `geometry.morph_owner_initialized`, `lastRenderObject.object.morphTargetInfluences` et le compteur de `window.error.repeated`. Mesurer séparément F3 avec la même caméra, résolution et situation de jeu que le rapport de référence.
