# Architecture active — Ganja Dynasty

**Application :** `0.12.3-preview.45`
**Sauvegarde :** `SAVE_VERSION=14` · `physicalWorld.schemaVersion=1`

## Couches et autorité

- **Interface :** `src/ui` (React 19, HUD et menus); lecture/projection des résultats de simulation.
- **Simulation :** `src/simulation` (TypeScript pur + Zustand); décisions métier, jobs, réservations, stocks, commandes et sauvegardes.
- **Entités et animation :** `src/entities`.
- **Monde et bâtiments :** `src/world`.
- **Infrastructure de rendu :** `src/systems` et `src/engine`.

Les changements d'inventaire, paiements, production, transport, embauche et progression doivent traverser le backend gameplay autoritaire et ses commandes transactionnelles. Le HUD, les meshes et les animations ne créent jamais un stock ou un événement métier. Chaque item physique doit garder une identité/localisation unique. Lire l'ADR 0006 et les contrats `authoritative-gameplay-backend.md`, `physical-items-and-interactions.md`, `world-automation-and-job-runtime.md`, ainsi que la matrice d'automatisation.

## Rendu production et laboratoire

- **Production :** Three.js 0.186, React Three Fiber 9.4, Drei 10.7 et Rapier 2.2.
- **Laboratoire :** PlayCanvas Engine 2.24.4, sélection explicite avec `?renderer=playcanvas-preview`.
- Aucune bascule du renderer principal tant que parité fonctionnelle, WebGPU/WebGL2, assets, physique, navigation, accessibilité et benchmarks ne sont pas vérifiés. Voir `docs/adr/0004-playcanvas-renderer-migration.md`.
- Y up, unité 1 = 1 mètre; contrats gameplay et navigation indépendants des meshes.

## Simulation et monde

- Graphe routier et A* piéton conservent le rôle de référence et de fallback.
- Systèmes actifs : agriculture/chanvre, transformation des graines et tiges, fibres/fil/cordage/papier, compost et eau, foyers/marchés, métiers et routines PNJ, ateliers, transport physique, construction chanvre-chaux et chaîne locale du liant hydraulique.
- La filière calcaire inclut carrière, concassage, combustible biomasse qualifié, four, extinction, broyage, livraison, incidents et maintenance physique spécialisée. Les diagnostics sont read-only; la preview.44 ajoute une télémétrie additive du cycle four, du débit calculé du slaker et du modèle d’usure broyeur. La preview.45 ajoute les fenêtres de maintenance préventive et la préparation read-only du kit physique ; le broyeur déclenche aussi sur l’usure modélisée du roulement et la tension de courroie. Voir `docs/architecture/physical-lime-instrumentation.md` et `docs/architecture/physical-industrial-preventive-maintenance.md`.
- Les systèmes partiellement migrés du ledger legacy ne doivent pas être supprimés avant analyse des consommateurs, scripts, tests, UI et données de sauvegarde.

## Sauvegardes et compatibilité

`SAVE_VERSION=14` est préservé. Les ajouts au `physicalWorld` doivent être optionnels/additifs et rétrocompatibles; toute migration de sauvegarde doit être explicitement testée avec des snapshots antérieurs. Ne jamais reseeder les items consommés/perdus à l'ouverture ou sur migration.

## Build web et Netlify

`netlify.toml` utilise Node 22.16.0 et npm 10.9.2, lance `npm run build:netlify` et publie `dist`. Le script de release valide la configuration, lance `npm run build` (`tsc -b && vite build`) et vérifie `dist/index.html`. Le dépôt actuel n'a pas de `package-lock.json`; tant que le registre npm n'a pas été accessible, l'installation déterministe via `npm ci` et le build complet restent non certifiés.

## Documentation qui fait foi

- `MEMORY.md` : contexte technique courant uniquement.
- `NEXT_TASK.md` : prochaine tranche, limites et critères.
- `AGENTS.md` : règles de travail des agents.
- `GIT_HISTORY.md` : journal texte consolidé de tous les commits présents dans Git au moment de la dernière génération.
- `PROJECT_AUDIT.md` et `CHECKS.md` : portée auditée et preuves de validation.
- `skills/` : profilage par tâche, skills canoniques, références et modules sources.
- `docs/architecture/`, `docs/adr/`, `docs/game-design/`, `docs/research/` : contrats techniques, décisions, design et recherche.
