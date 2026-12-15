---
name: quality-engineering-and-release
description: "Définit les tests, validations statiques et runtime, mesures de performance, rapports et archives de livraison de GANJA DYNASTY. À utiliser avant de déclarer une tâche terminée."
---

# Qualité, vérification et release

## Niveaux de preuve

Distinguer analyse statique, typecheck, tests unitaires, intégration ledger, simulation longue, build, navigateur/runtime, validation visuelle et profilage GPU. Un niveau inférieur ne prouve pas les niveaux supérieurs.

## Source de vérité des preuves

Consulter `../../CHECKS.md` et le commit Git courant pour le dernier état. Ne jamais conserver ici un tableau de résultats qui deviendra obsolète. Chaque preuve doit identifier le commit, la commande exacte, l'environnement, le statut et les limites.

Les anciens résultats du 9 décembre 2026 restent dans l'historique Git ou les sections explicitement historiques de `CHECKS.md`. Ils ne décrivent pas le HEAD actuel.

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


## Conception de tests gameplay et playtests navigateur — fusion du pack GPT

### Tests ciblés

1. Nommer l'invariant ou le comportement précis.
2. Construire la fixture la plus petite possible avec seed/données déterministes.
3. Définir état initial, action, résultat attendu, timeout et motif d'échec.
4. Tester les limites pertinentes : stock nul, capacité pleine, destination invalide, interruption, réservations simultanées, asset absent et reload.
5. Préférer tests purs pour économie, scoring IA, graphe et migration ; utiliser l'intégration pour deux ou trois systèmes qui collaborent.
6. Réserver les simulations mondiales aux jalons et changements de règles globales.

### Niveaux de playtest

- Statique/typecheck/lint configuré.
- Unitaires pour règles pures et migrations.
- Intégration entre systèmes.
- Navigateur réel : chargement, assets HTTP, console, WebGL/device, inputs, caméra, interactions, save/load.
- Vérification visuelle avec caméra, viewport, qualité et temps d'environnement fixes.

Utiliser les vraies commandes du dépôt et le build de production servi sur HTTP. Consigner commit exact, navigateur, viewport/DPR, backend réellement initialisé, console/réseau, actions, état autoritaire avant/après et artefacts. GitHub source review ou un fichier workflow ne prouvent pas le rendu local ; en l'absence de navigateur/visuel, écrire explicitement NOT RUN. Ne jamais forcer le résultat en modifiant le DOM ou le store hors du parcours joueur.
