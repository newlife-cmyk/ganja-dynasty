# Contrôles de qualité — preview.44

## Tests exécutés sur cette tranche

| Commande | Résultat | Portée |
|---|---:|---|
| `npm run check:physical-lime-instrumentation` | PASS · 30 | Tick idempotent, cycle/pauses, vrai lot du four, eau consommée et débit slaker, usure broyeur modélisée, reset maintenance, sauvegarde v14 |
| `npm run check:physical-lime-diagnostics` | PASS · 49 | Projection read-only, buffers/réservations, eau et profil thermique |
| `npm run check:physical-lime-machine-maintenance` | PASS · 74 | Incident, usure machine, réparation et reprise work orders |
| `npm run check:physical-industrial-maintenance-procedures` | PASS · 190 | Pièces, outils, EPI, consignation, compétences et réparations spécialisées |
| `npm run check:physical-lime-industry` | PASS · 117 | Contrats filière chaux |
| `npm run check:physical-lime-fuel-quarantine` | PASS · 95 | Quarantaine combustible |
| `npm run check:physical-lime-field-fuel-integration` | PASS · 44 | Récolte physique jusqu’à la livraison du combustible au four |
| `npm run check:project-regressions` | PASS · 2 219 | Contrats transverses et transpilation syntaxique de 184 fichiers TS/TSX |
| `npm run check:version` / `check:skills` / `check:docs` / `check:netlify-pipeline` / `check:repo-hygiene` | PASS | Version, profil actif, 479 liens, Netlify (17), hygiène (10) |
| `npm run check:simulation-types` | PASS | `tsc --strict` sur tous les modules simulation |
| `npm run check:physical-lime-fuel-treatment` | NON CERTIFIÉ · timeout | Le test long a dépassé la limite dans la séquence combinée ; ne pas compter comme PASS |
| `npm run check:physical-lime-full-chain-integration` | NON CERTIFIÉ · timeout | Dépassement de 120 s en exécution isolée ; ne pas compter comme PASS |

## Contrôles release à rejouer

```bash
npm run check:repo-hygiene
npm run check:skills
npm run check:docs
npm run check:version
npm run check:netlify-pipeline
npm run check:project-regressions
npm run check:physical-lime-instrumentation
npm run check:physical-lime-diagnostics
npm run check:physical-lime-instrumentation
npm run check:physical-industrial-maintenance-procedures
npm run check:physical-lime-machine-maintenance
npm run check:simulation-types
npm run build:netlify
npm test
```

## Limites

L’environnement ne dispose pas des dépendances locales complètes, le ZIP source ne comprend pas de lockfile npm et le registre npm a précédemment échoué sur `EAI_AGAIN`. Le build Vite/Netlify complet et Vitest ne sont pas certifiés avant restauration officielle des dépendances. Aucun lockfile artificiel ne doit être créé. Les mesures de capteurs directs manquantes (température instantanée, pression, fuite, tirage, vibration et tension directes) ne doivent pas être inventées.
