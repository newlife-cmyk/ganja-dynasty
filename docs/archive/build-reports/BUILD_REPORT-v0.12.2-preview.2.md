# Rapport de build — GANJA DYNASTY v0.12.2-preview.2

**Date :** 10 décembre 2026  
**Package :** `0.12.2-preview.2`  
**Sauvegarde :** `SAVE_VERSION = 14` (inchangée)  
**Canal :** preview — non stable  
**Base :** source complète `v0.12.2-preview.1`.

## 1. Objectif de cette passe

Poursuivre l'optimisation du budget CPU/GPU après l'étude d'Aholo Viewer, sans introduire un second renderer. L'étude avait relevé des approches de streaming/LOD par budget; la scène de Ganja Dynasty n'a pas d'asset Gaussian Splatting représentatif. Le travail s'est donc concentré sur deux coûts existants et accessibles dans le code : le dispatch des poses procédurales des villageois et le shadow mapping lorsque le governor passe en low.

## 2. Code livré

### Ordonnanceur central des animations PNJ

- Nouveau `src/systems/rendering/npcAnimationRegistry.ts` : registre lifecycle-safe des fonctions de poses cosmétiques.
- Nouveau `src/systems/rendering/NpcAnimationSystem.tsx` : unique abonné `useFrame` qui distribue le temps de scène aux updaters enregistrés.
- Nouveau `src/systems/rendering/visualAnimationScheduler.ts` : cadence adaptative de 30 Hz (low), 36 Hz (balanced), 45 Hz (high).
- `VillagerAvatar.tsx` n'alloue plus un callback `useFrame` par avatar pour ses poses; chaque avatar enregistre son updater au montage et le retire au démontage. Les callbacks de déplacement `RegionalPerson` / `AnimatedVillager` sont conservés : ils pilotent le déplacement visible, la correction de foule et les parcours, pas la pose cosmétique.
- L'updater conserve les poses de marche, travail, repos, charge et les animations procédurales du corps. Les objets cachés par leur hiérarchie sont ignorés.
- Le scheduler rejette les deltas invalides et les gaps d'onglet en arrière-plan; aucun rattrapage en rafale n'est exécuté.
- Le scheduler concerne strictement les poses cosmétiques. Les décisions de routine, positions, vitesse de navigation, économie, temps du monde, Rapier et collisions ne lui sont pas raccordés.

### Ombres adaptatives réellement coupées en low

- `adaptiveGraphics.ts` expose `shouldEnableAdaptiveShadows`.
- `WorldLightingRig` suit le tier runtime; lorsqu'il entre en low, il met `DirectionalLight.castShadow` à `false`, y compris sur une machine dont le tier matériel d'origine était high.
- Au retour vers balanced/high, les ombres supportées par le profil matériel sont réactivées et une mise à jour de shadow map est demandée.
- La cadence de refresh continue d'être pilotée par le governor existant.

### Diagnostic et intégration

- `PerformanceProbe` collecte le nombre d'avatars inscrits au registry.
- `PerformanceOverlay` affiche ce nombre sous F3; il s'agit d'avatars enregistrés, pas du nombre total de PNJ simulés.
- `App.tsx` monte le système central à la racine du Canvas.
- `package.json`, le titre HTML et le label HUD sont alignés sur `0.12.2-preview.2`.
- Les tests et le vérificateur Node couvrent la fréquence, les gaps d'onglet, le dispatch groupé et le nettoyage du registre.

## 3. Défaut de test découvert et corrigé

La première version du rate limiter utilisait une tolérance epsilon avant le seuil. Sur le tier 45 Hz, cette tolérance pouvait déclencher un update à chaque frame dans certains alignements flottants. Le test autonome l'a détecté (599 updates sur 600 frames). La tolérance a été retirée; le scénario sur 10 secondes donne désormais les cadences prévues, à une unité près. Le test de non-régression est conservé.

## 4. Invariants préservés

- `SAVE_VERSION = 14`; aucune donnée persistée n'a été ajoutée et aucune migration n'est requise.
- Pas de modification de la simulation villageoise, des routines, du nombre de résidents, des commandes atelier, de la paie, du ledger ou des stocks.
- Pas de modification du mouvement du joueur, des vitesses PNJ, du fixed timestep Rapier ou des colliders.
- Seules les poses procédurales d'affichage sont cadencées; le mouvement de scène et la physique gardent leur flux existant.
- Les ombres sont une option de rendu; les meshes, collisions et états métier ne sont pas supprimés.
- Aucune dépendance runtime supplémentaire; Aholo Viewer n'est pas intégré.

## 5. Vérifications réussies dans cette session

| Contrôle | Résultat |
|---|---:|
| `node tools/verify-visual-animation-budget.cjs` | 13 assertions |
| `node tools/verify-adaptive-graphics.cjs` | 15 assertions |
| `node tools/validate-agent-skills.mjs` | 14 skills valides |
| `node tools/validate-markdown-links.mjs` | 107 liens dans 127 documents; zéro lien cassé |
| TypeScript strict des modules purs du governor/registry/scheduler | réussi |
| `npm run check:simulation-types` | réussi |
| `node tools/verify-026-rebuild.mjs` | 2 160 assertions; 132 fichiers TS/TSX transpilés |
| `node tools/verify-repair.mjs` | 15 860 assertions |
| `node tools/verify-brand-rendering.mjs` | 245 assertions |
| `node tools/verify-graphics-quality.cjs` | 22 assertions |
| `node tools/verify-graphics-safety.mjs` | 11 assertions |
| `node tools/verify-world-forest.mjs` | 769 placements vérifiés |
| `node tools/verify-world-dressing.mjs` | 2 855 touffes, 1 041 arbustes, 351 pierres |
| `node tools/verify-resident-travel.mjs` | 520 assertions; 40 trajets routables |
| `node tools/verify-road-routing.mjs` | 247 assertions |
| `node tools/verify-road-geometry.mjs` | 796 assertions |
| `node tools/verify-village-employment.mjs` | 102 assertions |
| `node tools/verify-workshop-economy.mjs` | 47 assertions |
| `node tools/verify-workshop-ledger-selection.mjs` | 52 assertions |
| `node tools/verify-ledger-copy-on-write.cjs` | 25 assertions |
| `npm run check:simulation-types` | TypeScript strict simulation réussi |

## 6. Vérifications non exécutées / bloquées

- `npm test -- --reporter=dot` : tenté; exit 127, `vitest: not found`.
- `npm run build` : tenté; exit 1 pendant `tsc -b` car `zustand` et les autres dépendances/types applicatives sont absents. Les erreurs TS7006 en cascade viennent de l'import Zustand non résolu; elles ne permettent pas de conclure à un défaut de typage une fois les types installés. Vite n'a pas été atteint et aucun `dist/` n'a été créé.
- Installation npm : la tentative précédente a expiré; aucun lockfile n'a été généré artificiellement.
- Navigateur, Playwright, WebGL, contexte perdu/restauré et mobile : non exécutés.
- Benchmark FPS/frame time CPU/GPU avant/après : non exécuté. Aucun gain FPS chiffré n'est revendiqué.
- Profilage Rapier et comparaison GPU intégré/dédié : non exécutés.
- Aholo Viewer runtime : non intégré; pas de scène SOG représentative disponible pour comparer son budget à celui de R3F.

## 7. Statut

**Preview uniquement.** Les contrôles unitaires autonomes, contrôles statiques et TypeScript ciblé sont passés. Le composant R3F est transpilé mais n'est pas validé par un build complet ni par une session navigateur/GPU. Le débit attendu du scheduler a été validé par simulation Node, pas par un benchmark du jeu en fonctionnement.

## 8. Tâche suivante unique

`NEXT_TASK.md` définit `v0.12.2-preview.3` : installer les dépendances dans un environnement approprié, réussir Vitest et Vite, démarrer le jeu, capturer le parcours Serre 7 → Basse-Rive → retour, puis mesurer FPS/frame time, draw calls, triangles, mémoire et coûts CPU/GPU avec profils fixes et adaptatifs à caméra identique. Optimiser seulement les systèmes dominants mesurés.
