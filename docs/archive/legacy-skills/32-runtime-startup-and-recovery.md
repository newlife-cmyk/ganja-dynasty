# SKILL 32 — Démarrage, chargement des assets et récupération runtime

## Objectif
Éviter l'écran vide au démarrage, isoler les erreurs d'assets et rendre les erreurs de zone diagnostiquables.

## Contrats
- Le jeu doit être servi par Vite/HTTP. Ne jamais présenter `index.html` ouvert avec `file://` comme méthode de lancement prise en charge.
- Toute ressource GLB chargée par Suspense doit avoir une frontière locale avec un fallback visible et à la même échelle/collision que l'asset final.
- L’initialisation WASM de Rapier doit être sous un Suspense avec un fallback visible, limité au sous-arbre physique. Il ne faut jamais utiliser `fallback={null}`.
- Chaque chargeur GLB doit avoir son Suspense/ErrorBoundary local avec fallback, afin que le chargement d’une maison ne suspende pas tout le moteur.
- Aucun `useGLTF.preload()` global ne doit bloquer le montage du joueur, de la caméra ou de la physique.
- Les matériaux/ressources partagés sont soit conservés hors cycle de disposal, soit créés par instance et détruits avec celle-ci. Ne jamais combiner `dispose={null}` avec des matériaux temporaires non partagés qui ne seront jamais libérés.
- La scène active est isolée par une ErrorBoundary dans le Canvas. Une erreur de ville doit afficher le message et offrir une sortie vers une zone sûre.
- L'erreur de montage React globale et l'indisponibilité WebGL doivent avoir des messages séparés.
- Le lanceur ne doit ouvrir le navigateur qu'après le démarrage du serveur Vite (`vite --open`).
- L'installation est considérée terminée uniquement si le binaire Vite est disponible, pas simplement si le dossier `node_modules` existe.

## Vérifications avant livraison
- [ ] `package.json` est valide et les versions moteur sont cohérentes.
- [ ] Tous les imports locaux existent.
- [ ] Le GLB principal est accessible dans `public/` et possède un en-tête glTF 2.0 valide.
- [ ] Tous les chargements GLB disposent d'un Suspense/ErrorBoundary local.
- [ ] Aucune ErrorBoundary de scène n'est déclarée sans être utilisée.
- [ ] `npm run build` passe après `npm install`.
- [ ] `npm test` passe.
- [ ] Lancement avec `LANCER-JEU.bat` / `LANCER-JEU.sh` dans un navigateur réel.
- [ ] Le démarrage et le passage Serre 7 → Basse-Rive → retour sont testés, console ouverte.

## Diagnostic
Si l'utilisateur voit encore une panne : relever le message du panneau d'erreur, la console navigateur, le navigateur/OS et vérifier que le serveur Vite sert les fichiers `public/models/` avec un statut HTTP 200.
