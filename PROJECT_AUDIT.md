# Audit de projet — preview.43

## Résumé

La base applicative est `0.12.3-preview.43`. Le travail courant ajoute un diagnostic industriel dérivé du `PhysicalWorldState` et renforce la chaîne de build Netlify. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés. Le renderer de production est toujours Three.js/R3F/Drei/Rapier; PlayCanvas reste un laboratoire accessible explicitement.

## Nettoyage du dépôt

- Les `BUILD_REPORT-*`, `RELEASE_NOTES-*`, anciens `CHANGELOG` et artefacts de vérification/release périmés ont été retirés du répertoire de travail. Leur historique de suivi reste consultable dans `.git` et le journal texte consolidé `GIT_HISTORY.md`.
- Les archives de skills historiques sont conservées car des skills canoniques les référencent encore. Les documents d'architecture, ADR, design et recherche actifs sont conservés.
- Audit du graphe statique `src/` : les fichiers non atteints depuis l'entrée web comprennent principalement des tests Vitest auto-découverts et deux modules employés par des outils/tests (`materialLots.ts`, `workshopYardActivity.ts`). Aucun module de gameplay n'a été supprimé sur ce seul critère. Les points d'entrée dynamiques et usages outillés empêchent de conclure à une suppression sûre sans analyse plus profonde.
- Aucun nettoyage destructif du code legacy n'est justifié par les preuves disponibles. Les systèmes legacy encore utilisés par UI, save, tests ou scripts sont préservés.

## Diagnostic industriel preview.43

Le module `src/simulation/physicalLimeDiagnostics.ts` est une projection pure/read-only. Il calcule les taux de remplissage sur données réelles en incluant les réservations de production et de transport, les réserves d'eau disponibles pour le slaker en respectant les réservations et le plancher partagé, le profil thermique du dernier lot réellement cuit, la condition des machines, les incidents, ordres stoppés et maintenances bloquées. Le HUD expose les mesures non instrumentées sans créer de fausses lectures. Le vérificateur dédié passe avec 49 assertions.

## Netlify / limites build

`netlify.toml` fixe Node `22.16.0` et npm `10.9.2`, publie `dist`, exécute `npm run build:netlify`, configure le cache immutable des assets et la revalidation du HTML, et conserve le fallback SPA. Le wrapper exécute le build TypeScript/Vite et refuse de marquer le rapport réussi si `dist/index.html` manque. Le contrat statique passe avec 17 assertions.

Le ZIP de base ne comprenait pas `package-lock.json` et ne contenait pas `node_modules`. La tentative `npm install` a échoué sur `EAI_AGAIN` au registre npm; l'installation hors ligne a échoué faute de cache. Aucun lockfile artificiel n'a été fabriqué. Le vrai `npm run build:netlify` a ensuite passé le contrat statique puis échoué au préflight (code 2) faute de TypeScript, Vite et du plugin React dans `node_modules`; `tsc -b && vite build` n'a donc pas démarré. Vitest, navigateur/WebGL et déploiement Netlify réel restent non certifiés. Le pipeline est prêt à être exécuté par Netlify après son étape d'installation automatique, mais le build hébergé reste à valider.

## Preuves effectuées

- `npm run check:repo-hygiene` — PASS (10 assertions).
- `npm run check:skills` — PASS.
- `npm run check:docs` — PASS (476 liens locaux, 335 fichiers Markdown, 0 cassé).
- `npm run check:version` — PASS (5 assertions).
- `npm run check:netlify-pipeline` — PASS (17 assertions).
- `npm run check:netlify-fixes` — PASS (11 assertions).
- `npm run check:physical-industrial-maintenance-procedures` — PASS (190 assertions).
- `npm run check:physical-lime-machine-maintenance` — PASS (74 assertions).
- `npm run check:physical-lime-diagnostics` — PASS (49 assertions).
- `npm run check:project-regressions` — PASS (2 210 assertions; 183 fichiers TS/TSX transpiled sans erreur de syntaxe).
- `npm run build:netlify` — PRÉFLIGHT EXÉCUTÉ, échec attendu faute des dépendances locales; `tsc`/Vite non exécutés.
- `npm run check:simulation-types` — PASS avec TypeScript disponible globalement.
- `npm run build`, Vitest complet et WebGL réel — NON EXÉCUTÉS / NON CERTIFIÉS, dépendances absentes.
