# GANJA DYNASTY

**Version courante :** `0.12.3-preview.46`
**Branche de développement :** `feature/playcanvas-engine-migration-preview46`
**Sauvegardes :** `SAVE_VERSION=14` · `physicalWorld.schemaVersion=1`

Ganja Dynasty est un RPG médiéval en monde ouvert, avec construction de village, survie, agriculture, transformation du chanvre, économie locale, ateliers, logistique et simulation de communauté. Les systèmes de simulation et de métier sont indépendants du framerate et du renderer.

## Changement de cette version

La preview.46 ajoute une simulation thermique déterministe au four à chaux : énergie issue des ItemEntity de combustible réellement réservées, humidité/matière sèche, montée en température, calcination, palier, refroidissement et verrou de transfert du quicklime encore chaud. Le lot final conserve une masse et un profil minéral calculés ; l'extinction et le broyage propagent ensuite les masses et profils réels, ce qui ferme le bilan matière au lieu d'imposer les masses nominales du catalogue. Le HUD expose le cycle et les lots en refroidissement. Les tests de chaîne vérifient la sauvegarde additive, l'idempotence, les émissions et les transformations aval.

L'audit de release a également corrigé les dépendances de configuration Vite (plugin React 5 sur Vite 7, types Node), aligné les vérifications de version sur le manifeste courant et ajouté un audit statique des imports externes pour détecter les paquets non déclarés. La configuration Netlify épingle Node/npm et conserve les dépendances de build. L'installation reproductible et le build Vite complet restent à certifier dès que le registre npm sera accessible : aucun lockfile n'est fabriqué à la main. Le checkup a aussi renforcé la validation des imports relatifs et activé la détection des symboles inutilisés dans les modules de simulation.

L'historique de tous les commits reste consolidé dans [`GIT_HISTORY.md`](GIT_HISTORY.md), sans empilement de rapports de release par version.

## Démarrage

```bash
npm install
npm run dev
```

Ne pas ouvrir `index.html` directement avec `file://` : l'application utilise des modules ES, des assets et Vite. Le dépôt ne contient pas encore de `package-lock.json` officiel. Après accès au registre npm, exécuter `npm install`, vérifier et committer le lockfile généré, puis `npm ci`, `npm test` et `npm run build:netlify`. Ne pas déclarer le build certifié tant que TypeScript, Vite, les tests Vitest et le démarrage navigateur n'ont pas réussi.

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
