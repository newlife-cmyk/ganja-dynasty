> **AVERTISSEMENT — mémoire historique**
> Ce fichier conserve des notes de décisions et de versions précédentes. Il ne constitue plus une source d'instructions active. Pour reprendre le projet, consulter d'abord `AI_HANDOFF.md`, `AGENTS.md`, `NEXT_TASK.md`, puis `PROJECT_AUDIT.md`, `ARCHITECTURE.md` et `CHECKS.md`. En cas de conflit, le code et les tests actuels prévalent.

# MEMORY.md — TÊTE DE BEUH : ORIGINES
Dernière mise à jour : 2026-12-06
Phase : v0.10.4 — stabilité du village renforcée (sélecteurs Zustand 5 stables, proxies caméra à faible coût, LOD et interactions PNJ cohérentes), fondations et sols alignés, emprise faciale botanique protégée; transitions Rapier différées et protégées contre les doubles déclenchements — visage facial et tête botanique procéduraux conservés (grappes de calices, bractées, trichomes sur grappes, pistils, feuilles composées, matières fleur/feuille); prefab architectural GLB, cutaway, colliders et accès aux trois villages conservés
Stack : Three.js + React Three Fiber + TypeScript + Vite + Rapier + Zustand

## 1. Décisions techniques
- Projet navigateur autonome, progression locale sans backend obligatoire.
- Rendu R3F, physique Rapier, UI HTML superposée.
- Simulation de progression séparée du rendu via Zustand.
- Sauvegarde locale JSON versionnée (v8), migrations séquentielles v1 → v8, reçus de transaction et copie de secours.
- Assets provisoires procéduraux jusqu'à validation du gameplay.
- Les contrats techniques sont individualisés dans `skills/00` à `skills/21`; `skills/21-ai-engineering-contract.md` reprend le contrat qualité fourni.
- Les routines PNJ de cette tranche sont des FSM/waypoints locaux, déterministes et légers.
- Bud v0.10.0 reste un personnage procédural; la densité botanique est augmentée sans prétendre à un sculpt GLB final ni à des textures scannées.

## 2. État des systèmes
| Système | Statut | Fichier(s) | Testé ? | Notes |
|---|---|---|---|---|
| Setup Vite / React / TS | Présent | package.json, vite.config.ts | Non | Installation npm expirée |
| Monde Serre 7 | Prototype jouable visé | src/world/Greenhouse.tsx | Non | Capsule, vanne, interaction E |
| Joueur / physique | Prototype instrumenté | src/entities/player/Player.tsx, src/entities/player/movement.ts | Contrôles purs isolés | Rapier à 1/60 s, WASD physique → ZQSD AZERTY, flèches, deadzone manette, mouvement relatif caméra; runtime à confirmer |
| Caméra 3e personne | Prototype | src/systems/camera/FollowCamera.tsx | Non | Orbite, zoom et raycast |
| PNJ Mara | Prototype | src/entities/npcs/Botanist.tsx | Non | Dialogue de quête |
| PNJ Ilyes | Nouveau prototype | src/entities/npcs/Scavenger.tsx | Non | Patrouille waypoint, clic et interaction de proximité |
| Dialogues | Prototype | src/data/dialogues.ts, src/ui/Dialogue.tsx | Non | Deux arbres; choix clavier 1/2 |
| Quêtes | Prototype | src/data/quests.ts, src/core/store.ts | Non | Quête pompe + collecte |
| Inventaire | Prototype enrichi | src/core/store.ts, src/ui/HUD.tsx | Non | Piles, panneau consultable, descriptions et plantation contextuelle; limites de slots non faites |
| Réputation / attributs | Prototype | src/core/store.ts | Non | Réputation Botanistes/Réseau; attributs persistants, +1 Empathie via plantation |
| Sauvegarde | Implémenté v8 | src/systems/save/saveGame.ts | Tests écrits, non exécutés via Vitest | Migrations séquentielles v1→v8, reçu de transactions, staging et copie de secours; validation des structures |
| UI / HUD | Prototype enrichi | src/ui | Non | Inventaire interactif, fiches d’objets, actions contextuelles; commandes tactiles basiques; caméra tactile à faire |
| WebGPU fallback | À faire | — | Non | WebGL2 standard actuellement |
| Craft initial | Prototype | src/world/GreenDistrict.tsx, src/core/store.ts | Non | Kit de réparation : 2 ferrailles + 1 capsule; consommé pour réparer le relais |
| Zone Verte | Prototype | src/world/GreenDistrict.tsx, src/ui/App.tsx | Non | Transition aller-retour, caisses, établi, Nora, relais radio réparable |
| Économie villageoise | Prototype systémique v0.7 + marché idempotent v0.9 | src/simulation/economy.ts, src/simulation/villages.ts, src/systems/economy/trade.ts, src/ui/HUD.tsx | Simulation isolée 20 jours; logique de marché couverte par tests écrits | Trois villages, 17 habitants, chaînes chanvre/textile/corde/chanvrelime/huile, besoins faim/eau/repos/social/santé/vêtements, caravanes, prix dynamiques, logement et pactes; zéro pénurie alimentaire/eau dans le scénario de départ |
| Personnalités PNJ | Prototype systémique | src/simulation/social.ts, src/simulation/villages.ts, src/ui/Dialogue.tsx, src/ui/HUD.tsx | Simulation isolée | 17 habitants nommés, traits, humeur, relations joueur/voisins, mémoire des choix, routines métiers et interactions aide/franchise/commerce/provocation |
| Combat / audio spatial | À faire | — | Non | Pas encore implémentés |
| Personnage joueur Bud | Prototype procédural enrichi | src/entities/player/BudCharacter.tsx, BudEye.tsx, budExpression.ts | Tests purs du visage; rendu non validé | Grappes botaniques, iris radial, paupières extrudées, micro-saccades, sourire animé; sculpt/rig GLB final encore à faire |

## 3. Prochaine tranche
1. Installer les dépendances et exécuter `npm run build` / `npm test`; corriger les éventuels problèmes de typage/runtime.
2. Détailler les quartiers de Val-Morne et Hautes-Tiges (intérieurs, ateliers interactifs, collisions et routines), déjà présents dans la région continue.
3. Donner aux habitants hors zone des routines visuelles et des événements sociaux plus détaillés.
4. Ajouter rachat/vente d’objets par le joueur, contrats commerciaux et prix affichés en dialogue.
5. Ajouter sécurité, santé avancée, maladies, naissances/décès et rattrapage hors ligne.
6. Améliorer le contrôleur mobile et la caméra tactile.

## 3A. BUILD 0.9.0 — Contrat d’ingénierie et non-régression
- Contrat qualité utilisateur intégré dans skills/21-ai-engineering-contract.md : version/API vérifiées, séparation simulation/rendu, mesure réelle, sécurité, sauvegardes récupérables, opérations atomiques/idempotentes et contrôles spatiaux.
- Entrées : Set de touches + justPressed, flèches, codes physiques AZERTY, lecture manette avec deadzone 0,15 et réutilisation des objets de déplacement. Rapier utilise un pas fixe 1/60 s dans App.
- Interactions : capsule, vanne, ferraille et fabrication du kit utilisent des actions atomiques du store; les ramassages sont idempotents et le craft ne consomme pas les ingrédients si les conditions échouent.
- Marché : executeVillageTrade est une transition pure tout-ou-rien; identifiant de commande et reçus persistés, replay sans double débit/crédit. Garantie locale seulement, pas d’autorité multi-joueur côté serveur.
- Sauvegarde : version 8; migrations séquentielles v1→v8; reçus dédupliqués et bornés; écriture .tmp, vérification, copie .bak, commit et restauration en cas d’échec. localStorage n’est pas une transaction multi-clé.
- Diagnostic F3 : FPS, intervalle d’image, draw calls, triangles, nombre de géométries/textures et coût CPU du callback contrôleur. L’intervalle image n’est pas le CPU frame total; les métriques GPU sont les compteurs du renderer après rendu.
- Le système de diagnostic ne modifie pas l’état de jeu. Aucun setState n’est appelé depuis useFrame. Les plantes répétées restent instanciées et les matériaux procéduraux sont partagés.
- WebGL2 reste le renderer courant. WebGPU/TSL n’est pas activé dans cette tranche : nécessite une migration de renderer et une validation indépendante des versions R3F/Three.

### Tests et validation de la tranche 0.9.0
- Tests Vitest ajoutés/actualisés : movement, input, inventaire, transaction pure, idempotence, migration v1→v8, sauvegarde récupérable et progression.
- À exécuter encore : npm test, npm run build et test navigateur, car node_modules n’est pas installé dans cet environnement.
- Le typecheck global applicatif ne peut pas être revendiqué sans les types des dépendances React/R3F/Rapier/Zustand.

## 4. Bugs connus / limites
- Build 0.9.3 : les trois villages sont accessibles dans une région continue de 120 × 100 m. Basse-Rive possède le quartier artisanal le plus développé; Val-Morne et Hautes-Tiges restent des zones procédurales moins détaillées et sans bâtiments intérieurs pleinement interactifs.
- Les habitants de Basse-Rive ont des déplacements visuels selon leur activité et leur repos; les routines visuelles de Val-Morne et Hautes-Tiges restent hors champ.
- Le monde avance toutes les 5 secondes lorsque l’application est ouverte; aucun rattrapage hors ligne.
- `npm install --no-audit --no-fund` a dépassé 120 secondes; aucune compilation ni suite Vitest n'est revendiquée.
- L'API exacte de CharacterController et la collision caméra doivent être testées au runtime avec les versions installées.
- Les humains et une partie du décor restent des placeholders géométriques. Bud a maintenant une géométrie botanique plus dense, mais reste un prototype procédural et pas un sculpt/rig GLB haute fidélité.
- Le panneau d’inventaire est utilisable au clavier et au tactile, mais la caméra tactile et la validation complète de l’accessibilité restent à faire.
- La plantation est limitée à la zone Serre 7, mais le contrôle de proximité physique du bac de culture n’est pas encore imposé par l’action UI.
- La patrouille d'Ilyes est locale à la scène et ne simule pas encore les PNJ hors zone.
- Les migrations v1/v2/v3/v4/v5 → v6 ont des tests écrits et une vérification isolée; la suite Vitest et le test réel dans le navigateur restent à exécuter.
- Le système d'interaction E du décor et celui des PNJ doivent être validés en jeu pour vérifier la priorité des cibles.

## 5. Journal
- 2026-12-04 : base modulaire 0.1.0 créée.
- 2026-12-04 : correction de syntaxe des dialogues, contrôleur, caméra et interaction quête dans 0.1.1.
- 2026-12-04 : ajout d'Ilyes, patrouille par waypoints, deuxième arbre de dialogue, interaction de proximité et réputation Réseau dans 0.1.2.
- 2026-12-04 : tests unitaires supplémentaires écrits pour les choix d'Ilyes; non exécutés.
- 2026-12-04 : tranche 0.2.0 — ajout de la Zone Verte, transition aller-retour, Nora, jetons, récupération de ferraille, recette du kit de réparation et migration de sauvegarde v1 vers v2. Tests ajoutés mais non exécutés faute d'installation npm complète.
- Vérification syntaxique TypeScript/TSX effectuée avec le compilateur global : 16 fichiers, 0 diagnostic de syntaxe.
- `npm install --no-audit --no-fund --ignore-scripts` a expiré après 120 s; compilation complète et Vitest non exécutés. Le contrôle `tsc -p tsconfig.app.json` reste bloqué par les dépendances absentes (React, Zustand, Three/R3F, types).

- 2026-12-04 : tranche 0.3.0 — quête « Le signal perdu », relais réparable avec consommation du kit, récompense unique (+2 Réseau, +5 jetons), feedback visuel du relais et migration de sauvegarde v1/v2 vers v3. Tests ajoutés mais non exécutés (dépendances npm indisponibles).
- 2026-12-04 : contrôle 0.3.0 — `npm test` indisponible (`vitest: not found`); `npm run build` bloqué par les dépendances absentes (React, Zustand, Three/R3F, Vite et types). La vérification syntaxique TS/TSX reste à 0 diagnostic; aucune compilation complète ni exécution Vitest n’est revendiquée.

- 2026-12-04 : tranche 0.4.0 — inventaire consultable avec fiches et actions contextuelles, plantation d’une capsule dans la Serre 7, pousse visible, récompense de réputation Botanistes et +1 Empathie; attributs persistés dans les sauvegardes et restaurés au chargement. Le chargement ignore une sauvegarde JSON illisible et tente les anciennes clés. Tests ajoutés mais non exécutés (dépendances npm indisponibles).

- 2026-12-04 : tranche 0.5.0 — ajout d'une simulation horaire déterministe : récolte, mouture (2 blés → 1 farine), cuisson (1 farine → 2 pains), consommation des habitants selon population/repas, pénuries et prospérité, caravanes blé aller/pain retour entre Val-Morne et Basse-Rive, charrette visible sur la route, stocks et journal. Le panneau Villages affiche stocks, bilans et journal. Tests logiques isolés sur 20 jours : 0 ration manquante dans le scénario de départ; Vitest et build complets non exécutés faute de dépendances npm.
- 2026-12-04 : personnalités Mara, Ilyes, Nora, Abel et Sana : traits distincts, confiance, respect, affinité, humeur, mémoire des choix, compteur de rencontres et activités horaires contextuelles. Relations et économie ajoutées à la sauvegarde v4 avec migrations v1/v2/v3.

## 6. BUILD 0.6.0 — Les Terres Chanvrières (2026-12-04)

### Refonte actuelle
- Zone Verte redessinée en village chanvrier : champ de chanvre procédural (56 plants), maisons en chanvrelime et toitures végétales, taverne, ateliers et marché.
- Les trois villages simulés sont Val-Morne (culture), Basse-Rive (transformation/textile/commerce) et Hautes-Tiges (construction).
- 17 habitants nommés : Mara, Toma, Tess, Oren, Ilyes, Nora, Abel, Sana, Yuna, Bram, Edda, Kofi, Lio, Mina, Rohan, Ravi et Elio. Les habitants de Basse-Rive sont rendus en 3D et leurs déplacements changent selon travail, repos et sociabilité.

### Filières de production
- Culture de chanvre : graines → tiges + graines, avec blé secondaire pour l'alimentation.
- Décortication : tiges → fibres + chènevotte.
- Textile : fibres → fil → toile → vêtements.
- Corderie : fibres → corde.
- Construction : chènevotte + chaux + eau → blocs chanvrelime; blocs + corde + fibre → panneaux; blocs + panneaux + corde augmentent la capacité de logement.
- Huilerie et entretien : graines → huile → savon et baume.
- Alimentation préservée : blé → farine → pain; une miche couvre quatre portions.
- Les stocks sont locaux, les recettes débitent les intrants avant production, les prix varient selon les stocks et les caravanes assurent les échanges entre les villages.

### Vie sociale et besoins
- Besoins individuels simulés : faim, repos, sociabilité, santé, état des vêtements; l'eau est produite par les puits et distribuée aux habitants.
- Repas à 7h, 13h et 19h; l'eau est distribuée à 8h; les vêtements sont redistribués chaque semaine selon les stocks; les matériaux sont consommés pour agrandir les logements.
- Les relations entre voisins évoluent quotidiennement. Le joueur peut parler à chaque habitant et choisir aide, franchise, commerce ou provocation; traits, confiance, respect, affinité et mémoire sont persistés dans le monde.

### Conquête du Bud
- Nouvelle quête `conquete_chanvriere` : rallier Val-Morne, Basse-Rive et Hautes-Tiges par des pactes commerciaux.
- Chaque pacte coûte 5 jetons et rapporte 10 influence et +2 réputation Collectif; +1 jeton par journée simulée; la quête se termine au troisième pacte.

### Sauvegarde v5
- `SAVE_KEY=tdbo-save-v5`; migrations v1/v2/v3/v4/v5 → v6.
- Les anciennes sauvegardes v4 gardent leur économie et reçoivent une communauté initiale si le champ communautaire est absent.
- L'économie et les 17 habitants sont validés avant restauration; les relations individuelles, les besoins, les caravanes et les pactes sont sauvegardés.

### Vérifications réalisées
- Simulation isolée TypeScript transpilée et exécutée sous Node sur 20 jours / 480 heures : 17 habitants, 3 villages, 720 tiges, 136 fibres, 80 toiles, 72 vêtements, 32 blocs, 30 manches d’outils, 1 020 repas; logement Hautes-Tiges 9 → 12, zéro pénurie alimentaire/eau, zéro stock négatif, tous les habitants dans un état `content`, capacité de logement Hautes-Tiges 9 → 12.
- `isVillageWorld` et `isEconomyState` renvoient true après simulation.
- Typecheck strict isolé réussi pour `src/simulation/villages.ts` et `src/simulation/economy.ts`.
- Syntaxe TypeScript/TSX : 19 fichiers, zéro diagnostic.
- Build Vite et Vitest non exécutés : React, Zustand, Three/R3F et Vitest ne sont pas installés dans l'environnement. Aucun runtime navigateur n'est revendiqué.

### Limites connues après 0.6.0
- Les trois villages sont simulés à l'échelle économique, mais seule Basse-Rive est actuellement représentée comme zone 3D explorable; Val-Morne et Hautes-Tiges restent hors-champ dans cette tranche.
- Les déplacements visuels horaires sont raccordés aux habitants de Basse-Rive; les autres habitants vivent dans la simulation hors zone.
- Les pactes se signent depuis le panneau Villages; les scènes dédiées et la diplomatie en dialogue seront une tranche ultérieure.
- L'économie tourne lorsque l'application est ouverte; aucun rattrapage hors ligne n'est implémenté.
- Les assets sont encore des géométries procédurales, pas des modèles 3D finaux.


## 6. Build 0.7.0 — économie circulaire
- Ajout des matériaux compost et fumier, du suivi écologique par village (fertilité, eau, matière organique, résidus valorisés, eau utilisée).
- Les cultivateurs consomment semences, compost et eau; le rendement dépend de la fertilité. La récolte restitue des graines et du fumier.
- Compostage des résidus de chènevotte et du fumier; restauration organique graduelle des sols. La simulation ne crée donc plus gratuitement les récoltes de chanvre.
- Comptoir commercial intégré au panneau Villages : achat et vente réels, stock local débité/crédité, prix et fonds contrôlés, inventaire joueur mis à jour. Revente à 70% du prix affiché.
- Affichage des indicateurs écologiques et stocks d'amendements pour les trois villages.
- Sauvegarde v6, migration rétrocompatible des anciennes versions; les champs écologiques manquants sont initialisés à la première simulation.
- Tests écrits pour le compostage et l'absence de stocks négatifs; non exécutés car l'installation npm a expiré. `tsc` global a été lancé mais la vérification complète est bloquée par les dépendances React/Zustand/Three/Vite absentes. Aucun build Vite ni test Vitest réussi n'est revendiqué.

## 7. BUILD 0.8.0 — Bud, locomotion et normalisation des échelles (2026-12-06)

### Référence visuelle de Bud
- Les deux images fournies par le joueur sont archivées dans `references/character/bud-closeup.webp` et `references/character/bud-full-body.webp`.
- Bud conserve une grosse tête-fleur de cannabis volumineuse, un visage intégré à la fleur, de gros yeux mi-clos, une bouche expressive, un casque noir avec emblèmes verts, un sweat noir, des petits membres végétalisés et des baskets noires/vertes.
- L'ancien skill qui décrivait une tête sans bras ni jambes et une locomotion par roulis est remplacé par un rig corporel bipède + tête florale.
- Ajout de `src/entities/player/BudCharacter.tsx` : première mascotte 3D procédurale faite de géométries partagées lisses, couronne florale, face, casque, sweat, bras, jambes et chaussures; animation procédurale légère de tête, bras et jambes. La tête utilise 190 trichomes clairs et 74 pistils ambrés par instancing.
- Statut : premier prototype jouable à géométrie procédurale. Ce n'est pas encore un sculpt haute résolution, un atlas PBR complet, un modèle retopologisé ou un GLB de production.

### Contrôleur et caméra
- Extraction de `cameraRelativeMove` et `readMovementInput` dans `src/entities/player/movement.ts`; correction du vecteur droite : avant caméra vers -Z implique droite caméra vers +X, sans inversion. D va à droite, Q à gauche. Les codes physiques WASD se traduisent en ZQSD sur AZERTY; les flèches sont prises en charge.
- Normalisation des diagonales; mouvements toujours calculés à partir de la caméra.
- `KeyboardEvent.code` : le cluster physique `KeyW/KeyA/KeyS/KeyD` correspond au cluster ZQSD sur AZERTY; les flèches restent disponibles. Le HUD et le README affichent désormais ZQSD.
- Événements de touches nettoyés à la perte de focus / passage en arrière-plan; saut déclenché sur front montant; delta borné. Les entrées, directions, tuple de position et résultats de raycast caméra sont réutilisés pour limiter les allocations par frame.
- Rapier : capsule de 1,22 m de haut recentrée dans la partie basse du pivot historique pour garder les sauvegardes v6 compatibles; autostep 0,24 m, snap-to-ground 0,22 m, pente maximale 45°.
- Le collider de Basse-Rive est aligné sur le dessus du sol visuel (-0,08 m).
- Caméra recadrée sur le visage de Bud; collision caméra ignore les géométries du joueur; drag pointer, pointercancel, blur et restauration de `touch-action` gérés.
- Aucune migration de sauvegarde : le pivot du rigidbody reste compatible avec les positions de sauvegarde v6.

### Convention d'échelle et QA
- Convention ajoutée : 1 unité Three.js / Rapier = 1 mètre; axe Y vertical, devant glTF +Z.
- Ajout de `src/systems/assets/scaleContract.ts` pour contrôler les dimensions de bounding box après transformations parentales.
- Références de dimension initiales : Bud 1,22 m, humain adulte 1,75 m, porte 2,10 m, table 0,75 m, comptoir 0,95 m.
- Ajout de tests `src/tests/movement.test.ts` et `src/tests/scaleContract.test.ts`.
- Contrats mis à jour : `skills/02-animation.md`, `03-player-controller.md`, `13-asset-pipeline.md`, `14-qa-testing.md`; ajout de `19-character-art-direction.md`.

### Vérifications réellement effectuées
- Archive v0.7.0 d'entrée : `unzip -t` réussi avant modification.
- Vérification visuelle par l'utilisateur des deux images sources (fournies dans la conversation); copies de référence intégrées au projet.
- Tests unitaires 0.8.0 écrits mais non exécutés à ce stade.
- Build Vite / typecheck complet / runtime navigateur non exécutés à ce stade; dépendances npm absentes de l'environnement au début de la tranche.
- Les dimensions du personnage et du collider sont estimées par le contrat géométrique et doivent être confirmées sur la scène rendue après installation des dépendances.

### Limites persistantes
- Bud est encore procédural, pas un vrai sculpt haute résolution avec rig avancé et textures PBR de production.
- Les humains et bâtiments restent majoritairement procéduraux / placeholders.
- Les échelles de tous les éléments du décor ne sont pas encore auditées automatiquement; le validateur est en place mais doit être appliqué à chaque GLB/prop.
- Le déplacement, les pentes, les marches, la caméra et les colliders doivent être testés au runtime.

### Audit d'échelle complémentaire (6 décembre 2026)
- Le plan de contact du décor Basse-Rive et de Serre 7 est Y=-0,08 m; le dessus du collider de sol est aligné sur ce plan.
- Les pieds des personnages procéduraux sont recalés : Mara ~1,75 m, Ilyes ~1,75 m, habitants de Basse-Rive ~1,77 m. L'animation d'attente ne doit plus faire descendre les pieds sous le sol.
- Les portes de maison restent à 0,90 × 2,10 m quelle que soit la variation de taille de la coque du bâtiment; la porte de la taverne fait 1,05 × 2,10 m.
- Les plants de chanvre, plants de serre, terre, caisses, charrettes, roues, établi, enseigne et relais sont réalignés sur le plan de contact. La table de marché dispose maintenant de quatre pieds reliés au sol.
- Les roues des caravanes sont positionnées par leur rayon exact; la charge est ajustée au plateau et aux roues. Les points des trois villages utilisent des coordonnées explicites, y compris Basse-Rive.
- `inspectAssetScale` renvoie hauteur, dimensions XYZ, min/max Y, erreur de taille et conformité du point bas. Tolérance de contact par défaut : 3 cm.
- `VillageTradeCart` réutilise ses vecteurs de déplacement préalloués au lieu d'allouer deux `Vector3` à chaque frame.
- Matériaux procéduraux partagés ajoutés : chanvrelime, bois, terre, chaume et tissu sombre. Les maps couleur sont sRGB; roughness et height restent des textures de données. Ce rendu est une première couche procédurale et ne remplace pas des textures scannées PBR de production.
- Vérification après ces ajouts : syntaxe TS/TSX de 25 fichiers, 0 diagnostic. Les 8 invariants de déplacement (codes AZERTY physiques, flèches, avant, droite, diagonale, rotation caméra, angle wrap) ont été exécutés avec une transpilation TypeScript temporaire vers CommonJS et sont passés. Les tests Vitest, le build complet et le navigateur restent à exécuter.
- L'installation npm a expiré après 120 s; aucun `node_modules` complet n'est présent. Ne pas revendiquer build, Vitest ou QA navigateur réussis.

- Correction complémentaire : le collider du plateau de marché est réaligné à sa hauteur visuelle (centre 0,62 m, demi-hauteur 0,09 m), évitant une collision trop basse de 8 cm.
- Dernier parseur TS/TSX à relancer après les détails ambrés de Bud et le cache d'intersections caméra; ne pas confondre ce contrôle de syntaxe avec un typecheck complet.


## 3B. BUILD 0.9.1 — robustesse et invariants économiques (2026-12-06)

- Inventaire renforcé : les ID dupliqués issus d'une donnée ancienne sont fusionnés avant une opération valide; le comptage agrège les piles; les retraits restent tout-ou-rien; identifiants et quantités utilisent des contrôles d'entiers sûrs.
- Sauvegarde : la clé `.tmp` est maintenant nettoyée si une écriture échoue, y compris si aucun fichier principal précédent n'existait. Le fichier temporaire non commité ne peut donc plus être sélectionné au chargement comme s'il était validé.
- Récompenses idempotentes : réparation du relais, remerciements à Mara/Ilyes, petit échange du Réseau et pactes villageois passent par un unique updater Zustand avec vérification dans l'état courant. Récompenses de réputation/influence et monnaie bornées.
- Économie : la monnaie joueur est plafonnée à 999 999 lors des gains quotidiens et des réparations; le marché refuse également une vente qui ferait dépasser le plafond de stock sûr.
- Tests additionnels : sauvegarde initiale échouée nettoyant `.tmp`; piles d'inventaire dupliquées; réparation de relais ré-exécutée; récompenses sociales/commerciales uniques; pacte villageois payé une seule fois.
- Vérification d'exécution isolée : 114 assertions Node réussies, comprenant 480 ticks d'économie (20 jours) avec vérification de stocks finis et non négatifs, achats/ventes, idempotence, commandes physiques AZERTY, manette, inventaire, interactions atomiques, pactes et migrations de sauvegarde v1→v8. Harness Zustand minimal temporaire, hors dépendances applicatives; ce résultat n'est pas une exécution Vitest.
- Syntaxe TypeScript/TSX : 37 fichiers, 0 diagnostic. Typage strict isolé : simulation, économie, inventaire, mouvement, entrées, store et sauvegarde passent avec une déclaration ambiante minimale pour Zustand; ce n'est pas le `tsc -b` du projet complet.
- `npm run build`, Vitest et runtime navigateur restent non exécutés : dépendances du projet non installées. WebGPU, GLB finaux, sculpt haute résolution et deux scènes de village supplémentaires demeurent à produire.

## 3C. BUILD 0.9.2 — Serre 7, ouverture du monde et ateliers interactifs (2026-12-06)

### Blocage corrigé
- La copie de travail contenait un src/ui/HUD.tsx de 14 octets avec le seul texte src/ui/HUD.tsx. La véritable interface de 13 540 octets a été restaurée depuis l’archive v0.9.1 vérifiée. Le HUD inclut à nouveau boutons Poches/Villages/Sauvegarder/Charger, journal, inventaire, économie, marché, résidents et pactes.
- Serre 7 conserve un couloir de sortie ouvert au sud; le franchissement du portail lumineux déclenche automatiquement la transition vers Basse-Rive, sans touche E. Le retour depuis le village se fait également par franchissement de l’arche sud.
- La caméra est réinitialisée quand la zone change : yaw PI en Serre 7 (caméra derrière, Z vers l’arche), yaw 0 en village (caméra derrière au sud, Z vers le cœur de Basse-Rive).
- Les anciennes sauvegardes dont la position est hors du volume jouable ou non finie sont replacées sur un spawn sûr; l’ancien spawn dans la taverne est aussi migré vers la place.

### Monde et ateliers
- L’ancienne enceinte de Basse-Rive à 26 m a été supprimée au profit d’un terrain continu 120 × 100 m. Routes orientées selon le repère du monde, panneaux, champs, moulins, maisons et villages régionaux Val-Morne et Hautes-Tiges.
- Quatre bâtiments artisanaux de Basse-Rive (filature/tissage, cordier, fournée commune, four à chaux) ont des façades ouvertes, fondations périphériques, intérieurs visibles, postes de travail, enseignes Html lisibles et éclairage de rue. Deux rues transversales desservent directement les portes des ateliers.
- Les interactions d’atelier utilisent des zones d’approche partagées et testables dans src/world/worldNavigation.ts. Recettes : toile = 3 fibres; corde = 2 fibres; pain = 2 farines; bloc = 2 chènevottes + 1 chaux + 1 eau. Les fabrications reposent sur executeWorkshopCraft, atomique et protégée contre le rejeu par reçu.
- Le sol intérieur des ateliers reste au niveau du plan de marche; les fondations sont périphériques pour ne pas former une dalle surélevée.

### Tests et limites
- Ajout de src/tests/worldNavigation.test.ts (portail de sortie, portail retour, quatre points d’approche d’atelier, positions de sauvegarde sûres).
- La syntaxe TypeScript/TSX de 43 fichiers a été analysée après les modifications : 0 diagnostic de parsing.
- npm install a expiré; le build Vite, Vitest et le runtime navigateur ne sont pas validés. Aucun résultat visuel navigateur n’est revendiqué.
- Les structures régionales et ateliers sont encore de la géométrie procédurale. Les modèles sculptés/GLB haute qualité, textures PBR scannées et intérieurs détaillés sont encore à produire.


## 3D. Build 0.9.3 — sortie de secours et place de village

- Serre 7 : le portail physique reste le chemin normal. Ajout d'un bouton HTML « SORTIR DE SERRE 7 » qui appelle la même transition de zone et replace le joueur à l'entrée de Basse-Rive en cas de blocage. L'arche porte maintenant une enseigne au-dessus du passage.
- Basse-Rive : ajout d'un étal couvert, d'un puits avec treuil et de balles de chanvre dans la place; colliders ajustés aux empreintes visibles et passages ouverts.
- Direction : guide corrigé par rapport au cap d'arrivée (Val-Morne derrière/gauche, Hautes-Tiges devant/droite).
- Version package/index/HUD/README : 0.9.3.
- Niveau de finition : environnement encore construit en géométrie procédurale Three.js; ne pas le présenter comme assets GLB réalistes définitifs. Build Vite/Vitest/navigateur toujours à exécuter quand les dépendances seront disponibles.


## 3E. Build 0.9.4 — Routes de caravanes accessibles

- Le panneau `Villages` contient un tableau des routes avec trois destinations rapides. Cette option sert de secours d'exploration et de test tant que les trajets/caravanes contrôlables ne sont pas terminés; les routes pédestres restent la voie normale.
- Arrivées hors des empreintes de maisons : Basse-Rive [0, 0.65, 2], Val-Morne [-31, 0.65, 12], Hautes-Tiges [31, 0.65, -15].
- Le cap initial de Bud et celui de la caméra sont maintenant réinitialisés à chaque déplacement/chargement. Bud regarde vers l'intérieur du village à l'arrivée.
- Ajout de `src/world/travelRoutes.ts` et `src/tests/travelRoutes.test.ts` pour isoler les destinations et vérifier les limites spatiales.
- Guide mobile de sortie remonté pour éviter son chevauchement avec le joystick et les boutons tactiles.
- Contrôles précédents conservés : portail automatique de Serre 7, bouton de secours, ateliers E, panneau Villages, marché, sauvegardes, simulation économique.
- Validation à faire : parsing TypeScript/TSX, tests purs, installation des dépendances, build Vite/Vitest et test visuel navigateur. Aucun test visuel runtime ne doit être revendiqué avant exécution.
- Validation locale v0.9.4 : 45 fichiers TS/TSX parsés, 0 diagnostic; typecheck strict des modules purs réussi; 114 assertions de non-régression isolées + 10 assertions sur les arrivées de caravanes réussies. `npm install --offline` échoue car `@react-three/drei` n'est pas présent dans le cache (ENOTCACHED); build Vite/Vitest/runtime navigateur non exécutés.


## 3F. Build 0.9.5 — maison GLB, intérieurs et habitants (2026-12-06)

- Ajout d'un vrai asset binaire GLB partagé `public/models/hemp-village-cottage.glb`, intégré via `useGLTF` + `Clone` dans les 4 maisons de Basse-Rive et les 6 maisons de Val-Morne/Hautes-Tiges. Les scènes réutilisent la même géométrie et les mêmes matériaux/textures au lieu de créer un modèle différent par maison.
- Le GLB comprend 8 lots de matériaux et 24 images PNG intégrées (albedo/couleur, roughness, normal). Les textures sont générées de façon procédurale à partir de motifs matière, pas photographiées/scannées.
- La maison contient ossature bois, murs chanvrelime, soubassement pierre, chaume, ouvertures, porte entrouverte, cheminée, foyer, table, bancs, lit, étagères, jarres, tonneau, bûches et lanterne. Repère glTF Y-up, façade +Z, unité mètre, origine au sol.
- Correctifs du générateur détectés pendant la validation spatiale : poutre de faîtage précédemment construite verticalement (elle dépassait la toiture) remplacée par une poutre horizontale; bûches, tonneau, coffre de stockage, foyer et pieds de table remontés pour ne plus traverser le sol/plancher; seuil bas ajouté; faces de cylindres/anneaux orientées vers l'extérieur.
- Manifeste du modèle `public/models/hemp-village-cottage.meta.json` généré par `tools/validate_village_assets.py` : enveloppe 5.7778 × 4.19 × 5.925 m, minimum Y=0, 2 394 triangles, 8 lots de matériaux, 24 textures embarquées; SHA-256 conservé dans le manifeste.
- Tous les modèles de maison locaux reçoivent désormais `playerPosition`. Un helper pur `isPlayerInsideHouse` active une transparence du toit quand Bud occupe la pièce; le mesh du toit est aussi ignoré par le rayon de collision de caméra dans cet état. La maison redevient entièrement opaque dès que le joueur sort.
- Colliders des maisons de Basse-Rive recalés sur la largeur/profondeur réelle du GLB (murs arrière, latéraux et segments de façade avec passage central), du sol jusqu'au haut des murs. Colliders des deux villages régionaux mis à la même référence.
- Les résidents de la région et ceux de Basse-Rive utilisent `VillagerAvatar`, avatar procédural hiérarchique avec pivots d'épaules/coudes/hanches/genoux, mains et accessoires de métier. Mouvement d'animation léger par `useFrame`, sans AnimationMixer individuel pour chaque PNJ. Modèle humain encore simplifié; pas un sculpt réaliste GLB riggé.
- Scripts d'asset reproductibles : `python tools/build_village_assets.py` (requiert Pillow) et `python tools/validate_village_assets.py` (bibliothèque standard); scripts npm correspondants ajoutés.
- Validation locale : GLB structurel validé (chunks, bufferViews, PNG intégrés, indices, matériaux/maps, bounds/pivot), 2 394 triangles/8 batches/24 textures; parsing syntaxique de 49 fichiers TS/TSX sans erreur; 7 assertions d'exécution sur le cutaway réussies.
- Limites : absence de dépendances npm et donc pas de build Vite, de Vitest ni de contrôle navigateur; le rendu visuel réel du GLB/cutaway doit encore être confirmé. Les modèles sont générés procéduralement, les textures ne sont pas scannées, le mobilier intérieur reste décoratif.


## 3G. Build 0.9.6 — collisions des cottages alignées sur le GLB (2026-12-06)

- `src/world/architecture/houseGeometry.ts` centralise les 5 colliders fixes du cottage : mur arrière, côtés gauche/droit et deux segments de façade. Même source utilisée dans `GreenDistrict.tsx` et `RegionalVillages.tsx` pour les 10 cottages.
- L'ouverture centrale de façade fait 1,20 m. Ancien écart : les deux segments de mur étaient centrés à ±1,78 m avec une demi-largeur de 0,71 m, ce qui créait 2,14 m d'ouverture et ne correspondait pas au mur visuel actuel centré à ±1,55 m, largeur 1,90 m par segment.
- Colliders verticaux alignés sur le mur chanvrelime (Y bas = `WORLD_SURFACE_Y + 0,21 m`, Y haut = `WORLD_SURFACE_Y + 2,83 m` à échelle 1). Le linteau de collision régional qui occupait une partie de l'ouverture a été supprimé.
- Tests `src/tests/houseGeometry.test.ts` : 4 groupes de tests couvrant 5 segments, largeur de passage, échelle, hauteur verticale et transforms invalides.
- GLB reconstruit puis revalidé : 2 418 triangles, 8 lots de matériaux, 24 PNG intégrés, enveloppe 5,7778 × 4,19 × 5,925 m, Y-min=0; fichier 3 713 512 octets; nouveau SHA-256 dans le manifeste `public/models/hemp-village-cottage.meta.json`.
- Parsing TS/TSX : 51 fichiers, 0 erreur de syntaxe. `tsc --strict` isolé sur les helpers purs passé. 14 assertions Node isolées pour `houseGeometry` et `houseCutaway` réussies. Pas une exécution Vitest.
- `npm run build`, Vitest et navigateur non exécutés car les dépendances npm sont absentes. Le contrôle visuel des colliders/cutaway dans le moteur reste à faire.

## 3H. Build 0.9.7 — correction des yeux et paupières de Bud (2026-12-06)

- Cause identifiée dans `BudCharacter.tsx` : les globes blancs étaient placés sur une profondeur fixe alors que les iris et les pupilles étaient décalés vers l'avant de 5,3 à 9,6 cm par rapport au centre des sclères, donnant un effet d'yeux flottants/projetés. La paupière utilisait une sphère générique très étirée, réduite autour de son centre au clignement; elle ne fermait pas naturellement l'œil.
- Ajout de `src/entities/player/budFace.ts` : calcul de la position de surface de l'ellipsoïde de la tête, retrait de 2,2 cm, calcul de la normale et orientation symétrique gauche/droite. Le repère local +Z des yeux suit désormais la surface de la fleur.
- Ajout de `src/entities/player/BudEye.tsx` : assemblage indépendant par œil, dans l'ordre orbite sombre → sclère → iris → pupille → reflets → paupière supérieure → bourrelet sourcilier. Les couches se chevauchent légèrement au lieu de flotter.
- Les paupières gardent l'expression mi-close de la référence; au clignement, le contenu oculaire se comprime presque entièrement et la paupière descend pour couvrir la sclère. Animation par `useFrame`/refs, sans état React ni allocation par frame.
- `BudCharacter.tsx` ne pilote plus les deux anciennes paupières; les composants `BudEye` gèrent chacun leur animation. Les références maîtres `bud-closeup.webp` et `bud-full-body.webp` sont inchangées.
- Ajout de `src/tests/budFace.test.ts` : symétrie, profondeur d'ancrage, alignement de la normale, clignement et bornage des valeurs invalides. Six assertions Node isolées exécutées avec succès sur le module pur `budFace.ts`; parsing TS/TSX de 54 fichiers, zéro diagnostic; typage strict TypeScript du module pur passé.
- `npm install` a expiré après 120 s. Build Vite, Vitest et contrôle visuel navigateur non exécutés; la forme exacte des paupières doit encore être confirmée à l'écran. Il s'agit d'une correction géométrique/animée du prototype procédural, pas d'un sculpt final.

## 3I. Build 0.9.8 — tête-fleur botanique et détails de la tenue (2026-12-06)
- `budGeometry.ts` ajoute un cœur floral légèrement lobé, des géométries de calice irrégulières et des folioles dentelées; `budBotany.ts` fournit une distribution déterministe avec marges réservées aux yeux et à la bouche.
- La tête de Bud utilise 76 grappes de calices instanciées, 304 bractées, 1 520 points candidats de trichomes dont 1 519 conservés après le masque facial, ancrés à la surface extérieure de ces grappes et 228 pistils ambrés. Les anciennes 190 billes de trichomes posées sur le cœur (souvent cachées par les grappes) et les 74 pistils sont supprimés.
- Sept feuilles composées supérieures, 91 folioles dentelées et sept tiges visibles forment la couronne. Les folioles et les tiges sont batchées en deux `InstancedMesh`, afin d'éviter environ 90 draw calls individuels.
- `proceduralMaterials.ts` ajoute `cannabis-flower` et `cannabis-leaf` avec CanvasTexture couleur, roughness et height; détails de bractées, petits points résineux, fibres et nervures. Textures procédurales 256×256, pas photogrammétriques.
- La tenue est détaillée avec capuche arrière, col, poche arrondie/couture, poignets, baskets ellipsoïdales multicouches, empiècement de pointe, languette et lacets croisés.
- Ajout de `budBotany.test.ts` : comptes attendus (76/304/1519 visibles/228; 1 520 candidats sont générés avant le masque facial), zone faciale sans chevauchement, normales unitaires, déterminisme et paramètres invalides. Ajout du contrat `skills/25-bud-botanical-detail.md`; mise à jour des skills 19/README.
- Validation effectuée : parsing syntaxique TypeScript/TSX de 57 fichiers, zéro diagnostic; typage strict isolé de `budBotany.ts`; sept assertions Node isolées réussies (comptes, normales, visage libre, déterminisme). Les tests Vitest réels n'ont pas tourné.
- `npm install` a dépassé 120 s; build Vite, Vitest et rendu navigateur non exécutés. La nouvelle géométrie et les textures doivent encore être examinées visuellement à l'écran; ne pas annoncer un photoréalisme vérifié avant cette étape.

## 3J. Build 0.9.9 — expression faciale et construction des yeux de Bud (2026-12-06)

- `BudEye.tsx` remplace l'iris sphérique texturé par un disque frontal `CircleGeometry` utilisant une `CanvasTexture` radiale générée au chargement du module. Les rayons sont ocres/corail avec anneau limbique sombre; la texture de couleur est marquée `SRGBColorSpace` et anisotropie modérée.
- Ajout d'une sclère ivoire avec clearcoat modéré, d'une pupille convexe à surface brillante, de deux reflets et d'un point lacrymal discret. Les positions en Z sont décalées progressivement depuis la sclère vers l'avant pour assurer l'empilement des couches.
- Les paupières haute et basse sont des `ExtrudeGeometry` issues de courbes quadratiques; au clignement, elles s'étendent et se déplacent l'une vers l'autre pendant que le globe se comprime. L'arcade sourcilière est une courbe tubulaire organique.
- `budExpression.ts` expose `getBudFacePose(time, motion)` fonction pure et déterministe : micro-saccades bornées du regard, légère variation du regard vertical, soulèvement subtil des arcades, sourire ouvert modulé par locomotion et inclinaison de tête discrète.
- `BudCharacter.tsx` transmet l'intensité du mouvement aux yeux et module légèrement le volume vertical de la bouche; les mouvements existants de marche/respiration restent présents.
- Ajout de `src/tests/budExpression.test.ts` (bornes du regard, réponse de la bouche à la locomotion et valeurs invalides) et du contrat `skills/26-bud-facial-expression.md`.
- Tests exécutés hors Vitest : compilation stricte TypeScript des modules purs `budFace.ts` et `budExpression.ts` réussie; 3 604 assertions Node isolées réussies en échantillonnant 900 frames; parsing syntaxique de 59 fichiers TS/TSX, zéro diagnostic.
- `npm install` a expiré après 120 s. Build Vite, exécution Vitest, typecheck complet React/R3F et rendu navigateur non exécutés. La ressemblance finale, l'occlusion des paupières et la qualité du disque d'iris doivent être confirmées à l'écran.
- Limite de production : Bud reste un modèle procédural; aucune retopologie, UV/atlas final, sculpt Blender haute résolution ou armature GLB de production n'est créée dans cette tranche.


## 3K. Build 0.10.0 — manches de Bud et transitions Rapier protégées (2026-12-06)
- Cause visuelle des deux masses/pochettes identifiée : les manches hautes d'épaule utilisaient une capsule de rayon 6,5 cm étirée jusqu'à environ 19,5 cm de diamètre, plus deux sphères de joint sombres de 13,4 cm. Les deux sphères d'épaule ont été supprimées; elles ne sont plus visibles lors du balancement des bras.
- Nouvelle géométrie de manche dédiée dans BudCharacter.tsx, définie par BUD_HOODIE_CHEST dans budClothing.ts : rayon 4,6 cm, partie cylindrique 14,5 cm, échelle neutre. Le volume de manche mesure 9,2 cm de diamètre au lieu de 19,5 cm avant l'échelle globale. La poche de poitrine reste unique, petite, attachée au torse et immobile par rapport aux mouvements des bras/jambes.
- Le crash possible à la sortie du village était lié au fait que setZone pouvait démonter la scène et ses nombreux colliders Rapier directement depuis un callback useFrame, alors que le monde physique pouvait être au milieu de son pas. Les transitions Serre 7 vers Basse-Rive, retour, et caravanes passent maintenant par requestWorldTransition, qui les programme via setTimeout(task, 0) après le frame courant.
- Une barrière empêche les déclenchements répétés du portail pendant le délai de transition. Les composants Greenhouse et GreenDistrict disposent également d'un verrou local d'une seule demande. Le verrou global est libéré après le commit React par useEffect([zone, playerKey]), y compris pour un voyage entre deux villages où la zone reste zone_verte.
- Nouveaux fichiers : src/world/worldTransition.ts, src/tests/worldTransition.test.ts, src/tests/budClothing.test.ts et skills/27-bud-hoodie-and-safe-zone-transition.md.
- Validation effectuée : typage strict TypeScript des modules purs worldTransition.ts et budClothing.ts réussi; 14 assertions Node isolées réussies (verrou single-flight, réarmement après commit, diamètre/longueur des manches, poche unique et points de couture); parsing syntaxique de 63 fichiers TypeScript/TSX sans diagnostic. Le build Vite, Vitest réel, le typecheck complet React/R3F et le rendu navigateur n’ont pas été exécutés car node_modules est absent. Le franchissement réel des portails doit encore être confirmé dans le navigateur.


## 3L. Build 0.10.1 — crash ville, raycast et échelle Bud (2026-12-06)

- Cause prioritaire du crash à l'entrée du village : trois sélecteurs Zustand 5 retournaient un nouveau tableau via `.filter()` à chaque lecture (`GreenDistrict` deux fois, `RegionalVillages` une fois). Zustand 5 utilise `useSyncExternalStore` et exige une valeur de snapshot stable; correction en sélectionnant la collection stable `residents`, puis filtre `useMemo` dépendant de l'identité de cette collection.
- Caméra : ancien raycast récursif sur toute la scène à chaque frame; il testait aussi les `InstancedMesh` du feuillage et les trichomes de Bud. Nouveau contrat whitelist `userData.cameraOccluder`, collecte de racines d'architecture et test de descendants de ces racines seulement. Marqueurs : cottages GLB, quatre ateliers, tavernes, moulin à eau, moulin à vent et parois/portail de Serre 7.
- Bud : correction du bug de profondeur dans `isBudFaceSurfaceReserved`; l'ancien seuil `z < 0.62` était impossible car le rayon Z vaut 0.324 m. Le nouveau test utilise `z / BUD_HEAD_RADII.z`. Le test précédent répétait le même bug et sautait tous les points; il vérifie maintenant des points réellement dans l'hémisphère frontal.
- Échelle : visuel Bud 0.79, sol local du modèle -0.072 m, offset racine calculé pour que la semelle touche `WORLD_SURFACE_Y`; capsule conservée à 1.22 m de haut, largeur augmentée de 0.68 à 0.84 m pour mieux correspondre au casque/aux bras, sans dépasser la porte de 0.90 m.
- Nouveau module `src/systems/camera/cameraOcclusion.ts`, test `src/tests/cameraOcclusion.test.ts`, skill `skills/28-city-stability-scale-audit.md`.
- `npm install` a expiré après 120 s; build Vite, Vitest réel, typecheck complet et navigateur restent non exécutés.


## 3M. Build 0.10.2 — stabilité ville et correction des repères (2026-12-06)

- Confirmé dans le code : tous les sélecteurs de village qui filtraient des habitants dans le callback Zustand ont été remplacés par sélection stable + `useMemo`; aucun `useGameStore(...filter(...))` restant. Cela répond au comportement documented en Zustand 5 (`Object.is` sur `getSnapshot`), sans prouver seul que toutes les causes de crash sont éliminées.
- Nouvelle LOD spatiale : les habitants de la scène sont masqués hors de 28 m; leurs animations de rig s'arrêtent tant qu'ils sont invisibles. Les cottages passent par un rayon de 42 m. La simulation économique reste active et indépendante du rendu.
- Caméra : cottages raycastés par 5 boîtes proxies invisibles alignées sur les murs, plutôt que par toutes les sous-géométries du GLB; `FollowCamera` ignore aussi les descendants de parents invisibles.
- Cottages : les murs collisionnés couvrent maintenant Y=0 à Y=2.83m, incluant la fondation en pierre du GLB; ouverture 1.20m maintenue.
- Sol : plan régional ramené à exactement `WORLD_SURFACE_Y=-0.08m`; chemins et parcelles réduits à quelques millimètres d'écart.
- Bud : détails botaniques secondaires filtrés sur une marge faciale élargie, pour éviter que pointes/trichomes/pistils dépassent sur les yeux et la bouche.
- Fichiers nouveaux : `src/systems/diagnostics/worldLod.ts`, `src/tests/worldLod.test.ts`, `skills/29-town-lod-ground-collisions.md`.
- Tests à exécuter : typecheck complet, Vitest, parcours d'entrée de ville et observation des métriques F3. Build navigateur non revendiqué tant que npm n'est pas installé.


## 3M. Build 0.10.3 — stabilité du rendu et interactions en ville (2026-12-06)

- Les ateliers de Basse-Rive ne servent plus directement de racines de raycast caméra : leurs volumes visuels détaillés ne sont plus testés à chaque frame. Trois boîtes invisibles simples représentent les murs arrière et latéraux.
- Les animations des avatars PNJ sont suspendues lorsque leur propre groupe ou leur parent LOD est invisible. Les clics vérifient la visibilité de toute la hiérarchie pour éviter d'interagir avec un personnage masqué.
- Le contrôleur de transition remet son verrou à zéro si le scheduler ou la callback de changement de zone échoue.
- isObjectHierarchyVisible() est partagé entre la caméra et le traitement des clics.
- Validation navigateur non réalisée ; ne pas annoncer un crash disparu à 100 % sans test sur navigateur avec F3 et console.


## 3N. Build 0.10.4 — crash Basse-Rive et géométrie atelier (2026-12-06)

- Cause runtime concrète repérée : `BasseRiveQuarter.tsx` référençait `playerPosition`, `WORKSHOP_CAMERA_WALLS` et `CAMERA_PROXY_MATERIAL` sans paramètre/import/déclaration. Ces références déclenchaient une `ReferenceError` au montage de la scène de ville. `BasseRiveQuarter` reçoit maintenant `playerPosition` de `GreenDistrict`; les quatre `WorkshopBuilding` reçoivent cette ref; `CAMERA_PROXY_MATERIAL` est défini et les murs proxy proviennent de `workshopGeometry.ts`.
- `workshopGeometry.ts` centralise trois murs arrière/latéraux, dimensions des proxies de raycast et colliders. La façade avant reste ouverte.
- Écart visuel/physique corrigé : les murs des ateliers étaient à Y local 1.62, ce qui créait un vide de 0,195 m au-dessus des fondations. Ils passent à un centre Y 1.425 avec demi-hauteur 1.225; bas du mur = 0,20 m, sommet = 2,65 m. Les colliders emploient désormais la même géométrie que le visuel et les proxies, aux échelles 0.88 / 0.92 / 0.96 / 1.04 / 1.18.
- LOD atelier basé sur la distance joueur; les colliders restent présents mais l'atelier est visible dès que le joueur est dans sa zone d'interaction. Les avatars PNJ consultent la visibilité de toute leur hiérarchie avant d'animer.
- Ajout de `src/tests/workshopGeometry.test.ts` et `skills/30-city-render-and-workshop-proxies.md`.
- À valider : parsing TSX, typage strict des helpers purs, tests Node isolés et intégrité ZIP. Le build Vite/Vitest réel et le parcours navigateur restent non exécutés tant que les dépendances ne sont pas installées.


## 2026-12-06 — v0.10.5 : démarrage isolé et maisons résilientes
- Cause structurelle corrigée : le seul `Suspense fallback={null}` entourait toute la scène, alors que `HempHouse` déclenchait `useGLTF('/models/hemp-village-cottage.glb')`. Un chargement GLB suspendait donc aussi le joueur, la physique et la caméra ; l’écran pouvait rester vide durant le chargement ou après un problème d’asset.
- Chaque cottage a maintenant son propre Suspense, ErrorBoundary et fallback procédural aligné sur l’échelle et l’ouverture de porte. Suppression du preload global afin de ne pas bloquer l’initialisation.
- Canvas dispose d’un message lisible si WebGL est indisponible ; fallback de scène et DPR réduit à 1.25 pour limiter la pression GPU.
- Ajout des scripts de lancement Windows et Linux/macOS, du contrôle Node minimal, de la version 0.10.5 et de consignes explicites : ne pas lancer index.html par file://, utiliser Vite.
- Tests navigateur/build non exécutés dans cet environnement (npm install réseau expiré). Contrôles statiques, cohérence des fichiers et archive à vérifier avant livraison.


## 2026-12-06 — v0.10.6 : résilience du démarrage et diagnostic de scène

- Le chargement du GLB des maisons est isolé par instance avec Suspense et ErrorBoundary; le reste du monde (joueur, physique et caméra) ne doit plus attendre le cottage. Suppression du preload global. Un cottage procédural temporaire garde la scène visible pendant le chargement et en cas d'échec du GLB.
- Les matériaux partagés du fallback sont protégés contre la destruction lors du démontage d'un placeholder.
- Le Suspense de niveau monde est maintenant limité au sous-arbre `Physics`, avec un fallback visible (sol et lumière) requis pendant l’initialisation WASM de Rapier. Les cottages conservent leur Suspense/ErrorBoundary local : leur chargement ne suspend plus le joueur, la caméra ou toute la scène. Aucun fallback de suspension n’est `null`.
- Le changement de zone est maintenant entouré par WorldSceneBoundary. Une erreur React/R3F dans la scène affiche son message et une action de récupération au lieu de faire disparaître silencieusement le monde.
- ApplicationErrorBoundary protège aussi le montage React global; Canvas affiche un message si WebGL est indisponible.
- Ajout des lanceurs Windows/Linux macOS et du contrôle Node.js. Le navigateur est ouvert par Vite après démarrage du serveur, pas avant. Le jeu doit être servi par Vite et ne doit pas être lancé par file://.
- Limite : dépendances npm absentes dans l'environnement de travail. Build Vite, Vitest, typecheck complet et validation navigateur non exécutés. Cette tranche améliore les chemins de démarrage et les diagnostics, mais ne prouve pas encore que le jeu tourne sur la machine utilisateur.


## Contrôles de réparation v0.10.6 (6 décembre 2026)

- Analyse syntaxique TypeScript/TSX avec le compilateur global disponible (5.8.3) : 70 fichiers, aucun diagnostic de syntaxe. Tous les imports relatifs sont résolus et toutes les dépendances externes observées sont déclarées dans package.json.
- `npm run check:repair` : 40 assertions Node réussies; elles couvrent les frontières de scène, le Suspense local des cottages, l'absence de preload/global Suspense, les scripts de lancement, le conteneur GLB 2.0, les transitions, les portails, les positions de sauvegarde, le LOD et la géométrie des cottages.
- GLB `public/models/hemp-village-cottage.glb` relu : magic glTF, version 2, longueur exacte, un scene, un mesh et huit matériaux.
- `node tools/check-environment.mjs` passe sur Node 22.16.0; `package.json` v0.10.6 est valide.
- Tentative `npm install --ignore-scripts --no-audit --no-fund --fetch-retries=1 --fetch-timeout=30000` expirée au bout de 120 s; aucun node_modules ni package-lock n'a été produit. Build Vite, Vitest réel, typecheck complet et navigateur toujours non exécutés.
- Archive `tete-de-beuh-origines-v0.10.6.zip` créée : 177 entrées, environ 7,5 Mo; `unzip -t` passe sans erreur; SHA-256 `6569c14749dbd63b223d481cbefcf1cca53327e339ee71481484e2c3e5b4862c`. Ne pas déclarer le runtime validé tant qu'il n'a pas été lancé sur une machine disposant des dépendances et d'un contexte WebGL fonctionnel.


## 2026-12-06 — v0.10.7 : correction du contrat de props des cottages de Basse-Rive

- Analyse de l'archive v0.10.6 : les quatre cottages directement instanciés dans `GreenDistrict.tsx` passaient la prop `roof`, alors que `HempHouseProps` ne déclare que `roofColor`. C'est une erreur TypeScript bloquante au build, et elle empêchait de compiler le jeu avant même le démarrage du moteur 3D.
- Correction des quatre appels en `roofColor`, ce qui rétablit la personnalisation des matériaux de toit du GLB et du fallback procédural. Les appels via le wrapper `House` de `RegionalVillages.tsx` conservent `roof`, car ce wrapper le déclare et le convertit correctement en `roofColor`.
- Renforcement de `tools/verify-repair.mjs` : assertions sur les quatre instances de Basse-Rive, l'absence de prop `roof` incorrecte, et la présence de textures embarquées, textures référencées et maps albedo PBR dans le GLB. Total : 46 assertions passées.
- `node tools/check-environment.mjs` passe; `python tools/validate_village_assets.py` valide le GLB 2.0 et ses 24 images PNG embarquées (8 albedo, 8 roughness, 8 normal); `unzip -t` de l'archive source passe.
- Tentative `tsc -b` : impossible de valider le typage complet car `node_modules` est absent et les dépendances `react`, `three`, `zustand`, Vite et R3F ne sont pas installées. Les erreurs affichées proviennent d'abord des modules/types manquants; elles ne constituent pas une validation complète du code. Installation npm précédemment expirée sur cet environnement.
- Build navigateur, tests Vitest et rendu WebGL non exécutés. Le jeu ne doit pas être présenté comme intégralement testé en runtime avant installation des dépendances et essai réel.


## 2026-12-06 — v0.10.8 : continuité du rig épaules/bras

- Cause structurelle corrigée sur Bud : les groupes d'épaules étaient frères du torse, donc ne suivaient pas sa micro-déformation/respiration. Les bras sont maintenant enfants du groupe `torso`.
- Les manches supérieures et les pivots de coude utilisent une géométrie commune centralisée dans `budClothing.ts`; `getUpperArmElbowPivot(side)` calcule le point d'articulation depuis le rayon, la longueur et l'inclinaison réelle de la capsule. Gauche/droite sont symétriques.
- Réduction modérée de l'amplitude des bras et des coudes pour limiter les intersections épaule/torse pendant les changements de direction.
- Même correction hiérarchique pour les PNJ : leurs épaules sont désormais enfants du torse qui oscille, et les amplitudes de balancement/travail sont légèrement réduites.
- Ajout du skill `30-shoulder-arm-rig.md` et d'un test de symétrie/dérivation des pivots dans `budClothing.test.ts`. Version package portée à 0.10.8.
- Validation navigateur/WebGL encore requise : le rig est procédural et aucun skinning GLB n'est utilisé pour Bud; le test géométrique ne remplace pas l'inspection visuelle en jeu.


## 2026-12-06 — v0.10.9 : correction des artefacts aux épaules et aux bras

- Analyse du rig v0.10.8 : les groupes d'épaules suivaient maintenant le torse, mais le bord interne des manches restait trop proche de l'extérieur du volume de poitrine. Le recouvrement pouvait laisser une couture visuellement ouverte pendant l'animation.
- Les pivots d'épaules sont rapprochés du torse (X 0,195 m), la manche est légèrement ré-axée et son bord interne est encastré d'environ 6,56 cm dans l'enveloppe horizontale de la poitrine. Le calcul du coude tient maintenant compte de l'échelle Y de la manche.
- L'avant-bras vert est affiné et remonté à l'intérieur de la manche ; la manche et l'avant-bras ne reçoivent plus d'ombres sur leurs surfaces d'intersection, ce qui évite les taches de shadow acne/scintillement au niveau des coutures.
- Le balancement est centralisé dans `BUD_ARM_MOTION` et borné à 0,30 rad pour l'épaule et 0,16 rad de flexion additionnelle au coude. Bud conserve les bras articulés et la marche ; le correctif ne désactive pas l'animation.
- Ajout des assertions d'encastrement, de taille de l'avant-bras, de plage d'animation et d'absence de réception d'ombre sur la manche dans `tools/verify-repair.mjs`, en plus du test Vitest de `budClothing.test.ts`.
- `npm install --ignore-scripts --no-audit --no-fund --prefer-offline` a expiré après 120 s. Build Vite, Vitest réel, typecheck complet et rendu WebGL n'ont donc pas été exécutés. Contrôles purs TypeScript/Node et analyse syntaxique TS/TSX exécutés séparément ; le rendu visuel réel doit encore être confirmé dans le navigateur.


## Build 0.10.10 — textures, matériaux et rendu (2026-12-06)

- Textures du cottage régénérées avec fondu des bordures opposées ; le validateur décode désormais chaque PNG embarqué et vérifie que les bords opposés sont identiques (delta maximal 0 niveau/canal).
- Textures procédurales Canvas : suppression de la répétition 1.5×/2× non raccordable, source de coutures visibles à l'intérieur des surfaces. Répétition ramenée à 1×1.
- Maison de secours désormais texturée avec les matériaux PBR partagés (enduit chanvre, pierre, bois, chaume et vitrage), au lieu de matériaux unis.
- Vitrages/eaux/transparences : profondeur d'écriture désactivée sur les surfaces translucides concernées pour réduire les occultations et erreurs de tri.
- Rendu : antialiasing activé, DPR plafonné à 1.4 ; volumes de shadow camera, biais et normalBias ajustés pour réduire l'aliasing, le clipping et le shadow acne.
- Le modèle GLB reste à 8 lots de matériaux et 24 textures PNG embarquées.
- Contrôles effectués : validation structure GLB, décodage des 24 PNG, raccord des bordures (delta 0), bornes géométriques, UV/PBR, 74 assertions de réparation et analyse syntaxique de tous les TS/TSX. `node tools/check-environment.mjs` passe. `npm test` ne peut pas démarrer car Vitest n'est pas installé (`node_modules` absent). Build navigateur/visuel WebGL non déclaré tant que les dépendances d'exécution ne sont pas disponibles.


## Build 0.10.11 — végétation et textiles des habitants (2026-12-06)

- Champ de serre : remplacement des ellipsoïdes de feuilles par des folioles pointues à géométrie BufferGeometry, avec UV, nervure centrale en relief léger et matériau PBR `cannabisLeafMaterial` en DoubleSide.
- Le rendu du feuillage passe de deux InstancedMesh de feuilles à un seul lot ; cette évolution supprime le risque de capacité déséquilibrée sur un nombre impair de plants. Variation de teinte par instance, matrices/bornes recalculées au montage.
- Le lot unique utilise `useLayoutEffect` pour placer les instances avant le premier rendu ; les ombres des feuilles sont en mode caster uniquement pour éviter les taches de self-shadow. Géométries et matériaux sont créés par champ avec `useMemo` afin que le dispose R3F puisse libérer les ressources au changement de scène sans détruire les ressources d’un autre champ.
- Ajout du matériau procédural chanvre-lin clair ; vêtements, pantalons, chaussures, bois d'outils et accessoires des habitants utilisent maintenant des maps PBR texturées avec teintes par métier. La carte feuille n’est pas appliquée aux tiges pour éviter un motif UV incohérent.
- La petite plante de quête reprend le matériau feuille commun pour éviter un aspect déconnecté du champ.
- Tests ajoutés : géométrie folioles (maillage, UV, normales et bornes), en plus des assertions de réparation sur les matériaux et instances. Contrôle de réparation : 98 assertions ; analyse syntaxique : 72 fichiers TS/TSX, zéro erreur. Validation GLB : 24 textures décodées, bordures identiques. Build Vite/Vitest et rendu WebGL à confirmer : `node_modules` présent mais incomplet, le build s’arrête sur les imports de dépendances manquantes (`zustand`, React/R3F, etc.).


## Build 0.10.14 — chaîne carrière/four à chaux et production pilotée par la demande (2026-12-06)

- Ajout de `pierre_calcaire` au schéma des matières, aux stocks et au marché. Ilyes alterne extraction de pierre calcaire à 8 h et cuisson au four à chaux à 14 h ; une tige de chanvre sert de combustible, 1 pierre + 1 tige donnent 2 chaux. La chaux est expédiée à Hautes-Tiges selon le stock cible et les cargaisons déjà en transit.
- Les maçons construisent jusqu'à la capacité de logement, puis ne produisent des blocs que pour restaurer un tampon de 8. Les panneaux et manches d'outils suivent également les seuils de stock.
- Rendement de fibre conditionnel : 2 unités par lot lorsque le cordier doit reconstituer son tampon ou que les panneaux de Hautes-Tiges en demandent ; 1 unité par lot lorsque seule la fileuse consomme. Cette cadence évite de fabriquer un excédent structurel. La fibre destinée aux deux panneaux de départ est expédiée une seule fois grâce à une cible de stock.
- Les routes vers Hautes-Tiges pour tiges, cordes, chènevotte et fibre prennent en compte la demande, le stock déjà livré et le fret en transit. Les vêtements à destination des foyers éloignés ont une réserve cible.
- Le cultivateur maintient un stock de tiges cible par village ; le grain stocké au-delà du niveau de sécurité subit une perte de 1,5 %/jour, ce qui évite l'accumulation illimitée. La production de vêtements et cordes est plafonnée par le stock tampon.
- Schéma de sauvegarde passé à v10 avec migration v9→v10 ; `normalizeVillageWorld` remplit les nouvelles matières et le compteur `totalLime` sur les anciennes sauvegardes.
- Audit économique exécuté sur 20, 120 et 365 jours simulés : repas couverts, aucune rupture alimentaire/hydrique, santé stable. Les stocks de fibre, tiges et corde sont plafonnés. Le contrôle automatique `tools/audit-village-economy.cjs` a été élargi en conséquence.


## Build 0.10.15 — couche monétaire locale (2026-12-06)

- Ajout des caisses de chaque village, bourses des habitants, arriérés salariaux et réserve finie du comptoir régional.
- Export quotidien diversifié : jusqu’à deux catégories et trois unités par catégorie pour chaque village, uniquement au-delà de réserves de sécurité propres à chaque spécialité. Le comptoir régional paie à 90 % du prix de marché depuis une trésorerie finie ; les recettes sont transférées, jamais créées.
- Paie hebdomadaire des métiers et allocations d'apprentissage ; distribution proportionnelle si liquidités insuffisantes, dettes conservées en arriérés.
- Marché joueur intégré aux comptes de village : achat crédite la caisse ; vente la débite et est refusée si les liquidités ne couvrent pas le rachat. Les contrats de caravanes paient le producteur au départ avec débit de la caisse acheteuse ; le solde impayé devient une créance bilatérale, remboursée à hauteur de 25% de la trésorerie disponible au-dessus de la réserve opérationnelle. Le crédit est tracé et le total des créances concorde avec émissions moins remboursements.
- Migration sauvegarde v10→v11 et indicateurs UI de trésorerie, salaires, arriérés, exports et bourses.
- Correction parallèle d'une accolade absente dans `progression.test.ts` détectée par l'analyse syntaxique.


## Complément build 0.10.15 — stabilisation financière multi-annuelle (2026-12-06)

- Le comptoir régional achète jusqu'à deux catégories par village et par jour, trois unités maximum par catégorie, à 90 % du prix de marché local. Les stocks de sécurité par catégorie restent non exportables. Cette diversité de débouchés finance les salaires et les importations des ateliers.
- Réserve de trésorerie régionale portée à 250 000 jetons, montant fini et conservé dans la masse monétaire. Ce n'est pas une création périodique de monnaie : les paiements d'export diminuent le comptoir régional et augmentent la caisse du village du même montant.
- Correction du service de dette : la limite de 25 % de liquidités excédentaires est calculée une fois par débiteur et par jour, puis répartie sur les factures les plus anciennes ; elle ne se répète plus pour chaque facture.
- Normalisation robuste des anciennes sauvegardes : rapprochement du total de crédit émis avec le crédit restant + les remboursements déjà comptabilisés ; prochain identifiant strictement supérieur à toutes les factures ouvertes. `isVillageWorld` rejette maintenant un registre de crédits incohérent.
- Audit financier renforcé : vérification des arriérés salariaux et dettes commerciales à horizon >=365 jours, en plus de la conservation monétaire et des stocks. Audit extensible à 10 ans (3 650 jours).
- Scénario 5 ans (1 825 jours) : 202 575 repas, 0 pénurie, santé/bien-être 100 %, 91 063 jetons d'export, 20 540 jetons de salaires versés, aucune dette commerciale ni aucun arriéré salarial, 158 937 jetons encore au comptoir régional, monnaie conservée à 0,00 de variation.

## Complément build 0.10.15 — durcissement des sauvegardes (2026-12-06)

- Le normaliseur de monde écarte désormais les expéditions, factures et événements ayant un identifiant non entier/non positif ou déjà utilisé. Les volumes expédiés sont des unités entières positives ; les événements exigent un jour et une heure valides.
- Les prochains identifiants d'expédition, facture et événement sont recalés au-dessus du plus grand identifiant persistant. `isVillageWorld` rejette les compteurs susceptibles de réutiliser un identifiant ou les doublons.
- Le registre financier est réconcilié exactement : total crédit émis = encours des factures ouvertes + remboursements déjà comptabilisés.
- Test de migration/corruption enrichi : une sauvegarde avec créance ID7, expédition ID9, événement ID11, compteurs bas et grand livre incohérent est normalisée vers des prochains identifiants 8/10/12 et 17,50 émis (12,50 encore ouvert + 5,00 remboursés). Test complémentaire de validation des compteurs.
- Résultats après correctif : 132 assertions de réparation ; module économique en typage TypeScript strict ; audit 365 jours et 3650 jours réussis ; 405150 repas, zéro pénurie, zéro arriéré salarial, zéro dette commerciale ouverte, 67722 jetons régionaux, variation de monnaie 0,00.
- Analyse syntaxique TS/TSX de tous les fichiers, validation GLB/PNG et intégrité ZIP à repasser avant archive finale. Vitest/build navigateur non exécutés tant que les dépendances npm ne sont pas disponibles.


## Reconstruction 0.10.26-rebuild.1 — socle villageois (2026-12-07)

- Reprise depuis la dernière archive ZIP source complète disponible (0.10.15) ; rapport .26 récupéré, mais pas de ZIP source .26 dans la bibliothèque. Version nommée `0.10.26-rebuild.1` pour distinguer la reconstruction de l'archive manquante.
- Réseau routier unifié : 29 arêtes/26 nœuds, tous connectés, chemins de commerce et rendu partagent le même graphe. Les quatre bandes de chaussée en doublon dans Basse-Rive ont été supprimées.
- Emprises validées sur 13 logements, quatre sites spécialisés, quatre ateliers Basse-Rive, quatre parcelles et 37 stations. Seuils : 3,7 m station-station, 1,2 m station-route.
- Routines PNJ locales liées à l'activité et vitesse réelle d'animation des jambes ; les personnages au repos s'arrêtent.
- Filières chanvre étendues aux stocks de poussière, papier, isolant et éléments de charpente ; rôle de teilleur et papetier dans le roster.
- Une charrette livre une seule fois puis revient vide sur le chemin inverse ; retour compris dans l'usure routière avec charge réduite. Les anciennes sauvegardes sans `returning` sont migrées.
- Bouche de Bud reprojetée sur le relief floral lobé ; animation ne met plus le groupe de bouche à l'échelle. Morph target de mâchoire non encore implémentée. Migration Maël avec conservation du total de graines.
- Contrôle ciblé ajouté : `npm run check:026-rebuild`. Les scénarios Vitest 20/56/120 jours sont maintenant opt-in via `RUN_LONG_ECONOMY_SIMULATIONS=1`; `check:all` conserve les tests courts et ne lance pas `audit:economy`. Réserver les audits longs aux jalons économiques.
- Build Vite/Vitest et rendu WebGL non validés ici faute de dépendances npm installées ; vraie navigation globale/navmesh et évitement multi-agents restent ouverts.


## Build 0.10.27.1 — visage animé et navigation locale PNJ (2026-12-07)

- La base 0.10.26-rebuild.1 est conservée ; cette version ne réécrit pas le monde, les routes, les stations, les stocks ni les sauvegardes.
- Ajout d'une vraie cible morphologique d'ouverture pour l'aperture sombre et l'anneau des lèvres. Les commissures restent ancrées tandis que le centre s'ouvre davantage.
- Les positions morphées sont reprojetées sommet par sommet sur le même relief floral lobé utilisé par la géométrie de la bouche ; les normales cibles sont recalculées pour éviter une déformation mal éclairée.
- L'ouverture est pilotée par `getBudFacePose().mouthOpen` et bornée sur [0,1]. La langue accompagne légèrement la mâchoire ; le groupe complet de bouche n'est plus mis à l'échelle.
- Ajout de `src/tests/budMouth.test.ts` pour contrôler la cible morphologique, l'ancrage de surface, l'ouverture centrale et les valeurs invalides. Contrôle ciblé `npm run check:mouth`.
- Ajout de `isVillageWalkablePoint`, basé sur les mêmes emprises que le validateur de plan : routes, 13 maisons, cours industriels, ateliers de Basse-Rive et parcelles.
- Les poses de travail sont reprojetées vers un point dégagé autour de leur station quand l'ellipse de routine intersecte une emprise. Trois stations de Val-Morne ont été déplacées hors des volumes du séchoir et de la teilleuse ; l'espacement minimal des 37 habitants reste respecté.
- Ajout d'une séparation réciproque partagée entre les trois rendus de villages : les PNJ actifs se repoussent de façon déterministe lorsqu'ils se chevauchent ; les acteurs quittant le LOD sont retirés du registre. Toute correction est revalidée contre les routes et structures statiques avant déplacement.
- Ajout de `src/tests/npcRoutines.test.ts` et contrôle ciblé `npm run check:npc`. Le contrôle autonome `tools/verify-026-rebuild.mjs` valide 37 stations, les routines sur 48 secondes par habitant et l'évitement de foule.
- Limite : cette couche est un évitement local piloté par points de travail, pas encore un navmesh global de type Recast/Detour ni des trajets domicile-travail complets. La géométrie et les tests de code ne remplacent pas une inspection visuelle du rendu navigateur ; aucun rendu WebGL n'est revendiqué ici. Aucun audit économique long n'a été relancé, car cette tranche ne touche pas à l'économie.

### Prochaine tranche ciblée

- Étendre la navigation locale en véritables trajets domicile-travail avec points de passage et coûts de déplacement ; garder le navmesh global comme chantier distinct, sans relancer les simulations économiques.
- Affiner la rotation des cultures et les débouchés de la fibre uniquement après avoir ajouté des contrôles de conservation et de demande locale.


## Build 0.10.28.0 — routage hiérarchique inspiré des jeux de logistique (2026-12-07)

- Recherche documentaire : X4: Foundations distingue les voies rapides locales à sens unique, rejoignables/quittables en cours de trajet, des super-highways reliant des secteurs ; les cartes exposent leur tracé. Satisfactory utilise des chemins de véhicules, des routes courtes et la gestion des conflits/priorités aux intersections. Manor Lords valorise le raccordement des bâtiments car les charrettes hors-route sont lentes. Recast/Detour sépare génération/planification de chemin, couloir de trajet et évitement local des agents.
- Nouveau `src/simulation/roadRouting.ts` : classification des 29 arêtes en axes régionaux, rues principales, voies locales et voies de service ; capacité, priorité, accotement, accès piéton/charrette, facteurs de vitesse et sens de circulation véhicule.
- Graphe d'adjacence pré-calculé. Routage à coût temporel pondéré par vitesse, usure et charge/capacité. Les fermetures sont respectées ; une route peut être recalculée par un corridor alternatif. Les 4 axes régionaux sont les liaisons inter-villages existantes, sans imposer du sens unique aux piétons ou charrettes à ce stade.
- Ajout d'un routage de points arbitraires : projection sur les routes, petits liens d'accès et géométrie de retour constituée de points orientés. Sert de fondation aux futures navettes domicile-travail et déplacements vers ateliers.
- Le choix d'itinéraire du fret et des caravanes passe par le nouveau routeur en mode charrette. À chaque départ, l'économie construit une charge routière à partir des expéditions en cours ; les tronçons saturés sont pénalisés. Le modèle garde les durées historiques par distance pour ne pas modifier silencieusement l'équilibre économique.
- Le rendu affiche désormais une largeur d'accotement selon la hiérarchie. Les chaussées existantes ne sont pas repositionnées dans cette tranche.
- `src/tests/roadRouting.test.ts`, `tools/verify-road-routing.mjs`, commande `npm run check:roads`. Résultat : 164 assertions ciblées passées avant ajout du cas de déplacement nul ; 81 TS/TSX parse sans erreur. Vérification stricte isolée de `roadNetwork.ts` et `roadRouting.ts` réussie. Repasser le contrôle avec le dernier test ajouté avant archive.
- Pas de `npm install`, Vite, Vitest navigateur, rendu WebGL ou simulation économique longue dans l'environnement actuel ; aucune de ces validations n'est revendiquée.

### Prochaine tranche

- Connecter les points d'entrée réels des 13 maisons, ateliers, parcelles et 37 stations au graphe, avec chemins piétons locaux et portes d'accès qui ne coupent pas les emprises.
- Ajouter un planificateur de trajets domicile-travail, d'errands et de retour au foyer par horaires ; utiliser le routeur stratégique + évitement local multi-agent sans recalcul complet chaque frame.
- Ajouter une visualisation de diagnostic des flux, des capacités et des corridors actifs, désactivée en jeu normal.


## Build 0.10.30.0 — corridors orientés et déplacements domicile-travail (2026-12-07)

- Le graphe est désormais composé de 30 nœuds et 33 segments. Quatre embranchements de service dédiés à Basse-Rive raccordent les ateliers de tissage, corderie, boulangerie et confection ; leurs profils autorisent piétons et charrettes.
- Les quatre liaisons inter-villages forment deux paires de feeders directionnels pour les charrettes : `br-west-val-morne` et `br-east-hautes-tiges` sont parcourus dans le sens `from → to`; `br-north-val-morne` et `br-south-hautes-tiges` dans le sens inverse. Les itinéraires piétons restent bidirectionnels.
- `beginShipmentReturn` ne renverse plus mécaniquement une route de charrette. Il recherche un itinéraire retour légal et recalcule la distance/durée ; le tracé connu est conservé comme mécanisme de récupération si toutes les voies du retour sont fermées.
- Nouveau `src/simulation/residentTravel.ts` : itinéraires piétons de foyer à poste, calculés une fois, stockés par instance de composant et échantillonnés par interpolation. Aucune recherche de chemin dans le `useFrame`.
- Les portes sont les points d'entrée devant les maisons (façade +Z, 0,55 m devant le volume de mur), pas les centres des bâtiments. `Maison du Moulin` n'a pas de mesh distinct ; les résidents de ce foyer utilisent la porte de la maison-jardin existante. `Maison des Berges` est décalée de 0,5 m pour éviter la chaussée.
- 37 habitants possèdent un trajet routable. Chaque point d'origine et de travail vérifie un dégagement piéton de 0,34 m. Mara et Toma ont des points de travail distincts sur les Champs des Tiges pour éviter le chevauchement systématique.
- Les rendus des habitants val-mornais/hautes-tiges et Basse-Rive suivent le trajet mis en cache et réinitialisent leur état lorsque l'activité, le poste, le foyer ou l'étape de vie change.
- Validation ciblée exécutée : `verify-road-routing.mjs` 195 assertions ; `verify-resident-travel.mjs` 485 ; `verify-026-rebuild.mjs` 2 113 ; `verify-repair.mjs` 131 ; TypeScript strict sur `roadNetwork.ts`, `roadRouting.ts`, `villages.ts`, `villageLayout.ts`, `residentTravel.ts` ; analyse syntaxique de 83 fichiers TS/TSX.
- Aucun scénario économique long n'a été relancé. Aucun `npm install`, `vitest`, build Vite ou test navigateur/WebGL : les dépendances npm ne sont pas présentes dans l'environnement de travail. Ne pas présenter ces contrôles comme passés.

### Suite recommandée

- Navettes de proximité vers les places, marchés et lieux de sociabilité, avec horaires/activités et destinations intermédiaires ; ne pas coder chaque interaction sociale dans le renderer.
- Ajouter un système de réservation locale des postes de travail et des aires de chargement pour éviter les empilements de PNJ/chariots aux goulots.
- Améliorer l'évitement de foule par vélocité réciproque / corridors locaux ; `updateResidentCrowdCorrection` reste une séparation locale légère, pas un navmesh Recast/Detour complet.
- Afficher en diagnostic (pas en HUD normal) les capacités, sens de voie, charges, états de chaussée et itinéraires calculés.


## Build 0.10.30.0 — implantation villageoise et textures PBR (7 décembre 2026)

- Basse-Rive : maisons `br-house-river`, `br-house-oven` et `br-house-east` réimplantées pour dégager les routes ; `br-house-east` est replacée au sud de la nouvelle voie résidentielle est.
- Val-Morne : `vm-house-traveller` décalée hors de l'emprise de la route du hameau ; stations 6 et 9 déplacées hors des volumes de la teilleuse et du séchoir.
- Nouvelle voie résidentielle est : `br-east-residential-lane`, profil local de 1,9 m, praticable piétons/charrettes ; le graphe compte 31 nœuds et 34 tronçons.
- Les coordonnées des portes sont dérivées de `getBuildingDoorstep`, depuis la géométrie et le yaw du bâtiment.
- Frontage plus strict : maisons à 6,5 m max d'une route, bâtiments industriels à 8 m max ; validation des empreintes orientées contre les chaussées.
- 12 textures PBR de route 1024x1024 générées sous `public/textures/village/roads/`.
- Contrôles réussis : route 198 assertions ; trajets PNJ 485 ; reconstruction/continuité 2 120 ; réparation 131 ; GLB 2 418 triangles et 24 textures PBR intégrées validés.
- `npm install --ignore-scripts --no-audit --no-fund` a expiré ; aucun build Vite, Vitest ou rendu WebGL n'est revendiqué. Aucun audit économique décennal lancé.


## Build 0.10.31.0 — géométrie de façade et contrôle strict (2026-12-07)

- Le placement des maisons partage désormais `COTTAGE_GEOMETRY.halfWidth / halfDepth` avec les colliders de `houseGeometry.ts` via `getBuildingFootprintHalfExtents`. Les dimensions ne sont plus copiées dans `villageLayout.ts`.
- Correction d'un défaut de typage historique : `LOCAL_VILLAGE_BUILDINGS` utilisait le type final `VillageBuildingPlacement`, qui exige `yaw` et `frontage` alors que ces champs ne sont ajoutés qu'après calcul. Un type d'entrée `Omit<VillageBuildingPlacement, 'yaw' | 'frontage'>` décrit maintenant les données brutes.
- Le test Vitest `buildingFrontage.test.ts` audite les 17 bâtiments/aires et les quatre ateliers : seuils, points d'accotement, géométrie finie et dégagement de 0,39 m sur les structures/parcelles adjacentes. Le contrôle statique autonome reproduit les vérifications, sur 21 chemins et 32 points par chemin.
- `roadRouting.test.ts` attend désormais 31 nœuds / 34 tronçons, comme le graphe et les vérificateurs de routes.
- `check:simulation-types` ajouté au pipeline global : TypeScript strict sur tous les modules `src/simulation/*.ts` et `houseGeometry.ts`. Contrôle local effectué avec TypeScript global 5.8.3 ; les dépendances projet ciblées demandent TypeScript 5.9.2, donc le contrôle final reste à refaire via les binaires npm du projet.
- Node.js 26 est Active LTS depuis le 28 octobre 2026 ; 26.14.0 publié le 30 novembre 2026. La contrainte `engines` du projet (`^20.19.0 || >=22.12.0`) couvre déjà Node 26. L’environnement de travail de l’assistant reste en Node 22.16.0.
- Vérifications : `check-environment` OK ; routage 198 assertions ; trajets PNJ 485 assertions ; continuité 2 120 assertions / 87 fichiers TS/TSX ; réparations et vérification des accès 15 835 assertions ; compilation TypeScript stricte des modules de simulation OK ; GLB cottage 2 418 triangles / 24 textures PBR validé.
- `npm install` échoue car le registre npm ne résout pas (`EAI_AGAIN registry.npmjs.org`) et aucun `node_modules` n'est présent. Vitest complet, build Vite et rendu navigateur/WebGL non exécutés. Ne pas les déclarer validés.


## Build 0.10.35.0 — ateliers vivants et marchés partagés (2026-12-07)

- Source de continuité réellement disponible : `tete-de-beuh-origines-v0.10.31.0.zip`. La source `.34` n'était pas montée dans cette session ; les systèmes documentés `.32-.34` ont été réappliqués dans la branche .35 avant les nouveautés. Le rapport `.35` doit conserver cette provenance explicite.
- `src/simulation/workshopProduction.ts` ajoute des recettes choisies selon profession, village et heure pour agriculture, pressage, teillage, papeterie, meunerie/boulangerie, textile, corderie, confection, produits d'herboristerie, chanvrelime, outillage et réapprovisionnement des étals.
- `Resident.workTask` enregistre une commande persistée avec `collecting`, `hauling_in`, `operating`, `hauling_out`, intrants réservés, produits attendus, cible réserve/étal et heure de départ. Les matières sont retirées une fois au démarrage ; les sorties n'arrivent au stock qu'à la livraison finale. Les tâches actives restent compatibles avec les anciennes sauvegardes.
- La récolte évite de consommer graines/compost/eau quand le stock de tiges est déjà à son plafond. Les routes de chènevotte/poussière partent après que le teilleur ait livré les coproduits. Chaîne ciblée vérifiée : teillage à Val-Morne → chènevotte + poussière → papeterie de Basse-Rive → 3 papiers produits → 2 papiers expédiés à Hautes-Tiges, 1 gardé localement.
- `Settlement.marketStock` est l'étal physique, séparé du magasin de réserve. Le marchand réapprovisionne l'étal via sa propre tâche. Les habitants consomment les étals à 18h ; les transactions joueur débitent le même étal. Les ventes du joueur vont dans la réserve, pas directement en rayon. Paiements et transactions ne créent pas de monnaie.
- `WorkshopOrdersBoard` expose ordres en cours, propriétaire, recette, étape, intrants et destination. Le rig active la pose de portage en collecte/livraison et les cycles métier pendant le fonctionnement. L’apron logistique est choisi jusqu’à 1,8 m du poste, avec contrôle d’obstacles sur des échantillons de 0,18 m ; le chronomètre de chaque étape est réinitialisé à son changement plutôt que d’utiliser le modulo global de cinq secondes.
- Scripts ajoutés : `verify-workshop-economy.mjs` (41 assertions, six jours/102 heures ciblées), `verify-village-market.mjs` (13 assertions). `check:workshops` et `check:trade` sont séparés ; `check:npc` inclut les tests atelier et convoi.
- Contrôles .35 exécutés : routes 198 assertions ; résidents 499 ; convois 22 ; ateliers 41 ; marché 13 ; réparation statique 15 835 ; reconstruction 2 120 assertions / 94 fichiers TS/TSX ; TypeScript strict simulation + trade ; quatre fichiers de test Vitest typés avec stub local ; GLB 2 418 triangles / 24 textures PBR valides.
- Vitest réel, build Vite, navigateur/WebGL et Node 26 non exécutés dans le conteneur. Runtime local observé ici : Node 22.16.0. Aucun scénario économique 20/120 jours n'a été exécuté ; seule la chaîne .35 sur six jours a été parcourue.


## Build 0.10.36.0 — topologie routière et façades des villages (2026-12-07)

- L'audit géométrique du graphe .35 a détecté 7 croisements visuels sans connexion de navigation, en plus de voies de desserte superposées ou trop proches. Les intersections sont maintenant découpées en véritables jonctions communes.
- Le réseau est passé de 31 nœuds / 34 segments à 40 nœuds / 49 segments ; il reste connecté. `findUnconnectedRoadIntersections()` retourne zéro problème. Les 22 nœuds de degré >=3 sont exposés dans `ROAD_JUNCTIONS`.
- `roadJunctionGeometry.ts` construit les tabliers d'accotement par enveloppe convexe et produit des buffers purs, indépendants de Three.js. `roadGeometry.ts` transforme les buffers en un seul `BufferGeometry`; `RegionalVillages.tsx` rend un seul mesh PBR pour l'ensemble des jonctions, plutôt qu'un objet par carrefour.
- Le tronçon sud du corridor Hautes-Tiges, découpé par le nouveau carrefour, conserve son classement régional et son sens cart reverse sur les deux segments. La classification utilise désormais le préfixe de l'ID, pas uniquement l'ID du premier segment.
- Basse-Rive : `br-market-loading` a été déplacée pour contourner l'emprise du four à chaux au lieu de traverser le bâtiment. La voie résidentielle est maintenue sur son alignement qui préserve le seuil de Sana ; le spur de chargement du four à chaux reste sur `br-habits-loading`.
- `HempDryingYard` applique enfin son yaw calculé au groupe 3D, ce qui aligne les racks et la zone de manutention sur la voie réelle. Les tableaux de chemins PBR sont copiés en tableaux mutables avant le loader R3F.
- `validateVillageLayout()` retourne zéro anomalie. Les 17 bâtiments ont une façade, un chemin d'entrée et une route associée ; les 4 ateliers ont un accès de chargement. Les 37 trajets résidentiels passent de nouveau après le dernier changement de tracé.
- Le nouveau vérificateur de géométrie passe 796 assertions : géométrie des jonctions (22 tabliers), UV, indices, winding +Y, dégagement des structures, routes connectées et zéro croisement. `roadGeometry.test.ts` couvre les buffers sans nécessiter de renderer WebGL.
- Tests ciblés réexécutés : routes 247, géométrie 796, résidents 499, ateliers 41, marché 13, convois 22, reconstruction 2 137, réparation statique 15 841, TypeScript strict simulation, asset GLB validé (2 418 triangles / 8 lots de matériaux / 24 textures PBR).
- Aucune simulation économique longue ni changement de sauvegarde. Vitest complet, bundle Vite, test sous Node 26 et rendu WebGL demeurent à exécuter sur l'ordinateur local.


## Build 0.10.37.0 — correction des articulations de Bud (2026-12-07)

Correction ciblée des volumes anormaux : l’ancienne main réutilisait `flowerClusterGeometry` (rayon unitaire) avec une échelle 0.78, créant un bulbe végétal surdimensionné au poignet. Remplacée par une paume compacte. Tore de manchette supprimé. Les sphères séparées de genou et de cheville sont retirées ; les segments de jambe se recouvrent de 0.011 m pour cacher le raccord sans rotule sphérique. Les pivots et la démarche sont conservés. Test `src/tests/budRig.test.ts` ajouté. Vérificateurs autonomes : 2 137 assertions de continuation (97 fichiers TS/TSX transpilés) et 15 841 assertions de réparation statique réussies. Vitest complet, build Vite et inspection WebGL non exécutés faute de `node_modules` dans l’environnement.


## Build 0.10.38.0 — lisière forestière et continuité commerciale (2026-12-07)

- Ajout d'une lisière forestière déterministe sur le pourtour du monde dans `src/world/forestLayout.ts` : 769 arbres calculés, trois espèces visuelles, tailles/orientations variées, espacement minimal 5,2 m, dégagement de 11,5 m par rapport aux routes et exclusion des abords des villages.
- `RegionalVillages.tsx` monte `WorldForestBelt`, avec troncs et trois strates de canopée instanciés pour limiter les draw calls. Les routes et voies commerciales restent dégagées.
- Le graphe commercial préexistant est conservé : 40 nœuds, 49 tronçons, 22 tabliers de jonction, trajets piétons/chariots connectés, accès routiers aux 17 bâtiments spécialisés/habitations et quatre ateliers, stocks marchands et convois physiques. Aucun changement de sauvegarde ou de simulation économique.
- Vérifications exécutées : forêt 769 arbres (déterminisme, sécurité et non-chevauchement), routage 247 assertions, géométrie routière 796 assertions, déplacements résidents 499 assertions, ateliers 41, marché 13, animation des convois 22, assets GLB et textures PBR validés.
- `audit-village-economy.cjs` n'a pas fonctionné dans cet environnement (résolution de module relative `roadNetwork`), Vitest complet, build Vite et inspection visuelle WebGL non exécutés faute de `node_modules`. À valider sous Node 26 localement.


## Build 0.10.39.0 — terrain PBR et décor environnemental (2026-12-07)

- `RegionalVillages.tsx` ajoute `WorldTerrain` : le matériau de terre PBR est cloné avec ses maps et répété 46 × 38 fois sur le terrain mondial pour éviter l’étirement d’une texture unique sur 760 × 620 m. Le matériau des champs reste indépendant.
- `WorldGroundCover` instancie herbes, buissons et pierres de façon déterministe autour des trois centres régionaux et sous la lisière forestière. Le scatter évite les corridors routiers (distance minimale 4,1 m), les emprises des bâtiments/ateliers et les parcelles agricoles. Décor sans collider pour ne pas bloquer les habitants ou convois.
- `GreenDistrict.tsx` ajoute une lumière hémisphérique ciel/sol, équilibre l’ambiant et élargit la couverture de la lumière directionnelle et de ses ombres à ±52 m.
- `verify-repair.mjs` mis à jour pour vérifier les nouvelles bornes d’ombres. Le réseau de routes, l’économie et les sauvegardes ne sont pas modifiés.
- Vérifications exécutées sur la base .38 : forêt 769 arbres ; routage 247 ; géométrie routière 796 ; déplacements résidents 499 ; ateliers 41 ; marché 13 ; convois 22 ; validation GLB 2 418 triangles / 8 matériaux / 24 textures PBR.
- Limite : `npm ci` impossible car aucun package-lock.json ; `npm install` a expiré (registre indisponible). Vitest, `tsc -b`, Vite et rendu navigateur/WebGL non exécutés. Node disponible ici : 22.16.0, pas Node 26. Les nouveaux objets visuels sont donc à confirmer en rendu réel.
- Le décor instancié est désormais isolé dans `src/world/groundCoverLayout.ts` (pur, testable sans renderer) et `tools/verify-world-dressing.mjs` ; `check:ground-cover` est ajouté à `check:all`. Les buissons/arbustes emploient `cannabisLeafMaterial`, les pierres `stoneMaterial`, l'herbe `thatchMaterial` en clones dédiés.
- Dernier passage de contrôle après extraction : reconstruction 2 137 assertions / 100 fichiers TS/TSX, décor 2 855 / 1 041 / 351 placements sûrs, réparation statique 15 841 assertions, TypeScript strict simulation OK. Le build Vite, Vitest et le rendu WebGL restent non exécutés (registre npm indisponible).


## Build 0.10.40.0 — aires de chargement visibles (2026-12-08)

- Base conservée : v0.10.39.0 + pack documentaire de préparation.
- Ajout de `src/simulation/logisticsYardLayout.ts` : quatre aires de chargement pour les ateliers de Basse-Rive, ancrées à leurs vrais accès routiers.
- Les empreintes des plateformes sont contrôlées contre les routes, les bâtiments et les parcelles ; le placement est déterministe.
- `BasseRiveQuarter.tsx` affiche les plateformes, caisses et palettes avec LOD. Ces props n'altèrent jamais les stocks.
- Ajout du test Vitest et du vérificateur Node `check:logistics`.
- Le code économique reste la source de vérité ; le mouvement réel des stocks et le routage de chargement restent le chantier suivant.
- Build navigateur, Vitest complet et rendu WebGL non confirmés.


## Reprise v0.10.41.0 — 2026-12-08
- Base : archive v0.10.40.0.
- Ajout d'une projection pure des tâches résidentes vers l'état des quatre aires de chargement de Basse-Rive : `src/simulation/workshopYardActivity.ts`.
- Les signaux 3D affichent activité/attente/sans équipe et l'étape de tâche ; ils ne modifient jamais l'inventaire.
- Tests ciblés ajoutés : `src/tests/workshopYardActivity.test.ts`, contrôle intégré à `tools/verify-logistics-layout.mjs`.
- Contrôle strict simulation ciblé et scripts de vérification sélectionnés passés ; build Vite, Vitest complet et rendu WebGL non exécutés.


## v0.10.42.0 — Registre physique des stocks
- Ajout d'un registre de stockage sérialisable indépendant du rendu : emplacements, capacité, quantités par matière, réservations, transferts et reçus idempotents.
- Réservation concurrente protégée contre le sur-engagement ; transfert atomique vérifiant destination, capacité et réservation.
- Module autonome non encore intégré au schéma de sauvegarde de `VillageWorld` ni au flux de `workTask`/`Shipment`. Étape suivante : migration versionnée puis connexion progressive à la production et aux convois.
- Validation Vitest complète/build navigateur à exécuter dans l'environnement Node 26 de l'utilisateur.


## v0.10.43.0 — durcissement du registre physique
- Renforcement de `src/simulation/materialLedger.ts` : identifiants sûrs, types de lieu/village/matière validés, capacité contrôlée et validation résistante aux snapshots malformés.
- Le validateur recalcule la somme des réservations actives par lieu/matière et rejette tout sur-engagement.
- Tests ajoutés pour les clés de prototype dangereuses, les réservations excédentaires et les données corrompues.
- Validation TypeScript strict ciblée réussie ; 2 137 assertions de reconstruction syntaxique / 106 fichiers TS/TSX ; banc Node runtime 13 assertions.
- Le registre reste autonome, non encore relié à `SaveData`, `workTask` ou `Shipment` ; pas de migration ni de stock initial fictif.

## v0.10.44.0 — registre logistique persistant et premier transfert
- Le schéma de sauvegarde passe en v12 avec migration rétrocompatible v11→v12.
- `EconomyState.logistics` conserve les emplacements physiques, réservations et reçus idempotents.
- Création d'emplacements vides par village (entrepôt, aire de chargement, réserve de marché) et quatre ateliers Basse-Rive. Les stocks existants restent dans le stock communal : aucune duplication de matière à la migration.
- `depositVillageStock` et `withdrawVillageStock` déplacent explicitement les quantités entre le stock communal et le registre physique ; validation village/emplacement, quantités, capacité et idempotence.
- Tests d'intégration ajoutés pour dépôt, retrait, rejeu et opérations invalides.
- Les tâches de travail, recettes et convois ne sont pas encore connectés à ce registre ; aucune représentation 3D de ces quantités n'est revendiquée.


## v0.10.45.0 — lots de production physiques atomiques
- Ajout de `completeWorkshopBatch` dans `src/simulation/materialLedger.ts` : transformation d'un atelier à partir d'intrants réservés, consommation des entrées, dépôt des sorties, fermeture des réservations et reçu idempotent en une seule transition d'état.
- Le lot vérifie les matières, quantités entières positives, identifiants, atelier source, destination du même village, réservations exactes et capacité de sortie. Une erreur laisse l'état inchangé.
- Le store expose `reservePhysicalMaterial`, `releasePhysicalMaterial` et `completeWorkshopBatch`.
- Ajout de tests Vitest purs et d'intégration store ; le banc Node intégré à `verify-026-rebuild.mjs` passe 10 assertions supplémentaires.
- TypeScript strict ciblé sur `src/simulation/*.ts` réussi ; vérification stricte de `src/core/store.ts` réussie avec une déclaration Zustand minimale temporaire ; reconstruction 2 147 assertions / 108 fichiers TS/TSX ; réparations statiques 15 843 assertions ; banc d’intégration store avec adaptateur Zustand mémoire : 6 assertions.
- Limite : les `workTask` de `VillageWorld`, les convois et les caisses 3D ne déclenchent pas encore ces commandes automatiquement. Les stocks du registre restent séparés des stocks agrégés jusqu'à dépôt explicite. Vitest complet, build Vite et rendu WebGL non exécutés.
