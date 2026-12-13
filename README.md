# GANJA DYNASTY

**Version courante :** `0.12.3-preview.45`
**Branche de développement :** `feature/playcanvas-engine-migration-preview45`
**Sauvegardes :** `SAVE_VERSION=14` · `physicalWorld.schemaVersion=1`

Ganja Dynasty est un RPG médiéval en monde ouvert, avec construction de village, survie, agriculture, transformation du chanvre, économie locale, ateliers, logistique et simulation de communauté. Les systèmes de simulation et de métier sont indépendants du framerate et du renderer.

## Changement de cette version

La preview.45 ajoute la maintenance préventive autonome des quatre machines industrielles : inspections idempotentes, fenêtres sûres qui laissent finir le work order engagé, blocage des nouveaux ordres, priorités correctives/préventives, seuils composants sur l’usure du roulement et de la courroie du broyeur, préparation des pièces depuis les stocks réels et réparations physiques. La preview.44 avait ajouté une instrumentation persistée des cycles industriels : le four rattache la durée active du cycle et le profil thermique au véritable lot de chaux vive produit, le slaker calcule son débit à partir de l'eau réellement consommée et du temps de cycle, et le broyeur suit un modèle d'usure indépendant pour le roulement et la courroie. Le HUD distingue les valeurs du procédé, les estimations du modèle d'usure et les capteurs directs encore absents. La preview.43 avait introduit le tableau read-only des quatre machines, leurs buffers, réservations et besoins en eau.

La même version met au propre le dépôt : les anciens rapports et notes de release redondants sont retirés du répertoire courant, l'historique Git est consolidé dans [`GIT_HISTORY.md`](GIT_HISTORY.md), et le pipeline Netlify est contrôlé avant compilation. Les commits restent disponibles dans `.git`.

## Démarrage

```bash
npm install
npm run dev
```

Ne pas ouvrir `index.html` avec `file://` : l'application utilise des modules ES, des assets et Vite. Le dépôt ne contient actuellement pas de `package-lock.json` ; l'installation Netlify doit donc résoudre les dépendances à partir de `package.json`. Ne pas déclarer le build certifié tant que le vrai `npm run build:netlify` n'a pas réussi.

## Rendu et simulation

- **Renderer production :** Three.js / React Three Fiber / Drei avec Rapier.
- **Renderer expérimental :** PlayCanvas isolé derrière `?renderer=playcanvas-preview`; aucune bascule par défaut avant validation complète des plateformes, performances et fonctionnalités.
- **Simulation :** TypeScript pur et Zustand; les commandes et transactions métier ne doivent pas être prises en charge par React ou les callbacks de rendu.
- **Navigation :** le graphe routier et A* restent la référence et le fallback.
- **Sauvegarde :** `SAVE_VERSION=14` est préservé; les évolutions doivent rester additives et rétrocompatibles.

## Reprise de développement

1. Lire [`MEMORY.md`](MEMORY.md), [`NEXT_TASK.md`](NEXT_TASK.md) et [`AGENTS.md`](AGENTS.md).
2. Exécuter `npm run context`, `git status --short --branch` et `git log -5 --oneline`.
3. Résoudre le profil de travail via `skills/TASK_ROUTING.json`, charger tous les skills et modules requis, puis exécuter `npm run check:skills`.
4. Ne modifier que les contrats, modules et tests concernés; mettre à jour les documents vivants et `GIT_HISTORY.md` lors de la release.

## Documents de référence

- [`ARCHITECTURE.md`](ARCHITECTURE.md) — carte de l'architecture active.
- [`PROJECT_AUDIT.md`](PROJECT_AUDIT.md) — portée vérifiée, risques et limites de build.
- [`CHECKS.md`](CHECKS.md) — preuves de validation.
- [`GIT_HISTORY.md`](GIT_HISTORY.md) — journal texte consolidé des commits.
- [`docs/adr/0004-playcanvas-renderer-migration.md`](docs/adr/0004-playcanvas-renderer-migration.md) — critères de migration du renderer.
- [`docs/adr/0006-authoritative-physical-world-backend.md`](docs/adr/0006-authoritative-physical-world-backend.md) — backend physique autoritaire.
- [`docs/architecture/world-item-automation-matrix.md`](docs/architecture/world-item-automation-matrix.md) — flux de matières et automatisations.
- [`docs/architecture/physical-industrial-maintenance-resilience.md`](docs/architecture/physical-industrial-maintenance-resilience.md) — maintenance des ateliers de chaux.
- [`docs/research/browser-open-world-engine-review-2026-12.md`](docs/research/browser-open-world-engine-review-2026-12.md) — étude des moteurs 3D web.
- [`AI_PRODUCTION_PACK.md`](AI_PRODUCTION_PACK.md) — vision, prompts et outils pour les agents de développement.
- [`skills/README.md`](skills/README.md) — registre des compétences.

Instrumentation industrielle : [contrat de télémétrie physique](docs/architecture/physical-lime-instrumentation.md).
