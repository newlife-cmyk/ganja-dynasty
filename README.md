# GANJA DYNASTY

**Version applicative :** `0.12.3-preview.47`  
**Sauvegardes :** `SAVE_VERSION=14` · `physicalWorld.schemaVersion=1`  
**Moteur cible :** PlayCanvas Engine 2.24.4  
**Branche de migration :** `feature/playcanvas-production-migration`

Ganja Dynasty est un RPG/colony-sim médiéval 3D dans le navigateur : aventure third-person, survie, agriculture et filières complètes du chanvre, artisanat, construction, économie, logistique et communauté autonome. L'ambition est profonde et systémique : chaque personne, bâtiment, matériau, trajet et stock doit avoir une utilité cohérente et des conséquences visibles.

## Architecture et autorité

Le code TypeScript/Zustand et les commandes de simulation possèdent l'état métier. React possède l'interface. Three/R3F/Rapier restent le runtime de référence/rollback et le renderer par défaut. PlayCanvas 2.24.4 est la cible stratégique en cours de migration, mais ne devient pas le défaut avant que toutes les portes de parité de l'ADR 0004 soient PASS.

Les sauvegardes restent en v14. Aucune mutation de stock, job, transaction, ItemEntity, production, récolte ou progression ne peut être effectuée par le renderer ou une animation.

## Point d'entrée pour développeurs et agents

- **[Système de production IA intégré](ai/production-control/README.md)** — manuel opératoire, prompts Codex, découverte des outils, sécurité, orchestration, mémoire, modèles et scripts. Le ZIP utilisateur v3 a été intégré au dépôt ; il n'est pas requis.
- **[Règles AGENTS](AGENTS.md)** — invariants et workflow obligatoires.
- **[Mémoire courante](MEMORY.md)** et **[prochaine tranche](NEXT_TASK.md)** — état réel et unique prochaine tâche.
- **[Index des 40 Skills métier](skills/README.md)** — routage par profils via `skills/TASK_ROUTING.json`.
- **[Documentation](docs/README.md)** — architecture, design, ADR, recherche et qualité.

## Démarrage local

```bash
npm ci --include=dev
npm run dev
```

Pour ouvrir la route de migration PlayCanvas, ajouter `?renderer=playcanvas-preview`.

## Contrôles principaux

```bash
npm run context
npm run doctor:agent
npm run check:production-control
npm run check:skills
npm run check:docs
npm test -- --reporter=dot
npx tsc -b --pretty false
npm run build:netlify
```

Les workflows dédiés :
- `.github/workflows/playcanvas-production-migration.yml`
- `.github/workflows/playcanvas-player-runtime.yml`

Un build local, un smoke HTTP, un test Chromium/SwiftShader, un test GPU matériel et un déploiement Netlify hébergé sont des preuves distinctes. Voir `CHECKS.md` pour les résultats datés et leurs limites.

## Règle de développement

Travailler par tranches verticales terminées : contrat → test RED/reproduction → implémentation → tests → runtime/playtest → documentation et mémoire → diff → commit. Ne pas démarrer une autre tranche tant que celle en cours n'est pas terminée ou explicitement bloquée.
