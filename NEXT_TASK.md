# NEXT TASK — Ganja Dynasty

## État courant

- Version : `0.12.3-preview.36`
- Branche : `feature/playcanvas-engine-migration-preview14`
- Base : HEAD Git courant; ne pas repartir d'une archive preview.35 ou .34.
- Sauvegardes : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` — migration additive uniquement.
- Renderer de production : Three.js/R3F/Rapier. PlayCanvas demeure un laboratoire opt-in; ne pas annoncer de build navigateur sans dépendances et test navigateur.

## Livré en preview.36

1. Les poussières de décortication physique portent un profil de combustible : type, matière sèche, humidité, contamination et PCI. L'invariant vérifie la masse par unité.
2. Le four à chaux exige quatre lots de poussière conformes (matière sèche ≥24 g, humidité ≤15 %, contamination ≤5 000 ppm, PCI ≥12 MJ/kg). Le filtre commun `matchesPhysicalRecipeInput` est utilisé par le planning, l'auto-supply, les commandes et les dépôts.
3. Le plan d'approvisionnement sélectionne les poussières depuis le buffer de sortie du décorticateur; le dispatcher et les coursiers A* transportent les mêmes ItemEntity dans le buffer du four.
4. La récolte/chaîne tiges prouve séparément que la vraie poussière de récolte reçoit un profil valide et conserve sa provenance. Le test four utilise des lots conformes en fixture pour isoler transport et cuisson : pas encore un scénario monolithique champ→four sans fixture.
5. Un worker résident prend un seau physique au râtelier, prélève l'eau du puits dans un ItemEntity, livre ce lot au réservoir chanvre-chaux puis rapporte le même seau. Tâche et trajet sont persistés.
6. Les puisages compost respectent un plancher de 500 ml, le ravitaillement lime un plancher de 1 500 ml; le slaker réserve encore 500 ml du réservoir au mélangeur des blocs.
7. Le HUD carrière expose les courses d'eau, la réserve du puits, l'eau au réservoir et le stock de poussière admissible.

## Priorité preview.37 — terminer la chaîne sans fixtures et ajouter quarantaine

1. Écrire un scénario d'intégration plus fin (pas monolithique au point de dépasser la fenêtre des tests) qui produit la poussière depuis un vrai champ, attend la sortie du décorticateur, demande son auto-supply, transporte le lot au four et démarre/termine une cuisson sans insérer de poussière de fixture. Si le coût dépasse la limite, segmenter en contrats qui partagent les mêmes ItemEntity persistés/JSON snapshots, sans prétendre à un seul test end-to-end.
2. Relier le planning de combustible à un tampon minimal avec priorité de stock, seuil bas/haut et arrêt automatique du four quand l'approvisionnement est insuffisant.
3. Ajouter quarantaine physique explicite pour poussière humide, contaminée, sans profil ou PCI insuffisant. Aucun lot refusé ne doit être consommé ni ré-étiqueté silencieusement. Ajouter une action de séchage/tri ou une destination de rebut/compost contrôlée.
4. Ajouter persistance/reprise des work orders de four et extincteur en cas de manque de combustible/eau, panne, outil manquant ou route coupée. Éviter le double débit et les batches fantômes.
5. Tester la réserve hydrique partagée sous concurrence : compost, papeterie, lime slaker, mélangeur chanvre-chaux, avec réservations atomiques et planchers non contournables.
6. Valider le produit à la sortie du four par profils gameplay (humidité, conversion, phase, fines) et éviter tout langage de certification EN/ASTM sans protocoles/mesures réelles.

## Ensuite — bâtiments modulaires et économie

- Étendre le chantier test 4×2 à fondations, soubassement, murs, ouvertures, poteaux, poutres, charpente, planchers et toiture. Les sockets et progressions restent dérivés des ItemEntity effectivement posés.
- Construire/entretenir des fours et carrières : combustible, usure machine, maintenance, pièces, pannes et personnel qualifié.
- Réparation/démolition avec récupération de blocs par transactions physiques, tri qualité et transport.
- Étendre la carrière à d'autres villages/gisements via layout et stocks propres; pas de duplication des réserves mondiales.

## Contrôles obligatoires

```bash
npm run check:physical-lime-industry
npm run check:physical-hemp-stalk-chain
npm run check:physical-organic-compost-workers
npm run check:physical-organic-compost-water
npm run check:physical-hemp-construction
npm run check:physical-world-core
npm run check:physical-world-commands
npm run check:physical-hauling-scheduler
npm run check:physical-workstation-supply
npm run check:physical-agriculture-store
npm run check:physical-household-purchases
npm run check:simulation-types
npm run check:version
npm run check:026-rebuild
npm run check:playcanvas-preview
npm run check:skills
npm run check:docs
npm run assets:validate
```

Vitest complet, build Vite/Netlify et navigateur/WebGL restent non validés tant que les dépendances applicatives et un lockfile reproductible ne sont pas restaurés. Ne pas présenter les tests ciblés/TSX transpilation comme un build navigateur.
