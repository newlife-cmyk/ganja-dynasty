# Prochaine tranche — Ganja Dynasty

## Base actuelle

- Version de travail : `0.12.3-preview.47`.
- Branche : `feature/playcanvas-engine-migration-preview47-netlify-build-repair`.
- Base applicative : preview.46 ; changements de déploiement isolés de tout nouveau système de gameplay.
- Sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`, inchangées.
- Renderer de production : Three.js/R3F/Drei/Rapier ; PlayCanvas reste expérimental et opt-in.

## Preview.47 — fiabilisation Netlify

1. `netlify.toml` fixe `base = "."`, `command = "npm run build:netlify"` et `publish = "dist"` pour empêcher un ancien base directory dans la configuration du site de déplacer le build hors de la racine du dépôt.
2. Node `22.16.0` et npm `10.9.2` sont alignés entre `.nvmrc`, `engines`, `packageManager` et `netlify.toml`.
3. Toutes les versions directes de `dependencies` et `devDependencies` sont épinglées exactement. Vite `7.3.8`, Vitest `3.2.7` et `@vitejs/plugin-react` `5.2.0` restent sur une combinaison compatible Vite 7.
4. `NPM_FLAGS=--include=dev` et `NPM_CONFIG_INCLUDE=dev` empêchent l'omission des outils de build. `.npmrc` exige un lockfile, l'engine Node supporté et les sauvegardes de dépendances exactes.
5. Le wrapper contrôle les fichiers, Node/npm, tous les paquets directs installés et le lockfile npm v3 contre le manifeste. Sur Netlify, il lance une installation bornée à 180 secondes avec `--include=dev` et `--package-lock=true` si le lockfile ou des paquets manquent.
6. Le build est considéré valide seulement après lockfile npm v3 cohérent, `tsc -b`, `vite build`, présence de `dist/index.html`, puis smoke test du vrai serveur `vite preview` sur la page, les assets JS/CSS et une route SPA profonde. Le wrapper utilise `npm ci` si le lockfile est valide et tente `npm install` s’il manque ou est périmé.

## Limite de certification — registre npm indisponible

Le DNS du registre `registry.npmjs.org` échoue (`EAI_AGAIN`) dans l'environnement de travail et le cache npm local ne contient pas les dépendances du projet. Il est donc impossible ici de générer un lockfile réel, de faire `npm ci`, d'exécuter Vitest/TypeScript/Vite ou de lancer un runtime WebGL. Aucun `package-lock.json` factice n'est livré. Le contrat et le wrapper sont testés, mais la release ne doit pas être présentée comme un build Netlify réussi avant une installation réelle et un build/smoke test verts.

## Prochaine tranche après certification

1. Depuis Netlify ou une machine avec accès au registre, lire le log de la phase `Installing dependencies` et obtenir un `package-lock.json` npm v3 généré par `npm install`, puis le committer afin que les déploiements suivants puissent utiliser `npm ci`.
2. Exécuter `npm ci`, `npm test`, `npm run build:netlify`; récupérer les éventuelles erreurs TypeScript/Vite restantes.
3. Déployer une preview et ouvrir le jeu dans Chrome/Firefox avec WebGL2 ; vérifier console, assets, sauvegarde, HUD, navigation et chargement de Basse-Rive.
4. Une fois le pipeline fiable, reprendre la tranche hydraulique/chaleur du slaker/four, instrumentation du concasseur et concurrence multi-machines.

## Skills

Pour cette tranche, utiliser le profil `netlify-build-reliability` dans `skills/TASK_ROUTING.json`. Vérifier `npm run check:skills` et garder le journal texte unique dans `GIT_HISTORY.md`.
