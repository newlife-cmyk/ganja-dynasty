# Mémoire technique courante — Ganja Dynasty

> Source unique de l'état courant. L'historique détaillé demeure dans `GIT_HISTORY.md` et dans le graphe Git.

## État stable cible

- Version de travail: `0.12.3-preview.49` (PlayCanvas par défaut; Three.js uniquement rollback explicite `?renderer=three-legacy`).
- Branche canonique unique: `main`; PR #13 PlayCanvas intégrée le 2026-12-15 au commit `3bb47e278da73c8c2f3c3b42c6d45fd092b322fb`. Les branches temporaires doivent être supprimées après intégration.
- Renderer de production par défaut: PlayCanvas Engine 2.24.4. Three.js/R3F/Rapier est désactivé du parcours normal et conservé uniquement comme rollback explicite `?renderer=three-legacy` pendant la fermeture des écarts.
- Sauvegarde: `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`; aucune migration de schéma n'est requise pour le changement de renderer.
- Autorité: TypeScript/Zustand dans `src/simulation` et `src/core/store.ts`; les commandes transactionnelles, stocks, ItemEntity, réservations, jobs, navigation A*, économie et sauvegardes restent indépendants du renderer.
- CI et versions: package.json, package-lock.json, src/version.ts et index.html doivent rester alignés; installation reproductible avec `npm ci --include=dev`.

## Dernier état vérifié — 15 décembre 2026

- Tronc `main` avance jusqu'au commit de diagnostic `29bf00f8de0b932da0c7f1fb1bb5554b280651d9` (ajout d'état détaillé lors d'un échec du saut clavier PlayCanvas).
- Le workflow `Stable gameplay, engine migration and Netlify release` a réussi sur `c929b02`; il a produit le Netlify Drop PlayCanvas et ses sommes SHA-256.
- Le workflow navigateur `PlayCanvas Bud and physical-item browser runtime` a échoué sur `c929b02` au test de saut: Space n'a pas été consommé ou mis en buffer sur la frame observée. Le mouvement WASD et le pipeline de build n'ont pas échoué dans ce job avant cette assertion.
- Le workflow navigateur a été instrumenté sur `main` pour inclure la cible clavier, le blocage d'input, les touches pressées, le buffer de saut, l'état grounded et la visibilité dans le prochain message d'erreur. Ce diagnostic n'est pas encore revalidé par une nouvelle exécution CI.
- Ne pas déclarer la parité gameplay complète ni supprimer le rollback Three.js tant que le test navigateur de saut, le save/load et les scénarios habitants/charrettes ne sont pas verts.
- Audit Git: 28 branches visibles dont `main`. Plusieurs branches sont strictement derrière `main` et candidates à suppression; plusieurs autres ont des commits uniques et divergents (notamment `work/playcanvas-save-camera-restoration`, `fix/playcanvas-zone-arrival-camera`, `fix/playcanvas-saved-camera-restoration`, `fix/playcanvas-pickup-command-replay`, `fix/shared-water-source-reserve`). Ne pas supprimer ces dernières avant revue/cherry-pick. L'intégration GitHub disponible ici ne fournit pas d'action de suppression de branche: effectuer ce nettoyage via GitHub UI ou Git local après sauvegarde des commits uniques.

## PlayCanvas déjà présent

- WebGPU demandé en premier, WebGL2 fallback sur le même canvas; backend réellement créé reporté.
- Monde régional projeté depuis les layouts et snapshots autoritaires: routes, bâtiments, ateliers, cultures, parcelles, forêt, obstacles, acteurs, habitants, workstations, containers, ItemEntity et shipments.
- Bud possède capsule Ammo, déplacement WASD/gamepad relatif à la caméra, sprint, saut avec buffer 200ms, caméra tierce et sauvegarde de la position.
- Le picking des objets remonte vers les commandes autoritaires de collecte; le retry idempotent est couvert par tests.
- HUD/dialogue/sauvegarde/travel shell React est disponible dans la route PlayCanvas.
- Verrou v14/schema1 conservé.

## Correctifs preview48 retenus

- Régression React #185 réparée par des sélecteurs dérivés stables via useShallow dans les projections d'habitants.
- Profil GPU logiciel SwiftShader/llvmpipe/WARP, DPR plafonné à 0.60, ombres/TAA/IBL/bloom coûteux réduits; fallback Low après fenêtres de frame lentes si l'identité GPU est masquée.
- Three rollback conserve les améliorations de terrain PBR, brume, ciel atmosphérique et silhouettes de canopées.
- Économie/navigation physique: A* obstacle-aware, main-d'œuvre autonome, hauling, compost, chaîne graines de chanvre et audit économique déterministe validés sur le socle preview48.

## Limites honnêtes

- PlayCanvas n'est pas encore en parité complète: rig/animations et états de travail résidents, charrettes/colliders détaillés, interactions de bâtiments, transitions de toutes les zones, streaming/LOD et validation GPU matériel restent à terminer.
- Les captures CI historiques tournent sur SwiftShader; leurs FPS/DPR ne sont pas un benchmark GPU matériel.
- Aucun benchmark Three vs PlayCanvas valable avant même scène, mêmes snapshots, population, tâches, transports, caméra, qualité, résolution et matériel.
- Ne pas développer de nouvelles fonctionnalités Three/R3F/Rapier. Supprimer le rollback et les dépendances uniquement après certification PlayCanvas complète et vérification de toutes les sauvegardes.

## Règles Git

- Une seule branche longue durée: `main`.
- Une branche courte par tranche, `work/*` ou `fix/*`, PR vers main, CI verte puis merge et suppression après intégration.
- Pas de branche longue durée par preview, moteur ou sous-système.

## Preuves de base (avant l'arbre commun)

- Migration PlayCanvas: workflow `49325805325` SUCCESS sur la branche production.
- Runtime React/rendering preview48: workflow `49434033657` SUCCESS sur le commit de version `4b07682b7065d08591ed91dba6451c490d41debd`.
- Le présent arbre d'intégration doit rejouer les validations après résolution des collisions; ne pas reporter automatiquement les statuts historiques.
