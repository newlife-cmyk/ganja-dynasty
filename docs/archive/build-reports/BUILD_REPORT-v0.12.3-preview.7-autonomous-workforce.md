# BUILD REPORT — GANJA DYNASTY v0.12.3-preview.7

## Lot livré : Autonomous Workforce 1.0

### Fonctionnalités développées

- Le candidat itinérant peut être recruté automatiquement sur le poste opérationnel le plus pertinent du village.
- Le classement combine les déficits des produits, la disponibilité des intrants, la compatibilité des traits, la capacité ouverte et le coût salarial. Les égalités sont déterministes.
- Les 16 postes disposent chacun d'un trajet domicile→travail complet et contrôlé contre les obstacles; le recrutement automatique et manuel refuse un trajet inaccessible. Le contrat lie le métier, le bâtiment, le domicile, la priorité et l'état de déplacement.
- L'Employment Board propose une action primaire « recruter et affecter », tout en conservant le recrutement manuel comme dérogation.
- Les salariés sont envoyés vers leur poste (destination calculée, trajet complet vérifié), puis lancent une tâche ou une activité de service pendant leur premier créneau de travail valide. Ils exposent un état et une raison : sans affectation, déplacement, travail, transport, attente de matières, attente de tâche, bloqué, pause, récupération ou hors service.
- Le moteur de simulation met à jour ces états au fil du cycle de travail, des tâches, des pannes, des besoins et des priorités.
- Les anciennes sauvegardes reçoivent ces champs facultatifs à la normalisation; la version de sauvegarde reste 14.
- Un outil de vérification autonome est ajouté et branché à `check:all`.

### Tests exécutés

- `node tools/verify-village-employment.mjs` — 110 assertions passées.
- `node tools/verify-autonomous-workforce.mjs` — 78 assertions passées.
- `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution Bundler --skipLibCheck src/simulation/*.ts src/world/architecture/houseGeometry.ts` — réussi.
- Même périmètre TypeScript avec `--noUnusedLocals --noUnusedParameters` — réussi.
- Transpilation de syntaxe TS/TSX des fichiers modifiés (UI, store, simulation, bootstrap) — réussie.
- `node tools/validate-markdown-links.mjs` — 118 liens locaux vérifiés, 0 cassé.
- `node tools/verify-resident-travel.mjs` — 754 assertions; `verify-pedestrian-pathfinding.mjs` — 29 assertions; `verify-workshop-economy.mjs` — 47 assertions.
- `verify-village-resilience.cjs` — 120 jours / 2 880 heures simulées, 0 pénurie, monde et ledger valides. Aucun build Vite complet n'est revendiqué.

### Limites connues

- La liste des sites de travail est encore statique et définie par `RECRUITMENT_POSTS` + `RESIDENT_WORK_POINTS`; l'inscription dynamique de tout atelier librement construit sera un lot suivant.
- Les outils personnels durables, réserves locales, whitelists par bâtiment et files de transport multi-ouvriers ne sont pas encore simulés comme systèmes indépendants.
- Le rendu réel des déplacements, le build complet Netlify/Vite, Vitest et les tests multi-navigateurs ne sont pas vérifiés dans cet environnement (dépendances locales absentes).

### Version / compatibilité

- Code : `0.12.3-preview.7`.
- `SAVE_VERSION = 14` inchangée.
- Aucune nouvelle dépendance runtime ajoutée.
