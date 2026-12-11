# GANJA DYNASTY — DEVLOG ET SUIVI PERSONNEL

Version documentaire : 2.0

## ÉTAT DE RÉFÉRENCE CONNU

Dernière build produite et vérifiée dans le suivi précédent : v0.10.39.0.

Archive connue :\
ganja-dynasty-v0.10.39.0.zip

Cette build comprenait notamment :

- terrain PBR répété ;
- 2 855 touffes d'herbe ;
- 1 041 buissons ;
- 351 pierres ;
- 769 arbres ;
- réseau routier documenté ;
- circulation et économie conservées.

Vérifications ciblées précédemment exécutées :

- 15 841 assertions statiques ;
- 2 137 assertions de reconstruction ;
- 796 assertions de géométrie routière ;
- 499 assertions de déplacements ;
- contrôles des ateliers, marchés et convois.

Limites :

- build Vite non exécuté dans cet environnement ;
- Vitest complet non exécuté ;
- validation visuelle WebGL non effectuée.

## ÉTAT DE LA REPRISE — 8 DÉCEMBRE 2026

L'archive fournie pour cette préparation a été ouverte et inspectée :
- nom : `ganja-dynasty-v0.10.39.0.zip` ;
- version du `package.json` : `0.10.39.0` ;
- intégrité ZIP : contrôle `testzip()` sans erreur ;
- 242 entrées dans l'archive source.

SHA-256 de l'archive source :
`5079b020679305326e74cc9262aec690877bbddf37609b65bd4ae9ee855c5ab2`

La documentation de préparation v0.10.40.0 est intégrée dans le présent dépôt. Aucun code applicatif, script de build, dépendance ou numéro de version du jeu n'a été modifié dans ce lot documentaire.

À la reprise du développement :

1. recenser les archives ;
2. comparer leur contenu ;
3. examiner les versions ;
4. comparer les fichiers de documentation ;
5. identifier les éventuelles évolutions postérieures ;
6. choisir la meilleure base vérifiable.

Aucune modification de code n'est réputée avoir été réalisée pendant la préparation de cette documentation.

## ENVIRONNEMENT

Utilisateur :

- Node.js 26 ;
- Windows ;
- développement local.

Stack connue :

- React ;
- TypeScript ;
- Three.js ;
- React Three Fiber ;
- Rapier ;
- Zustand ;
- Vite ;
- Vitest.

Vérifier les versions effectives à chaque reprise.

## DÉCISIONS DE CONCEPTION VALIDÉES

1. Continuer le développement réel plutôt que multiplier les reconstructions.
2. Préserver les systèmes déjà fonctionnels.
3. Ne pas forcer une simulation complète à chaque build.
4. Séparer logique métier et rendu.
5. Utiliser une géographie cohérente partagée.
6. Donner une véritable logique économique aux transports.
7. Éviter les regroupements et blocages de PNJ.
8. Adapter les bâtiments aux routes et au terrain.
9. Construire une direction artistique cohérente.
10. Mesurer les performances avant les optimisations.
11. Documenter les tests réellement exécutés.
12. Livrer des archives propres et vérifiées.

## NOUVELLES RÈGLES ISSUES DES RECHERCHES

### Économie

- Les flux physiques relient production, transport et consommation.
- Les pénuries doivent créer des opportunités, pas des effondrements irréversibles.
- Les stocks réservés ne sont pas disponibles pour d'autres commandes.
- Les plafonds de production évitent les surplus absurdes.
- La réparation et le réemploi précèdent le recyclage.
- Les cycles biologiques et techniques sont distincts.
- Les villages doivent avoir des spécialisations et des dépendances.

### Urbanisme

- Le réseau routier précède le placement des bâtiments.
- Les blocs sont subdivisés en parcelles.
- Les parcelles doivent être orientées vers les voies.
- Les entrées et les livraisons doivent être réellement accessibles.
- Le relief influence l'implantation.

### Navigation

- Séparer trajet global et mouvement local.
- Conserver une stratégie de passage.
- Réserver les points de conflit et postes de travail.
- Différencier les profils piétons et véhicules.
- Simplifier les simulations éloignées.

### Simulation

- Mettre à jour les systèmes à des fréquences adaptées.
- Préférer les événements aux recalculs complets.
- Conserver une simulation déterministe lorsque possible.
- Prévoir des scénarios de tests reproductibles.

## ROADMAP

### PHASE 0 — REPRISE ET AUDIT

- Identifier la dernière archive.
- Comparer les versions.
- Relire tous les fichiers MD.
- Vérifier les dépendances.
- Examiner les scripts.
- Établir l'état réel du projet.

### PHASE 1 — FONDATIONS SPATIALES

- Source de vérité géographique.
- Parcelles.
- Accès.
- Placement des bâtiments.
- Hiérarchie des voies.
- Validation des collisions.
- Accès logistiques.

### PHASE 2 — NAVIGATION

- Navigation globale.
- Navigation locale.
- Évitement.
- Réservations.
- Récupération après blocage.
- Profils de véhicules.

### PHASE 3 — LOGISTIQUE

- Stocks.
- Réservations de marchandises.
- Ordres de livraison.
- Chargement.
- Transport.
- Déchargement.
- Tournées mutualisées.

### PHASE 4 — ÉCONOMIE CIRCULAIRE

- Recettes.
- Sous-produits.
- Réparation.
- Réemploi.
- Compost.
- Récupération.
- Spécialisation régionale.
- Prix et pénuries.

### PHASE 5 — MONDE VIVANT

- Activités quotidiennes.
- Marchés.
- Événements.
- Développement des villages.
- Interactions sociales.
- Commerce régional.

### PHASE 6 — ENVIRONNEMENT ET DIRECTION ARTISTIQUE

- Relief.
- Eau.
- Routes détaillées.
- Forêts.
- Architecture.
- Textures.
- Éclairage.
- Météo.
- Saisons.

### PHASE 7 — PERFORMANCE ET VALIDATION

- Mesures CPU/GPU.
- Optimisation.
- Tests.
- Build.
- Vérification visuelle.
- Livraison.

## FORMAT DE SUIVI POUR CHAQUE BUILD

Version de départ :\
Version produite :\
Date :\
Objectif :\
Changements :\
Fichiers modifiés :\
Tests ciblés :\
Tests complets :\
TypeScript :\
Build :\
Validation visuelle :\
Performance :\
Régressions :\
Limites :\
Prochaine opération :

## PROCHAINE SESSION

Commencer par comparer les archives disponibles et lire les fichiers de référence.

Ne pas modifier le code avant d'avoir identifié la base correcte.

Ensuite, traiter en priorité les fondations spatiales et la navigation, car elles conditionnent l'urbanisme, les transports et la logistique.

Ne pas relancer une simulation globale sans raison.

La priorité est de rendre les systèmes existants cohérents entre eux avant de multiplier les fonctionnalités.

**VISION FINALE : un territoire vivant, économiquement connecté, visuellement immersif, techniquement stable et intéressant à explorer.**


## LOT DOCUMENTAIRE DE PRÉPARATION v0.10.40.0 — 8 DÉCEMBRE 2026

Base : archive vérifiée v0.10.39.0.  
Nature du lot : documentation et architecture de référence uniquement.  
Version applicative conservée : `0.10.39.0`.

Documents intégrés :
- `MASTERPROMPT.md` — directive générale consolidée ;
- `skills/circular-economy.md` — stocks, recettes, flux, transport, cycles biologiques et techniques ;
- `skills/world-ai-and-settlement.md` — urbanisme, PNJ, navigation, réservations et LOD ;
- `skills/engineering-qa.md` — architecture, mesures, tests, fiabilité et livraison ;
- `docs/architecture/simulation-world-bridge.md` — contrat entre état métier et représentation 3D ;
- `docs/research/RESEARCH_REFERENCES.md` — sources et traduction en décisions de conception ;
- `DEVLOG.md` — suivi et roadmap actualisés.

Le pont simulation/monde définit une règle non négociable : une animation ne crée pas une transaction. Une livraison n'est acquise qu'après validation métier ; une vente débite un stock réel ; une production consomme des intrants réservés ; le rendu reflète les événements et l'état métier.

### Contrôles effectués pour ce lot

- Archive source ouverte et identifiée en `0.10.39.0`.
- Intégrité de l'archive source vérifiée.
- Documents créés dans une arborescence dédiée.
- Les liens internes documentaires sont contrôlés par le fichier de vérification du lot.
- Archive finale à contrôler après empaquetage.

### Limites

Ce lot ne modifie pas les systèmes de jeu. Aucun test Vitest, build Vite, compilation TypeScript, session WebGL ou validation visuelle n'est revendiqué pour cette livraison documentaire.

### Première tranche technique recommandée pour la v0.10.40.0

Tracer un seul flux existant de bout en bout — ressource, stock, réservation, atelier, shipment, réception au commerce, vente — puis ajouter les assertions manquantes et une projection 3D reliée aux vrais événements. Ne pas créer une deuxième économie parallèle.


## CHANTIER SUIVANT — LOGISTIQUE VISIBLE (PRÉPARATION V0.10.40.1)

Base : v0.10.39.0 + pack documentaire de préparation v0.10.40.0.

Évolution réalisée dans ce lot :
- création de quatre aires de chargement pour les ateliers de Basse-Rive ;
- positionnement dérivé des accès réels `getWorkshopEntryPath`, et non de coordonnées indépendantes ;
- dégagement routier minimal de 0,3 m contrôlé ;
- audit déterministe des identifiants, des coordonnées, des liaisons routières et des chevauchements ;
- représentation 3D de plateformes et de caisses, sans mutation des stocks ni des transactions ;
- contrôle ajouté à `check:all`.

Limites de validation :
- vérificateur dédié exécuté avec succès ;
- contrôle TypeScript ciblé exécuté ;
- Vitest complet, build Vite, Node 26 et inspection WebGL non exécutés dans cet environnement.

Prochaine étape recommandée : matérialiser les dépôts de village et relier les phases `collecting`, `hauling_in`, `operating` et `hauling_out` à des trajets distincts sans réinitialiser la position des PNJ, sans doubler les stocks et sans modifier la cadence économique.


## BUILD 0.10.40.0 — AIRES DE CHARGEMENT VISIBLES (8 DÉCEMBRE 2026)

Base applicative : v0.10.39.0, avec les documents de préparation v0.10.40.0.

Changements :
- `src/simulation/logisticsYardLayout.ts` ajoute quatre points de chargement déterministes pour les ateliers de Basse-Rive.
- Chaque point utilise l'accès routier réel du bâtiment, et l'audit vérifie l'empreinte complète de la plateforme contre les routes, bâtiments et parcelles.
- `src/world/BasseRiveQuarter.tsx` représente les quatre plateformes avec palettes et caisses, en respectant le LOD.
- `src/tests/logisticsYardLayout.test.ts` couvre déterminisme, couverture des ateliers, dégagements et liens routiers.
- `tools/verify-logistics-layout.mjs` est intégré à `check:all`.
- Version du package et titre HTML portés à `0.10.40.0`.

Validation réellement exécutée :
- vérificateur logistique dédié : 4 aires, 4 liens routiers, aucune intrusion sur route ni chevauchement ;
- TypeScript strict sur les modules de simulation et la géométrie des maisons : réussi ;
- reconstruction statique : 2 137 assertions, 102 fichiers TS/TSX transpilés sans erreur ;
- audits routes (247 + 796 assertions), trajets résidents (499), ateliers (41), marché (13), convois (22), décor et forêt : réussis ;
- validation de l'asset GLB : réussie, 2 418 triangles et 24 textures PBR embarquées ;
- Vitest complet, build Vite, Node 26 et rendu WebGL : non exécutés dans cet environnement.

Prochaine étape : dépôts partagés et déplacements de tâches par étapes, avec transitions continues depuis la position réelle des PNJ et sans double comptabilisation des stocks.


## REPRISE DU DÉVELOPPEMENT — v0.10.41.0

Base utilisée : archive complète v0.10.40.0. Le code de simulation existant, les convois routés, les tâches d'atelier et les quatre aires de chargement ont été conservés.

### Changement livré

- Ajout de `src/simulation/workshopYardActivity.ts`, projection pure et en lecture seule des tâches de travail vers les quatre aires de chargement de Basse-Rive.
- Les rôles `fileuse/tisserand`, `cordier`, `boulanger/meunier/tavernier` et `carrier` sont associés respectivement aux aires tissage, corderie, boulangerie et chaux.
- Les panneaux 3D indiquent l'activité, l'attente ou l'absence d'équipe, et précisent la phase observée.
- La projection ne touche ni aux stocks, ni aux réservations, ni aux livraisons.
- Ajout de `src/tests/workshopYardActivity.test.ts` et extension de `tools/verify-logistics-layout.mjs`.

### Vérifications exécutées dans cette reprise

- `verify-logistics-layout.mjs` : réussi ; quatre aires sûres et états actif/attente/sans équipe contrôlés.
- `verify-repair.mjs` : réussi ; 15 841 assertions.
- `verify-026-rebuild.mjs` : réussi ; 2 137 assertions et syntaxe TypeScript/TSX contrôlée.
- `verify-workshop-economy.mjs` : 41 assertions.
- `verify-shipment-motion.mjs` : 22 assertions.
- `verify-resident-travel.mjs` : 499 assertions.
- `verify-road-routing.mjs` : 247 assertions.
- `verify-road-geometry.mjs` : 796 assertions.
- `verify-village-market.mjs` : 13 assertions.
- `verify-world-dressing.mjs` et `verify-world-forest.mjs` : réussis.
- Contrôle TypeScript strict ciblé sur `src/simulation/*.ts` et `houseGeometry.ts` : réussi.

### Limites

Vitest complet, bundle Vite, navigateur et rendu WebGL non exécutés : les dépendances du projet ne sont pas installées dans l'environnement de travail. L'exécution locale de l'utilisateur sous Node 26 reste à confirmer.


## v0.10.42.0 — Physical material ledger
- Introduced a serializable storage ledger with location capacities, material reservations, releases and atomic inter-location transfers.
- Transaction receipts make delivery retries idempotent; reservation IDs prevent two tasks from claiming the same units.
- Deliberate scope boundary: the ledger is not yet wired into `VillageWorld` saves, workshop task execution or shipment arrival. Do not present it as live in-game storage until that integration and its migration are complete.
- Added focused tests for reservation contention, capacity rejection, transfer atomicity, idempotent replay, release and snapshot validation.

## REPRISE ET BUILD v0.10.44.0 — 8 décembre 2026

Base inspectée : `ganja-dynasty-v0.10.43.0.zip` ; 265 entrées ZIP ; `testzip()` sans erreur.

Changement :
- Registre logistique ajouté à `EconomyState` et donc au contrat de sauvegarde.
- Migration v11→v12, sans recopier les stocks communaux dans les emplacements physiques.
- Emplacements vides précréés pour entrepôts, marchés, aires de chargement et ateliers de Basse-Rive.
- Commandes Zustand de dépôt/retrait atomiques entre stock communal et emplacement, avec reçus idempotents.
- Tests dédiés migration, conservation des quantités et rejeu.

Limites connues :
- Pas de raccordement des `workTask`, recettes d'ateliers ou `Shipment` à ce stade.
- Pas de projection des stocks du registre vers les caisses/étals 3D.
- Build Vite, Vitest complet et rendu WebGL à exécuter dans l'environnement Node 26 de l'utilisateur.


## BUILD COURANTE — v0.10.45.0 (9 décembre 2026)

Base : archive v0.10.44.0 inspectée et contrôlée avant modification (235 entrées ZIP, `unzip -t` sans erreur).

- Ajout du contrat atomique de production physique `completeWorkshopBatch` dans `src/simulation/materialLedger.ts`.
- Ajout des commandes Zustand `reservePhysicalMaterial`, `releasePhysicalMaterial` et `completeWorkshopBatch`.
- Une recette consomme uniquement des intrants dont les réservations exactes sont actives ; les sorties sont déposées dans un emplacement du même village. Capacité et reçu idempotent sont contrôlés avant validation.
- En cas d'échec (réservation incompatible, capacité insuffisante, identifiant réutilisé avec une autre signature), aucune quantité n'est modifiée.
- Tests Vitest ajoutés pour le module pur et le chemin store. Le banc Node pur du contrat a passé 12 assertions ; `verify-026-rebuild.mjs` passe 2 147 assertions et transpose 108 fichiers TS/TSX ; `verify-repair.mjs` passe 15 843 assertions ; TypeScript strict simulation et contrôle strict du store avec déclaration Zustand temporaire réussis ; banc d’intégration store avec adaptateur Zustand mémoire : 6 assertions.
- Limite non négociable : les tâches PNJ, les convois et les objets 3D ne consomment pas encore automatiquement le registre. Aucun flux complet PNJ→atelier→convoi n'est revendiqué. Vitest complet, build Vite et rendu WebGL non exécutés.

Prochaine étape : connecter les réservations du registre aux `workTask` avec une migration explicite des tâches actives et des stocks, puis brancher les arrivées de `Shipment`. Ne jamais compter simultanément une même matière dans le stock agrégé et le registre.


## BUILD COURANTE — v0.10.46.0 (9 décembre 2026)

Base : archive utilisateur v0.10.45.0 inspectée (238 entrées ZIP, archive lisible, `testzip()` sans erreur).

Changement :
- `completeWorkshopBatch` autorise une recette explicitement sans intrants (`inputs: {}`, `reservationIds: {}`), nécessaire aux extractions de site comme la carrière.
- Les sorties restent obligatoires et sont contrôlées par la capacité de destination.
- Le reçu de transaction protège les extractions contre le rejeu ; une commande identique ne crédite jamais deux fois les produits.
- Chaque intrant déclaré dans une recette non vide exige toujours une réservation active exacte.
- Ajout de deux tests Vitest : extraction et rejeu ; refus si le dépôt de sortie est saturé. Documentation du contrat mise à jour en version 1.1.
- Numéro de build mis à jour dans `package.json`, titre HTML, README et vérificateurs de version.

Vérifications réellement exécutées :
- `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution Bundler --skipLibCheck src/simulation/materialLedger.ts` : réussi.
- Installation des dépendances tentée deux fois, mais interrompue par expiration du délai ; `node_modules` absent.
- Vitest, build Vite, Playwright, capture WebGL et bot playtest non exécutés. Aucune preuve visuelle navigateur n'est revendiquée.

Limite conservée : le registre physique n'est toujours pas raccordé automatiquement aux tâches `VillageWorld`, aux convois et aux caisses 3D. Ne pas annoncer une chaîne PNJ→atelier→transport entièrement intégrée.


## BUILD COURANTE — v0.10.47.0 (9 décembre 2026)

Base : archive documentaire v0.10.46.0, qui conserve les documents de pilotage et le code de la v0.10.46.0.

Changement :
- Ajout de `src/simulation/workshopLedgerBridge.ts`, adaptateur pur entre les transitions des tâches PNJ et le registre de stockage physique.
- `advanceEconomyHour` compare l'état des tâches avant/après l'heure simulée et synchronise démarrages, tâches actives héritées et achèvements.
- Au démarrage, les intrants débités par le système historique sont matérialisés dans un emplacement atelier dédié au résident puis réservés ; les identifiants sont déterministes à partir de l'identifiant de tâche.
- Les réservations restent présentes pendant les quatre étapes existantes.
- À la fin, le lot est consommé via `completeWorkshopBatch`, ses sorties sont déposées dans un entrepôt ou magasin physique puis retirées vers le stock agrégé historique par des reçus idempotents. Ce transfert de compatibilité évite le double comptage pendant que les consommateurs historiques migrent.
- Les recettes sans intrant sont prises en charge avec un registre d'atelier vide et aucune réservation.
- Si le pont échoue, l'état communautaire de l'heure est restauré plutôt que de conserver une tâche dont le stock n'est pas comptabilisé.
- Ajout de `src/tests/workshopLedgerBridge.test.ts` pour le cycle de récolte et l'extraction sans intrant.
- Mise à jour de `NEXT_TASK.md`, `README.md`, `CHECKS.md` et des contrôles de version.

Vérifications réellement exécutées :
- TypeScript strict sur `src/simulation/*.ts` et `src/world/architecture/houseGeometry.ts` : réussi avec TypeScript global 5.8.3.
- `verify-026-rebuild.mjs` : 2 160 assertions réussies, dont démarrage/réservation d'un ordre, sauvegarde/reprise, consommation de trois intrants, validation des snapshots et extraction sans intrant ; 110 fichiers TS/TSX transpilés sans erreur de syntaxe.
- `verify-repair.mjs` : 15 844 assertions réussies.
- Vérificateurs ciblés : économie ateliers 41, mouvements de convois 22, trajets habitants 499, routage 247, géométrie routière 796, marché 13 ; logistique des aires, décor et forêt validés.
- Le test Vitest `workshopLedgerBridge.test.ts` a été contrôlé par TypeScript avec une déclaration minimale temporaire, mais Vitest lui-même n'a pas été exécuté.
- Installation npm tentée, mais expirée ; `node_modules` absent.
- Vitest ciblé, suite complète, build Vite, Playwright, capture WebGL et bot playtest non exécutés.

Limites :
- Le registre participe désormais aux transactions des ateliers, mais la sélection des recettes utilise encore le stock agrégé historique.
- Les sorties sont physiquement enregistrées puis transférées au stock agrégé de compatibilité ; les lots ne sont pas encore conservés dans les entrepôts pour les ateliers aval.
- Les convois et les objets 3D ne sont pas encore raccordés aux lots physiques.
- Aucun changement de version de sauvegarde : v12 reste compatible.


## NORMALISATION DES SKILLS ET TRANSFERT IA — 9 DÉCEMBRE 2026

Objectif : permettre à une autre IA de reprendre le dépôt v0.10.47.0 sans mémoire de conversation et sans supposer que les souhaits du prompt maître sont déjà implémentés.

Livré :
- Audit de l'archive et documents `PROJECT_AUDIT.md`, `ARCHITECTURE.md`, `PRESERVED_SYSTEMS.md`, `REBUILD_ROADMAP.md`, `TECHNICAL_RISKS.md`, `AI_HANDOFF.md`.
- Neuf dossiers Agent Skills avec frontmatter standard `SKILL.md`, index `skills/README.md` et conservation des 38 documents métier historiques à plat.
- Contrat `AGENTS.md` renforcé pour imposer la lecture de la tâche active et le chargement progressif des skills.
- Validateur local sans dépendances `tools/validate-agent-skills.mjs`, script `check:skills` ajouté à `package.json` et intégré à `check:all`.
- Mise à jour du README, de `NEXT_TASK.md`, de `CHECKS.md` et de `SKILLS_REFERENCE.md`.

Vérifications : neuf skills et leurs liens ont passé le validateur; les contrôles Node autonomes, le typage strict ciblé et la validation GLB ont passé. Vitest et le build complet restent bloqués par l'absence des dépendances npm; aucune validation navigateur/WebGL n'est revendiquée. Le code de gameplay n'a pas été modifié.


## BUILD COURANTE — v0.10.48.0 (9 décembre 2026)

Base : continuation du snapshot utilisateur v0.10.47.0 et de la documentation Agent Skills créée pour le transfert IA. La sauvegarde reste en v12.

Changement :
- `workshopProduction.ts` expose `workshopStockView()` et `allocateWorkshopInputs()` : les décisions de recette voient le stock agrégé plus les quantités physiques libres, avec attribution agrégat d'abord puis dépôts physiques triés par ID.
- `economy.ts` indexe les quantités libres des seuls emplacements `warehouse` et `loading_bay`; `availableMaterial()` soustrait les réservations déjà actives.
- `villages.ts` persiste dans chaque nouvelle tâche la répartition des intrants, débite uniquement la part agrégée, et consomme le contexte de planification après chaque affectation afin d'empêcher le double engagement intra-tick. Normalisation et validation acceptent aussi les anciennes tâches sans allocation.
- `workshopLedgerBridge.ts` réserve chaque source physique, la transfère vers l'atelier propre au résident, puis réserve le total de l'intrant. Les identifiants sont déterministes et le staging renvoie au ledger initial si l'une des opérations échoue.
- Ajout des tests Vitest correspondants et de `tools/verify-workshop-ledger-selection.mjs` (50 assertions autonomes).
- Mise à jour des contrats, skills économiques/persistance, audit de portée, feuille de route et prochaine tâche. Version alignée dans `package.json`, titre HTML et scripts de vérification.

Vérifications réellement exécutées :
- `node tools/validate-agent-skills.mjs` : 9 skills valides.
- `node tools/verify-workshop-ledger-selection.mjs` / `npm run check:workshop-ledger-selection` : 50 assertions.
- `node tools/verify-repair.mjs` : 15 848 assertions.
- `node tools/verify-026-rebuild.mjs` : 2 160 assertions; 110 fichiers TS/TSX transpilés sans erreur de syntaxe.
- `npm run check:env` : Node 22.16.0 valide.
- TypeScript strict ciblé sur `src/simulation/*.ts` et `src/world/architecture/houseGeometry.ts` : réussi avec TypeScript global 5.8.3 (le projet déclare 5.9.2).
- TypeScript strict du test `workshopLedgerBridge.test.ts` avec un shim temporaire des types Vitest : réussi; ne constitue pas une exécution Vitest.
- Vérificateurs autonomes : économie atelier 41, marché 13, mouvement des convois 22, routage 247, géométrie routière 796, déplacements des habitants 499, disposition logistique, forêt (769) et décoration (2 855 touffes d'herbe, 1 041 buissons, 351 pierres) passés. Validation du GLB/PBR : 2 418 triangles, 8 matériaux, 24 textures incorporées; rendu runtime non vérifié.

Limites et contrôles non exécutés :
- L'installation npm précédemment tentée a expiré; `node_modules` reste absent. `vitest` et `vite` ne sont pas disponibles. `npm test` et `npm run build` ne sont donc pas validés.
- Aucun test navigateur, Playwright ou WebGL/capture n'a été exécuté.
- Les sorties de lot restent retirées vers `Settlement.stock`/`marketStock` pour compatibilité; les tâches aval ne réservent pas encore directement les sorties physiques. `Shipment` et les objets de stockage 3D ne sont pas reliés au ledger.

Prochaine tâche unique : voir `NEXT_TASK.md`, conserver les sorties dans le registre physique et faire consommer les lots par une filière aval après cartographie des consommateurs des stocks agrégés.


## BUILD COURANTE — v0.10.49.0 (9 décembre 2026)

Objectif : fermer une première chaîne de transformation physique et relier le transport de fibre à des stocks persistants sans prétendre avoir migré toute l'économie. `SAVE_VERSION` reste v12.

Changements :
- `workshopProduction.ts` définit les seules sorties physiquement autoritaires de cette tranche : `hemp_breaking:fibre`, `spinning:fil` et `weaving:toile`, pour une cible `warehouse`.
- `finishWorkshopTask` n'ajoute plus prématurément les produits au stock agrégé pendant le tick communautaire. `workshopLedgerBridge.finishTask` consomme les réservations par `completeWorkshopBatch`; les trois sorties textiles restent dans l'entrepôt, tandis que les sorties non migrées sont retirées du ledger et bridgées vers leur stock agrégé historique.
- Le contrat de fret fibre Val-Morne → Basse-Rive construit des `physicalAllocations` depuis les lots libres. `stagePhysicalShipments` réserve les sources et transfère la matière dans `shipment-cargo-<id>` de type `transit`; `deliverPhysicalShipments` reçoit la matière dans l'entrepôt destination via un reçu déterministe et marque `physicalDelivered`.
- Les champs de cargaison restent optionnels pour la compatibilité des anciennes sauvegardes; aucun incrément de `SAVE_VERSION` n'a été requis.
- Le scénario textile teste un aller-retour JSON du snapshot pendant le transit (pas localStorage/navigateur), l'arrivée physique, le filage et le tissage dans 190 ticks, l'absence de copie des stocks agrégés, l'échec sur capacité pleine, le rollback, le retry et le replay.
- Le compostage préserve une unité de chènevotte lorsqu'une papeterie est active afin d'empêcher une compétition cyclique qui empêchait le lot de pâte à papier.
- Les checkers de réparation/reconstruction historiquement épinglés en v0.10.48.0 ont été mis à jour vers le contrat v0.10.49.0.

Tests autonomes exécutés sur cette version : chaîne textile 33 assertions; économie ateliers 41; sélection ledger 52; trajets résidents 499; routage 247; géométrie 796; mouvements de charrettes 22; commerce joueur 13; forêt 769; décor 2 855 herbes + 1 041 buissons + 351 pierres; validate skills 9; assets GLB/PBR; TypeScript strict simulation. Les nombres exacts des validateurs de réparation et reconstruction sont inscrits dans `verification-v0.10.49.0.md`.

Limites : le scénario textile neutralise Edda et Ravi en fixture pour isoler la chaîne; cela ne prouve pas l'équilibre complet de la filière face à tous les autres consommateurs en jeu. Les autres routes ne sont pas ledger-backed; export et transactions joueur restent encore partiellement agrégés; les objets 3D de stockage ne sont pas raccordés aux quantités du ledger. Vitest, build Vite, navigateur/WebGL et profilage n'ont pas été exécutés faute de dépendances locales installées.

Prochaine tâche unique : migration transactionnelle de l'export régional d'une matière physique, décrite dans `NEXT_TASK.md`.


## BUILD COURANTE — v0.10.50.0 (9 décembre 2026)

Objectif : migrer une première vente externe depuis les stocks physiques sans la confondre avec un transport inter-village. `SAVE_VERSION` reste v12.

Changements :
- Ajout de `exportPhysicalMaterial()` dans `materialLedger.ts` : validation des allocations par dépôt et du village, exclusions des réservations actives, signature idempotente et reçu durable. Le débit de tous les dépôts est une mutation immuable unique.
- Ajout de `regionalExports.ts` : export de la toile de Basse-Rive depuis les emplacements `warehouse`/`loading_bay`, tampon de 4 unités, plafond de 3 par jour, prix arrondi à 90 % du prix affiché, financement limité à `regionalTreasury`, et allocations triées par identifiant.
- Le paiement transfère la monnaie de la caisse régionale vers la caisse de Basse-Rive; aucune monnaie n’est créée. Les métriques, événements et `RegionalPhysicalExportRecord` sont enregistrés une seule fois après le débit physique.
- `EconomyState.physicalExports` reste optionnel pour la compatibilité des snapshots v12 et est validé contre la signature du reçu et les réservations consommées. Le tick appelle l’export après la synchronisation des lots ateliers.
- L’exporteur historique ignore `toile` à Basse-Rive pour éviter une vente en parallèle depuis `Settlement.stock`. Les quantités agrégées historiques de toile ne sont pas automatiquement importées : limite volontaire documentée dans `TECHNICAL_RISKS.md`. Les autres produits continuent leur parcours legacy.
- Ajout de tests Vitest et d’un vérificateur autonome, intégré à `check:all`; mise à jour des contrôles de version, de la documentation technique et de la prochaine tâche.

Vérifications exécutées :
- Export régional physique : 56 assertions; chaîne textile : 33; allocation ledger : 52; économie ateliers : 41; marché joueur : 13; mouvement charrette : 22.
- Routage : 247; géométrie routière : 796; déplacements habitants : 499; forêt : 769; décor : 2 855 herbes + 1 041 buissons + 351 pierres.
- Compétences : 9 validées; assets GLB/PBR : validés; TypeScript strict simulation : réussi.
- Réparation transversale : 15 858 assertions; reconstruction : 2 160 assertions et 112 fichiers TS/TSX transpilés sans erreur de syntaxe.

Limites : Vitest, build Vite, navigateur/WebGL/Playwright et profilage non exécutés faute de `node_modules`. L’aller-retour de sauvegarde testé est une sérialisation JSON de `EconomyState`, pas une écriture réelle `localStorage`. Les autres matières d’export et villages ne sont pas encore ledger-backed. Le vieux stock agrégé de toile n’est pas automatiquement réconcilié.

Audit long lancé après amélioration du chargeur TypeScript autonome : le run 120 jours s’arrête sur 236 repas servis pour 13 320 attendus et 13 084 pénuries; pain, rations, farine et blé terminent à zéro dans les trois villages. Les assertions suivantes ne sont pas exécutées/validées. Ce problème alimentaire est indépendant de la vente physique de toile et devient prioritaire sur toute nouvelle migration commerciale.

Prochaine tâche unique : rétablir un approvisionnement alimentaire durable sur 120 jours, selon `NEXT_TASK.md`.


## BUILD COURANTE — v0.10.51.0 (9 décembre 2026)

Correction de la chaîne alimentaire intégrée des trois villages : culture vivrière indépendante du chanvre, protection des semences, compost de secours au fumier, mouture/cuisson locale et audit raccordé au tick réel économie + ledger. Le clonage complet de l'état économique à chaque heure a été remplacé par une copie ciblée des seules projections mutables. Voir `verification-v0.10.51.0.md`.


## Build historique — v0.10.52.0 (9 décembre 2026)

L’audit alimentaire intégré de 120 jours est réussi : 13 320/13 320 repas, aucune pénurie, santé minimale 100/100, 37/37 habitants satisfaits et conservation monétaire exacte. L’index physique agrège les réservations actives en un seul passage; le pont atelier/ledger ne clone plus les états sans transition; l’artisan priorise désormais les manches d’outils lorsque le stock tombe sous quatre unités (63 sorties sur l’audit).

Vérifications : stock/synchronisation 12 assertions; économie ateliers 47; sélection ledger 52; chaîne textile 33; export physique 56; marché 13; charrettes 22; routage 247; géométrie 796; déplacements 499; forêt 769; décor 2 855 herbes + 1 041 buissons + 351 pierres; skills 9; réparation 15 859; reconstruction 2 160 / 112 TS/TSX; validation GLB/PBR; TypeScript strict simulation.

Audit annuel exécuté avec succès : 365 jours / 8 760 heures, 40 515 repas, zéro pénurie, santé 100/100, 37/37 habitants satisfaits, salaires payés 4 160, arriérés 0, crédits émis/remboursés 143,56/143,56, crédits ouverts 0, écart monétaire 0. Les 44 jetons ouverts à J120 sont soldés à J210. Cibles de réapprovisionnement blé/tiges de Basse-Rive plafonnées et réserves export papier/corde ajustées pour corriger le déficit de trésorerie sans subvention. Risque restant : réserve de pain Val-Morne 0,89 jour et Hautes-Tiges 1,42 jour à J365; scénario de retard de convoi/four à créer. Vitest, build Vite, navigateur/WebGL et profilage restent non exécutés faute de dépendances locales. Voir `verification-v0.10.52.0.md` et `NEXT_TASK.md`.


## Addendum de développement — v0.10.53.0 : trois mendiants itinérants

Ajout de trois acteurs sociaux (Léon à Val-Morne, Mireille à Basse-Rive, Sacha à Hautes-Tiges) sans modifier le recensement de 37 habitants permanents. La nouvelle propriété `residentType` distingue les itinérants. Ils ne travaillent pas, ne produisent pas et ne touchent aucun salaire. Les repas et l’eau sont servis sur surplus après les permanents et leurs tampons; les dons transfèrent de la monnaie existante; les achats débitent le stock du marché et créditent la caisse. Le HUD présente séparément permanents, itinérants, repas solidaires et dons.

Le pont des dons a été branché au tick économique (auparavant la fonction existait sans être appelée). Un test de 38 assertions couvre les règles; la navigation de 40 acteurs passe 520 assertions. Une route commerciale hebdomadaire de deux miches Basse-Rive → Val-Morne est ajoutée pour permettre un accès alimentaire réel à Léon, sans entamer le tampon de 24 miches de Basse-Rive. Le fumier des itinérants n’est pas ajouté à la production de compost en l’absence d’une chaîne sanitaire réelle : l’essai avait déclenché des recettes supplémentaires et une importation de chènevotte à crédit.

Audit intégré J120 réussi : 13 320/13 320 repas aux permanents, zéro pénurie, santé 100, 37/37 satisfaits, écart monétaire 0; 215 repas solidaires, 360 unités d’eau, 9 achats, 38 jetons de dons. Stocks pain/eau positifs dans les trois villages. Léon reste avec faim 59/100 et vêtements 0; la précarité n’est pas masquée.

**Audit annuel J365 de cette version : non terminé / non validé.** Plusieurs tentatives ont dépassé la fenêtre d’exécution. Aucune affirmation de réussite annuelle pour v0.10.53.0; le rapport J365 de v0.10.52.0 est historique et ne couvre pas les mendiants. Voir `NEXT_TASK.md` pour le profiling de la croissance des reçus/réservations et le stress test de résilience. `SAVE_VERSION` reste 12.


## Addendum de développement — v0.10.54.0 : COW ledger, audit annuel avec itinérants et résilience

Le profilage de l'audit J365 a montré que les index `locations`, `reservations` et `transactionReceipts` étaient copiés à répétition et que l'agrégation des réservations actives était rescannée. Le ledger indexe maintenant les réservations actives dans un `WeakMap` par snapshot; les opérations standalone copient les dictionnaires une fois et clonent uniquement les emplacements modifiés. Le pont atelier/ledger utilise un draft privé commun aux transitions du tick et le scelle après succès; les erreurs conservent le rollback vers les snapshots d'origine. La projection `getWorkshopPhysicalStock()` est mise en cache par snapshot et `advanceVillageWorld()` reçoit une copie locale avant les mutations de fret.

L'audit réel avec les trois itinérants passe sur 365 jours / 8 760 heures en 25,05 secondes : 40 515/40 515 repas permanents, zéro pénurie, santé minimale 100, 37/37 satisfaits, 0 arriéré salarial, 0 dette commerciale, 143,56 jetons émis/remboursés, 4 160 jetons de salaires et écart monétaire 0. Les itinérants totalisent 680 repas, 1 095 unités d'eau, 30 achats et 99 jetons de dons transférés.

Le nouveau scénario déterministe de résilience retarde quatre convois de pain de 21 jours et détruit chaque jour le grain au-delà des deux semences à Val-Morne et Hautes-Tiges pendant 90 jours (107 + 299 unités détruites). Le tick intégré sert toujours 13 320/13 320 repas permanents sans pénurie, sans arriéré salarial ni écart monétaire. Une perturbation séparée de disponibilité farine indique cependant qu'une rupture prolongée à Basse-Rive mérite une modélisation métier explicite; 72 h passent, tandis que 7 jours provoquent 103 repas manquants.

`SAVE_VERSION` reste 12. Les résultats sont documentés dans `verification-v0.10.54.0.md`, les audits bruts dans `reports/`, les scripts dans `tools/` et la tâche suivante dans `NEXT_TASK.md`.


## Addendum de développement — v0.10.55.0 : pannes de moulin/four et tampon alimentaire

Ajout de `src/simulation/workshopIncidents.ts` : planning déterministe, validation stricte, vérification des chevauchements par village/installation, début et fin horodatés. Un défaut limite a été corrigé pendant cette tranche : deux incidents qui se chevauchaient sur le même moulin pouvaient être acceptés si un incident de four était intercalé dans la liste triée. L'index `lastEndByFacility` couvre désormais ce cas.

`advanceEconomyHour(state, incidents?)` propage les pannes vers le monde villageois. Les tâches de meunier/boulanger et leurs allocations sont gelées pendant l'arrêt; les productions de secours agrégées sont aussi suspendues; réparation automatique journalisée et reprise du travail à la fin de la durée. `calculateFoodReservePlan()` évalue le tampon farine/pain selon population, capacités et temps de réparation, avec un jour de marge. Le compostage ne consomme que le pain en surplus au-dessus du tampon 7 jours.

Le vérificateur dédié passe **69 assertions**. Six scénarios Basse-Rive (moulin/four × 3/5/7 jours, puis cinq jours de récupération) servent la totalité des repas attendus; aucune pénurie, tous les schémas économie/monde/ledger valides. Les audits intégrés J120 et J365 passent aussi, respectivement 13 320/13 320 et 40 515/40 515 repas, avec trois itinérants, zéro pénurie, santé 100, satisfaction 37/37, zéro arriéré, zéro dette commerciale à J365 et monnaie conservée. Temps J120 5,43 s, J365 27,21 s. Le stress test de convois/récoltes passe également.

`SAVE_VERSION` reste 12; le planning de panne est un paramètre de scénario et n'est pas sauvegardé. Limites : pas encore de directeur d'incidents gameplay, ni d'interface de réparation; les itinérants restent sans vêtements malgré six unités produites sur l'année. Voir `NEXT_TASK.md` pour la tâche suivante. Vitest, build Vite et navigateur/WebGL non exécutés faute de dépendances locales.


## Addendum de développement — v0.10.56.0 : économie vestimentaire de seconde main

Ajout de la matière `vetement_occasion` à `Material`/`MATERIALS` et d'un prix de base de 3 jetons (vêtement neuf : 18). Le remplacement d'un vêtement permanent de première vie récupère exactement une unité comme vêtement d'occasion; le remplacement d'un vêtement déjà d'occasion ne le recycle pas à l'infini. L'article reçu par un itinérant est soit débité du stock local en don, soit acheté depuis l'étal à prix réduit. Les achats débitent le stock et créditent la trésorerie; les dons n'ont aucun mouvement monétaire. Une route hebdomadaire alternée achemine le surplus Basse-Rive vers Val-Morne/Hautes-Tiges.

Le HUD affiche les stocks neufs/occasion, les prix et les compteurs de récupération, dons et ventes. Les fiches d'acteurs affichent le cycle du vêtement et le nombre cumulé d'articles d'occasion reçus. Le suivi de stock compare les quantités récupérées aux stocks de village/étal, au transit, aux articles portés et aux articles usés. La normalisation de `clothingCycle`, `secondHandGarmentsReceived`, des compteurs et du stock `vetement_occasion` est additive; `SAVE_VERSION = 12` ne change pas.

Audits intégrés exécutés après la dernière modification : J120, 5,51 s, 13 320/13 320 repas, zéro pénurie, santé 100, satisfaction 37/37, conservation monétaire et vestimentaire exacte. J365, 25,47 s, 40 515/40 515 repas, zéro pénurie, santé 100, satisfaction 37/37, salaires 4 160, crédits émis/remboursés 142,88/142,88, aucun crédit restant, aucun arriéré, monnaie conservée. J365 : six pièces récupérées, quatre dons, deux ventes et six articles mis au rebut en fin de vie; delta de conservation zéro. Les trois itinérants acquièrent deux, trois et un vêtements pendant l'année, mais les pièces sont toutes usées à la clôture. La disponibilité continue de vêtements reste limitée par la production annuelle de six unités.

Suite de régression exécutée : seconde main 30, itinérants 38, incidents 69, index stock physique 12, copy-on-write 25, ateliers 47, ledger-selection 52, textile 33, marché 13, export 56, déplacements 520, routage 247, géométrie 796, forêt 769, décor déterministe, Agent Skills 9, réparation 15 859, reconstruction 2 160, validation GLB/PBR et TypeScript strict ciblé. Voir `CHECKS.md` et `verification-v0.10.56.0.md`.

Limites : Vitest, build Vite et navigateur/WebGL n'ont pas été exécutés car `node_modules` est absent; le typage ciblé utilise TypeScript global 5.8.3 alors que `package.json` prévoit `~5.9.2`. La prochaine tâche est un véritable cycle d'achats des ménages permanents, financé par leurs bourses et relié aux stocks/réassorts physiques.


## Addendum de développement — v0.10.57.0 : économie des ménages et fiabilité du rendu

Correction d'une perte de précision dans `normalizeVillageWorld()` : les montants financiers étaient normalisés par `clamp()` entier; `clampMoney()` arrondit maintenant à deux décimales et conserve les centimes des anciennes sauvegardes v12. Vérificateur 15 assertions.

Les résidents font des achats déterministes sur un stock d'étal réel, selon leurs besoins et leur budget. Le paiement transfère l'argent, les ventes sont limitées, les arriérés bloquent les dépenses facultatives et les vêtements remplacés suivent le cycle seconde main. Les échecs ne sont plus retentés chaque jour : 3 jours après rupture, 5 jours après budget insuffisant, 1 jour après arriéré/file. Test ménage/marché : 53 assertions. Les compteurs d'échecs sont des tentatives cumulées (pas des clients uniques).

Robustesse de rendu : `WebGLContextMonitor` capte la perte/restauration du contexte, nettoie ses listeners et signale l'état au joueur; les matériaux procéduraux retombent sur DataTextures neutres lorsque le Canvas 2D est indisponible. Check statique : 11 assertions. Aucun navigateur/WebGL réel n'a été lancé.

Audits finaux après les temporisations : J120 13 320/13 320 repas, 15 achats, 41 jetons et 1 347 tentatives sans achat; J365 40 515/40 515 repas, 29 achats, 83 jetons et 4 431 tentatives sans achat. Zéro pénurie, santé 100, 37/37 satisfaits, salaires 4 160, crédit émis/remboursé 141,56/141,56, arriérés/crédit final 0, monnaie conservée. Les vêtements restent trop rares; aucun itinérant ne termine l'année avec une tenue réutilisable.

Régressions rejouées : monnaie 15, marché ménages 53, seconde main 30, itinérants 38, incidents 69, résilience J120, réparation 15 860, reconstruction 2 160/115 fichiers TSX/TS analysés, graphics safety 11, index physique 12, copy-on-write 25, ateliers 47, sélection ledger 52, textile 33, marché joueur 13, export 56, charrettes 22, routes 247, géométrie 796, navigation 520, forêt 769, décor 2 855 herbes/1 041 buissons/351 pierres, Agent Skills 9, assets GLB/PBR et TypeScript strict simulation.


## 2026-12-09 — v0.10.58.0 — renommage et première passe art direction

- Renommage de l'identité active en Ganja Dynasty (`ganja-dynasty`), titre, HUD, favicon, scripts et documents de reprise. Les rapports historiques restent intacts.
- Détection/correction d'un hook `useMemo` non importé dans `App.tsx`.
- Détection/correction de la factory R3F `Canvas gl`: création et retour d'une instance `THREE.WebGLRenderer`.
- Pipeline de rendu sRGB + ACES, lumière/ciel commun, budget graphique adaptatif et anisotropie clampée par les capacités GPU.
- Sol répété PBR corrigé pour les espaces colorimétriques et les mipmaps; cultures de Basse-Rive regroupées en instances.
- Skills Three.js/WebGL et références officielles ajoutés.
- Contrôles locaux: 22 assertions graphiques et 206 assertions marque/rendu. Build, Vitest complet, navigateur et GPU non exécutés.


## 2026-12-09 — v0.10.60.0 — audit annuel reprenable et consolidation

- Nouveau runner `tools/run-annual-economy-audit.cjs`: exécute l'audit complet en sous-processus, checkpoint JSON par chunk, reprise après interruption, rapport final écrit seulement après assertions de clôture. Le checkpoint porte la version et la durée cible; le write est réalisé dans un fichier temporaire du même répertoire puis renommé.
- `npm run audit:economy:annual` appelle maintenant ce runner; taille par défaut 90 jours, surcharge `ECONOMY_AUDIT_CHUNK_DAYS`. `npm run check:annual-audit-runner` exécute un audit de 120 jours en deux processus (7 assertions). `verify-economy-checkpoint` confirme l'équivalence exacte sur 96 ticks (5 assertions).
- Audit J120 v0.10.60.0 : 13 320/13 320 repas, 0 pénurie, 100 santé minimale, 37/37 permanents satisfaits; 15 achats pour 41 jetons, 1 347 tentatives sans achat; monde/économie/ledger valides.
- Audit J365 v0.10.60.0 : 40 515/40 515 repas, 0 pénurie, santé 100, 37/37 satisfaits; salaires 4 160; crédits 141,56 émis et remboursés; dette et arriérés 0; conservation monétaire 0. Exécution en 10 chunks cumulés sur trois invocations, avec deux reprises après interruptions de l'environnement.
- Marché à J365 : 29 achats, 6 clients uniques, 83 jetons de recettes, 4 431 tentatives sans achat (4 299 ruptures et 132 refus budget). Aucun stock ni monnaie n'a été créé pour améliorer artificiellement le résultat. Le réassort solvable reste une priorité.
- Suite finale rejouée : 10 skills valides; annual runner 7; checkpoint 5; graphics-quality 22; brand/rendering 206; graphics safety 11; finances 15; marché ménage 53; repair 15 860; rebuild 2 160/117 fichiers; routes 247; géométrie 796; forêt 769; décor 2 855 herbes/1 041 buissons/351 pierres; navigation 520; itinérants 38; seconde main 30; ateliers 47; nourriture 15; index physique 12; ledger copy-on-write 25; résilience J120; incidents 69; textile 33; sélection ledger 52; marché 13; export physique 56; charrettes 22; TypeScript strict simulation; environnement Node 22.16.0; validation assets GLB/PBR réussie.
- `npm test` non disponible (`vitest: not found`). `npm run build` échoue dans l'environnement car React/Three/Vite et leurs types sont absents de `node_modules`; les erreurs JSX en cascade ne constituent pas un diagnostic complet du projet installé. Aucun `package-lock.json` généré faute d'accès au registre npm. Aucun lancement navigateur/Playwright/WebGL/GPU ni capture graphique réelle exécuté.
- Le fichier vide `reports/audit-village-economy-365d-v0.10.54.0.json` (sortie incomplète d’un audit ancien) a été supprimé afin qu’aucun fichier vide ne puisse être interprété comme un rapport valide.
- `SAVE_VERSION = 12` conservée.


## 2026-12-09 — v0.10.61.0 — réassort marchand assisté de Val-Morne

- Tess (herboriste de Val-Morne) reçoit un créneau de réassort à 9 h uniquement lorsque le village ne possède pas de `marchand`. Les recettes de savon à 8/14 h et baume à 10 h sont conservées.
- Le réassort utilise le planificateur pondéré existant et le pont atelier/ledger avec `target: 'market'`; les réserves et le plafond de 3 unités par lot restent appliqués.
- Vérificateur réassort enrichi à 43 assertions, incluant le rôle de Tess et l'absence de régression de ses recettes habituelles. Vérificateur comptoir 23; marché ménage 53; ateliers 47; TypeScript strict simulation exit 0.
- Audit J120 : 13 320 repas, zéro pénurie, 24 ventes/achats, 9 clients et 73 jetons de recettes. Val-Morne fait 9 ventes / 32 jetons.
- Audit J365 : 40 515 repas, zéro pénurie, zéro arriéré salarial, zéro crédit final, zéro écart monétaire; 52 ventes, 9 clients, 157 jetons de recettes. Val-Morne 23 ventes / 74 jetons, Basse-Rive 28 / 79, Hautes-Tiges 1 / 4.
- 4 385 tentatives sans achat (4 205 stockouts, 180 refus budget) restent mesurées comme tentatives répétées; elles ne sont pas un nombre de clients uniques. La production textile reste basse (6 vêtements neufs par an) : priorité suivante, capacité textile et répartition des marchandises entre les trois villages.
- Audit J365 repris sur checkpoint après interruptions de limite d'exécution; 36 chunks cumulés. Le rapport `runnerInvocationChunks` correspond à la dernière invocation uniquement.
- Build Vite, Vitest complet, navigateur/WebGL/GPU et captures comparatives non exécutés faute de dépendances et de navigateur de test.


- Correctif du runner v0.10.61.0 : les checkpoints persistent désormais `runnerInvocations`; le rapport distingue le nombre total d'invocations et les chunks de la dernière invocation. `ECONOMY_AUDIT_MAX_CHUNKS_PER_INVOCATION` permet une suspension propre avec checkpoint restant. Le test du runner passe à 12 assertions et simule une interruption volontaire après le premier chunk puis une reprise par une deuxième commande.

## 2026-12-09 — Refonte transversale de la documentation v0.11

- Audité l'archive source `ganja-dynasty-v0.10.61.0-ai-handoff.zip` et confirmé son SHA-256 par le sidecar fourni.
- Cartographié le socle React/Three/Rapier/Zustand, les recettes chanvre, le ledger agrégé, le bridge atelier, les exports, les migrations v1→v12 et les limites de la chaîne physique.
- Réécrit les documents d'entrée et la carte d'architecture pour séparer **EXISTANT**, **PARTIEL**, **TESTÉ** et **CIBLE**.
- Ajouté les contrats architecture lots/traçabilité, filière chanvre, science/réglementation/biotech, économie régionale/contrats et monde visuel/assets.
- Ajouté feuille de route cible v0.11.00.0 et matrice d'acceptation; défini comme tâche active le premier vertical slice de lots sur récolte + teillage.
- Créé deux Agent Skills (filière chanvre; science/réglementation/biotech) et actualisé les skills de reprise, économie, persistance, assets, QA et rendu. Validation finale des skills : 12 `SKILL.md` valides.
- Préservé les documents historiques; remplacé la feuille de route obsolète par un pointeur vers la roadmap active.
- Aucun code applicatif ni schéma de sauvegarde modifié. Package version maintenue à `0.10.61.0`.
- Vérifications exécutées : environnement, validateurs textile/stock/ledger/export/sélection, typecheck strict simulation et validation structurelle GLB. Vitest complet, build Vite, navigateur/WebGL et audits économiques longs non rejoués.


## Build de travail 0.11.0 — 9 décembre 2026

- Base de code reprise : v0.10.61.0 (archive réelle vérifiée dans le tour précédent).
- Ajout de `src/simulation/materialLots.ts` avec `MaterialLot`, validation de provenance, création legacy sans données inventées, bilan masse sèche/eau et génération de lots enfants équilibrés.
- Ajout de `src/tests/materialLots.test.ts` (tests écrits, NOT RUN : Vitest absent).
- Ajout du skill `adaptive-world-simulation`; registre de skills porté à 13 et validé.
- `package.json` porté à `0.11.0`; `SAVE_VERSION = 12` inchangé.
- `npm run check:simulation-types` : PASS. `npm run build` et `npm test` : NOT RUN / bloqués par dépendances non installées.
- Le flux lot-level n’est pas relié à `hemp_harvest`, `hemp_breaking` ou au ledger.

## 2026-12-09 — Audit de cohérence documentaire et reprise v0.12.0

- Repris les documents actifs depuis le code courant au lieu de reconduire les descriptions historiques v0.10.x/v0.11.0. Les versions de référence sont désormais `package.json = 0.12.0` et `SAVE_VERSION = 13`; les anciens rapports ont été conservés avec leur statut historique.
- Réconcilié les statuts du recrutement : 3 bureaux, 16 profils de poste, conversion d'un itinérant existant, logement, prime, paie, priorités et XP. La Maison des Métiers reste un mesh conditionné par le niveau du bureau, pas encore un chantier matériel avec porte/collider dédié.
- Clarifié le statut des tâches : les recettes et `workTask` sont attribuées par les règles automatiques existantes. Le panneau HUD affiche les tâches déjà en cours; aucun `ProductionOrder` ni file persistante créée par le joueur n'existe encore.
- Clarifié le statut du modèle `materialLots.ts` : prototype de domaine présent, importé uniquement par son test, non relié aux récoltes, teillage, ledger ou sauvegarde.
- Ajouté `docs/architecture/current-system-map.md`, réorganisé `BACKLOG.md` autour de l'unique tâche `NEXT_TASK.md`, marqué `DOCUMENTATION_REFACTOR.md` et les contrats plus anciens comme historiques/originels, et harmonisé les documents d'entrée, d'architecture, de qualité et les skills.
- Ajouté `tools/validate-markdown-links.mjs` et `npm run check:docs`; 106 destinations de liens locaux vérifiées dans 120 fichiers Markdown, zéro lien cassé. Les 14 Agent Skills canoniques sont également valides.
- Inventaire courant du paquet source : 357 fichiers, 120 Markdown, 122 sources TS/TSX, 43 suites Vitest, 34 outils autonomes et 14 Agent Skills. `package-lock.json` absent; aucun lockfile n'a été fabriqué.
- Contrôles autonomes réussis : environnement Node 22.16.0; 227 assertions marque/rendu; 15 860 assertions réparation statique; 2 160 assertions de continuité et transpilation des 122 fichiers; routes 247, géométrie 796, navigation résidents 520, emploi 102, économie ateliers 47, résilience 120 jours / 13 320 repas sans pénurie, incidents atelier 69, chaîne textile 33, sélection ledger 52, marché 13, export physique 56, mouvement de cargaison 22; GLB validé (2 418 triangles, 8 matériaux, 24 PNG); TypeScript strict ciblé simulation réussi avec TypeScript global 5.8.3.
- `npm run check:all` a dépassé le délai de 300 secondes au contrôle `check:workshop-incidents`; ce contrôle et les validateurs suivants passent isolément. Ne pas annoncer le script global comme terminé.
- `npm test` reste bloqué (`vitest: not found`). `npm run build` reste bloqué par les dépendances/types React, Zustand, Three.js, R3F et Vite absents. Aucun test navigateur/WebGL, Playwright ou profilage GPU effectué. Le build demeure `0.12.0-preview`, sans `dist/` revendiqué.
- La tâche suivante unique reste `v0.12.1 — ordres de travail persistants par atelier`, définie dans `NEXT_TASK.md`.


## 10 DÉCEMBRE 2026 — v0.12.2-preview.1 / rendu adaptatif

- Étude Aholo Viewer : renderer 3DGS/mesh, LOD chunké, détails par surface projetée/budget, tri WebAssembly SIMD/workers et règles de libération GPU. Décision : pas de second renderer runtime sans asset SOG représentatif et benchmark.
- Ajout d’un governor adaptatif : temps d’image lissé, baisse du DPR/LOD visuel/cadence d’ombre sous charge, récupération plus lente avec hystérésis et plafond matériel.
- Ajout diagnostics F3 du profil matériel, profil automatique et portée LOD.
- Tests Node ciblés de charge/récupération/plafond/LOD; tests Vitest écrits mais à exécuter avec les dépendances.
- SAVE_VERSION reste 14. Aucun impact sur économie, population, stocks, collisions ou sauvegardes.
- Limite non levée : build Vite et navigateur/WebGL à valider avec un environnement équipé.


## 10 DÉCEMBRE 2026 — v0.12.2-preview.2 / budget d’animation PNJ et ombres adaptatives

- Regroupé les mises à jour des villageois dans `NpcAnimationSystem` et `npcAnimationRegistry`; `VillagerAvatar` ne possède plus un callback `useFrame` individuel.
- Cadencé uniquement les poses procédurales à 30/36/45 Hz selon le tier. Les tests ont d’abord détecté un problème de tolérance flottante au tier 45 Hz (599/600 frames); l’epsilon a été retiré et le test sur dix secondes passe à 449–450 updates attendues.
- Le tier runtime low désactive désormais `DirectionalLight.castShadow`; le retour à balanced/high réactive les ombres et demande une mise à jour du shadow map.
- F3 expose le nombre d’avatars enregistrés dans le scheduler. Aucun changement de simulation, déplacement, Rapier, collisions, économie ou SAVE_VERSION (14).
- Vérifications : scheduler 13 assertions; governor/ombres 15; skills 14; docs 107 liens/127 Markdown; repair 15 860; rebuild 2 160/132 sources; graphics 22; safety 11; forêt 769; décor 2 855/1 041/351; travel 520; routing 247; géométrie 796; emploi 102; ateliers 47; sélection ledger 52; ledger copy-on-write 25; TypeScript strict simulation et modules purs du rendu.
- Vitest complet, build Vite, navigateur/WebGL et benchmark CPU/GPU réel non exécutés dans cet environnement. Aucune hausse de FPS mesurée ni revendiquée; la prochaine tâche est le benchmark reproductible navigateur/GPU.

## 10 DÉCEMBRE 2026 — v0.12.3-preview.1 / corrections du build Netlify

Le log Netlify de la preview.2 a confirmé l'installation des dépendances, puis listé des erreurs TypeScript concrètes. La preview.4 corrige les props de rotation R3F, l'anisotropie des aprons, le contrat `roofColor`, les identifiants/imports inutilisés et les types stricts des tests morph/lot/migration. Un premier correctif `roof` sur le wrapper de maison a été rejeté par le contrat statique; le wrapper est maintenant aligné sur `roofColor`, et `verify-repair` repasse.

La branche contient aussi une capture benchmark F3 exportée en JSON, testée par 16 assertions; aucun temps GPU n'est mesuré et aucune capture en navigateur n'a encore été faite. Contrôles ciblés : 247 brand/rendering, 15 860 repair, 2 160 continuation/transpile (134 TS/TSX), 14 skills, 107 liens, plus tests indépendants des routes, PNJ, forêt, économie, ateliers, ledger, export et fret.

Limite : installation locale bloquée par DNS npm (`EAI_AGAIN`), donc la compilation Netlify de la preview.4 n'a pas encore été rejouée. Le build preview.2 fourni par l'utilisateur avait échoué pendant `tsc -b`; la preview.4 reste `preview` jusqu'à validation réelle de `npm run build`, Vitest et du navigateur. `SAVE_VERSION = 14` reste inchangée.


## 10 DÉCEMBRE 2026 — v0.12.3-preview.1 / observabilité, preload, grange PBR

Le log Netlify fourni confirme que la preview.4 compile et déploie correctement. Son bundle principal reste volumineux (3,90 MB minifié / 1,31 MB gzip), ce qui a motivé le découpage des vendor chunks et le chargement différé des deux grandes scènes. Les modules de Serre 7/Basse-Rive, du joueur, des PNJ principaux et de la caméra sont préchargés avant le jeu ; 24 textures de routes et de grange ainsi que le GLB partagé sont mis en cache par Drei. Les sourcemaps ne sont plus publiées dans les builds production.

Un journal F8 local capture erreurs JS, rejets de promesses, console.warn/error, ressources lentes/échouées, long tasks, WebGL, crashs de boundaries et transitions. Export manuel JSON, buffer 350 événements, secrets filtrés ; aucune télémétrie réseau. Les transitions sont instrumentées et Rapier est remonté par clé de zone.

La variante `farm` ne réutilise plus le cottage : `FarmBarn` affiche une grange bois/chaume/pierre PBR. Les matériaux/maps clonés sont partagés au lieu de créer un lot par instance. Les murs respectent le contrat des colliders résidentiels et la porte 1,20 m. Un fallback procédural reste disponible si les textures échouent.

Validations exécutées pour cette source : `verify-runtime-diagnostics.mjs` 52 assertions, `verify-netlify-build-fixes.mjs` 11. `SAVE_VERSION = 14` inchangée. Le build Netlify, Vitest, les tests navigateur, le benchmark et la reproduction du crash en quittant la grange restent à faire. L'utilisateur devra exporter F8 si le crash persiste.


## 10 DÉCEMBRE 2026 — outillage F8 et inventaire AAA

- Ajout de `AAA_REMAINING_TASKS.md`, registre de 175 tâches ouvertes structurées par dépendances, de la stabilisation `.5` jusqu'à la release candidate et aux jalons AAA.
- Ajout de `tools/audit-runtime-report.mjs` pour vérifier la version d'un export F8, les erreurs runtime, les répétitions `renderBufferDirect`, les réparations morph, les meshes mis en quarantaine et les alertes de performance. Le filtre par `appVersion` évite de confondre l'historique local des anciennes builds avec les erreurs de la build testée.
- Ajout de `tools/verify-runtime-report-audit.mjs` : 14 assertions passent. La commande `npm run check:runtime-report-audit` est intégrée à `check:all`.
- Validations relancées : renderer 43, diagnostics 67, fixes Netlify 11, graphics adaptatifs 15, budget animation 13, benchmark 16, graphics quality 22, graphics safety 11, Skills 14, liens Markdown 112/144, reconstruction 2 160 assertions et 145 sources TS/TSX transpilées, typecheck strict simulation réussi.
- Le F8 transmis reste `.2`; le nouveau CLI le rejette comme preuve de `.5`, ce qui est le résultat attendu. Le déploiement `.5`, le build Vite complet, Vitest et le parcours WebGL restent à effectuer.
- Aucun code gameplay/runtime, asset ni schéma de sauvegarde modifié. Version déclarée inchangée `0.12.3-preview.5`; `SAVE_VERSION = 14`.


## 10 DÉCEMBRE 2026 — v0.12.3-preview.6 / navigation hybride et routes dégagées

- Partage de la largeur minimale d'accotement entre géométrie visible et clearance du placement; validation des empreintes par distance segment/rectangle orienté.
- Redessin de la bretelle papeterie et déplacement des implantations/workpoints qui empiétaient sur les accotements visibles.
- Ajout du pathfinder piéton local A* 8 directions, bounded grid, sans corner-cutting, lissage ligne-de-vue, revalidation des segments, cache de 384 chemins max et clés contenant tous les paramètres de recherche. Les coordonnées des extrémités sont préservées à l'exact lors d'un cache hit.
- Composition des trajets résidents : graph routier régional + A* d'accès; tests pour les 40 habitants et itinérants. Aucun pathfinding à chaque frame. Correction yaw des maisons et colliders de Basse-Rive.
- Revue GitHub archivée : `recast-navigation-js`, `three-pathfinding`, `Yuka`, upstream Recast/Detour. Recast est candidat pour le navmesh/crowd ultérieur, mais pas ajouté comme dépendance avant build WASM contrôlé.
- Tests ciblés : A* 22, resident travel 736, road routing 296, road geometry 849, runtime report 14, diagnostics 67; TypeScript strict/noUnused simulation réussi avec global TypeScript 5.8.3.
- Non exécutés : `npm run build`, Vitest, navigateurs réels, Rapier/WebGL; aucun résultat complet déclaré. `SAVE_VERSION = 14`.
