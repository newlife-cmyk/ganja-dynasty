# Contrôles de qualité — preview.45

## Tests exécutés

| Commande | Résultat | Portée |
|---|---:|---|
| `npm run check:physical-industrial-preventive-maintenance` | PASS · 76 | Quatre seuils, usure du roulement/courroie, incidents idempotents, inventaires réels, readiness, priorité, fenêtre sûre, commande manuelle bloquée, fin du work order déjà engagé, transport et réparation préventive physique du four, sauvegarde JSON |
| `npm run check:physical-lime-machine-maintenance` | PASS · 79 | Panne dure du concasseur, pause/réservations, maintenance et reprise des ordres |
| `npm run check:physical-industrial-maintenance-procedures` | PASS · 190 | Procédures distinctes four/slaker/broyeur, pièces, outillage, compétences, EPI, consignation et stock fini |
| `npm run check:physical-lime-diagnostics` | PASS · 49 | Projection read-only et instrumentation des quatre machines |
| `npm run check:physical-lime-instrumentation` | PASS · 30 | Ticks, cycle four, eau consommée slaker, usure broyeur, reset maintenance, compatibilité v14 |
| `npm run check:physical-world-commands` | PASS · 143 | Commandes physiques, erreurs et transactions de travail |
| `npm run check:simulation-types` | PASS | `tsc --strict` sur tous les modules simulation |
| `npm run check:version` | PASS · 6 | Package, version runtime, bootstrap, HUD, benchmark, titre index.html |
| `npm run check:physical-lime-industry` | PASS · 117 | Filière industrielle de la carrière à la chaux et aux dérivés |
| `npm run check:project-regressions` | PASS · 2 227 | Invariants transversaux et transpilation de 184 fichiers TS/TSX |
| `npm run check:skills` | PASS | 39 skills canoniques, 60 modules fusionnés, profil actif chargé |
| `npm run check:docs` | PASS | 481 liens locaux, 0 lien cassé |
| `npm run check:repo-hygiene` | PASS · 10 | Hygiène du dépôt et documentation active |
| `npm run check:netlify-pipeline` | PASS · 17 | Configuration et contrat Netlify (pas la compilation Vite) |

## Contrôles release à exécuter après finalisation

```bash
npm run check:repo-hygiene
npm run check:skills
npm run check:docs
npm run check:version
npm run check:netlify-pipeline
npm run check:project-regressions
npm run check:physical-industrial-preventive-maintenance
npm run check:physical-industrial-maintenance-procedures
npm run check:physical-lime-machine-maintenance
npm run check:physical-lime-diagnostics
npm run check:physical-lime-instrumentation
npm run check:simulation-types
npm run build:netlify
npm test
```

## Limites et statut

Les dépendances complètes ne sont pas installées dans cet environnement et aucun `package-lock.json` officiel n’est présent. `npm run build:netlify` a été exécuté : le contrôle de configuration passe (17 assertions), puis le préflight arrête le build car `node_modules/typescript/bin/tsc`, `node_modules/vite/bin/vite.js` et `node_modules/@vitejs/plugin-react/package.json` sont absents. Le registre npm n’a pas été accessible lors des tentatives précédentes (`EAI_AGAIN`). Le build Netlify complet et le déploiement réel restent donc **non certifiés**. Ne pas créer un lockfile artificiel.

Les tests longs de toute la filière chaux ne sont pas relancés dans cette tranche ; aucun PASS n'est revendiqué pour ces tests. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` sont conservés.
