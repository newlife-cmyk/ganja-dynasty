# MEMORY — tampon technique Ganja Dynasty

> Contexte vivant et concis. Pour l'historique détaillé, utiliser Git et `docs/archive/`; ne pas recopier tous les anciens rapports ici.

## État de reprise

## Règle de skills obligatoire

- Le pack fourni est archivé sans altération sous `references/skills-rpg-ganja-cbd/` (60 modules source avec références et exemples). La fusion maintient 39 skills canoniques et un mapping explicite source→canonique.
- Avant chaque tranche, sélectionner un profil dans `skills/TASK_ROUTING.json`, charger tous ses skills canoniques et modules source (SKILL.md + references.md + exemples), puis mettre à jour `skills/ACTIVE_TASK.json` et justifier les exclusions. Le check `npm run check:skills` est obligatoire et inclus dans `check:all`.
- Ne pas charger combat, dialogue, caméra ou audio pour une tâche industrielle, sauf modification effective de ces domaines.


- Version source courante : `0.12.3-preview.42` — maintenance industrielle persistante pour les quatre machines : catalogue de pièces spécifiques, magasin fini, outils par procédure, compétences, consignation/EPI, durées tick-based et consommation atomique ; le cycle concasseur preview.41 reste inchangé. Pas de réapprovisionnement automatique.
- Branche : `feature/playcanvas-engine-migration-preview42`. Tests : `tools/verify-physical-lime-machine-maintenance.mjs` (74 assertions) et `tools/verify-physical-industrial-maintenance-procedures.mjs` (190 assertions). Modules clés : `physicalIndustrialMaintenance.ts`, `physicalLimeIndustry.ts`, `physicalWorldSpatial.ts`; états multi-pièces/skills dans `physicalWorldCore.ts`; HUD `src/ui/HUD.tsx`; projections 3D `src/world/GreenDistrict.tsx`. Version contract 5/5; rebuild ciblé 2 210 assertions et 182 TS/TSX syntaxiquement valides.
- preview.42 conserve `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1`. Stock de maintenance provisionné une seule fois via `maintenancePartsSeeded`; pièces perdues/consommées non recréées. Diagnostics avancés (surcharge, fuite, buffer bloqué), maintenance préventive et multi-mécaniciens restent futurs. Vitest/Vite/build navigateur/WebGL non certifiés faute de dépendances.
- Base de sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`; `constructionWorkerJobs` est une migration additive; les empreintes des transferts ordinaires conservent le format historique pour rejouer les reçus existants ; aucun bump `SAVE_VERSION` n'est requis ; `ensurePhysicalHouseholdFoodInfrastructure` migre idempotemment les anciennes positions porte vers la position du meuble en conservant les stocks.
- Renderer production : Three.js/R3F/Rapier. PlayCanvas reste laboratoire opt-in ; le runtime actuel ne bascule pas de moteur.
- Règle de vérité : `PhysicalWorldState` possède les items/conteneurs, transactions, jobs, besoins et sauvegardes. Rendu/HUD ne font que projeter les IDs et envoyer des actions store validées.
- Foyers Basse-Rive : cinq garde-manger et cinq coffres biens physiques, besoins persistés, trajets A* vers garde-manger/table/marchés, plateaux et paniers physiques, consommation/livraison après arrivée, portefeuille partagé financé une fois. Preview.23 ajoute la pose assise et le plateau sur table ; preview.24 ajoute le marché biens séparé, les quotes qualité/saison, l'historique, les achats autonomes et le même ItemEntity livré au coffre. Le stock du magasin reste vide sans vente d'un vrai lot (l'huile pressée est une première sortie existante reconnue).
- Preview.19 : cinq meubles garde-manger projetés dans les cottages via `PhysicalHouseholdPantries`; les visuels item utilisent le même `ItemEntity.id`/`ContainerEntity.id`. `ContainerEntity.position` est le meuble intérieur et `interactionPosition` le seuil. `E` près de la porte ouvre `openPhysicalHouseholdPantry` avec contrôle d'identité/type/portée. HUD inspecte habitants, faim/santé/repas, quantités, lot, qualité, condition et fraîcheur. Lecture seule : pas de transfert manuel inventé.
- Compost preview.25–27 : batches liés au même sac, maturité/température/contamination, puits à réserve finie, eau ItemEntity, masse dynamique, puis preview.27 un worker résident autonome qui hydrate ou retourne le lot, avec sacoche, râtelier vide, A*, verrou, retour des objets et avis persistants. Les anciennes saves v14 reçoivent le nœud et le râtelier sans stock. Gestion physique de quarantaine et distribution régionale restent à construire.
- Suite réelle après preview.28 : teillage secondaire (brisage, teillage/scutching, peignage), consommateurs physiques des fibres/coproducts, rouissage/séchage dépendants de la météo, gestion sûre des lots contaminés et distribution multi-région.
- Tests ajoutés : `check:physical-household-food-store` passe avec 37 assertions (accès, portée, ouverture, aucun stock créé/retiré, fermeture et vérifications de projection). `check:physical-household-goods` passe avec 49 assertions depuis preview.28 et `check:physical-household-goods-store` avec 16 ; agriculture-store 41 vérifie la vente de l’huile physique au second marché. Tests complets Vite/React/Three/Netlify et navigateur restent à exécuter lorsque les dépendances seront installées ; ne pas revendiquer runtime validé.


## Construction physique — état de la preview.34 (historique, remplacé par les previews.35–.38)

- `PhysicalConstructionWorkerJob` persiste résident, panier, bloc, réservation, socket, phase, route et curseur A*. L'affectation exclut les résidents engagés dans hauling/coursier, repas, shopping, compost et autres chantiers.
- Pickup atomique vers le vrai panier du résident ; placement via `executePlaceConstructionBlock` en conservant le même ItemEntity. Un chemin bloqué garde le bloc dans son conteneur et la réservation, avec replanification ultérieure.
- Les animations/HUD ne sont que des projections du job/actor/item autoritaires. Le chantier validé reste la cloison d'échantillon 4×2 ; annulation/réaffectation après décès, outils, autres modules et chantier multi-bâtiments restent à faire.
- À la preview.34, le liant hydraulique était encore importé ; la chaîne locale a ensuite été ajoutée en previews.35–.38. La recette conserve l'option de liant existant, sans stock automatique.

## Quarantaine qualité du combustible de chaux — preview.39

- Le buffer `basse-rive-lime-fuel-quarantine` démarre vide, capacité finie 24 kg / 24 L / 48 slots, avec point A* et obstacle dans la layout industrielle.
- Seuls les lots de poussière dans la sortie du décorticateur et l'entrée du four sont classifiés/planifiés à Basse-Rive. Seuils de recette : type `hemp-decortication-dust`, matière sèche ≥24 g, humidité ≤15 %, contamination ≤5 000 ppm, PCI ≥12 MJ/kg.
- Motifs : profil absent/invalide, mauvais type, humidité/contamination excessives, matière sèche insuffisante, PCI insuffisant. Recommandations `dry`/`reject`/`compost` seulement : aucun traitement correctif n'est implémenté.
- Chaque job transporte le même ItemEntity (ou le split enfant standard d'un transport partiel), conserve provenance et référence l'item source. Records persistants enregistrent job/item/source/destination/motif/action/statut/propriétaire/ticks/version/raison bloquée bornée; événements idempotents.
- HUD/GreenDistrict sont des projections. Migration additive idempotente ; `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` inchangés.
- Test `check:physical-lime-fuel-quarantine` : 95 assertions. Limites : portée actuelle limitée aux deux conteneurs authored; capacité pleine refuse un nouveau transfert sans déplacer l'item source; séchage/rebut/compostage réel restent à faire.

## Objectif artistique

Monde médiéval rural dense et immersif, inspiré par la lisibilité et la richesse d'ASKA/Bellwright/Medieval Dynasty/Ostriv, mais avec identité originale chanvre/CBD/fibres/graines/matériaux. Priorités visuelles : terrain crédible, bâtiments modulaires avec ouvertures, PBR cohérent, soleil + ombres, ciel/IBL, végétation, météo, animation PNJ, charrettes, lumière intérieure et UI intégrée.

## Architecture de migration

- React reste propriétaire de l'interface; simulation/Zustand restent propriétaires des règles métier et sauvegardes.
- PlayCanvas possède uniquement le canvas, la scène de rendu et les ressources GPU.
- WebGPU est essayé avant WebGL2; afficher l'API réellement créée.
- DynamicSkyEffect est requis pour la preview : ciel atmosphérique, direction/couleur du soleil, environnement IBL, haze.
- CameraFrame utilise AGX, TAA, SSAO conditionnel, bloom mesuré, vignette discrète.
- Ombres solaires conservées dans les trois profils : Low 1 cascade/1024, Balanced 2/2048, High 4/2048. PNJ/lanternes ne doivent pas tous caster sur toute la région.
- PBR custom utilise albedo sRGB + normal + roughness data; PlayCanvas `glossMap` avec `glossInvert=true` interprète la texture roughness comme rugosité.
- Manifeste du prototype : 36 cartes PBR + 4 GLB (cottage existant + chêne, parcelle chanvre, charrette de présentation générés pour le test).
- La scène de migration reste un laboratoire graphique, pas encore le monde complet avec colliders, IA et navigation.

## Systèmes gameplay à préserver

Deux zones jouables (Serre 7, Basse-Rive/zone verte); React HUD; sauvegardes; économie; ménages/marchés; bâtiments/ateliers; commandes/recettes; emploi et horaires PNJ; routes, A* piéton, transport/convois.
- Les 40 résidents disposent de liaisons domicile-travail validées par `verify-resident-travel.mjs`; A* local et graphe routier demeurent les autorités métier. Navmesh/crowd PlayCanvas pas encore validés.
- Les chariots, trajets, production et export ne doivent jamais être animés comme source de vérité; la simulation et les transactions restent autoritaires.
- La première verticale ledger industrielle conserve physiquement la `fibre`, la `poussiere_chanvre`, le `fil` et la `toile`. La `chenevotte` reste agrégée, car `circularCycle` la consomme encore directement pour le compostage; le papetier prend donc la chènevotte agrégée et réserve la poussière comme lot physique. Ne migrer la chènevotte qu'avec le portage atomique du compostage dans le ledger.
- Les sorties papier, corde, vêtements, huile et matériaux restent encore agrégées jusqu'à migration coordonnée de leurs consommateurs, marchés, exporteurs et sauvegardes. Le module de lots (`materialLots.ts`) reste un prototype séparé; ne pas le présenter comme traçabilité complète.
- Les exports physiques externes sont encore limités à la toile de Basse-Rive; le commerce global multi-produits/contrats/destinations reste à construire.

## Observations runtime historiques

- Preview.10, Firefox 162 / Windows / GTX 980 ANGLE, viewport 1356x727 : capture 32 s, 49.90 FPS moyen, médiane 19 ms, p95 21 ms; scène 40 PNJ, DPR observé 1.3 malgré tier low. Cette capture précède le laboratoire PlayCanvas; ne pas l'utiliser comme comparaison renderer.
- Apparition des 40 PNJ : spike ponctuel proche de 4 FPS/250 ms et montée des draw calls/géométries; le runtime preview.12 mutualise certaines géométries PNJ dans le renderer historique.
- Aucun benchmark PlayCanvas en navigateur n'a été exécuté. Aucun gain de FPS ou parité visuelle n'est revendiqué.

## État des preuves preview.15

- Validateurs industriels : teillage/coproduits/fret/papeterie 39 assertions; économie atelier 47; sélection atelier 52; export physique 56; résilience 120 jours (13 320 repas, zéro pénurie).
- Validateurs conservés : réparation 15 861 assertions; workforce/emploi 78/110; marchés 13; chariots 22; trajets résidents 754; A* piéton 29; PlayCanvas 42/42; scènes/routage/geometry 2 160/296/900 assertions.
- Skills : 17 validés; liens Markdown : 73 liens locaux, 0 cassé.
- `npm run check:simulation-types` passe (TypeScript strict sur les modules simulation ciblés).
- Dépendances locales absentes et aucun lockfile présent : Vitest et build Vite complets tentés mais bloqués faute de dépendances locales; build Netlify non exécuté. Pas de runtime navigateur PlayCanvas.

## Pack de conception et d'agents IA

- `AI_PRODUCTION_PACK.md` : index du pack de prompts, gameplay et outils agents.
- `prompts/MASTER_PROMPT_GANJA_DYNASTY.md` : mandat global RPG 3D open-world.
- `prompts/agents/` : prompts spécialisés (production, audit, monde, économie, PNJ, RPG, Bud, rendu, UI, assets, QA, pédagogie et plugins).
- `docs/game-design/` : vision, piliers, progression, monde, économie chanvre/commerce global, catalogue, pédagogie et portes d'acceptation.
- `ai/AGENT_WORKFLOW.md`, `ai/MEMORY_PROTOCOL.md` et `ai/plugins/` : coordination multi-agents, continuité mémoire et contrat des outils externes.
- `docs/game-design/CONTENT_BLUEPRINT.md` : catalogue-cible des ressources, bâtiments, métiers, objets et récits; aucun contenu n’est considéré actif sans implémentation et test.
- Skills canoniques : consulter `skills/README.md`; 34 skills canoniques, incluant `physical-household-pantries-and-meal-service`, `physical-household-wallets-and-market-shopping` et `physical-organic-compost-and-soil`.
- Ce pack est documentaire : il ne change pas `package.json`, `SAVE_VERSION=14` ni le renderer actif.

## Reprise minimale

1. `git status --short` et `npm run context`.
2. Lire `NEXT_TASK.md` et `AGENTS.md`.
3. Pour l'industrie : `skills/hemp-value-chain/SKILL.md`, `simulation-economy`, `persistence-and-transactions`.
4. Pour le moteur : `skills/playcanvas-engine-migration/SKILL.md`, puis `world-rendering-and-performance` ou `asset-pipeline`.
5. Ne pas remplacer le renderer historique tant que tests, assets, physique, UI, navigation, sauvegardes et mêmes parcours benchmark ne passent pas.

## Revue moteurs et refonte du gameplay — 11 décembre 2026

- Recherche externe actualisée documentée dans `docs/research/browser-open-world-engine-review-2026-12.md`; comparaison des jeux/projets web dans `docs/game-design/REFERENCE_ANALYSIS.md`.
- Décision : pas de nouveau changement de moteur. Three.js/R3F demeure le renderer production; PlayCanvas 2.24.4 reste candidat prioritaire en laboratoire; Babylon.js 9.39 est un challenger ciblé; WebGL2 doit rester le chemin de compatibilité de référence compte tenu du test utilisateur Firefox/GTX 980. Pas de benchmark navigateur Ganja Dynasty exécuté dans cette revue.
- Nouvelle doctrine gameplay dans `docs/game-design/MECHANICS_REDESIGN.md` : profondeur des conséquences, simplicité de commandes, actions avec choix/feedback, voyages avec contenu, survie non punitive, agriculture et production délégables, PNJ sans babysitting, quêtes multi-solutions, contrats commerciaux vécus.
- Skill canonique ajouté : `skills/gameplay-fun-and-loop-design/SKILL.md`; total actif 25 skills.
- Audit code : le catalogue `src/data/quests.ts` reste une structure simple `{id,title,description,objective,reward}`; `src/core/store.ts` suit des statuts simples et plusieurs actions spécifiques. Un graphe générique typé à branches persistées reste une cible non implémentée.
- Cette revue modifie documentation/prompts/skills uniquement; aucune mécanique runtime, version applicative ou `SAVE_VERSION=14` modifiée.

## Revue backend autoritaire, items réels et automation — 11 décembre 2026

- Recherche comparative documentée dans `docs/research/game-backend-systems-review-2026-12.md` : Unreal Mass Entity/Mass Gameplay (fragments, archétypes/chunks, LOD simulation/représentation), Colyseus/Nakama (commandes client, état autoritaire serveur), PlayFab Economy (stacks, transactions atomiques/idempotency), Recast/Detour (navmesh tiled/crowd), Rapier (pas fixe/contrôleurs) et IndexedDB (persistance transactionnelle navigateur).
- Décision ADR 0006 : noyau gameplay modulaire local et autoritaire pour jeu solo; pas de backend réseau distant aujourd'hui. `CommandGateway` compatible avec adaptateur serveur futur, sans dépendance multijoueur.
- Audit réel : `InventoryStack` est encore `id + count`; `materialLedger.ts` stocke des quantités par emplacement pour une partie des matériaux; `materialLots.ts` est un prototype pur non raccordé à toute la chaîne; `store.ts` mélange projections et actions spécifiques; sauvegarde localStorage v14. `SAVE_VERSION=14` inchangé.
- Doctrine : chaque objet unique possède une instance/ID ; les ressources en vrac ont des stacks/lots identifiés et localisés. Une pile de 500 unités n'exige pas 500 meshes/rigid-bodies : une représentation pile/sac/caisse/instancing projette le même ID/lot. Un item est au sol, dans un seul conteneur/slot/cargo, installé, consommé ou détruit — jamais dupliqué.
- Chaque action passe par commande typée, validations d'acteur/cible/portée/accès/capacité/prérequis, transaction atomique, reçu idempotent, événement métier et sauvegarde. Renderer/HUD/audio sont en lecture seule.
- Skills canoniques : 28. Pour toute modification d'objet, inventaire, interaction, job, production, transport, commerce ou persistance, charger `authoritative-gameplay-backend` + `physical-world-items-and-interactions`; ajouter `world-item-automation-and-simulation` si la chaîne traverse plusieurs domaines, puis au plus un skill métier spécialisé.
- Première verticale de code prescrite dans `NEXT_TASK.md` : ferraille de Basse-Rive → ramassage BUD → sac → réservation/établi → kit de réparation → installation sur relais → événement de quête, avec save/reload et tests de double commande.
- Matrice universelle des cycles automatisés : `docs/architecture/world-item-automation-matrix.md` ; son skill dédié est `skills/world-item-automation-and-simulation/SKILL.md`.
- Contrats de catalogue : `docs/architecture/content-catalog-and-recipe-contracts.md` impose les sources/usages des items, définitions de recettes, bâtiments, jobs, affordances et validations de contenu.
- Contrats : `docs/adr/0006-authoritative-physical-world-backend.md`, `docs/architecture/authoritative-gameplay-backend.md`, `physical-items-and-interactions.md`, `world-automation-and-job-runtime.md`. Le CommandGateway universel reste une cible ; une première verticale ItemEntity est désormais raccordée au runtime pour ferraille/capsules/kits, sans migrer le catalogue entier.

- Backend physique : `physicalWorldCore.ts`, `physicalWorldCommands.ts`, `physicalWorldFactory.ts`, `physicalWorldSpatial.ts` et `physicalWorldAutomation.ts`. Le work order réserve intrants/outils/capacité, s'achève par tick logique via un contrôleur de station autorisé, consomme les mêmes items et place l'output dans le buffer. Tests headless actuels : core 50 assertions ; commandes 142 ; verticale 62 (save/reload d'ordre actif, BUD hors zone, complétion automatique et machine manquante). `check:simulation-types` et TypeScript strict ciblé sur store/save via stub Zustand passent.
- La première verticale est intégrée à Zustand/store, HUD, projections de monde et save v14 additif : ramassage ferraille/capsule → sac physique → établi → kit → socket relais. L'outil réservé possède un visuel animé piloté par l'état de travail. Les PNJ ne collectent/transportent pas encore ces items ; le contrôleur automatique de station ne doit pas être confondu avec le workforce runtime. Les autres items restent legacy/hybrides.
- Validations complémentaires après l'intégration : routes 296 + géométrie 900 ; trajets résidents 754 ; emploi 110 ; workforce 78 ; ateliers 47 ; marché 13 ; shipments 22 ; export régional 56 ; food production 15 jours/1 665 repas/0 shortages ; textile 39 ; résilience 120 jours/13 320 repas/0 shortages ; incidents ateliers 69 ; PlayCanvas 42/42 ; render integrity 43 ; version 5/5 ; 28 skills valides ; docs 226 liens sur 118 fichiers/0 cassé.
- Limites : Vitest absent (`vitest: not found`), build Vite échoue faute de Zustand/React/Three/Vite et d'install complète, aucun test navigateur. `npm install --no-audit --no-fund` a expiré après 120s. Version app `0.12.3-preview.15`, `SAVE_VERSION=14`, branche `feature/playcanvas-engine-migration-preview14` conservée.


## Première verticale physique runtime — nouvel état

- Modules : `src/simulation/physicalWorldCore.ts`, `physicalWorldCommands.ts`, `physicalWorldFactory.ts`, `physicalWorldSpatial.ts`.
- Store : `GameState.physicalWorld`; actions `collectGreenhouseCapsule(position)`, `collectDistrictScrap(position)`, `craftRepairKit(position)`, `repairRelay(position)`, `useItem(id,position)` pour la capsule.
- Rendu/projections : `Greenhouse.tsx` lit le nœud capsule ; `GreenDistrict.tsx` lit ferraille, buffers d'établi et socket relais ; `HUD.tsx` compose sac physique et inventaire legacy en lecture seule.
- Sac `bud-backpack`, établis buffers input/output/tools, recette `basse-rive-relay-kit-recipe`, socket `basse-rive-relay-core-socket`. Le même kit ID du buffer à l'installation.
- Migration additive v14 : les piles legacy ferraille/capsule/kit passent dans le sac physique avec provenance legacy. Si une vieille pile partielle existe, le nœud monde est réduit au reliquat ; si pile complète de 2, flag de collecte est inféré. Les autres items ne sont pas migrés.
- Validation : 50 core + 142 commands + 46 Basse-Rive vertical loop assertions headless ; `check:simulation-types`; store/save TypeScript strict via stub Zustand ; Vitest tests ajoutés pour store/save/progression mais non exécutés. `npm install` a expiré après 120 s, aucun `node_modules` ou lockfile généré ; Vite/Vitest navigateur pas exécutés.
- Suite immédiate : restaurer les dépendances, exécuter Vitest/build et valider le parcours navigateur ; ensuite construire le catalogue ItemDefinition versionné + Command Gateway commun, puis raccorder le premier PNJ à la même file de work orders sans double scheduler. Voir `NEXT_TASK.md` et `docs/architecture/basse-rive-physical-repair-slice.md`.

## Transporteur PNJ physique — état courant

- Commit de base avant la tranche courante : `e782d48` sur `feature/playcanvas-engine-migration-preview14`; les modifications du transporteur et l'intégration store sont en cours de validation dans le même dépôt.
- `src/simulation/physicalWorldHauling.ts` planifie la course authored de Mireille avec l'A* local existant. `physicalWorldCommands.ts` affecte un `PhysicalHaulingJob` et réserve la quantité source ; `physicalWorldCore.ts` effectue les transferts atomiques et garde la preuve événementielle de livraison ; `physicalWorldAutomation.ts` avance la tâche par tick.
- Le worker est `resident:mireille-mendiante`; panier `mireille-carry-basket`; dispatcher `automation:basse-rive-logistics`; job `basse-rive-scrap-courier-job`. Le visuel dans `GreenDistrict` suit l'acteur de simulation et affiche le contenu exact du panier.
- `startQuest('district_relay')` affecte Mireille si la ferraille existe encore au sol. Si le joueur l'a déjà récupérée ou si la course est finie, le dispatch ne crée pas de doublon. La recette lit la ferraille déjà dans le buffer et exige une capsule physique dans le sac ou le buffer, donc les deux sources réelles peuvent converger sur le même établi.
- Le test store headless fait le parcours complet : capsule Serre 7 → acceptation de quête → transport de Mireille → dépôt d'origine → capsule au bench → work order auto → kit output → BUD pickup → installation exacte dans le socket → quête complete.
- Les jobs peuvent réserver une quantité partielle d'un stack : le pickup crée un child `ItemEntity`, le job suit ce nouvel ID, le reste demeure à la source. Un item livré peut être ensuite consommé ; l'invariant de job completed vérifie l'événement de livraison historique, non une localisation permanente.
- Tests courants de cette tranche : `check:physical-courier` 62 assertions ; `check:physical-courier-store` 23 ; `check:physical-world-core` 50 ; `check:physical-world-commands` 142 ; `check:basse-rive-physical-loop` 62 ; `check:simulation-types` et tsc strict ciblé store/save via stub Zustand passent.
- Régressions revalidées : routes 296, géométrie 900, résidents 754, emploi 110, workforce 78, shipments 22, trade 13, export régional 56, ateliers 47, piétons 29, render integrity 43, PlayCanvas 42/42, version 5/5, skills 28, docs 226 liens/118 fichiers/0 cassé.
- Limites : une course PNJ authored seulement ; pas encore de scheduler multi-workers, de capacité destination concurrente, de replanification dynamique, de retour domicile ou de migration globale des `workTask`. Les autres résidents conservent leur système actuel. Pas de build Vite/Netlify/Vitest/navigateur exécuté faute de dépendances installées. `SAVE_VERSION=14`, app version `0.12.3-preview.15` inchangés.
- Architecture : `docs/architecture/physical-hauling-jobs.md`. Suite : environnement test/browser reproductible, puis scheduler générique multi-workers/capacité destination/retour, ensuite migration du first real hemp chain.


## Continuation preview.15 — scheduler logistique (2026-12-11)

Base reprise depuis l'archive `ganja-dynasty-v0.12.3-preview.15-physical-npc-courier-with-git.zip`, commit parent `3f317646`, branche `feature/playcanvas-engine-migration-preview14`. Ajout de `src/simulation/physicalHaulingScheduler.ts` : dispatch déterministe de `PhysicalHaulRequest` par priorité/tick/ID, choix de worker résident libre avec panier/sac/chariot possédé, corridors A* et affectation via commande autoritaire. `PhysicalHaulingJob` persiste les capacités entrantes réservées (masse/volume/slots). `getReservedHaulCapacity` est appliqué aux affectations et transferts pour éviter le surbooking ; un job exclut sa propre réservation au dépôt. Nouveau skill `autonomous-physical-logistics`, architecture `docs/architecture/physical-hauling-scheduler.md`, vérificateur `check:physical-hauling-scheduler`. La quête de réparation appelle désormais le scheduler via le wrapper `assignBasseRiveScrapCourier`; le tick `advancePhysicalHaulingJobs` avance déjà les jobs génériques. Le contexte spatial reste limité au dispatcher et au buffer de réparation de Basse-Rive. SAVE_VERSION=14 inchangé.


## Continuation — workstation supply et source depuis stockage (11 décembre 2026)

- Reprise exacte depuis `ganja-dynasty-v0.12.3-preview.15-physical-npc-courier-with-git.zip`, base Git `3f317646`, branche `feature/playcanvas-engine-migration-preview14`.
- `PhysicalHaulingJob.sourceContainerId` autorise un prélèvement depuis un `ContainerEntity` réel, pas seulement un objet au sol. `executeAssignHaulJob` vérifie appartenance item/container, accès worker, portée, point d'approche, capacité transporteur et destination ; le pickup reste une commande `executeTransferItem`. Les invariants contrôlent la source exacte en phase `to-source`.
- `ItemEntity.interactionPosition` et `ContainerEntity.interactionPosition` définissent un point de contact safe séparé du centre du mesh ; les commandes de transfert, LOS et le scheduler les utilisent.
- Nouveau `src/simulation/physicalWorkstationSupply.ts` : `buildPhysicalWorkstationSupplyPlan` calcule les déficits de recette à partir des items du buffer et des transports entrants, puis demande uniquement des ItemEntity déjà existants au sol ou dans des stockages autorisés. Les jobs entrants bloqués sont comptés pour éviter un double dispatch.
- `PhysicalWorkstation.autoSupply` configure la policy d'approvisionnement. `advancePhysicalWorldWithAutomation` intègre progress haul → plan demande → dispatch → auto-start work order machine si items/outils présents. Le store passe les quest IDs actifs.
- La seule policy runtime configurée est l'établi Basse-Rive, et elle ne ravitaille que `ferraille`; la capsule reste apportée par BUD. Les autres bâtiments et la filière chanvre ne sont pas encore migrés.
- `ensureBasseRiveCourierInfrastructure` migre de façon additive les anciennes sauvegardes physiques : dispatcher, panier, map jobs, policy auto-supply et point interaction input. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.
- Nouvel outil `tools/verify-physical-workstation-supply.mjs`, package script `check:physical-workstation-supply`: 27 assertions incluant coffre → panier → buffer, anti-doublon, capsule de BUD, auto-start, production, output et JSON round-trip.
- Tests rejoués avec succès dans cette tranche : supply 15, scheduler 11, courier 62, store flow 23, physical core 50, commands 142, simulation types strict. Build Vite/Vitest/Netlify et test navigateur non exécutés ; aucune preuve runtime graphique ajoutée.
- Skills mis à jour : `autonomous-physical-logistics` v1.1, `world-item-automation-and-simulation` v1.2, `physical-world-items-and-interactions` v1.3. SAVE_VERSION et app version restent 14 / 0.12.3-preview.15.
- Prochaine verticale : migrer une boucle de la filière chanvre vers les mêmes ItemEntity/Container/HaulingJob/WorkOrder, depuis semence/parcelle/récolte jusqu'au stockage des outputs/coproducts ; voir `NEXT_TASK.md`.

## Continuation — filière physique graines de chanvre (11 décembre 2026)

- Base reprise : `ganja-dynasty-v0.12.3-preview.15-workstation-supply-with-git.zip`, parent commit `bca693eba172a868fa9ea1aea50589a6f92e521e`, branche `feature/playcanvas-engine-migration-preview14`.
- La récolte `PhysicalCropEntity` a désormais deux rendements et deux références de sortie : `yieldQuantity`/`harvestedItemId` pour les tiges et `seedYieldQuantity`/`harvestedSeedItemId` pour les graines brutes. Récolter crée 2 ItemEntity au sol, chacun avec lot, qualité, humidité et provenance du crop/parcelle/semence/cultivar.
- `graine_chanvre_nettoyee` est créée par une recette de nettoyage/séchage et peut être replantée si sa provenance conserve `cultivar:<id>`. Une migration additive complète les champs de yield sur les anciennes crops.
- Nouveau `src/simulation/physicalHempIndustry.ts` : six stations réelles (nettoyeur, décortiqueuse, presse à huile, broyeur beurre, moulin tourteau/protéines, moulin coques), 6 recettes, buffers physiques, ItemEntity produits/coproduits, policy auto-supply. Flux : raw seed → cleaned + chaff → hearts + hulls → oil + press cake OR seed butter; cake → protein flour, hulls → high-fibre flour; fines/menue paille restent disponibles pour valorisation.
- La décortiqueuse protège une unité de graines propres pour replantation via `sourceReserveByDefinitionId`; aucune semence abstraite n'est ajoutée. Les sorties gardent la qualité pondérée et les ancêtres de provenance. Les bilans documentés exigent une raison et l'événement `RecipeCompleted` inclut entrée/sortie/delta/motif.
- `physicalWorkstationSupply` alloue par priorité et ne propose pas une même ItemEntity source à plusieurs postes dans une passe ; les items déjà en transport sont exclus. `physicalHaulingScheduler` filtre BUD (joueur) des travailleurs résidents. Sans worker libre, le besoin est différé via `deferredHaulRequestIds`, pas enregistré comme erreur. Les `workbench-output` peuvent alimenter la station suivante.
- `store.ts` ajoute ramassage des graines de récolte et collecte physique d'un produit de buffer par BUD. `GreenDistrict.tsx` affiche les lots au sol, les machines, l'état de production et les produits ; les meshes sont des projections `entityId`.
- Documentation mise à jour : `physical-agriculture.md`, `physical-hemp-seed-industry.md`, `hemp-industrial-value-chain.md`, `HEMP_VALUE_CHAIN_AND_GLOBAL_TRADE.md`, `world-item-automation-matrix.md`, content catalog, skills hemp/agriculture/logistics/automation et références Purdue/UF-IFAS/USDA/extension.
- Tests : `check:physical-hemp-seed-chain` valide la culture duale, 6 stations, transports, huile, beurre, tourteau, farines, co-produits, réserve et replantation, provenance/qualité, bilan de séchage et save/load ; `check:physical-agriculture-store` = 27 assertions ; TypeScript strict du domaine simulation passe. D'autres régressions/build sont à rejouer avant commit.
- Limites explicites : produits restent dans buffers physiques ou sac BUD ; marché, paiement, cuisine, ménages, usages huile aval et bridge avec MaterialLedger legacy pas encore raccordés. La branche tiges fraîches → séchage/rouissage → teillage physique reste à construire. L'ancien `oil_press` legacy n'est pas encore désactivé/migré ; les deux autorités ne sont pas unifiées.
- Garder `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`; migration additive. Voir `NEXT_TASK.md` pour la suite.

## Preview.16 continuation — machine geometry and manual station interactions

- App version `0.12.3-preview.16` ; `SAVE_VERSION=14` ; `physicalWorld.schemaVersion=1`.
- Shared `physicalHempIndustryLayout.ts` defines six machine bodies and twelve input/output buffer aprons. `villageLayout.ts` reuses those placements for static A*/Rapier obstacles; `GreenDistrict.tsx` renders machine and crate projections and visible input/output ItemEntity meshes. Controller LOS ignores only the controller's own station solids and target buffer solid; repair-bench exclusions remain intact.
- BUD interaction at a hemp station: if output buffer has an ItemEntity, transfer it to the backpack; otherwise transfer one compatible recipe ingredient from backpack to input buffer. The input buffer displays the actual entity ID. Both actions use `executeTransferItem`, range, capacity and line-of-sight checks.
- Supply fairness: oil press and butter mill share priority and are tie-broken by least-recently-supplied tick persisted on `PhysicalWorkstation.lastSupplyRequestedTick`; this prevents a static higher-priority branch from starving the other.
- Full application build/browser validation still unconfirmed because npm dependency installation exceeded the environment time limit; global `check:all` reached `check:food-production` but exceeded 120 seconds. Targeted headless/strict checks are the acceptance source for this tranche.


## Note de continuité preview.16

- Nouvelle interaction BUD : `depositHempIndustryInput(workstationId, position)` dépose une quantité plafonnée au besoin de recette depuis le sac dans le buffer d'entrée avec `executeTransferItem`; `collectHempIndustryProduct` prend l'ItemEntity du buffer de sortie. `E` sur station choisit collecte si output non vide, sinon dépôt d'un ingrédient compatible. Les meshes d'input/output affichent les vrais `entityId`.
- `physicalHempIndustryLayout.ts` est la source partagée des positions de station et d'aprons. `villageLayout` ajoute les obstacles machines/bacs au même catalogue consommé par A*/Rapier ; les points d'approche sont à l'extérieur des volumes. Le contexte ignore uniquement le collider de la cible pour LOS et garde l'exception historique du repair bench.
- `PhysicalWorkstation.lastSupplyRequestedTick` persiste pour rotation équitable entre machines de même priorité ; la commande de dispatch met à jour l'horodatage lors de l'affectation. Huile et beurre utilisent la même priorité pour éviter starvation de produit.
- Version application candidate `0.12.3-preview.16`; `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`. La partie marché/cuisine, le pont legacy et la chaîne de tiges restent explicitement incomplètes.


## Preview.17 — comptoir, cuisine et première assiette (11 décembre 2026)

- Base exacte reprise : archive `ganja-dynasty-v0.12.3-preview.16-hemp-seed-industry-with-git.zip`, parent `3d891046` sur `feature/playcanvas-engine-migration-preview14`.
- Nouveau module `src/simulation/physicalHempCommerce.ts` : marché coopératif Basse-Rive, conteneur physique de stock, trésorerie, bourses actor en unités mineures entières, prix producteurs/retail, annonces et transactions avec fingerprint/idempotence. Vente et achat transfèrent les mêmes `ItemEntity`, split inclus, propriétaire/provenance et paiements synchronisés. Toute sortie du conteneur market par un pickup (achat ou courrier) réduit/supprime l’annonce dans la même transaction.
- Rendu : `PhysicalHempMarketStall` apparaît dans `GreenDistrict`, ses piles sont des projections des itemIds du stock, le collider A*/physique partage le layout et `E` ouvre le panneau physique du HUD pour vendre depuis la sacoche ou acheter une unité sur l’étal.
- Une septième station, `basse-rive-hemp-seed-kitchen`, transforme 1 huile + 1 farine protéinée + 1 farine de coques en galette chanvrière (115 g) + résidus organiques (10 g). Les entrées totales 125 g / 0,18 l et sorties 125 g / 0,18 l conservent masse/volume selon les définitions. Elle peut s'approvisionner sur l'étal via `physicalWorkstationSupply`, le dispatcher et Mireille.
- BUD collecte la galette et peut la consommer avec `executeConsumeItem`; l'item passe à `consumed`, l'événement `FoodConsumed` est ajouté au journal, la satiété est sauvegardée (70 au démarrage, -1,25 par heure simulée, +28 pour une galette), et une satiété nulle augmente le stress. Les récompenses/trades legacy synchronisent la bourse BUD pour éviter les deux soldes divergents.
- `PhysicalWorkstation.lastSupplyRequestedTick` est maintenant réellement mis à jour pour les postes qui reçoivent un job de supply ; cela assure une rotation équitable et empêche le beurre de monopoliser les cœurs face à la presse à huile. Ajout de la route kitchen apron côté est pour éviter de bloquer les flux existants.
- Nouveau skill `skills/physical-hemp-food-and-market/SKILL.md`; total 31. Mise à jour de `NEXT_TASK.md`, docs d’architecture et scripts de validation.
- Tests headless `check:physical-hemp-market` : 39 assertions, 4 jobs affectés et livrés (dont transports marché→cuisine), galette et coproduit créés, 4 transactions de marché, aucun échec logistique ; `check:physical-hemp-seed-chain` repasse avec sept stations après déplacement de la cuisine ; `check:simulation-types` passe en TypeScript strict ; `check:physical-agriculture-store`, `check:physical-hauling-scheduler`, `check:physical-workstation-supply`, `check:physical-world-core`, `check:physical-world-commands`, `check:physical-courier`, `check:physical-courier-store`, `check:basse-rive-physical-loop`, `check:skills`, `check:docs` et `check:version` passent.
- `npm install` a encore expiré ; aucun `node_modules` créé. Vite/React UI complet, Vitest, Netlify et navigateur ne sont pas validés. Le tsc app isolé signale les modules React/JSX manquants ; les erreurs de typage des composants se propagent du fait de ces dépendances absentes, il ne constitue pas une validation UI.
- Limitations : prix statiques d’amorçage ; pas encore de clientèle autonome, marché dynamique, contrat multi-région, demandes de foyer/restaurants, consommation PNJ, péremption, compostage des déchets de cuisine, savons/baumes ni conversion fibre/tiges. Le moteur renderer et `SAVE_VERSION=14` ne changent pas.


## Previous continuation — physical compost loop (preview.21, 11 December 2026)

- Current app build: `0.12.3-preview.21`; branch `feature/playcanvas-engine-migration-preview14`. Continue from latest Git HEAD; do not fall back to previous archives.
- Preview.21 adds `physicalOrganicCompost.ts` and `physicalCompostTypes.ts`: one Basse-Rive composter with five alternative recipes for stale galette, kitchen scraps, seed chaff, processing fines and seed hulls. Each recipe produces physical `compost_amendement_physique` (45 g portions) after 24 simulation ticks; mass loss is explicitly documented for stale food and damp kitchen scraps.
- `PhysicalWorkstation.autoSupply.recipeIds` is now an additive optional ordered list; `recipeId` remains primary and must be included. Supply planner handles all alternatives, startAutomaticWorkOrders starts only one ready recipe at a time. `physicalWorldSpatial.ts` dispatcher whitelist accepts composter input.
- The compost yard is added to `HEMP_SEED_PROCESSING_LAYOUT`, the scene renders an open timber compost bin, and the same layout is shared with static obstacles, A* and Rapier bounds. A path-clearance sampling issue was corrected: nav path smoothing and the stricter haul check now use 0.12 m sampling.
- `physicalAgriculture.ts`: `PhysicalCropPlot.organicMatterPercent` optional/new field, additive legacy migration to 24%; `applyPhysicalCompostToPlot` consumes a real compost item, improves `soilQuality` and organic matter, adjusts an active crop quality/yield, emits `CompostApplied`, and replays idempotently. Can apply to empty/growing/harvested plot, not mature/withered crop.
- Targeted headless compost test passed 29 assertions. It transported from market and kitchen output, executed all five recipe alternatives (including hull-mill competition), retained one fines unit as physical surplus, produced six compost portions, and applied one to raise fertility from 76 to 84 and organic matter from 24 to 34. No automation failures.
- Validated in preview.21: simulation strict TS; 40 resident routes (754 assertions); physical core/commands/courier/scheduler/workstation supply/agriculture/market/household meals; 15-day food economy (1,665 meals, zero shortages); workforce; render integrity; PlayCanvas migration; startup preload/runtime diagnostics; 33 skills; 242 documentation links; version 5/5; TSX syntax. Store/save strict compile tests pass. Full Vite app build remains blocked by missing React/Zustand/Three/Vite dependencies, so no browser/WebGL test is claimed.
- Next priorities: household wallets and paid autonomous food orders; seated meal animation; richer compost turning/moisture and multi-village compost network; complete hemp stalk/fibre chain; actual browser build and profiling.


## Current continuation — paid household market shopping (preview.22)

- App version: `0.12.3-preview.22`; branch `feature/playcanvas-engine-migration-preview14`. Source was continued from preview.21 commit `2c454e7e435534520c55bad7f518e326c6e8a339`; preview.22 is the current child commit on the same branch. Resolve the actual commit with `git log -1` rather than guessing from release docs.
- Each of the five Basse-Rive households has a stable `walletAccountId` stored in `PhysicalHempCommerceState.walletsMinorUnits`. A non-rendered `household-wallet:<slug>` account actor is created at the home. Opening balance is 800 minor units and debited exactly once from cooperative market treasury with an auditable `HouseholdWalletFunded` event. Insufficient treasury only funds what exists; an initialized wallet is never silently topped up later.
- `PhysicalFoodHousehold` persists `shoppingMode` (`paid-market` or `cooperative-ration`), fallback policy, attempt cooldown and optional `PhysicalHouseholdShoppingTrip` state. Trip phases are `to-market` and `returning-home`, with resident id, listing id, quantity, tray id, A* path/return path, tick and purchased `itemId`.
- In paid mode a hungry, available adult resident is dispatched to the market. The store passes current legacy workers/commuters/haulers/blocked residents and children as `unavailableResidentIds`, so household shopping cannot steal a resident already on shift. The shopper walks to `BASSE_RIVE_HEMP_MARKET_INTERACTION`; checkout runs only after physical arrival.
- `buyPhysicalHempListing` supports `walletAccountId` and `itemOwnerId`. The physical shopper (`actorId`) is distinct from the household wallet actor, and is checked to be a member of the household that owns the wallet. A purchase atomically transfers the real ItemEntity to the shopper tray, debits the household wallet, credits market treasury, reduces listing quantity, writes `MarketItemPurchased`, and assigns `ownerId=household.id`. Replaying the same transaction is idempotent.
- The shopper carries the same purchased ItemEntity home and physically deposits it in the household pantry. `HouseholdFoodDelivered` is emitted only after the deposit. A different family member may then carry/consume the purchased item through the same physical meal journey. Cross-household wallet spending is explicitly rejected.
- The pantry HUD shows the shared balance and has a mode toggle, disabled during an active trip. Cooperative ration fallback uses only real unlisted cooperative stock; an active market listing cannot be pulled for free. Households with no affordable offer can either use the configured fallback or remain short.
- New skill: `skills/physical-household-wallets-and-market-shopping/SKILL.md`; canonical skills now 34. New test: `tools/verify-physical-household-purchases.mjs` in `check:all`.
- Preview.22 tests: household purchase 39 assertions; pantry/store/save/UI 37; household food 124; market 39; physical core50/commands142/base loop62; hauling scheduler11/workstation supply27; compost29; agriculture47/store41; courier62/store23; hemp seed chain33; residents754; village employment110/autonomous workforce78; 15-day food economy 1,665 meals/zero shortages; legacy household market economy53; startup43/runtime diagnostics76/render integrity43/PlayCanvas42/graphics22/adaptive28/visual budget13/performance capture21/runtime report14; Netlify fixes11; simulation TS strict; skills34; docs243 local links across148 markdown files; version5/5. TSX parser passes HUD/GreenDistrict/VillagerAvatar.
- `npm run build` was attempted and remains blocked before useful compilation because this environment has no installed dependencies (`zustand`, `react`, `three`, `vite`, `@vitejs/plugin-react`) and no node_modules/lockfile. No Vite production build, Netlify deployment or real browser/WebGL session is claimed.
- Save contract unchanged: `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`. Mid-trip outbound and return journeys pass JSON round-trip validation.
- Next tasks: seated/eating/standing NPC animation synced to persisted meal journey; more autonomous hemp-product purchases and other-village markets; compost moisture/turning/maturity and cross-village distribution; full stalk/fibre chain (cutting, retting, drying, breaking, scutching, hackling, long/short fibre, shives/dust, cordage, textiles, paper and building materials).

- Tests preview.25 : compost-to-soil 33 et compost management 26 ; `physical-courier-store` 24 vérifie maintenant que le conteneur porté suit le PNJ et ne bloque plus le dépôt à l’arrivée ; TypeScript strict simulations. Le parcours compost doit être suivi via les deux scripts dédiés, pas seulement le test recette historique.


## Current continuation — compost batch management (preview.25, 11 December 2026)

- Current app version `0.12.3-preview.25`; branch `feature/playcanvas-engine-migration-preview14`; parent Git commit `70ce5e4` (preview.24 household non-food goods market). Worktree changes comprise the preview.25 implementation and reports; create the release commit only after final QA.
- Compost work orders register maturation metadata only for the exact physical output `ItemEntity` found in the composter's output `ContainerEntity`. Metadata tracks stage, moisture, temperature, maturity, contamination/reasons, aeration debt, turns, timestamps and version. Maturation advances on simulation ticks only while the same bag remains in the yard and moisture is within 45–65%; recipes set initial moisture to 50–58%.
- BUD can turn a batch with `outil_jardin` physically present in an accessible backpack/container; command checks range, LOS, permissions, reservation, durability, same-tick repeat and idempotent replay, then wears the real tool. Immature and quarantined lots cannot be collected or applied to soil. Contamination tags/provenance quarantine rejected/contaminated batches. Existing v14 compost lots migrate as mature legacy without replacing ItemEntity IDs or creating stock.
- Preview.25 also fixes physical courier basket transforms: carried container position and interaction point now follow the resident each movement tick. Regression `check:physical-courier-store` passes 27 assertions.
- Verified in targeted runs: compost-to-soil 33; compost management 26; courier-store 24; agriculture-store 41; hemp seed chain 33; simulation TypeScript strict; physical core 50; world commands 142; Basse-Rive loop 62; courier 62; hauling scheduler 11; workstation supply 27; household purchases 39; household food 142; food store 37; goods domain 45; goods store 21; villager meal pose 105; version 5/5; skills 34; docs 243 links/157 Markdown files/0 broken; render integrity 43; adaptive graphics 28; visual animation budget 13; PlayCanvas migration 42/42. `git diff --check` is clean.
- `npm run build` was attempted and is blocked because there is no `node_modules` directory or npm lockfile, and the workspace cannot resolve `zustand`, React, Three.js, Vite or the React Vite plugin. Subsequent JSX/implicit-any diagnostics cascade from missing package typings. Full Vitest, production build, Netlify and live browser/WebGL remain unvalidated.
- Explicit limits: no physical water/irrigation source yet, so moisture cannot be adjusted; out-of-range batches stall rather than receive free water. Turning is player-operated; autonomous compost workers, safe contaminant disposal and regional distribution remain future work.
- Next priorities: physical water inventory and humidity command; autonomous resident compost turning; quarantine disposal; then complete hemp stalk/fibre chain (cutting, retting, drying, breaking, scutching, hackling and real co-products). Keep `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1`.


## Current continuation — physical compost water (preview.26, 11 December 2026)

- Current app version `0.12.3-preview.26`; branch `feature/playcanvas-engine-migration-preview14`; parent Git commit `1ac6780e0824df0329adfa65ee013a2579b0ba63` (preview.25 compost maturation). Resolve the release HEAD with `git log -1`; this checkout contains uncommitted preview.26 work until the release commit is created.
- `physicalWorld.organicCompost.waterSource` is a finite well node, not an inventory stack: 4,000 ml starter on a new world, 12,000 ml capacity, 125 ml seep recharge per logical tick. Existing v14 saves which already have `organicCompost` migrate with 0 ml reserve.
- `drawPhysicalCompostWater` validates command ID/replay, world version, actor, radius, LOS, source quantity, destination access/tags/mass/volume/slots; it creates a water ItemEntity in the chosen container, debits the source atomically and writes `CompostWaterDrawn`. Store action currently targets BUD's backpack and interaction E is at the well.
- `hydratePhysicalCompostBatch` consumes exact water quantity from an accessible, unreserved real container; updates the same compost ItemEntity's moisture and `massKgPerUnit`, updates dry/water grams per unit in the batch, removes consumed water stack or preserves remainder, and emits a conserved mass event. E at the composter hydrates the driest active/curing lot under 58% when BUD carries water; otherwise existing turning/collection behavior remains.
- Dynamic item mass participates in `getContainerLoad`, transfers, hauling mass reservations and work-order input mass balances. Downstream test reserves and completes a conserved recipe using the actual hydrated mass, not dry catalogue mass. Visual well water level reflects the persisted spring reserve; renderer performs no simulation mutation.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` unchanged. `check:physical-organic-compost-water` passes 22 assertions, including fresh/legacy creation, draw, recharge, hydration, idempotence, atomic failures, downstream mass conservation and save round-trip.
- Targeted suites passed: simulation TypeScript strict; compost 33; management 26; water 22; physical core 50; world commands 142; repair loop 62; courier 62; courier-store 24; hauling scheduler 11; workstation supply 27; navigation 29; agriculture 47/store 41; hemp seed chain 33; hemp market 39; household goods 45/store 21; household food 142/store 37; household purchases 39; meal pose 105; residents 754; skills 34; docs 245 links/157 Markdown files; render integrity 43; adaptive graphics 28; animation 13; PlayCanvas migration 42/42; runtime diagnostics 76; version 5/5. Nine changed TS/TSX source files syntax parsed; strict store/save compile with a temporary Zustand type stub.
- `npm test` remains unrun because `vitest` executable is absent. `npm run build` fails before Vite because dependency packages/types are absent (`zustand`, React, Three.js, Vite, plugin-react); `node_modules` contains only `.tmp` TypeScript build-info and `package-lock.json` is absent. Do not claim a browser, WebGL or production bundle validation.
- Remaining: safe physical disposal of quarantined materials; compost transport to other villages; evaporation/runoff and fuller weather/hydrology; then stalk/fibre industry and full household-goods production. Preview.27 now has one autonomous compost worker at a time; generic work skills/hours and multi-worker teams remain future work.


## Current continuation — autonomous compost workers (preview.27, 11 December 2026)

- Base `0.12.3-preview.26`, parent `dbc2a54585261bd20ce6c76ba789f3f8c092496d`; branch `feature/playcanvas-engine-migration-preview14`. Release commit is created only after final verification; resolve the final HEAD from Git.
- `physicalOrganicCompostWorkers.ts` schedules one autonomous resident compost job at a time. It selects a clean active lot needing water (<52%) or turning (aeration debt >=5), a free resident and the physical equipment already stocked in the maintenance rack. There is no default equipment stock.
- Same IDs for real garden tool and water vessel are transferred into/out of resident's private bag. Worker moves on A* to rack, well and compost loading apron on logical ticks. The spring is debited only after physical arrival; water is a real ItemEntity; the batch receives water mass or is turned by the existing authoritative command. Tool wear and equipment return are persisted.
- The lot's `maintenanceJobId` lock blocks competing manual turns/hydration and soil application. Meal journeys, household shopping, hauling, caller-provided unavailable residents and occupied private bags are excluded. Quarantine/too-wet/missing-tool/missing-vessel/dry-well/no-worker notices persist.
- `GreenDistrict` follows the physical resident actor and actual carried item; the villages HUD exposes active job, phase, notices, rack stock and well reserve. This remains a single-worker compost scheduler, not a generic employment/skills/hours system.
- Focused new test: 36 assertions, including no-stock default/migration, full hydration journey and spring balance (natural recharge less withdrawal), real turn and tool wear, manual lock, quarantine, too-wet, no free resident, exact object return, invariant validation and JSON save roundtrip.
- Fix: a fully-consumed water ItemEntity retains its historical positive `quantity` in `location.kind='consumed'`, matching core command semantics. Keep quantity>0 invariant; consumed items are no longer stored in a container.
- Expected release tasks: run focused water/compost/agriculture/courier/household regressions plus simulation strict TS, TSX syntax parser, skills/docs/version/render checks. Dependencies are absent in the base environment, so do not claim full Vitest/Vite/browser build unless restored and executed.
- Next: quarantine cleanup/disposal and provenance-loss accounting; distribute mature compost across villages by real haul; evaporation/runoff/weather hydrology; then field cutting, retting/drying, breaking/scutching/hackling and separate long/short fibres, shives, dust and products.


## Preview.27 verification

- `check:physical-organic-compost-workers` : 36 assertions; cycle A* complet `to-equipment → to-well → to-compost → return-equipment → completed`, humidité finale 58,46 %, mêmes IDs d'outil et de récipient rendus au râtelier, usure du véritable outil, verrou de lot, reprise de route sans second puisage, retournement revalidé et round-trip JSON.
- Régressions ciblées validées : compost (33), gestion (26), eau (22), noyau physique (50), commandes (142), agriculture (47), agriculture-store (41), graines (33), achats foyers (39), repas (142), store repas (37), biens foyers (45), store biens (16), scheduler fret (11), ravitaillement atelier (27), coursier (62), flux coursier/store (24), pose repas (105), navigation piétonne (29), résidents (754).
- Validation transversale : TypeScript strict simulation, version 5/5, 34 skills, 247 liens Markdown/159 fichiers, intégrité rendu 43, adaptation graphique 28, animation 13, PlayCanvas 42/42, diagnostics 76, `git diff --check`. Les suites ciblées sont lancées individuellement ou en groupes courts ; les exécutions groupées trop longues ont été séparées.
- Dépendances d'app absentes et aucun lockfile fourni dans l'archive de base : Vitest, build Vite/Netlify et tests navigateur/WebGL non exécutés et non certifiés pour preview.27.
- Limites : un seul job compost actif à la fois ; ce n'est pas un système générique d'emplois/compétences/horaires/équipes. Le râtelier est vide par défaut et doit être approvisionné avec de vrais outils et récipients. Dépollution physique de quarantaine et distribution régionale restent à développer.
- Rapport : [`BUILD_REPORT-v0.12.3-preview.27-autonomous-compost-workers.md`](BUILD_REPORT-v0.12.3-preview.27-autonomous-compost-workers.md) ; notes : [`RELEASE_NOTES-v0.12.3-preview.27-autonomous-compost-workers.md`](RELEASE_NOTES-v0.12.3-preview.27-autonomous-compost-workers.md).


## Current continuation — physical hemp stem processing (preview.28)

- `physicalHempIndustry.ts` now owns three stem workstations (retting, dryer, decorticator), all with empty physical buffers, `autoSupply`, auto-start controllers and the established Basse-Rive logistics dispatcher. Their layout is shared with collision/navigation and their scene props project the same buffers/items.
- Actual harvest stalks (`tige_chanvre_fraiche`) are hauled from the field, then transformed to `tige_chanvre_rouie`, `tige_chanvre_seche` and four independent co-products: `fibre_bast_longue_chanvre_physique`, `etoupe_chanvre_physique`, `chenevotte_teillage_chanvre_physique`, `poussiere_teillage_chanvre_physique`.
- For two stems: 0.90 kg into retting, 0.90 kg out; drying records 0.54 kg loss and outputs 0.36 kg; decortication distributes 0.36 kg exactly over four outputs (0.075/0.030/0.225/0.030 kg). This is a deterministic gameplay recipe, not a universal biological constant.
- Never alias the new hurd/dust IDs to legacy `chenevotte` and `poussiere_chanvre`; don't merge the old aggregate/ledger branch with new physical stock until every consumer is migrated. Long fibre/tow/hurd/dust are category-tagged and priced, but downstream textile/paper/building/compost recipes are still future work.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` unchanged. The 32-tick dew-retting stage is compressed and weather-independent; no field windrow moisture, temperature/rain, scutching or hackling yet.
- `node tools/verify-physical-hemp-stalk-chain.mjs` passes 41 assertions with a real grow/harvest and autonomous logistics/recipes; seed chain remains at 33 assertions. Full app tests/build/runtime still need dependencies and a browser.
- Next: split breaking/scutching/hackling and grade fibres, then connect physical fibre/tow/hurd/dust to actual yarn, rope, cloth, paper, hemp-lime and compost consumers without duplicating ledger stock. Then implement weather-driven retting and drying.


## Preview.28 — première filière physique des tiges

- `node tools/verify-physical-hemp-stalk-chain.mjs` : 41 assertions ; vraie récolte de tiges, 15 transports physiques, rouissage, séchage, teillage primaire, quatre ItemEntity distincts, provenance, bilan matière et round-trip JSON.
- `node tools/verify-physical-household-goods.mjs` : 49 assertions ; ajoute le contrôle des prix des quatre coproduits et la vente d'une véritable fibre bast longue vers le rayon matériaux sans changer son ItemEntity. Magasin biens store : 16 assertions.
- Régressions : graines 33 ; agriculture 47/store 41 ; approvisionnement atelier 27 ; marché chanvrier 39 ; achats foyer 39 ; compost 33/management 26/eau 22/travailleurs 36 ; noyau physique 50/commandes 142 ; pathfinding 29/résidents 754 ; nourriture foyer 142/store 37.
- Contrôles transversaux : TypeScript strict simulation ; version 5/5 ; skills 34 ; 252 liens Markdown/162 fichiers ; logistique ; rendu 43 ; adaptation graphique 28 ; budget animation 13 ; PlayCanvas 42/42 ; `git diff --check`.
- `npm test` reste bloqué (`vitest: not found`). `npm run build` s'arrête dans `tsc -b` à cause des dépendances/types absents (`zustand`, React, Three.js, Vite) ; aucun build navigateur/WebGL n'est revendiqué.
- Le rouissage de 32 ticks est une abstraction de jeu, non météo-dépendante. La ligne s'arrête au teillage primaire ; brisage, scutching, peignage et consommateurs aval restent à développer.


## Current continuation — staged hemp fibre grading (preview.29)

- App version `0.12.3-preview.29`; continue on `feature/playcanvas-engine-migration-preview14` from the latest Git HEAD. `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged.
- The physical stalk line is now five workstation stages: dew-retting → drying → roller breaking → blade scutching → comb hackling. The old `basse-rive-hemp-stalk-decorticator` station ID is reused for breaking; it retains the old `hemp-stalk-decortication` tag alongside `hemp-stalk-breaking`.
- `hemp-stalk-mechanical-decortication` remains in the recipe registry as a legacy recipe so preview.28 in-flight work orders/replay can still resolve it. Current automation policy selects `hemp-stalk-fluted-roller-breaking`. New scutcher and hackler stations/buffers are additive and empty.
- Stage outputs are traceable ItemEntities: breaking (0.105 kg broken bast + 0.225 kg hurd + 0.030 kg dust from 0.36 kg), scutching (0.077 kg scutched bast + 0.023 kg tow + 0.005 kg fines), hackling (0.060 kg hackled long bast + 0.012 kg tow + 0.005 kg fines). The full final fraction mass is conserved at 0.36 kg per two-dry-stalk batch; all masses are authored game recipe values.
- `ItemEntity.hempFiberProfile` persists fibre class, grade A/B/C (game rubric only), P10/mean/P90 lengths, residual hurd, fines and moisture. `PhysicalRecipeRequirement` can author output profiles; recipe completion validates and copies profile to output ItemEntities, which keep it through transport/save.
- The household goods market prices all new physical stalk IDs; no stock is created. The new hackled long-fibre product retains its profile and sells as a normal physical materials ItemEntity. Physical hurd/dust IDs remain separate from legacy ledger stocks.
- Renderer adds roller, scutching blades and hackling comb proxies; input/output meshes project actual items and show profile grade/length in userData labels. No render-loop simulation was added.
- `node tools/verify-physical-hemp-stalk-chain.mjs` passes 114 assertions: two actual harvest batches, 25 A* hauls, all five recipes per batch, intermediate parentage, mass balance, four grade-bearing fibre lots per batch, final products, profiles, legacy recipe ID, invariant and JSON save checks. The household-goods verifier has been extended to test new IDs and sale of a Grade-A hackled fibre.
- Next: spin grade-qualified long bast to yarn, twist cordage, card/treat tow for paper/nonwoven, add real hurd products/compost routes, then environmental retting/drying and machine/worker skills. Read `NEXT_TASK.md` and `docs/architecture/physical-hemp-stalk-processing.md`.

## Preview.29 — vérification finale et limites de livraison

- Rapport et notes ajoutés : `BUILD_REPORT-v0.12.3-preview.29-hemp-fibre-grading.md` et `RELEASE_NOTES-v0.12.3-preview.29-hemp-fibre-grading.md`.
- Vérifications ciblées exécutées : chaîne tiges 114 ; marché biens 50/store 21 ; graines 33 ; agriculture 47/store 41 ; marché chanvrier 39 ; achats foyers 39 ; compost 33/26/eau 22/travailleurs 36 ; noyau 50/commandes 142 ; scheduler 11 ; approvisionnement atelier 27 ; coursier 62/store-flow 24 ; navigation 29 ; résidents 754 ; nourriture 142/store 37 ; pose repas 105.
- Rendu : intégrité 43, qualité 22, adaptation 28, animation 13, PlayCanvas 42/42. TypeScript strict simulation passe ; version 5/5 ; skills 34 ; documentation 246 liens / 164 Markdown.
- `npm test` échoue car `vitest` n'est pas installé. `npm run build` échoue pendant `tsc -b` avec dépendances et types de l'app absents (`zustand`, React, Three/R3F/Rapier, Vite et plugin React). Aucun build Netlify ou test navigateur/WebGL n'a été fait. Aucun lockfile n'est présent. Ne pas présenter le rendu 3D comme certifié en runtime.
- La filière s'arrête au peignage/classement primaire. Filature, cordage, cardage de tow, tissu, papier, hemp-lime et recettes de compost à partir des poussières restent à développer. Rouissage/séchage sans météo, temps fixes.


## Current continuation — physical hemp spinning and cordage (preview.30)

- App version `0.12.3-preview.30`; continue on `feature/playcanvas-engine-migration-preview14` from the committed preview.30 HEAD. Keep `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1`.
- The active hemp stem line now has seven physical workstations: retting, drying, breaking, scutching, hackling, grade-aware spinning, and separate two-ply cordage twisting. New spinner/twister stations use finite empty input/output `ContainerEntity` buffers, A* hauling, and tick-driven autoSupply/autoStart.
- Fine spinning consumes only a true hackled long-bast ItemEntity with grade A and strict length/moisture/hurd/fines limits; standard spinning consumes grade B with lower thresholds. Grade C and tow are rejected. The same `matchesPhysicalHempFiberRequirement` filter is used for recipe allocation, automation, workstation supply and manual deposit in store.
- Spinning consumes 0.060 kg and outputs 0.054 kg yarn + 0.006 kg waste. Separate cordage recipes consume two 0.054 kg yarn lots and output 0.100 kg two-ply cordage + 0.008 kg waste. Yarn and cordage carry validated `hempYarnProfile`/`hempCordageProfile`, preserve parent-lot provenance and remain distinct from legacy ledger IDs `fil` and `corde`.
- `src/world/GreenDistrict.tsx` renders the spinner, twister, yarn bobbins and cordage coils as projections; no simulation is performed in the render loop.
- `node tools/verify-physical-hemp-stalk-chain.mjs`: 166 assertions; two real crop growth/harvest batches, 31 A* hauls, two grade-A fine yarn jobs and one fine cordage job; grade-B fixtures validate standard yarn/cordage; grade-C is rejected; total mass across the two dry 0.360 kg batches remains 0.720 kg.
- `node tools/verify-physical-household-goods.mjs`: 52 assertions including buy/sell prices and material categories for new yarn/cordage/byproduct IDs. `node tools/verify-physical-household-goods-store.mjs`: 21 assertions, including manual grade-B acceptance and grade-C refusal while retaining the same ItemEntity in the backpack.
- Additional targeted suites passed: workstation supply 27; hauling scheduler 11; world core 50; commands 142; household purchases 39; agriculture 47/store 41; hemp seed 33; hemp market 39; household food 142/store 37; compost workers 36/water 22; courier 62/store-flow 24; villager meal pose 105.
- `npm run check:simulation-types`, version 5/5, skills 34, docs 246 links/166 Markdown files, asset validation, startup preload 43, PlayCanvas 42/42, render integrity 43, graphics quality 22, adaptive graphics 28, animation budget 13 and runtime diagnostics 76 passed.
- Grade-B test is a controlled fixture added to a chest, not a second grade-B crop harvest. Do not describe it as actual agricultural production. Actual crop scenario generated grade-A fibres and fine cordage.
- Market definitions only add prices; market stock starts empty. Physical fine/standard yarn, cordage and spinning/twisting waste use their own IDs and never alias legacy `fil`/`corde` MaterialLedger records. Legacy stalk recipe/station IDs remain for old work orders.
- `npm test` remains blocked because `vitest` is absent. `npm run build` fails in `tsc -b` because app dependencies and types are missing (`zustand`, React, Three/R3F, Vite and plugin React); Netlify and browser/WebGL remain unvalidated. Do not claim a production build or runtime graphics certification.
- Next task: card/prepare scutching+hackling tow into a distinct short-fibre product, then add a physical paper/pulp/drying consumer with contamination, real water, wet/dry mass, and finite capacity rules; separately plan hurd to hemp-lime/building products. Keep dust/fines out of legacy ledger stock until their physical consumers exist.


## Current continuation — hemp tow papermaking (preview.31)

- App version `0.12.3-preview.31`; branche `feature/playcanvas-engine-migration-preview14`; préserver `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1`.
- Three physical stations: `basse-rive-hemp-tow-carder`, `basse-rive-hemp-paper-pulp-vat`, `basse-rive-hemp-paper-former`. They are additive/idempotent and their buffers start empty. Carder has separate scutch tow and hackled tow recipes, both grade C; paper recipe rejects long-bast A/B.
- A 12 L `HEMP_PAPER_WATER_RESERVOIR_ID` starts empty and accepts the `paper-pulp-water` tag. BUD draws a real `eau_compost_physique` ItemEntity from the finite compost well then stocks that same item with a `PaperMillWaterStocked` event and ownership `community:basse-rive-paper-mill`. Dispatcher moves it to the pulp vat. `physicalWorldSpatial.canTransferOwnedItem` specifically authorizes resident pickup from reservoir, a worker to move the community item from its own cargo basket, and the paper vat automation to consume it only from its own input buffer.
- `PhysicalHempPulpProfile` records 10 g dry matter +150 ml water, contamination and 93.75% moisture. `PhysicalHempPaperProfile` validates A4/grammage/dry mass/final moisture. Shared `matchesPhysicalRecipeInput` applies fibre and pulp contracts to recipe allocation, auto supply, automation and manual deposit. Do not fork the filter into a UI-only path.
- Per tow recipe: scutch tow 23 g → 10 g carded tow +13 g carding fines; hackling tow 12 g →10 g carded tow +2 g fines. Per paper batch: 10 g dry tow +150 ml water →160 g wet pulp; pressing/drying creates 3 A4 sheets (3 g dry matter each) +1 trim (1 g dry matter) and declares 149.583333 g drainage/drying loss. Values are gameplay recipe parameters, not industrial certification. Four pulp runs consume 600 ml and make 12 A4 sheets +4 trimmings in the two-harvest E2E scenario. Carding fines remain a separate coproduct with no physical compost/paper consumer yet.
- Market IDs for carded tow, carding fines, wet pulp, A4 sheets and trimmings have buy/sell prices and `materials` category; stock starts empty. Physical paper IDs remain separate from any legacy paper ledger stock. Manual A4 sale test retains the same ItemEntity ID/profile.
- Tests preview.31: chain `232`; paper contract `19`; household goods `55`; goods-store `21`; purchases `39`; food `142` + store `37` + meal pose `105`; agriculture `47` + store `41`; seed chain `33`; hemp market `39`; compost `33` + management `26` + water `22` + workers `36`; physical core `50`; commands `142`; scheduler `11`; workstation supply `27`; couriers `62` + store `24`; residents `754`; render integrity `43`; graphics `22`; adaptive `28`; animation `13`; PlayCanvas `42/42`; diagnostics `76`. Strict simulation types, version `5/5`, preload `43`, skills `34`, docs `248/169`, GLB/PBR assets, store and GreenDistrict TS syntax transpilation passed.
- Standard `npm test` blocked because Vitest is absent. `npm run build` does not complete because app dependencies/types are missing (`zustand`, React, Three/R3F, Vite and plugin React); no browser/WebGL or Netlify build claimed.
- Next task preview.33 completed: an eight-socket physical wall site at Basse-Rive and an idempotent `place-construction-block` command now consume the same cured ItemEntity from the staging stockpile and persist completion. Preview.34 is autonomous NPC builders first; quarry/kiln lime production follows as a separate physical input chain.


## Preview.32 — première branche chanvre-chaux physique

- `physicalHempConstruction.ts` ajoute quatre postes persistants (nettoyeur de chènevotte, mélangeur, presse, aire de cure), buffers vides, réservoir eau 12 L vide, palette chaux vide et stockpile chantier vide. Migration additive/idempotente, `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.
- Nettoyage : 225 g de chènevotte brute → 195 g propre +30 g fines ; filtre humidité/fines/contamination. Mélange : 2 lots propres (390 g humide = 343.2 g sec +46.8 ml eau contenue) +600 g chaux hydraulique grade A +500 ml eau réelle →1.49 kg mix. Presse : bloc humide 200×150×100 mm. Cure : 28 ticks logiques, 150 ml eau retenue, 396.8 g perte d'eau déclarée, masse finale 1.0932 kg.
- La chaux est un intrant importé sous forme d'ItemEntity, non fabriqué et non pré-stocké. Le joueur peut déposer eau et liant depuis la sacoche ; les résidents ont permissions dédiées et les destinations logistiques couvrent réservoir, palette, postes et stockpile. Le marché price liant et bloc mais reste sans stock.
- `PhysicalHempConstructionProps` projette machines, buffers, réserve, palette et stockpile ; E peut ouvrir les postes via les commandes génériques et déposer les fournitures au réservoir/palette. Les blocs sont livrés automatiquement au stockpile chantier par un nouveau plan de transport ; ils ne sont pas encore consommés par une commande de pose de mur ; pas de miroir MaterialLedger. Le plan d’approvisionnement filtre désormais les conteneurs source par définition d’item afin que l’eau de papeterie ne soit pas détournée vers la chaux et inversement.
- Preuve `node tools/verify-physical-hemp-construction.mjs`: 27 assertions (infrastructure vide, matcher hurd/liant, rejet contamination/grade, profils, bilan masse, marché, haul, permissions, invariants, JSON, idempotence). `check:simulation-types` passe ; version 5/5 ; `verify-026-rebuild` 2160 assertions +178 TS/TSX syntax. `verify-physical-hemp-stalk-chain.mjs` now has 251 assertions and carries the real harvested hurd through the full construction chain to the site staging stockpile. Full Vitest/build/browser non validés sans dépendances.
- Architecture : `docs/architecture/physical-hemp-lime-construction.md`. Preview.33 adds the physical wall placement transaction, persisted sockets/site progress and HUD/renderer projection; no legacy ledger bridge.


## Construction chanvre-chaux — preview.33

- `PhysicalConstructionSite` persiste le module cloison 4×2, ses 8 `PhysicalInstallSocket`, la progression et l’état planned/in-progress/complete. L’emprise murale est une obstruction de navigation fixe, avec un point d’accès distinct.
- `executePlaceConstructionBlock` impose un bloc `HEMP_LIME_CURED_BLOCK_ID` de profil `cured`, quantité 1, condition positive, tag construction-ready, identité réelle, source staging dédiée, site/socket libre, accès/LOS/portée et absence de réservation. La transaction retire le même ID du dépôt et l’installe sur la cible ; événement et reçu idempotent. Pas de miroir dans `MaterialLedger`.
- Store BUD + panneau HUD affichent/posent le prochain bloc ; `PhysicalHempConstructionProps` ne projette que les IDs installés. Le test dédié `check:physical-hemp-wall-construction` vérifie 30 assertions et JSON round-trip.
- Limites explicites : BUD pose les blocs manuellement ; aucune carrière/four à chaux, aucun constructeur PNJ autonome, aucun système de fondation/charpente/portes/fenêtres/structure multi-bâtiment. Vitest/build navigateur restent non exécutés tant que les dépendances ne sont pas restaurées. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.


## Carrière et liant hydraulique — preview.35

- Le gisement `basse-rive-limestone-quarry` contient 24 kg initiaux ; chaque lot extrait fait 500 g. Le mineur résidant emprunte la pioche `pioche_carriere_calcaire_physique`, l’use de 2 points par lot et doit la rendre au râtelier. La sortie est un stockpile réel.
- Quatre `PhysicalWorkstation` sont ajoutés : concasseur/calibreur, four hydraulique, extincteur, broyeur. Les recettes sont profilées et filtrées par `matchesPhysicalRecipeInput`; les buffers sont vides à la migration. La ligne consomme poussières de décortication comme combustible et eau réelle pour l’extinction.
- Le four publie 253,44 g CO₂ et 120 g de pertes de fumées pour la recette de référence ; c’est un bilan de gameplay documenté, pas un modèle atmosphérique/ACV. Le slaker préserve 500 ml pour le mélangeur chanvre-chaux.
- Le broyeur produit le même `HEMP_LIME_BINDER_ID` déjà consommé par le mélangeur et la livraison A* conserve le même ItemEntity. L’automatisation des lots intermédiaires est prévue, mais le harness 89 assertions injecte encore certains intrants de recette dans les buffers pour isoler les transactions ; les routes et les transports entrée/sortie sont vérifiés séparément. Le carburant réel est produit par la chaîne chanvre dans le test distinct à 251 assertions.
- Correction transport : command IDs dispatch/pickup/delivery raccourcis par FNV-1a 64 bits déterministe ; job IDs/items conservés. Les messages `blockedReason` sont des chaînes bornées (512), pas des identifiants. Cette correction fait repasser le test agriculture-store (41).
- Tests v35 : carrière/four 89 ; chanvre 251 ; construction 27 ; mur 30 ; bâtisseurs 24 ; agriculture-store 41 ; world core 50 ; commands 143 ; scheduler 11 ; workstation supply 27 ; household purchases 39 ; hemp paper 19 ; compost water 22 ; compost workers 36 ; hemp market 39 ; simulation TypeScript strict, PlayCanvas 42/42, 34 skills, 250 liens docs.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` conservés. Vitest full, build Vite/Netlify et navigateur/WebGL non validés sans dépendances complètes.
