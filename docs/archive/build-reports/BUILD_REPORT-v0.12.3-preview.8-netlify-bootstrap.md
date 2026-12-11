# Ganja Dynasty v0.12.3-preview.8 — Netlify build bootstrap

## Objectif

Le déploiement échouait avant le démarrage du jeu : les diagnostics F8/runtime ne peuvent donc pas s'exécuter. Cette version ajoute un diagnostic de build côté Node, exécuté avant `tsc -b && vite build`.

## Changements

- Ajout de `netlify.toml` avec commande de build explicite, publication de `dist` et version Node 22.16.0.
- Ajout de `.nvmrc` pour aligner les environnements locaux et Netlify.
- Ajout de `npm run build:netlify` et `scripts/netlify-build.mjs`.
- Le wrapper vérifie les fichiers de configuration et la présence de TypeScript/Vite, puis exécute le build original sans désactiver les règles TypeScript.
- En cas d'échec après le lancement du wrapper, il écrit `reports/netlify-build-report.json` et `reports/netlify-build.log`, et imprime un bloc JSON balisé dans les logs Netlify.
- Version package mise à jour en `0.12.3-preview.8`.

## Limites de validation

Les dépendances ne pouvaient pas être téléchargées dans l'environnement de préparation (échec DNS `EAI_AGAIN` vers registry.npmjs.org). Le build TypeScript/Vite complet n'a donc pas été exécuté ici. Les vérifications statiques de la configuration et du wrapper sont effectuées séparément.

## Important

Le wrapper ne peut pas produire de rapport si Netlify échoue avant d'exécuter la commande, notamment pendant le clonage du dépôt ou l'installation npm. Dans ce cas, le diagnostic est dans les étapes précédentes des logs Netlify, pas dans le runtime du jeu.
