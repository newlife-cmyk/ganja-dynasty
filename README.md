# GANJA DYNASTY

**Version courante :** `0.12.3-preview.47`
**Branche de développement :** `feature/playcanvas-engine-migration-preview47-netlify-build-repair`
**Sauvegardes :** `SAVE_VERSION=14` · `physicalWorld.schemaVersion=1`

Ganja Dynasty est un RPG médiéval en monde ouvert, avec construction de village, survie, agriculture, transformation du chanvre, économie locale, ateliers, logistique et simulation de communauté. Les systèmes de simulation et de métier sont indépendants du framerate et du renderer.

## Changement de cette version

La preview.47 est une tranche consacrée à la fiabilité Netlify : base de build explicitement fixée à la racine du dépôt, Node/npm alignés, dépendances directes épinglées, installation des `devDependencies` forcée, lockfile npm v3 exigé et validé contre le manifeste, réparation bornée d'une installation incomplète, compilation TypeScript/Vite, validation de `dist/index.html` puis smoke test du serveur `vite preview` sur les bundles et une route SPA imbriquée.

Le vrai `package-lock.json` ne peut pas être généré dans cette session : le DNS du registre npm échoue (`EAI_AGAIN`). Aucun lockfile artificiel n'est inclus. Sur Netlify, l'installation npm s'exécute avant la commande de build ; le wrapper vérifie ensuite le résultat et réessaie une installation complète avec `--include=dev` si nécessaire.

L'historique Git consolidé reste dans [`GIT_HISTORY.md`](GIT_HISTORY.md), sans rapports redondants par preview. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés.

## Démarrage local

```bash
npm install --include=dev
npm run dev
```

Pour la première installation et génération du lockfile :

```bash
npm install --include=dev --package-lock=true --no-audit --no-fund
npm run build:netlify
```

Après avoir committé le `package-lock.json`, les installations suivantes deviennent reproductibles :

```bash
npm ci --include=dev
npm run build:netlify
```

Le build Netlify exécute `tsc -b && vite build`, exige `dist/index.html` puis lance le vrai serveur Vite preview pour contrôler la page, les bundles JS/CSS et une route SPA imbriquée. Ne pas ouvrir `index.html` directement avec `file://`.

**Après une première installation réussie :** récupérer et committer le `package-lock.json` généré par npm dans le dépôt ; les déploiements suivants utiliseront alors le lockfile et `npm ci`.

**Certification actuelle :** les contrats statiques et le wrapper sont testés ; le build Vite réel, les tests Vitest et le démarrage navigateur ne sont pas certifiés tant qu'une installation npm complète ne peut pas être exécutée. Ne pas assimiler un contrat de configuration à un build réussi.

## Rendu et simulation

- **Renderer production :** Three.js / React Three Fiber / Drei avec Rapier.
- **Renderer expérimental :** PlayCanvas isolé derrière `?renderer=playcanvas-preview`; aucune bascule par défaut avant validation complète des plateformes, performances et fonctionnalités.
- **Simulation :** TypeScript pur et Zustand ; les commandes et transactions métier restent autoritaires. Le HUD et le renderer sont read-only.
- **Navigation :** le graphe routier et A* restent la référence et le fallback.
- **Sauvegarde :** `SAVE_VERSION=14` est préservée ; toute évolution de données doit rester additive et rétrocompatible.

## Reprise de développement

1. Lire [`MEMORY.md`](MEMORY.md), [`NEXT_TASK.md`](NEXT_TASK.md) et [`AGENTS.md`](AGENTS.md).
2. Exécuter `npm run context`, `git status --short --branch` et `git log -5 --oneline`.
3. Résoudre le profil de travail via `skills/TASK_ROUTING.json`, charger tous les skills et modules requis, puis exécuter `npm run check:skills`.
4. Garder toute nouvelle feature gameplay en attente tant que le pipeline Netlify réel n'a pas passé installation, lockfile, build et smoke test.

## Documents de référence

- [`ARCHITECTURE.md`](ARCHITECTURE.md) — carte de l'architecture active.
- [`PROJECT_AUDIT.md`](PROJECT_AUDIT.md) — état du checkup et limites de certification.
- [`CHECKS.md`](CHECKS.md) — preuves de validation.
- [`GIT_HISTORY.md`](GIT_HISTORY.md) — journal texte consolidé des commits.
