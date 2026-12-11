# Build report — Ganja Dynasty v0.12.3-preview.27

## Livraison

- Version source : `0.12.3-preview.27`.
- Branche conservée : `feature/playcanvas-engine-migration-preview14`.
- Parent : preview.26, commit `dbc2a54585261bd20ce6c76ba789f3f8c092496d`.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.
- Nouveau scheduler `src/simulation/physicalOrganicCompostWorkers.ts`, appelé exclusivement depuis le tick autoritaire `advancePhysicalWorldWithAutomation`.
- Le râtelier est un `ContainerEntity` créé vide. Seuls des `ItemEntity` existants sont empruntés et rendus ; l'eau est débitée au puits à l'arrivée du résident.

## Tests ciblés exécutés

| Contrôle | Résultat |
|---|---:|
| Compost — production, logistique et application au sol | 33 assertions |
| Compost — maturation, outils et quarantaine | 26 |
| Eau — puisage, hydratation, masse et sauvegarde | 22 |
| Nouveaux travailleurs — affectation, trajets, objets, hydratation, retournement, retours, verrouillage des lots et migration | 36 |
| Physical World Core | 50 |
| Physical World Commands | 142 |
| Agriculture | 47 |
| Agriculture / store | 41 |
| Filière graines de chanvre | 33 |
| Achats autonomes des foyers | 39 |
| Repas physiques des foyers | 142 |
| Store des repas | 37 |
| Biens physiques des foyers | 45 |
| Store des biens | 16 |
| Scheduler des transports | 11 |
| Ravitaillement des ateliers | 27 |
| Coursier physique | 62 |
| Flux coursier / store | 24 |
| Pose de repas des résidents | 105 |
| Navigation piétonne | 29 |

Les vérifications ci-dessus ont été lancées séparément ou en groupes courts. Des commandes groupées ont dépassé leur limite d'exécution ; les suites concernées ont été relancées isolément et ont fourni les résultats listés.

## Validation transversale

- `npm run check:simulation-types` : compilation TypeScript stricte de `src/simulation/*.ts` et de la géométrie de bâtiments.
- Transpilation syntaxique TypeScript/TSX de `src/core/store.ts`, `src/ui/HUD.tsx` et `src/world/GreenDistrict.tsx` : vérifiée sans erreur de parsing.
- Contrat de version : 5/5.
- Skills : 34 fichiers `SKILL.md` valides.
- Documentation : 247 liens Markdown locaux valides sur 159 fichiers (rapport de build et notes de version inclus).
- Intégrité Three.js : 43 assertions.
- Adaptation graphique : 28 assertions.
- Budget d'animation : 13 assertions.
- Migration PlayCanvas : 42/42.
- Diagnostics runtime / assets preload : 76 assertions.
- `git diff --check` : propre avant commit.

## Limites connues

- L'archive de base ne contient pas `node_modules/` fonctionnel ni de lockfile. `vitest`, React, Zustand, Three.js, Vite et le plugin React sont donc absents de l'environnement d'exécution.
- Le test Vitest complet, `npm run build`, le build Netlify et le parcours dans un navigateur avec WebGL ne sont pas déclarés réussis ni exécutés pour cette preview.
- Cette verticale livre un ordonnanceur spécialisé compost avec un seul ordre actif à la fois. Ce n'est pas encore un système générique d'emplois, de compétences, d'horaires, de priorités configurables, d'interruptions ou d'équipes multiples.
- Les lots contaminés et trop humides sont signalés mais leur dépollution, transport vers un site de rebut et bilan de perte restent à développer.
