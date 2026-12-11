# AI handoff — point d'entrée de reprise

**Version de travail :** `0.12.3-preview.11`. **Statut :** préchargement de session et réorganisation documentaire présents dans l'arbre de travail ; build TypeScript/Vite et test navigateur non exécutés dans cette tranche.

## Démarrage rapide
- Lire `MEMORY.md` puis `NEXT_TASK.md`.
- Exécuter `npm run context` et `git status --short`.
- Lire `AGENTS.md` ; charger seulement les Agent Skills utiles.
- Lire les fichiers de code identifiés par `git diff --name-only HEAD` et leurs tests.

## Réalité actuelle
Le stack reste React 19 / TS / Vite / Three 0.186 / R3F 9 / Drei 10 / Rapier / Zustand. La simulation inclut économie régionale, ateliers, commandes persistantes, emploi et trajets autonomes, stock physique encore partiel. Deux zones sont préchargées (`serre7`, `zone_verte`). Voir `MEMORY.md` pour les métriques et risques détaillés.

## Préchargement preview.11
`main.tsx` démarre `preloadGameSession()` avant la racine React. Trois pistes concurrents : modules des deux zones ; cache Drei/Three de 24 textures externes et modèle GLB (24 images embarquées) ; logo SVG décodé et polices. Le Canvas reste absent tant que les ressources n'ont pas réussi ou que le joueur n'a pas explicitement choisi le mode dégradé. Shaders compilés par `compileAsync`, quatre frames réelles avant les commandes.

Le cache est en mémoire pour la durée de la page, pas offline. Le WebGL context peut toujours être refusé ponctuellement par Firefox/driver. Le rapport preview.10 montre 49.9 FPS moyens, mais le renderer reporte encore DPR 1.3 avec tier adaptatif low ; ne pas prétendre que c'est résolu sans nouvelle capture.

## Priorité immédiate
Voir `NEXT_TASK.md`. Ne pas démarrer une refonte Recast ou un nouveau moteur avant benchmark. Conserver A* et ses tests. Préserver les données de sauvegarde et le flux d'emploi autonome.
