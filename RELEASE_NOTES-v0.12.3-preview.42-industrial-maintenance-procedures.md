# Ganja Dynasty — v0.12.3-preview.42

## Procédures industrielles spécialisées

- Étend la maintenance physique du concasseur au four, au slaker et au broyeur.
- Ajoute les pièces de rechange spécifiques comme vrais `ItemEntity` issus d'un magasin fini provisionné une seule fois : brique réfractaire, joint de porte, joint hydraulique, pale d'agitateur, axe et courroie.
- Chaque intervention exige l'outil adapté, une compétence minimale et une procédure de sécurité/consignation avec kit EPI réutilisable.
- Le dispatcher livre les pièces exactes au banc par A*. Le mécanicien réserve et transporte les objets, exécute les phases tick-based, consomme les pièces atomiquement et restitue outil et kit.
- Ajoute les projections du magasin de maintenance, son niveau de stock et les informations de procédure dans le HUD et sur les machines.
- Les jobs restent compatibles avec les champs scalaires de pièces de la preview.41. Les tableaux multi-pièces et réservations sont additifs.
- Aucun réapprovisionnement automatique : les pièces consommées ou perdues ne sont pas recréées.

## Compatibilité et validation

- `package.json`: `0.12.3-preview.42`.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.
- Maintenance du concasseur : 74 assertions.
- Procédures spécialisées four/slaker/broyeur : 190 assertions.
- Reconstruction ciblée : 2 210 assertions ; transpilation de 182 fichiers TS/TSX.
- TypeScript strict simulation : PASS ; contrat de version : 5/5.
- Limite : Vitest complet, build Vite/Netlify et runtime navigateur/WebGL non certifiés dans l'environnement utilisé, faute des dépendances/runtime nécessaires.

## Suite prévue — preview.43

Diagnostic réel par sous-système, pannes corrélées aux mesures et buffers, file multi-mécaniciens, affectation selon compétences/disponibilités, maintenance préventive et concurrence de réservations.
