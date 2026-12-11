# Build report — GANJA DYNASTY v0.12.2-preview.1

**Date:** 10 décembre 2026  
**Package:** `0.12.2-preview.1`  
**Save schema:** `SAVE_VERSION = 14` (inchangé)  
**Canal:** preview — non stable  
**Base:** archive contrôlée `v0.12.1-preview.1`.

## 1. Objectif de cette livraison

Étudier Aholo Viewer et reprendre les principes de rendu utiles pour rendre Ganja Dynasty plus fluide, tout en conservant le moteur interactif Three.js / React Three Fiber / Rapier.

Décision d'architecture : Aholo Viewer n'est pas ajouté comme moteur de jeu ou deuxième renderer runtime. Le jeu ne contient pas encore de scène SOG 3DGS représentative. Le package a son propre Viewer, sa scène, sa caméra, sa boucle de rendu et son cycle de vie GPU. Une intégration non mesurée pourrait augmenter le coût GPU et fragiliser la scène interactive. Une éventuelle utilisation future est limitée aux décors distants statiques, derrière les meshes interactifs.

L'étude complète est dans `docs/research/aholo-viewer-performance-review.md`.

## 2. Référence Aholo étudiée

- Dépôt : `https://github.com/manycoretech/aholo-viewer`
- Renderer web 3D Gaussian Splatting + mesh, annoncé avec Chunked Streaming LOD.
- Release renderer repérée dans les notes GitHub : `aholo-viewer 1.16.0`.
- Techniques pertinentes : détail alloué selon surface projetée/budget, couverture grossière avant détails, tri WebAssembly SIMD/workers, nettoyage explicite des ressources GPU.
- Le dépôt maintient aussi des outils distincts de transformation native; ces versions ne sont pas à confondre avec la version du package renderer.

## 3. Code livré

### Gouvernance graphique adaptative

- Nouveau `src/systems/rendering/adaptiveGraphics.ts` : governor déterministe avec lissage du temps d'image, paliers `low / balanced / high`, plafond matériel, réduction rapide sous charge et récupération lente par hystérésis.
- Nouveau `AdaptiveGraphicsController.tsx` : applique le DPR avec `setDpr` au changement de palier et publie le profil courant.
- `worldLod.ts` : la portée des cullings visuels suit l'échelle du profil; aucune donnée métier n'est supprimée.
- `WorldLightingRig.tsx` : cadence d'actualisation des ombres ajustée au profil adaptatif.
- `PerformanceProbe.tsx` et `PerformanceOverlay.tsx` : diagnostics F3 exposent le profil matériel, le profil automatique, le DPR et l'échelle LOD.
- `App.tsx` : monte le contrôleur dans le Canvas actif.

Le governor commence à dégrader après une pression de frame time soutenue. Le rétablissement est plus lent, un palier à la fois, afin d'éviter une oscillation perceptible.

### Tests et documentation

- Nouveau test Vitest `src/tests/adaptiveGraphics.test.ts`.
- Nouveau vérificateur autonome `tools/verify-adaptive-graphics.cjs` (12 assertions exécutées).
- Nouveau rapport de recherche Aholo.
- README, handoff, roadmap de tâche active, architecture, audit, CHECKS, DEVLOG et skill rendering mis à jour.
- Version du package, titre HTML et build label HUD mis à `0.12.2-preview.1`.

## 4. Invariants préservés

- `SAVE_VERSION = 14`; aucune donnée persistée ajoutée.
- Aucune migration de sauvegarde requise.
- Aucun changement à la population, aux stocks, au ledger, à l'économie, aux commandes atelier ou aux tâches.
- Aucune réduction de simulation, de collisions Rapier ou de contrôles joueur lors d'une baisse de qualité.
- La visibilité LOD ne pilote que le rendu; le profil revient progressivement au maximum du matériel après stabilité.
- Aucune nouvelle dépendance runtime et aucun asset 3DGS distant requis.

## 5. Vérifications exécutées avec succès

| Contrôle | Résultat |
|---|---:|
| `node tools/validate-agent-skills.mjs` | 14 skills valides |
| `node tools/validate-markdown-links.mjs` | 107 liens vérifiés dans 125 documents; zéro lien cassé |
| `node tools/verify-adaptive-graphics.cjs` | 12 assertions |
| `node tools/verify-graphics-quality.cjs` | 22 assertions |
| `node tools/verify-graphics-safety.mjs` | 11 assertions |
| `node tools/verify-026-rebuild.mjs` | 2 160 assertions; 128 fichiers TS/TSX transpilés |
| `node tools/verify-repair.mjs` | 15 860 assertions |
| `node tools/verify-world-forest.mjs` | 769 placements contrôlés |
| `node tools/verify-world-dressing.mjs` | 2 855 touffes, 1 041 arbustes, 351 pierres |
| `node tools/verify-resident-travel.mjs` | 520 assertions; 40 trajets routables |
| `node tools/verify-road-routing.mjs` | 247 assertions |
| `node tools/verify-road-geometry.mjs` | 796 assertions |
| `npm run check:simulation-types` | TypeScript strict du domaine simulation réussi |
| `tsc` ciblé sur `graphicsQuality.ts`, `adaptiveGraphics.ts`, `worldLod.ts` | réussi |

Le vérificateur adaptatif confirme notamment : dégradation sous frames lentes répétées, récupération en deux paliers, rejet de durées invalides/pauses onglet, respect du plafond hardware et restauration de la portée LOD.

## 6. Contrôles non exécutés / bloqués

- `npm install --ignore-scripts --no-audit --no-fund --fetch-retries=0 --fetch-timeout=20000` : commande expirée après 90 secondes. Aucun `node_modules` exploitable ni `package-lock.json` n'a été créé.
- `npm test -- --reporter=dot` : non exécuté, Vitest absent; les 45 suites sont présentes mais aucune suite Vitest n'est déclarée passée dans cette session.
- `npm run build` : non exécuté, dépendances React, Three.js, R3F, Rapier, Zustand et Vite absentes.
- Navigateur, Playwright, WebGL, contexte perdu/restauré, test mobile et captures avant/après : non exécutés.
- Benchmark FPS/GPU réel : non exécuté. Aucun gain FPS chiffré n'est revendiqué.
- Intégration de `@manycore/aholo-viewer` : non réalisée; aucun asset SOG du jeu n'est disponible pour un test hybride valide.

## 7. Statut de livraison

**Preview uniquement.** Les tests autonomes du governor et les contrôles statiques sont passés. Le composant R3F a été transpilé sans erreur de syntaxe mais n'a pas été vérifié par un build typé complet ni par un navigateur. Les changements de DPR et le profil adaptatif doivent encore être observés sur un vrai GPU.

## 8. Prochaine tâche unique

`NEXT_TASK.md` définit `v0.12.2-preview.2` : profilage réel des deux zones, comparaison profils fixes/adaptatifs à caméra et résolution identiques, mesures CPU/GPU sur GPU intégré et dédié, puis optimisation uniquement des composants mesurés. L'évaluation Aholo ne peut reprendre qu'avec un asset SOG représentatif.
