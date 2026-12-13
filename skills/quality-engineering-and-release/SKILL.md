---
name: quality-engineering-and-release
description: "Définit les tests, validations statiques et runtime, mesures de performance, rapports et archives de livraison de GANJA DYNASTY. À utiliser avant de déclarer une tâche terminée."
---

# Qualité, vérification et release

## Niveaux de preuve

Distinguer analyse statique, typecheck, tests unitaires, intégration ledger, simulation longue, build, navigateur/runtime, validation visuelle et profilage GPU. Un niveau inférieur ne prouve pas les niveaux supérieurs.

## Base vérifiée documentairement

Lors de la refonte documentaire du 9 décembre 2026, les contrôles autonomes suivants ont passé : environnement Node 22.16.0, validateurs textiles (33 assertions), index stock atelier (12), copie ledger (25), export régional (56), sélection ledger atelier (52), TypeScript simulation strict, validation structure GLB. Vitest complet, build Vite et navigateur/WebGL n'ont pas été exécutés, car `node_modules/` et le lockfile sont absents de l'archive auditée.

Toujours consulter `../../CHECKS.md` pour le dernier enregistrement, et relancer les tests ciblés avant de modifier les systèmes concernés.

## Commandes

- `node tools/check-environment.mjs`
- `node tools/validate-agent-skills.mjs`
- `node tools/verify-textile-chain.mjs`
- `node tools/verify-workshop-physical-stock-index.cjs`
- `node tools/verify-ledger-copy-on-write.cjs`
- `node tools/verify-regional-physical-exports.mjs`
- `node tools/verify-workshop-ledger-selection.mjs`
- `npm run check:simulation-types`
- `python tools/validate_village_assets.py`
- `npm test` et `npm run build` seulement lorsque dépendances/lockfile sont résolus.

## Release

Vérifier version source, sauvegardes, tests, runtime, assets, archive et SHA-256. Exclure node_modules, dist et caches. Un fichier `.sha256` doit être recalculé sur l'archive finale. Ne jamais dire qu'une fonctionnalité, une image ou un test existe sans preuve directement liée à l'artefact livré.

## Tests d'intégrité du monde physique

Une feature qui touche à un item doit tester identité, parent unique, quantité, masse/volume, propriétaire, déplacement et save/reload. Un job doit tester réservations, outils, transport, blocages et reprise. Une chaîne économique doit tester bilans d'entrée/sortie, coproduits et monnaie. Vérifier le renderer en projection sans mutation d'autorité. Lire les contrats backend/objets avant la matrice de tests.

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Les tests de release vérifient identité unique, conservation, retries, save/reload, accès, capacités, LOD et renderer désactivé sur chaque verticale physique.
