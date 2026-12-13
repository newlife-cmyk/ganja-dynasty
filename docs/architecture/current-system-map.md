# Cartographie système — état courant

**Version :** `0.12.3-preview.17` — laboratoire PlayCanvas en migration progressive; runtime Three/R3F toujours par défaut. Les descriptions indiquent le code présent, pas la cible à terme.

## Arbre des responsabilités

| Dossier | Responsabilité | Fichiers d'entrée |
|---|---|---|
| `src/core/` | modèle d'état et types globaux | `store.ts`, `types.ts` |
| `src/data/` | dialogues/quêtes | `dialogues.ts`, `quests.ts` |
| `src/entities/` | joueur, Bud, PNJ, rigs et mouvements | `Player.tsx`, `Botanist.tsx`, `Scavenger.tsx`, `VillagerAvatar.tsx` |
| `src/simulation/` | économie, emploi, routes, ordres, ledger et logistique | `villageEmployment.ts`, `npcRoutines.ts`, `workshopOrders.ts`, `materialLedger.ts`, `roadRouting.ts` |
| `src/systems/assets/` | manifeste, chargement, matériaux et préchargement historique | `worldAssetManifest.ts`, `startupPreloader.ts` |
| `src/systems/rendering/` | qualité adaptive, LOD, animation et renderer historique | `AdaptiveGraphicsController.tsx`, `NpcAnimationSystem.tsx` |
| `src/systems/diagnostics/` | F3/F8, rapport, audit géométrique et WebGL | `PerformanceProbe.tsx`, `gameDiagnostics.ts` |
| `src/systems/save/` | persistance locale et migrations | `saveGame.ts` |
| `src/world/` | zones, routes, champs, végétation et bâtiments | `Greenhouse.tsx`, `GreenDistrict.tsx`, `RegionalVillages.tsx` |
| `src/engine/playcanvas/` | laboratoire moteur, scène PBR et cycle de vie GPU | `PlayCanvasWorldRuntime.ts`, `PlayCanvasMigrationPreview.tsx` |
| `src/ui/` | application, HUD, loading, boards et diagnostics | `App.tsx`, `AssetLoadingScreen.tsx`, `HUD.tsx` |

## Zones et flux
- `serre7` : première zone, serre/transition d'introduction.
- `zone_verte` : Basse-Rive et environnement régional; points et villages accessibles par le réseau de caravanes/arrivées.
- Le jeu historique utilise Canvas R3F; React HTML est superposé.
- `?renderer=playcanvas-preview` ouvre le laboratoire isolé; il ne possède ni simulation ni colliders/navmesh de jeu.
- Les transitions historiques changent de zone via un gate différant la mutation hors du pas physique.

## Préchargement avant jeu

### Runtime historique
`main.tsx` appelle `preloadGameSession()` avant le montage de React. Les deux zones et les composants lazy, les assets Three/Drei et les assets DOM sont préparés avant le canvas. Le préchargeur historique couvre les textures et le GLB répertoriés dans `worldAssetManifest.ts`, le logo et les polices; il échauffe les shaders avec `compileAsync` puis attend plusieurs images.

### Laboratoire PlayCanvas (prototype expérimental)
Le runtime charge 36 PNG PBR (12 surfaces × albedo/normal/roughness) + 4 containers GLB avant `app.start()`. DynamicSkyEffect génère l'IBL; CameraFrame utilise AGX/TAA/SSAO/bloom selon profil; 45 événements `frameend` d'échauffement précèdent `ready`. Les diagnostics distinguent DPR réel/cible et backend WebGPU/WebGL2. Le plafond DPR est appliqué après `AppBase.init`; ratio réel mesuré depuis le backbuffer. Le cache reste mémoire de page; aucun cache offline/service worker n'est inclus.

## Navigation
- Routage régional par graphe routier.
- A* piéton local à 8 directions avec solides, entrée, cache et lissage.
- Contrôles existants valident les chemins de résidents, les segments et la géométrie des routes.
- Navmesh et crowd avoidance Recast/Detour ne sont pas encore intégrés dans le renderer candidat.

## Résidents et production
Les systèmes emploi/routine/commande/production/logistique sont présents et validés par scripts spécialisés. La généralisation de tous les bâtiments en producteurs de tâches, tous les matériaux en lots physiques et la simulation d'économie lointaine à faible fréquence restent des chantiers.

## Chaîne industrielle physique — première verticale
Les sorties de teillage `fibre` et `poussiere_chanvre` sont conservées comme stocks physiques distincts. La chènevotte reste agrégée car le cycle écologique `circularCycle` la consomme encore directement pour le compostage; le papetier combine donc chènevotte agrégée et poussière physique. La poussière traverse le fret inter-villages comme lot alloué. Le fil et la toile restent eux aussi physiques. Les sorties papier, corde, vêtements, huile et matériaux restent agrégées jusqu’à migration coordonnée de leurs consommateurs, marchés et contrats; aucune double source de stock n’est autorisée.

## Filière chanvre
Les sources actuelles représentent déjà les fibres, textiles, papier, matériaux, graines/huiles et certains produits artisanaux. Le ledger physique est partiel : certaines sorties fibre/fil/toile sont autoritaires. La traçabilité universelle, la chaîne CBD/laboratoire et la conformité territoriale restent à concevoir.

## Diagnostic et performance
F3 échantillonne les compteurs renderer (`calls`, triangles, géométries, textures), frames et DPR réel; `controllerMs` ne mesure que le callback du contrôleur physique, pas le coût JS total ni GPU. Preview.10 a mesuré ~49.9 FPS moyens dans une scène/résolution déterminée, avec DPR 1.3 persistant en tier low. Ce n'est pas une comparaison identique avec la capture preview.8.

## Non-régression
La sauvegarde demeure `SAVE_VERSION=14`. Les systèmes gameplay doivent rester identiques pendant la migration visuelle. Un rendu ou un mesh ne crée jamais de stock, emploi ou transaction. Une bascule renderer exige TSC/Vite/Vitest, tests navigateur, WebGPU/WebGL2, physique, navigation et comparaison de captures identiques.

## Backend métier et physicalité — audit au commit `a75fc09`

Cette section documente les frontières réellement constatées avant la migration, pas la cible décrite dans les contrats.

| Domaine | Code courant | Statut réel | Limite à résoudre |
|---|---|---|---|
| Inventaire de BUD | `src/systems/inventory/inventory.ts`, `SaveData.inventory` | Actif, historique | stacks `id + count`, sans ID d'instance, conteneur, position, masse/volume ou état par outil. |
| Ledger matières | `src/simulation/materialLedger.ts` | Actif, partiel | quantités par dépôt/emplacement, pas encore tous les items/consommables du monde. |
| Lots | `src/simulation/materialLots.ts` | Prototype pur isolé | pas raccordé à toutes recettes, sauvegardes, transports et ventes. |
| Actions monde | `src/world/*`, `src/core/store.ts` | Actif, spécialisé | callbacks et actions dédiées par scénario, pas de registre d'affordances/Command Gateway universel. |
| État global | `src/core/store.ts` | Actif | le store expose à la fois projections, actions UI et logique métier spécialisée. |
| Jobs/PNJ | `src/simulation/npcRoutines.ts`, `workshopOrders.ts`, `workshopProduction.ts`, `residentTravel.ts` | Actif, partiel | autonomie, horaires et trajets existent ; objets portés/outils/capacité/cargos ne sont pas universels à tous les jobs. |
| Ateliers | `src/simulation/workshop*`, `workshopLedgerBridge.ts` | Actif, partiel | quelques chaînes sont ledger-backed ; les autres sont agrégées/historiques. |
| Économie | `src/simulation/economy.ts`, `villages.ts`, `materialLedger.ts` | Deux modèles coexistants | chaque filière doit migrer en une seule fois avec ses lecteurs/consommateurs pour éviter deux autorités. |
| Sauvegarde | `src/systems/save/saveGame.ts` | Actif local | `SAVE_VERSION=14`, localStorage et migrations existantes ; pas encore de persistance universelle ItemEntity/ContainerEntity. |
| Backend serveur | aucun service distant | Absent | jeu solo/local. L'autorité cible est un noyau TypeScript local ; réseau futur uniquement si un vrai mode en ligne est décidé. |

### Règle de physicalité

Chaque matière manipulable devient une instance de pile/lot identifiée ou un objet unique, avec quantité, état, propriétaire et un seul parent/emplacement. Une représentation visuelle peut montrer un tas, un ballot, un sac, une caisse ou un modèle instancié. Elle ne doit pas créer un deuxième stock. Un item peut être au sol, dans un conteneur, porté, équipé, réservé, en transit, installé, consommé ou détruit ; ces états sont des transitions métier sauvegardées.

**Important :** une pile de 500 graines n'exige pas 500 meshes ni 500 rigid-bodies. Elle exige une entité de lot avec quantité/provenance/capacité et une représentation visible et interactive appropriée. Les outils et pièces uniques gardent une instance individuelle.

### Cible backend

Le flux cible est `Input/interaction → CommandGateway → validation → transaction atomique → événement métier → projection UI/rendu/audio/quête/persistance`. Le détail est dans `authoritative-gameplay-backend.md`, `physical-items-and-interactions.md`, `world-automation-and-job-runtime.md` et ADR 0006.

## Backend métier et physicalité — audit au commit `a75fc09`

Cette section documente les frontières réellement constatées avant la migration, pas la cible décrite dans les contrats.

| Domaine | Code courant | Statut réel | Limite à résoudre |
|---|---|---|---|
| Inventaire de BUD | `src/systems/inventory/inventory.ts`, `SaveData.inventory` | Actif, historique | stacks `id + count`, sans ID d'instance, conteneur, position, masse/volume ou état par outil. |
| Ledger matières | `src/simulation/materialLedger.ts` | Actif, partiel | quantités par dépôt/emplacement, pas encore tous les items/consommables du monde. |
| Lots | `src/simulation/materialLots.ts` | Prototype pur isolé | pas raccordé à toutes recettes, sauvegardes, transports et ventes. |
| Actions monde | `src/world/*`, `src/core/store.ts` | Actif, spécialisé | callbacks et actions dédiées par scénario, pas de registre d'affordances/Command Gateway universel. |
| État global | `src/core/store.ts` | Actif | le store expose à la fois projections, actions UI et logique métier spécialisée. |
| Jobs/PNJ | `src/simulation/npcRoutines.ts`, `workshopOrders.ts`, `workshopProduction.ts`, `residentTravel.ts` | Actif, partiel | autonomie, horaires et trajets existent ; objets portés/outils/capacité/cargos ne sont pas universels à tous les jobs. |
| Ateliers | `src/simulation/workshop*`, `workshopLedgerBridge.ts` | Actif, partiel | quelques chaînes sont ledger-backed ; les autres sont agrégées/historiques. |
| Économie | `src/simulation/economy.ts`, `villages.ts`, `materialLedger.ts` | Deux modèles coexistants | chaque filière doit migrer en une seule fois avec ses lecteurs/consommateurs pour éviter deux autorités. |
| Sauvegarde | `src/systems/save/saveGame.ts` | Actif local | `SAVE_VERSION=14`, localStorage et migrations existantes ; pas encore de persistance universelle ItemEntity/ContainerEntity. |
| Backend serveur | aucun service distant | Absent | jeu solo/local. L'autorité cible est un noyau TypeScript local ; réseau futur uniquement si un vrai mode en ligne est décidé. |

### Règle de physicalité

Chaque matière manipulable devient une instance de pile/lot identifiée ou un objet unique, avec quantité, état, propriétaire et un seul parent/emplacement. Une représentation visuelle peut montrer un tas, un ballot, un sac, une caisse ou un modèle instancié. Elle ne doit pas créer un deuxième stock. Un item peut être au sol, dans un conteneur, porté, équipé, réservé, en transit, installé, consommé ou détruit ; ces états sont des transitions métier sauvegardées.

**Important :** une pile de 500 graines n'exige pas 500 meshes ni 500 rigid-bodies. Elle exige une entité de lot avec quantité/provenance/capacité et une représentation visible et interactive appropriée. Les outils et pièces uniques gardent une instance individuelle.

### Cible backend

Le flux cible est `Input/interaction → CommandGateway → validation → transaction atomique → événement métier → projection UI/rendu/audio/quête/persistance`. Le détail est dans `authoritative-gameplay-backend.md`, `physical-items-and-interactions.md`, `world-automation-and-job-runtime.md` et ADR 0006.

## Première brique item exécutable (preview.15 backend tranche)

- `src/simulation/physicalWorldCore.ts` ajoute un transfert TypeScript pur entre le monde et un conteneur, ou entre deux conteneurs.
- Il vérifie portée, accès source/destination, ligne de vue via contexte spatial, tags acceptés, poids, volume, slots, version attendue et invariants.
- Transfert complet : même ID ; transfert partiel : ID enfant déterministe + provenance ; retry réussi : reçu précédent, pas de double mouvement.
- `npm run check:physical-world-core` exécute les tests headless via compilation TS temporaire.
- Statut : **prototype exécutable isolé**, non branché sur `store.ts`, HUD, renderer, PNJ, inventaire v14 ni sauvegarde. La verticale ferraille → kit → relais reste à faire.

## Marché graines et cuisine — preview.17
Le comptoir physique Basse-Rive utilise `PhysicalWorldState.commerce`, un conteneur de stock `market`, les bourses à unités mineures, des annonces, et des commandes de vente/achat idempotentes. La cuisine chanvrière est le 7e poste de la filière graines : huile + farine protéinée + farine de coques → galette + résidus, ravitaillement market→Mireille→buffer, consommation physique du repas par BUD et satiété persistée. Les clients PNJ, la consommation des ménages, péremption et service restaurant restent à implémenter. Détails : `physical-hemp-market-and-food.md`.
