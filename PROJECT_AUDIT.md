# Audit de projet — preview.45

## Résumé

La base applicative est `0.12.3-preview.45`. Cette tranche ajoute la maintenance préventive autonome des quatre machines industrielles de la filière chaux. Les fenêtres de service reposent sur la condition agrégée de chaque machine ; le broyeur dispose en plus de seuils dédiés au roulement (78 %) et à la tension de courroie (88 %), calculés par le modèle d’usure persisté. Une recommandation n’interrompt jamais un work order engagé, mais bloque les nouveaux ordres manuels et automatiques. Le dispatch physique, les réservations, les compétences, les outils, la consignation/EPI et les réparations existantes sont réutilisés.

`SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` sont inchangés. Aucun stock, item, capteur ou mesure instantanée fictif n’est ajouté. Le renderer de production reste Three.js/R3F/Drei/Rapier ; PlayCanvas demeure une preview opt-in.

## Systèmes préservés

- Items physiques, ownership et réservations uniques ; pas de clone de pièces pendant le dispatch.
- Transport des pièces par les jobs de hauling et le pathfinding A* existants.
- Procédures correctives spécifiques au four, au slaker, au broyeur et au concasseur.
- Sauvegardes historiques v14 sans nouveau champ racine ni migration.
- Télémétrie de la preview.44 : profil de lot du four, eau consommée/débit du slaker et modèle d’usure roulement/courroie du broyeur.
- Historique Git conservé dans un seul `GIT_HISTORY.md`, sans rapports de release redondants par preview.

## Validation preview.45

| Vérification | Résultat constaté |
|---|---:|
| Maintenance préventive | PASS — 76 assertions |
| Maintenance corrective des machines | PASS — 79 assertions |
| Procédures industrielles spécialisées | PASS — 190 assertions |
| Diagnostics industriels | PASS — 49 assertions |
| Instrumentation industrielle | PASS — 30 assertions |
| Commandes du monde physique | PASS — 143 assertions |
| Contrat Netlify | PASS — 17 assertions de configuration |
| Filière chaux | PASS — 117 assertions |
| Typage strict des modules simulation | PASS |
| Contrat de version | PASS — 6/6 |
| Hygiène du dépôt | PASS — 10 assertions |
| Skills | PASS — 39 skills canoniques, 60/60 modules fusionnés, profil actif 11/16 |
| Liens documentaires | PASS — 481 liens locaux, 0 cassé |
| Régressions transverses | PASS — 2 227 assertions, 184 fichiers TS/TSX |

Les tests ciblés prouvent les seuils de maintenance, le déclenchement composant du broyeur, l’idempotence, les stocks finis, les transports, la fin du work order courant, le blocage de nouveaux ordres, la réparation physique et la validation de sauvegarde. Le contrôle `npm run check:netlify-pipeline` passe 17 assertions de configuration. Le lancement de `npm run build:netlify` a été tenté ; son préflight échoue car `node_modules` et les trois dépendances build (TypeScript, Vite, plugin React) sont absents. La compilation Vite réelle reste non certifiée.

## Netlify et limites environnementales

Le projet contient le contrat Netlify et ses contrôles de configuration. Le dossier de travail ne contient ni `node_modules` ni lockfile officiel. Les précédentes tentatives d’accès au registre npm ont échoué avec `EAI_AGAIN`. Ne pas créer de `package-lock.json` artificiel et ne pas déclarer le build Vite complet réussi avant `npm ci`, `tsc -b`, `vite build`, les tests Vitest et un contrôle navigateur/WebGL sur un environnement disposant des dépendances.
