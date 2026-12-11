# BUILD REPORT — GANJA DYNASTY v0.12.3-preview.6

**Lot :** routes, emprises de bâtiments, navigation piétonne locale  
**Sauvegarde :** `SAVE_VERSION = 14` (inchangée)  
**Canal :** preview — build et navigateur à valider

## Objectif

Corriger les bâtiments et zones de travail qui empiétaient sur des routes visibles, les passages PNJ bloqués, et les accès directs qui pouvaient traverser les empreintes des bâtiments.

## Modifications intégrées

- Unification de la largeur minimale d'accotement visible (`getRoadVisualShoulder`) entre les rubans routiers, les tabliers de carrefour et les audits de clearance des implantations.
- Audit géométrique de clearance basé sur la distance entre un segment routier et une empreinte rectangulaire orientée, au lieu de l'ancien test par petits points échantillonnés.
- Correction des emplacements de plusieurs bâtiments, parcelles et workpoints qui mordaient dans le gravier visible; correction de l'entrée papeterie pour contourner son bâtiment.
- Correction des maisons de Basse-Rive : le mesh visible et les colliders muraux Rapier utilisent le même yaw et le même transform local → monde.
- Ajout de `src/simulation/localPedestrianNavigation.ts` : A* 8 directions, grille bornée, rayon de clearance, absence de coupe diagonale dans les coins, lissage ligne-de-vue, revalidation des segments, cache borné de 384 chemins. Les cache keys incluent les paramètres; les extrémités sont remises à la coordonnée exacte et chaque cache hit réévalue ses segments.
- `residentTravel.ts` conserve le graphe régional pour choisir le corridor, puis audite **chaque segment stratégique** avec le pathfinder local. Les portions libres restent directes; seules les portions coupant un solide déclenchent A*. Les 40 trajets sont préparés hors render tick.
- Ajout du registre partagé `BASSE_RIVE_SOLID_OBSTACLES` : 12 empreintes de colliders fixes du quartier sont utilisées à la fois par Rapier et A*. Le linteau au-dessus de la porte reste exclu de la navigation 2D au sol.
- Déplacement du rack de rouleaux de chanvre hors du point routier terminal; repositionnement des points de travail Taverne/Soupe populaire hors de l'emprise du mur.
- Les portes de maison et postes de travail ont été repositionnés pour rester hors de l'accotement visible et à distance de clearance des solides.
- Repositionnement des quatre aires de chargement des ateliers de tissage, cordage, boulangerie et chaux; les pads sont maintenant vérifiés sur leurs quatre coins contre les emprises et le réseau routier.
- Les accès de chaque maison et atelier sont testés du seuil à la bretelle de service; le passage libre de la porte de la taverne est explicitement testé.
- Revue GitHub ajoutée dans `docs/research/browser-navigation-pathfinding-review.md`.

## Références GitHub et décision

- `isaac-mason/recast-navigation-js` : candidat recommandé à terme pour Recast/Detour, navmeshes tuilés, TileCache et crowd, avec WASM, TypeScript, navigateur et helpers Three.js.
- `donmccurdy/three-pathfinding` : utile pour requêtes sur navmesh statique prébâti; ne construit pas le navmesh lui-même et ne couvre pas la même gestion dynamique de foule/obstacles.
- `Mugen87/yuka` : option pour steering/agent AI, pas autorité de collision ni de simulation économique.
- `recastnavigation/recastnavigation` : référence d'architecture séparant génération Recast, Detour, TileCache et DetourCrowd.

Aucune dépendance WASM externe n'a été ajoutée à ce lot : les dépendances du projet ne sont pas installées ici, l'installation npm a expiré et le build Vite n'a pas été vérifié. Cela évite de publier une intégration WASM/Vite non testée. L'A* local résout le cas statique immédiat tout en gardant un adapter/phase Recast possible.

## Résultats de validation autonomes

| Vérification | Résultat |
|---|---:|
| `verify-pedestrian-pathfinding.mjs` | 29 assertions passées |
| `verify-resident-travel.mjs` | 754 assertions passées; 40 trajets, tous segments sûrs contre les empreintes des bâtiments, parcelles et 12 colliders fixes |
| `verify-road-routing.mjs` | 296 assertions passées; 146 fichiers TS/TSX syntax-parsed |
| `verify-road-geometry.mjs` | 900 assertions passées; 40 nœuds, 49 segments connectés, 22 tabliers, accès bâtiment/atelier validés |
| `verify-logistics-layout.mjs` | 4 aires de chargement validées; empreintes praticables et réservations d'ordres conservées |
| `verify-runtime-report-audit.mjs` | 14 assertions passées |
| `verify-runtime-diagnostics.mjs` | 67 assertions passées |
| TypeScript strict + noUnused | réussi pour `src/simulation/*.ts` et `src/world/architecture/houseGeometry.ts` avec TS global 5.8.3 |

Le test A* prend un segment qui traverse volontairement `vm-house-roots` en ligne droite, confirme que ce raccourci est rejeté, puis confirme qu'un détour A* sûr est retourné. Un deuxième scénario part du nœud routier `[0,0]` vers `[8.5,1.5]` et prouve qu'A* contourne les colliders du marché. Il teste aussi les endpoints exacts d'une requête cache et la traversée de la porte de la taverne. Le test d'intégration contrôle les 40 trajets segment par segment; les tests de géométrie vérifient les trajets porte→route de chaque maison et atelier.

## Non-régression inter-systèmes supplémentaire

Les contrôles autonomes sans dépendances de test ont également repassé après la correction des aires de chargement : emploi du village (102 assertions), économie d'atelier (47), stock physique (12), marché ménages (53), planificateur de réapprovisionnement (43), ledger copy-on-write (25), textile (33), sélection de ledger atelier (52), commerce villageois (13), export physique régional (56), livraisons (22), vêtements d'occasion (30), argent (15), résilience sur 120 jours (zéro pénurie), incidents d'atelier (69), production alimentaire (15 jours / 1 665 repas / zéro pénurie), mendicité (38 assertions), forêt (769 arbres) et décor de sol (4 246 éléments vérifiés).

## Non exécuté / limites

- `npm run build` (`tsc -b && vite build`) non exécuté : pas de `node_modules`, installation npm expirée et pas de `package-lock.json` dans l'archive.
- `npm test` / Vitest non exécuté.
- Firefox/Chromium, Rapier runtime, collisions joueur, WebGL, transitions de zone et marche réelle des PNJ non exécutés.
- Aucun F8 ou F3 produit depuis la `.6`; le dernier diagnostic utilisateur reste étiqueté `.2`.
- Recast NavMesh/TileCache/DetourCrowd non encore intégré; le crowd avoidance avancé et les off-mesh links restent à faire.
- Aucun gain de FPS revendiqué; cette tranche vise la correction géométrique/navigation.

## Critère de sortie

Déployer `.6`, confirmer `appVersion = 0.12.3-preview.6`, exécuter build + Vitest, parcourir les trois villages en navigateur avec PNJ et joueur, vérifier seuils/colliders/carrefours, puis obtenir un F8/F3 comparable. Ne déclarer le problème résolu qu'après cette validation réelle.
