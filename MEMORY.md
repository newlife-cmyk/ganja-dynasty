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

- Tronc `main`: `61f0a42a5ff0223759ef19254a4067a842d878d3` au début de la tranche résidents.
- Le workflow `Stable gameplay, engine migration and Netlify release` a réussi sur `c929b02` et a produit un Netlify Drop PlayCanvas. Ce build est antérieur aux derniers commits de diagnostic/documentation.
- Le workflow `PlayCanvas Bud and physical-item browser runtime` a réussi sur `61f0a42a5ff0223759ef19254a4067a842d878d3` (run `49448278662`): WASD, saut Space, atterrissage, pickup physique, rejeu idempotent, sauvegarde v14, rechargement dans un nouveau document et transition Serre 7/Basse-Rive. Zéro erreur console/JS/réseau/HTTP.
- Backend CI réellement créé: WebGL2 Chromium/SwiftShader. Cela certifie le chemin WebGL2 logiciel, pas les performances sur GPU matériel ni WebGPU.
- Artefact de preuve navigateur: `https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49448278662/artifacts/16837516210`.
- PR #14 `work/playcanvas-resident-commute` porte les trajets résidents vers PlayCanvas à partir des routes piétonnes calculées hors frame et projette les phases persistées de tâches. Elle reste non fusionnée jusqu'à tests, TypeScript, build Netlify et navigateur verts.
- Ne pas déclarer la parité complète ni supprimer le rollback Three.js tant que les scénarios habitants/charrettes, toutes les zones, les colliders, device loss/restore et les benchmarks GPU matériel ne sont pas validés.
- Audit Git actuel: 28 branches au total (main + 27 temporaires). Huit branches n'ont aucun commit unique et sont derrière main: `docs/record-water-contention-and-compost-quarantine-next`, `feat/preview48-engine-audit-react-recovery`, `feature/playcanvas-engine-migration-preview47-netlify-build-repair`, `feature/playcanvas-production-migration`, `fix/preview47-full-project-audit`, `fix/preview47-playcanvas-bootstrap-recovery`, `integration/playcanvas-stable`, `ops/netlify-renderer-compare-preview47-once`. Dix-huit branches divergentes contiennent des commits uniques: conserver jusqu'à tri/revue. PR #14 est l'unique branche de travail active et est en avance de 18 commits (plusieurs commits de contenu via API); squash-merge puis supprimer la branche après CI. L'outil GitHub connecté ne fournit pas la suppression de refs distantes.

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
