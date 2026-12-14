# Release du jeu navigateur

Avant release, confirmer version/commit, lockfile, audit dépendances, typecheck, tests, build Netlify et smoke HTTP/SPA. Puis runtime navigateur sur scénario critique et contrôle des erreurs réseau/console.

Vérifier assets/licences, routes SPA, headers/cache, compression, taille bundles, fallback WebGPU/WebGL2, chargement à froid et après cache, sauvegarde/reprise, mobile/desktop, mémoire et stabilité.

Un build local réussi n'est pas un déploiement. Un smoke local n'est pas une validation Netlify hébergée. Ne publie pas et ne change pas le domaine sans l'autorisation requise. Ne tague pas une preview sur un test partiel.
