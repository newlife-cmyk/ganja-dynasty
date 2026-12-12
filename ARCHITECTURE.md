## Résilience des ateliers industriels — preview.41

- Quatre machines de la ligne calcaire consomment de la condition uniquement pendant un work order réel. Taux par machine dans `PHYSICAL_INDUSTRIAL_WEAR_PER_RUNNING_TICK`; seuil dégradé 55 et panne 12.
- Tick marker `lastEquipmentWearTick` assure l'idempotence. Une panne ouvre un `PhysicalIndustrialEquipmentIncident`, met la machine à failed et pause les ordres sans libérer leurs réservations.
- La maintenance est une tâche persistée avec route A*, mécanicien, panier, vrai item pièce, vrai outil réutilisable, reservations, durée et phase. Le test du concasseur couvre le kit livré par dispatcher, l'intervention, le retour outil, la résolution et la reprise exacte du work order.
- Le HUD et GreenDistrict sont read-only et montrent condition, statut et incident pour quatre stations. La réparation complète spécifique de chaque machine reste une évolution.
- Test `check:physical-lime-machine-maintenance` : 74 assertions ; `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.

## Reconditionnement du combustible — preview.40

Le système de quarantaine v39 est prolongé par des `ContainerEntity` dédiés au séchage et au rebut. Les transferts se font par le dispatcher A* et les mêmes ItemEntity ; le planner ne déplace aucun item directement. Le séchoir fait avancer l'humidité au tick, conserve la matière sèche, recalcule la masse humide et le PCI sur base humide, puis exige une re-mesure qui repasse le classificateur du four. Seuls les lots approuvés reçoivent une nouvelle demande vers l'entrée du four. Les lots contaminés/profil invalides restent physiquement isolés au rebut ; les lots à faible matière sèche/PCI rejoignent une recette de compostage réelle. Les dossiers et événements restent persistés et idempotents ; le HUD/monde sont en lecture seule. Tests v40 : traitement 60, quarantaine 95, industrie 117, champ→liant 81.

## Quarantaine qualité du combustible — preview.39

- `classifyPhysicalLimeFuelForKiln` utilise les seuils de la recette du four : type biomasse, matière sèche, humidité, contamination et PCI. Aucun profil n'est inventé ou corrigé.
- `buildPhysicalLimeFuelQuarantinePlan` planifie seulement les poussières non conformes présentes dans le buffer de sortie du décorticateur ou dans l'entrée du four. Le dispatcher existant effectue les réservations et le transport A* vers le bac physique à capacité finie.
- `syncPhysicalLimeFuelQuarantineRecords` synchronise statuts et événements au tick autoritaire. Les dossiers préservent le job, les IDs article/source, les conteneurs, la décision qualité, la recommandation, le propriétaire éventuel et les ticks. Les reprises JSON et replays sont idempotents.
- Le HUD et `GreenDistrict` affichent les dossiers et le même conteneur, sans mutation de simulation.
- Les recommandations séchage/rejet/compost ne déclenchent pas encore de traitement. Le bac plein refuse les nouveaux transferts et laisse l'article au stock source.
- Test : `check:physical-lime-fuel-quarantine` — 95 assertions. `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` inchangés.

## Filière complète champ → liant hydraulique local — preview.38 (historique)

- `PhysicalBiogenicFuelProfile` est une métadonnée ItemEntity contrôlée au cœur : type, matière sèche en grammes, humidité, contamination et PCI. La masse unitaire doit être égale à matière sèche / (1 - humidité) ; les lots sans profil restent des matières ordinaires et ne sont pas combustibles par défaut.
- Le décorticateur produit la poussière physique avec un profil énergie. La recette du four applique `biogenicFuelRequirement` dans `matchesPhysicalRecipeInput`, donc le contrôle est partagé par auto-supply, planification, démarrage, exécution et dépôt manuel.
- Les lots conformes sont approvisionnés depuis `HEMP_STALK_DECORTICATOR_OUTPUT_ID` vers `PHYSICAL_LIME_KILN_INPUT_ID` par le dispatcher A*. Preview.38 ajoute `verify-physical-lime-full-chain-integration.mjs` : un monde authored neuf relie sans fixture cultures, poussières issues du champ, carrière, concassage, eau du puits, cuisson, extinction, broyage et liant livré à la palette (81 assertions).
- `advancePhysicalLimeWaterWorkers` est appelé depuis `advancePhysicalWorldWithAutomation`. Le résident utilise le même récipient, le même lot d'eau et les mêmes commandes transactionnelles que le monde physique; le trajet A* et les phases sont persistés dans `limeIndustry.waterWorkerJobs`. La migration ne recrée pas un seau perdu (marqueur `waterVesselSeeded`).
- Les prélèvements partagés respectent les planchers déclarés : 500 ml pour les usages compost et 1 500 ml pour les courses du yard lime; l'auto-supply du slaker maintient en plus 500 ml pour le mélangeur chanvre-chaux.
- Aucun stock de combustible ou d'eau n'est créé par les recettes. Vitest, build Vite et navigateur/WebGL ne sont pas validés dans l'environnement sans dépendances.

# Architecture vivante — Ganja Dynasty

**Version documentée :** `0.12.3-preview.41` — laboratoire PlayCanvas expérimental, runtime Three.js/R3F historique encore par défaut.

## Release actuelle — preview.41
- La quarantaine du combustible est une extension additive du système carrière/four : voir la section détaillée en tête de document.
- Les tiges récoltées sont propriété communautaire de la ferme; la délégation de transfert dépend de la destination, autorisant seulement le sac propre du résident puis l’entrée de rouissage.
- Le test `check:physical-lime-full-chain-integration` couvre 81 assertions de la culture réelle à la livraison du liant grade A, avec calcaire et eau réels, cuisson atomique, save/resume, provenance et tests négatifs sans débit partiel. Le liant est reconnu par la recette existante du mélangeur.
- Le routeur de skills charge plusieurs domaines pertinents à partir d’un profil explicite; `npm run check:skills` contrôle le registre et le reçu de lecture.

## Stack
- Application/HUD : React 19, TypeScript strict, Vite 7.
- Simulation / état : TypeScript pur et Zustand 5; sauvegarde `SAVE_VERSION=14`.
- Renderer actuellement utilisé par défaut : Three.js 0.186, React Three Fiber 9.4, Drei 10.7.
- Renderer candidat : PlayCanvas Engine 2.24.4 sous `?renderer=playcanvas-preview`.
- Physique actuellement couplée à R3F : Rapier 2.2. Adapter indépendant à développer avant bascule PlayCanvas.
- Tests : Vitest 3 + scripts Node/Python d'acceptation.

## Frontières
1. **UI** : `src/ui`; HUD, dialogues, boards, inventaire et diagnostics.
2. **Simulation** : `src/simulation`; économie, emploi, routines, ateliers, ledger, commandes, routes et expéditions. Ne dépend pas du framerate ni du renderer.
3. **Entités** : `src/entities`; joueur, Bud, PNJ, rig et animation.
4. **Monde** : `src/world`; Serre 7, Basse-Rive, terrains, routes, végétation et bâtiments.
5. **Systèmes** : `src/systems`; assets, caméra, diagnostics, input, persistance, rendu historique.
6. **PlayCanvas** : `src/engine/playcanvas`; runtime de rendu expérimental isolé. Ne contient aucune logique métier.

## Entrées runtime
- `src/main.tsx` choisit le moteur avant d'importer les modules : la route PlayCanvas est isolée et ne télécharge pas Three/R3F/Rapier.
- `App.tsx` choisit PlayCanvas uniquement pour `?renderer=playcanvas-preview`; sinon `LegacyGameApp` reste le chemin de production.
- Le runtime PlayCanvas tente WebGPU puis WebGL2 et rapporte le backend réel.
- Les 36 PNG PBR + 4 containers GLB de démonstration sont préchargés avant `app.start()`; caméra et pipeline passent 45 événements `frameend` d'échauffement avant statut ready.
- DynamicSkyEffect donne ciel atmosphérique, soleil/IBL/haze. `CameraFrame` utilise tonemapping AGX, TAA, SSAO adaptatif et bloom discret.
- Ombres solaires : Low 1 cascade/1024, Balanced 2/2048, High 4/2048. Les profils peuvent être ajustés après benchmarks, mais le profil faible ne coupe pas aveuglément le soleil.
- Le DPR réel et la cible sont rapportés séparément. La cible dépend du GPU détecté; le runtime navigateur doit vérifier le résultat.

## Zones et navigation
- Zones historiques : `serre7` et `zone_verte` (Basse-Rive).
- Graphe routier + A* piéton local 8 directions avec obstacles, prévention du corner-cutting, cache et lissage.
- Les trajets de résidents, portes, charrettes et jonctions ont des contrôles spécifiques.
- PlayCanvas ne contient pas encore le système physique, le navmesh ni le système de foule; A* reste oracle/fallback.

## Simulation / communauté
- Emplois, profils métiers, bâtiments, recrutements, horaires et affectations autonomes.
- Commandes d'atelier persistantes, recettes, stocks, marchés, commerce, caravanes et incidents.
- Ledger physique autoritaire pour un sous-ensemble des matières et recettes; lots, réservations, pertes et coproducts doivent être généralisés.
- Filières chanvre graines/huile/beurre/farines et tiges→fibre→fil→cordage→papier utilitaire physiques partielles; textile/matériaux de construction en cours; chaîne CBD/laboratoire/conformité territoriale à construire.


## Marchés physiques et achats des foyers — preview.24

Le marché chanvrier/coopératif alimentaire et le magasin des biens du foyer sont deux `PhysicalHempMarketEntity` séparés avec leurs propres `ContainerEntity`, propriétaires, stocks et trésoreries. Le magasin des foyers utilise la politique `quality-seasonal` ; sa cotation en unités monétaires mineures combine prix de base, qualité et saison, et fige les modificateurs en points de base dans l'annonce et les transactions. Les cinq coffres et les paniers PNJ sont des conteneurs physiques persistés. Le planificateur dimensionne les besoins par taille de foyer et n'autorise le paiement qu'après l'arrivée réelle du shopper par A*. La même instance `ItemEntity` est rapportée et déposée dans le coffre ; les visuels de l'étal et des coffres ne font que projeter les contenus.

Le magasin démarre volontairement sans marchandise inventée. Le catalogue et les prix ne sont pas un stock : une annonce exige une vraie instance produite ou déposée. L'huile issue de la presse physique de graines est reconnue comme premier dérivé chanvrier éligible. Les chaînes de production pour les autres outils, vêtements, textiles et matériaux restent à développer. La sous-structure `householdGoods` est additive et `SAVE_VERSION=14` / `physicalWorld.schemaVersion=1` ne changent pas. Voir `skills/physical-household-wallets-and-market-shopping/SKILL.md` et `RELEASE_NOTES-v0.12.3-preview.24-household-goods-commerce.md`.

## Compost physique et maturation — preview.25

`physicalWorld.organicCompost.batches` est une sous-structure additive indexée par l'identité exacte du sac `ItemEntity`. Chaque nouvelle sortie de work order n'est enregistrée qu'après `RecipeCompleted` si ce même objet est réellement présent dans le buffer de sortie du composteur. Le batch stocke humidité, température, stade, progression, grade de contamination, raisons, dette d'aération, nombre de retournements, ticks et version.

Les ticks de simulation font progresser les lots actifs uniquement tant qu'ils restent dans le conteneur de maturation, que l'humidité est comprise entre 45 et 65 % et que la dette d'aération reste sous le seuil. À 65 % le lot passe en curing ; à 100 % et après refroidissement il devient mûr. Un sac déplacé de l'aire de maturation ne mûrit plus. Les lots contaminés/rejetés sont mis en quarantaine à partir de la provenance des intrants et des tags de définition, et ne peuvent pas être épandus.

Le retournement utilise la commande `turnPhysicalCompostBatch` : acteur, portée, visibilité, conteneur accessible, vrai outil `outil_jardin`, réservation, durabilité, version du monde, anti-rejeu et événements sont contrôlés par la simulation. Dans cette version l'action est exposée au joueur BUD ; ce n'est pas encore une tâche assignée automatiquement à un PNJ. Les anciennes sauvegardes avec compost mais sans métadonnées reçoivent un batch `legacy` mûr, sans création d'item. À la preview.25 l'humidité était déterminée par les recettes, sans eau physique. L'extension preview.26 décrite ci-dessous ajoute le puisage et le contrôle hydrique à partir d'un vrai objet eau. Voir le skill `physical-organic-compost-and-soil`.


## Entretien autonome du compost — preview.27

`physicalOrganicCompostWorkers.ts` avance les ordres sur les ticks logiques. Il choisit un lot actif non verrouillé, inspecte humidité/aération, réserve un résident libre et crée un job persistant avec chemin A*. Le même outil `outil_jardin` et le même récipient `seau_arrosage_compost` sont empruntés au `ContainerEntity` communautaire puis rendus au retour. Le râtelier est créé vide et les objets doivent être déposés par BUD ; les jobs ne créent jamais de stock. Pour un arrosage, le résident rejoint le puits, prélève un vrai `eau_compost_physique`, puis rejoint l'aire d'interaction du buffer de maturation. Pour un retournement, il rejoint directement cette aire. Les commandes de maintenance sont exécutées avec l'identité du résident et son `workerJobId`.

Le batch est verrouillé pendant le job et l'épandage/les interactions manuelles concurrentes sont refusés. La planification exclut les résidents en repas, achats alimentaires/biens ou transport physique, ainsi que les IDs indisponibles fournis par l'appelant. L'équipement est rendu avant le statut `completed`; les événements `CompostWorkerJobAssigned`, `CompostWorkerJobBlocked` et `CompostWorkerJobCompleted` sont persistés. Les avis indiquent notamment quarantaine, humidité excessive, outil/récipient manquant, puits insuffisant et absence de travailleur. `GreenDistrict` interpole le résident vers son acteur physique ; HUD expose les ordres, blocages, stock du râtelier et réserve du puits.

Cette verticale est une automatisation de maintenance d'un seul lot à la fois, pas un système général de rôles, compétences, horaires ou équipes multiples. La dépollution des lots contaminants, leur distribution régionale et l'hydrologie météo restent à développer. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés. Voir `skills/physical-organic-compost-and-soil/SKILL.md` et `tools/verify-physical-organic-compost-workers.mjs`.

## Industrie physique des tiges, filature, cordage et papeterie — preview.31

`physicalHempIndustry.ts` enregistre désormais la tige jusqu'au papier utilitaire : rouissage, séchage, cassage, scutching, hackling, filature grade A/B, retordage, cardage séparé des tow de scutching/hackling, pulpage avec eau réelle et formage/séchage de feuilles A4. Le flux part des `ItemEntity` fraîchement récoltés, traverse des buffers bornés et le dispatcher A*. Les fibres portent classe, grade, P10/moyenne/P90, humidité, hurd et fines ; le profil de pâte garde masse sèche, eau ajoutée et contamination ; le profil papier conserve dimensions, grammage, matière sèche et humidité. Le même matcher filtre recette, auto-supply et dépôt manuel.

Le poste historique `basse-rive-hemp-stalk-decorticator` et la recette `hemp-stalk-mechanical-decortication` sont conservés pour compatibilité. La papeterie démarre sans stock : BUD doit puiser l'eau dans le puits, la déposer dans le réservoir communautaire 12 L, puis le dispatcher transporte le même `ItemEntity` à la cuve. La pâte consomme 10 g de tow sec + 150 ml d'eau ; la presse donne 3 feuilles A4 + une chute et déclare l'eau d'égouttage/séchage. Les papiers et fines sont tarifés sans préremplissage. Le tissage, la confection, les feutres, les additifs, l'impression et le hemp-lime restent à construire. Rouissage (32 ticks) et séchage (10 ticks) restent des abstractions sans météo. Voir `docs/architecture/physical-hemp-stalk-processing.md`, `docs/architecture/physical-hemp-paper-processing.md`, `npm run check:physical-hemp-stalk-chain` et `npm run check:physical-hemp-paper`.

## Assets et art direction cible
- PBR : albedo en sRGB; normal/roughness en data; matériaux pierre, torchis chanvre, bois ancien, bois sombre, chaume, fer, verre, toile/argile, terre, gravier, service track et pavés.
- GLB reste le format principal; les assets de preview proceduraux sont uniquement des placeholders de test, pas des assets finaux haute fidélité.
- Art final requis : terrain heightfield découpé en chunks, végétation instanciée avec LOD, architecture modulaire, variantes, rigs/animations, atlas vêtements, interiors, VFX/audio et météo.

## Persistance / preuves
- `SAVE_VERSION=14`; ne pas modifier sans migration.
- Build TSC/Vite, Vitest complet, Netlify et navigateur PlayCanvas preview.15 ne sont pas encore validés.
- Les scripts `check:playcanvas-preview`, skills, liens docs, asset validation et tests gameplay ciblés ne remplacent pas le build/runtime.

## Backend métier autoritaire et objets réels

Le jeu est aujourd'hui solo/local, sans serveur de simulation distant. La cible est un noyau métier TypeScript modulaire, déterministe et testable hors renderer. Toute mutation du monde passe par un `CommandGateway`, une validation, une transaction atomique, un reçu idempotent et des événements métier. Zustand devient progressivement une projection UI et non la source arbitraire de mutations.

Chaque ressource manipulable est une entité unique ou une stack/lot identifiée, rangée dans un conteneur ou placée dans le monde. Le même ID est conservé à travers sac, PNJ, outil, atelier, buffer, chariot, étal et transfert au client. Les meshes sont des représentations en lecture seule; un lot peut être rendu sous forme de pile/caisse ou instancié sans créer une entité GPU coûteuse par unité.

Contrats normatifs :
- `docs/architecture/authoritative-gameplay-backend.md`
- `docs/architecture/physical-items-and-interactions.md`
- `docs/architecture/world-automation-and-job-runtime.md`
- `docs/adr/0006-authoritative-physical-world-backend.md`
- skills obligatoires : `authoritative-gameplay-backend` + `physical-world-items-and-interactions` pour toute feature interactive ou transactionnelle.

Cette architecture est une cible progressive ; l'inventaire `id + count`, le ledger partiel et les actions spécifiques existantes ne sont pas encore remplacés. `SAVE_VERSION=14` reste inchangé tant que la première verticale n'a pas son migrateur et ses tests.

## Eau physique et hydratation du compost — preview.26

`physicalWorld.organicCompost.waterSource` est un nœud de ressource fini : une réserve 4 000 ml sur monde neuf, capacité 12 000 ml et recharge déterministe de 125 ml par tick logique. Les sauvegardes v14 existantes reçoivent un nœud vide, pas un stock d'eau initial. Le puisage par `drawPhysicalCompostWater` débite cette réserve et crée le même volume en `ItemEntity` `eau_compost_physique`, dans un conteneur réellement accessible.

`hydratePhysicalCompostBatch` consomme les millilitres exacts d'un item eau porté et augmente la masse unitaire du même sac de compost. `PhysicalOrganicCompostBatch` conserve masse sèche et masse d'eau par unité ; l'humidité est recomputée depuis le bilan massique. Les événements `CompostWaterDrawn`, `CompostWaterSourceRecharged` et `CompostBatchHydrated` sont persistés et les opérations supportent le rejeu idempotent. Les transferts et bilans d'intrants de recette utilisent la masse dynamique de l'ItemEntity lorsque présente. Le rendu du puits et son collider sont des projections ; les débits et l'hydratation restent dans les commandes de simulation.

Limites : le suintement n'est pas un modèle météo/hydrologie ; pas encore d'évaporation/ruissellement, d'affectation PNJ de tâches de retournement/arrosage, de rebut physique sécurisé en quarantaine ou de distribution régionale du compost. `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.

## Preview.32 — chanvre-chaux physique

La branche de construction utilise des `ItemEntity` séparés du `MaterialLedger` : chènevotte brute/propre, fines de nettoyage, liant hydraulique importé, mélange humide, bloc frais et bloc curé. Quatre postes ont des buffers finis, l'eau et le liant sont stockés dans des conteneurs communautaires vides et alimentés par transfert réel depuis la sacoche. Le mixage exige 2 lots de chènevotte propre + 1 lot de chaux grade A + 500 ml d'eau ; la cure de 28 ticks déclare 396,8 g de perte d'eau. Le stockpile chantier reçoit les mêmes IDs physiques. La pose de mur n'est pas encore intégrée. Voir [`docs/architecture/physical-hemp-lime-construction.md`](docs/architecture/physical-hemp-lime-construction.md).


## Carrière et liant hydraulique local — preview.35

La filière physique du liant est décrite dans [`docs/architecture/physical-limestone-local-hydraulic-lime.md`](docs/architecture/physical-limestone-local-hydraulic-lime.md). Elle partage `PhysicalWorldState`, les `ItemEntity`, les `ContainerEntity`, le dispatcher A* et les `PhysicalWorkstation`; elle produit le même identifiant de liant que le mélangeur chanvre-chaux existant. Le registre CO₂ reste une donnée de procédé, non une simulation environnementale.
