# Contrôles de qualité — preview.43

## Contrats rapides

| Commande | Résultat relevé | Portée |
|---|---:|---|
| `npm run check:repo-hygiene` | PASS · 10 | Absence des anciens rapports et présence du journal Git unique |
| `npm run check:skills` | PASS | Registre skills, modules, reçus et profil actif |
| `npm run check:version` | PASS · 5 | Version app / contrat runtime / sauvegarde |
| `npm run check:netlify-pipeline` | PASS · 17 | Configuration Node/npm, Netlify, wrapper, SPA, caches et rapport build |
| `npm run check:netlify-fixes` | PASS · 11 | Régressions historiques Netlify |
| `npm run check:physical-industrial-maintenance-procedures` | PASS · 190 | Pièces, outils, EPI, consignation et réparations des machines |
| `npm run check:physical-lime-machine-maintenance` | PASS · 74 | Usure, incident, maintenance et reprise des ordres |
| `npm run check:physical-lime-diagnostics` | PASS · 49 | Projection read-only, réservations, eau slaker, thermique et sauvegarde |
| `npm run check:project-regressions` | PASS · 2 210 | Régressions transverses et transpilation syntaxique de 183 TS/TSX |
| `npm run check:simulation-types` | PASS | TypeScript strict sur modules simulation |

## Contrôles à rejouer lors d'une release

```bash
npm run check:repo-hygiene
npm run check:skills
npm run check:docs
npm run check:version
npm run check:netlify-pipeline
npm run check:physical-industrial-maintenance-procedures
npm run check:physical-lime-machine-maintenance
npm run check:physical-lime-diagnostics
npm run check:simulation-types
npm run build:netlify
npm test
```

## Limites connues

Le ZIP d'entrée ne contient ni `package-lock.json` ni `node_modules`. La restauration npm a rencontré `EAI_AGAIN` (registre inaccessible) et l'installation hors ligne ne disposait pas du cache. Le vrai `npm run build:netlify` a été essayé : le contrat de configuration passe, puis le préflight échoue en code 2 car les dépendances TypeScript/Vite/plugin React ne sont pas présentes dans `node_modules`; la compilation `tsc -b && vite build` n'a pas démarré. Les assertions ciblées et le TypeScript simulation sont exécutés, mais le build complet Vite, l'ensemble Vitest, le rendu navigateur/WebGL et le déploiement Netlify ne doivent pas être annoncés comme réussis avant une exécution réelle. Le wrapper Netlify écrit un diagnostic dans `reports/` au moment du build et vérifie que `dist/index.html` existe.
