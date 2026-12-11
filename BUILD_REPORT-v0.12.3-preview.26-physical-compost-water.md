# Build report — Ganja Dynasty 0.12.3-preview.26

Date de travail : 11 décembre 2026.
Branche conservée : `feature/playcanvas-engine-migration-preview14`.
Base : preview.25, commit parent `1ac6780e0824df0329adfa65ee013a2579b0ba63`.

## Résultat

La verticale d'eau physique du compost est implémentée et les tests ciblés sont verts. Elle ajoute un nœud de source fini, un débit réel en `ItemEntity`, l'hydratation du lot existant, la comptabilisation de sa masse réelle et la projection visuelle du niveau du puits.

Aucun changement de version de sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.

## Modifications principales

- `src/simulation/physicalWorldCore.ts` : nœud de source du compost, nouveaux événements, composition massique par lot et override de masse unitaire pour un ItemEntity transformé ; invariants associés. `getContainerLoad` compte la masse dynamique.
- `src/simulation/physicalOrganicCompost.ts` : réserve finie et migration additive, recharge par tick, commande `drawPhysicalCompostWater`, commande `hydratePhysicalCompostBatch`, reçus idempotents, provenance et bilans massiques.
- `src/simulation/physicalWorldCommands.ts` : les work orders calculent la masse des intrants depuis les ItemEntity effectivement alloués, et non seulement depuis le poids catalogue.
- `src/simulation/physicalHaulingScheduler.ts` : les réservations de charge utilisent la masse dynamique.
- `src/simulation/villageLayout.ts` : collider du puits raccordé au layout de navigation/collision partagé.
- `src/core/store.ts`, `src/world/GreenDistrict.tsx` et `src/ui/HUD.tsx` : actions BUD, interactions `E`, projection du puits, niveau d'eau dérivé de la réserve persistée et libellés de l'eau/compost/outils dans l'inventaire.
- `skills/physical-organic-compost-and-soil/SKILL.md`, `ARCHITECTURE.md`, `NEXT_TASK.md`, `MEMORY.md`, `CHECKS.md`, `CHANGELOG.md`, `BACKLOG.md`, `AAA_REMAINING_TASKS.md` et `README.md` mis à jour.
- Nouveau test `tools/verify-physical-organic-compost-water.mjs`, ajouté à `check:all`.

## Vérifications ciblées

| Vérification | Assertions / résultat |
|---|---:|
| Simulation TypeScript strict | PASS |
| Eau / puisage / hydratation / masse en aval | 22 |
| Cycle compost → sol | 33 |
| Gestion compost / maturation / quarantaine | 26 |
| Noyau monde physique | 50 |
| Commandes monde physique | 142 |
| Boucle physique Basse-Rive | 62 |
| Coursier physique | 62 |
| Intégration store du coursier | 24 |
| Scheduler de transport | 11 |
| Ravitaillement d'atelier | 27 |
| Navigation piétonne | 29 |
| Agriculture physique | 47 |
| Agriculture / store | 41 |
| Chaîne physique des graines | 33 |
| Marché chanvrier | 39 |
| Achats autonomes des foyers | 39 |
| Nourriture / repas physiques | 142 |
| Store des garde-manger et repas | 37 |
| Commerce des biens foyers | 45 |
| Store du marché des biens | 16 |
| Pose assise des résidents | 105 |
| Trajets résidents | 754 |
| Skills | 34 validés |
| Liens documentation | 245 liens sur 157 fichiers Markdown, 0 cassé |
| Contrat de version | 5/5 |
| Intégrité Three.js / rendu | 43 |
| Graphismes adaptatifs | 28 |
| Budget animation | 13 |
| Migration PlayCanvas | 42/42 |
| Diagnostics/runtime/preload | 76 |
| Parsing syntaxique des neuf fichiers TS/TSX modifiés | PASS |
| Compilation stricte ciblée store/save avec stub de types Zustand | PASS |
| `git diff --check` | PASS |

Le test `check:physical-household-purchases` a dépassé le délai d'une série groupée ; il a ensuite été exécuté seul et a passé ses 39 assertions en environ 11 secondes.

## Build et limites d'environnement

- `npm test` ne démarre pas : `vitest: not found`.
- `npm run build` échoue dès `tsc -b` car les paquets/types du projet ne sont pas installés : `zustand`, `react`, `three`, `vite` et `@vitejs/plugin-react`. Les diagnostics d'inférence/JSX qui suivent ces imports manquants ne peuvent pas être considérés comme un contrôle de compilation UI valide.
- Le dossier `node_modules/` ne contient que des artefacts `.tmp` TypeScript (environ 20 Ko) ; aucun `package-lock.json` n'est présent.
- Aucun build Vite ou Netlify, aucune exécution Vitest et aucun parcours navigateur/WebGL n'est revendiqué.

## Suite recommandée

1. Affecter automatiquement les résidents aux besoins compost : mesurer, puiser, transporter l'eau, tourner avec un vrai outil, gérer les interruptions et restituer les outils.
2. Concevoir le tri, la mise à l'écart, la collecte et le rebut physique irréversible des lots contaminés.
3. Distribuer les lots mûrs vers des parcelles et villages supplémentaires par le scheduler et des conteneurs réels.
4. Modéliser les pertes d'humidité, l'évaporation, les pluies et le ruissellement sans création d'eau ; puis achever la filière des tiges et fibres.
5. Restaurer les dépendances, générer un lockfile reproductible, exécuter Vitest, le build Vite/Netlify et les parcours navigateur.
