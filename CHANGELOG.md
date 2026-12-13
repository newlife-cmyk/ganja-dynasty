## 0.12.3-preview.42 — procédures industrielles spécialisées

- Étend la maintenance complète au four, au slaker et au broyeur : brique réfractaire, joint de porte, joint/pale hydraulique, axe/courroie comme vrais ItemEntity du magasin fini.
- Ajoute un outil adapté à chaque procédure et le kit réutilisable de consignation/EPI ; compétences métier, délais de sécurité et durées de réparation tick-based.
- Le dispatcher transporte les pièces vers le banc par A*, Mireille les réserve et les porte dans son panier ; consommation atomique, usure/retour de l’outil et retour du kit avant résolution de l’incident.
- Ajoute le magasin physique en 3D, son niveau de stock dans le HUD et les détails de procédure/compétence/consignation sur les incidents.
- La migration de stock est provisionnée une seule fois : aucun réassort automatique après consommation/perte. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.
- Régressions : concasseur 74 assertions ; procédures four/slaker/broyeur 190 ; contrat version 5/5 ; rebuild ciblé 2 210 assertions et transpilation de 182 fichiers TS/TSX ; TypeScript strict simulation PASS.

## 0.12.3-preview.41 — résilience des machines industrielles

- Ajoute usure par tick et états ready/degraded/failed/maintenance pour concasseur, four, slaker et broyeur.
- Une panne écrit un incident, met les work orders en pause et conserve toutes les réservations d'intrants, d'outils et de capacité de sortie.
- Première verticale de réparation autonome prouvée sur concasseur : ferraille réelle depuis le monde, clé mécanique du banc, panier physique de Mireille, réservations distinctes, consommation atomique de la pièce, usure/retour de l'outil, incident résolu et reprise du même work order.
- Sauvegarde/reprise pendant la panne et la réparation ; ticks, commandes, événements et production sont idempotents.
- HUD et monde 3D affichent statut, condition, incident et phase d'intervention pour les quatre machines.
- Test maintenance : 74 assertions ; skills 39 + pack source 60/60 ; TypeScript strict simulation ; contrat version 5/5 ; reconstruction 2 205 assertions / 182 fichiers TS/TSX.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés. Les procédures dédiées au four/slaker/broyeur et maintenance multi-mécaniciens restent à faire. Vitest, Vite et navigateur/WebGL non revendiqués faute de dépendances/runtime.

## 0.12.3-preview.40 — reconditionnement physique du combustible

- Restaure la couche de traitement correctif à partir de l’archive v39 : séchoir et bac de rebut finis, demandes A*, séchage tick-based, matière sèche/ItemEntity conservés, nouvelle mesure qualité et libération uniquement si conforme au four.
- Ajoute la recette physique de compostage des poussières et ne clôt le statut composté qu’après `RecipeCompleted` ; les rejets restent des items physiques.
- Test traitement 60 ; quarantaine 95 ; industrie chaux 117 ; champ→liant 81 ; champ→combustible 44 ; compost 33, workers 37, eau 22 ; TypeScript strict PASS.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` conservés.

## 0.12.3-preview.39 — quarantaine physique de la biomasse hors spécification

- Classifie les poussières de décortication selon les contraintes de la recette du four à chaux et recommande séchage, rejet ou compostage sans réétiqueter ni consommer le lot.
- Ajoute un buffer de quarantaine physique fini, le routage A* via le dispatcher, les dossiers/événements persistants et les projections HUD/3D.
- Ajoute `check:physical-lime-fuel-quarantine` à `check:all`; met à jour le contrat de reconstruction pour le nouveau numéro de version et les contrats UI/automation.
- Conserve l'intégration complète champ → liant local de preview.38 ; `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.
- Validation ciblée : quarantaine 95 ; carrière/four 117 ; champ→combustible 44 ; chaîne intégrale 81 ; filière chanvre 252 ; construction 27+30+24 ; TypeScript strict ; version 5/5 ; rebuild 2 190/181 TS/TSX ; skills 39 + pack 60/60 ; docs 475/395 ; PlayCanvas 42/42 ; assets 36 PBR + 4 GLB.
- Vitest complet, build Vite et navigateur/WebGL non revendiqués : dépendances applicatives manquantes.

## 0.12.3-preview.38 — scénario intégral sans fixtures champ → liant local

- Ajout d'un scénario headless unique, à partir d'un monde authored neuf, qui fait traverser à des objets physiques réels les cultures de chanvre, récolte, rouissage, séchage, décortication, quatre combustibles, carrière finie, concassage, eau du puits, four, extinction, broyage et palette du mélangeur.
- Le test complet passe 81 assertions. Il vérifie la provenance croisée crop/quarry/eau, les réservations atomiques, les refus sans débit partiel (combustible manquant, trop humide, sortie pleine), le JSON save/resume du four et du slaker et le plan d'approvisionnement du mélangeur.
- Le liant garde la définition et le profil grade A attendus par l'ancienne recette chanvre-chaux ; le même ItemEntity est livré à la palette sans stock fictif ni miroir MaterialLedger.
- `check:physical-lime-full-chain-integration` est intégré à `check:all` et au bundle `check:lime-preview38`. Profil `lime-field-fuel-to-binder` : 15 skills canoniques + 19 modules source lus; `check:skills` valide les 39 skills et les 60 modules importés.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` préservés. Les rendements et températures restent des paramètres de gameplay. Build Vite, Vitest global et navigateur/WebGL non revendiqués sans dépendances/runtime.

## 0.12.3-preview.37 — récolte réelle jusqu'au combustible de four et skills obligatoires

- Le paquet de skills utilisateur est conservé intégralement sous `references/skills-rpg-ganja-cbd/` (60 SKILL, 60 références, 60 exemples). Fusion par thème dans 39 skills canoniques, dont cinq nouveaux domaines, avec mapping explicite pour éviter les doublons.
- Ajout de profils de tâche, `skills/ACTIVE_TASK.json`, sélection multi-domaines et reçu de lecture. `npm run check:skills` valide le pack, le routeur, les skills canoniques et le profil actif; il reste inclus dans `check:all`.
- Les tiges de chanvre issues des récoltes sont possédées par `community:basse-rive-hemp-farm`. Les transferts sont destination-aware : une tige récoltée ne peut rejoindre que le sac personnel du résident désigné, puis l'entrée de rouissage; contournement direct vers séchoir ou atelier aval refusé.
- Nouveau test d'intégration sans fixture de combustible : trois cultures réelles traversent maturité/récolte, rouissage, séchage et décortication; quatre lots de poussières réels sont ensuite acheminés par A* et livrés à l'entrée du four avec profil énergétique, provenance et IDs conservés (44 assertions).
- Extension des autorisations de transfert : un résident peut déposer la pierre de carrière qu'il a portée depuis son sac propre vers le concasseur; accès croisé à un sac d'un autre résident refusé.
- Carrière/four : 117 assertions; filière champ→combustible : 44; agriculture-store 41; nourriture physique 142 et store repas 37; chaîne tiges et papeterie/hurds vérifiées par tests ciblés. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` conservés.
- Limite : le parcours monolithique combinant dans le même test la récolte/combustible, extraction de calcaire réelle, eau, cuisson et liant fini n'est pas encore livré. Le test champ→four utilise un gisement épuisé pour isoler cette tranche; l'industrie minérale reste validée séparément.
- Documentation : 475 liens locaux sur 390 fichiers Markdown, aucun cassé. Vitest complet, build Vite/Netlify et navigateur/WebGL non validés faute de dépendances installées; seuls les contrôles ciblés listés dans le rapport sont revendiqués.

## 0.12.3-preview.36 — combustible chanvre qualifié et eau de chaux ravitaillée par PNJ

- Ajout d'un `PhysicalBiogenicFuelProfile` persistant (type, matière sèche, humidité, contamination et PCI) porté par les poussières de décortication produites par les recettes actives et legacy. Les profils sont validés au cœur et leur masse unitaire doit correspondre à la matière sèche et à l'humidité.
- Le four exige quatre lots de poussières conformes : matière sèche minimale 24 g par lot, humidité ≤15 %, contamination ≤5 000 ppm et PCI ≥12 MJ/kg. L'allocation, l'auto-supply, le démarrage, l'exécution et les dépôts utilisent `matchesPhysicalRecipeInput`; lots absents, humides, contaminés ou sans profil sont refusés.
- L'auto-supply de l'atelier récupère les quatre ItemEntity de poussière depuis la sortie de décortication, puis le dispatcher affecte des résidents et les transporte par A* au buffer du four. Les IDs des quatre lots sont conservés jusqu'à la recette. Les contrôles du champ prouvent séparément que la poussière réellement issue de la récolte reçoit le profil énergétique; le scénario de four utilise des lots profilés de fixture pour isoler les transports et recettes.
- Ajout d'un worker résident d'eau à la carrière : il prend le même seau physique au râtelier, prélève jusqu'à 1 000 ml au puits, transporte le même ItemEntity d'eau au réservoir chanvre-chaux et rapporte le seau. Un marqueur de migration empêche de respawn le récipient perdu. Les trajets, phase, chemin, ID du seau et ID du lot d'eau sont persistés.
- Les prélèvements partagent un plancher de réserve naturelle : 500 ml pour le système de compost et 1 500 ml pour l'approvisionnement du yard calcaire. L'extincteur conserve en outre 500 ml dans le réservoir chanvre-chaux pour le mélangeur de blocs.
- Le tableau HUD carrière affiche les courses d'eau, le niveau du réservoir, la réserve de source et les lots de combustible admissibles au décorticateur/four.
- Tests preview.36 : carrière/four 109 assertions (filtres combustible, auto-supply, transports A*, eau PNJ, réserve et transactions); chaîne tiges/champ 252; travailleurs compost 37; eau compost 22; noyau 50; commandes 143; scheduler 11; ravitaillement 27; construction chanvre-chaux 27; TypeScript strict simulation.
- Préserve `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1`. Les anciennes recettes et les anciennes sauvegardes restent hydratables; la migration ne préremplit ni poussières ni eau de procédé.
- Limites : la chaîne agricole réelle valide le profil des poussières et le test industriel valide séparément le transport par dispatcher et la recette du four, mais pas encore une simulation monolithique champ→décortication→dispatch→cuisson sans fixture. Pas encore de quarantine/assainissement automatique des lots hors spécification. Vitest global, build Vite/Netlify et navigateur/WebGL non validés faute de dépendances.

## 0.12.3-preview.35 — carrière et liant hydraulique local

- Ajout d’un gisement de calcaire fini de 24 kg, d’extraction par lots ItemEntity de 500 g, d’un mineur PNJ autonome, d’une pioche réelle à usure et d’un stockpile borné. Un stock plein ou un outil usé bloque l’extraction sans créer de pierre ni débiter la réserve.
- Ajout de quatre ateliers physiques : concassage/calibrage, four hydraulique, extinction et broyage/finition. Les profils minéraux et seuils qualité sont partagés par les commandes, l’approvisionnement, l’automatisation et le dépôt manuel.
- Le four utilise de vraies poussières issues de la décortication du chanvre. Le CO₂ de calcination et les pertes de fumées sont des sorties de procédé explicitement consignées. L’extinction consomme de l’eau physique et préserve 500 ml pour le mélangeur chanvre-chaux.
- Le broyage produit le même ID de liant hydraulique grade A que le mélangeur existant ; une course A* apporte le même ItemEntity du broyeur à la palette du mélangeur. Les buffers, la réserve d’eau et la palette commencent vides sur les anciennes sauvegardes.
- Ajout du panneau HUD et des projections 3D pour la carrière, le râtelier, les ateliers et le mineur. Ajout du contrat `check:physical-lime-industry` (89 assertions).
- Corrige un défaut transversal de longueur d’identifiant dans les événements de dispatch/livraison des courses longues : tokens FNV-1a 64 bits déterministes ; les IDs persistants des jobs/items sont conservés et les raisons de blocage sont validées comme des messages bornés.
- Préservation `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`; pas de crédit au MaterialLedger legacy.
- Limites : le CO₂ est un registre de procédé, pas une simulation atmosphérique. Les recettes sont des paramètres gameplay. Vitest, build Vite/Netlify et navigateur/WebGL non validés faute de dépendances installées.

## 0.12.3-preview.34 — ouvriers bâtisseurs autonomes

- Ajout de jobs persistants de construction : un résident libre réserve exactement un bloc chanvre-chaux curé et un socket du mur. Les réservations de bloc et de slot sont mutuellement exclusives.
- Le résident rejoint le dépôt par A*, transfère le même `ItemEntity` vers sa sacoche réelle, puis rejoint l’accès du mur et appelle la transaction de pose existante. Aucun compteur de matériaux abstrait n'est décrémenté.
- Le pickup et la pose sont transactionnels/idempotents ; la réservation est libérée au moment de l'installation. Save/load restaure phase, chemin, curseur, bloc, sacoche, slot et réservation. Un chemin bloqué garde l'objet à son emplacement physique et préserve le job pour une reprise.
- L'orchestrateur réserve le bâtisseur pendant le tick complet et l'exclut des coursiers/hauling, repas, courses et maintenance compost. HUD et avatars ne font que projeter l'état de simulation, y compris le bloc réellement porté.
- Compatibilité : les transferts ordinaires gardent l'empreinte historique pour rejouer les reçus de sauvegardes antérieures. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` sont inchangés.
- Tests : bâtisseurs 24, matériaux chanvre-chaux 27, mur 30, commandes monde physique 143, chaîne tiges→bloc curé 251, reconstruction 2 169 assertions / 179 fichiers TS/TSX transpilés, TypeScript strict et contrat de version 5/5.
- Limites : carrière/four à chaux pas encore implémentés ; liant hydraulique encore importé. Vitest global, build Vite et navigateur/WebGL non validés faute de dépendances installées.

## 0.12.3-preview.33 — pose physique des blocs chanvre-chaux

- Ajout d’un module de cloison de démonstration 4×2, composé de huit sockets persistants. Son emprise complète est réservée à la navigation ; le point d’accès de manutention reste accessible par A*.
- Ajout de la commande autoritaire `place-construction-block` : un seul bloc chanvre-chaux individuel, en bon état et complètement curé, peut être posé depuis le dépôt dédié du chantier. Le système vérifie l’ID du site, le socket libre, la définition/profil de produit, les permissions, la portée, la ligne de vue, l’emplacement et les réservations.
- La pose est atomique : le même `ItemEntity.id` quitte le dépôt, devient installé sur le socket, l’événement `ConstructionBlockPlaced` est journalisé et la progression du site est recalculée. Les commandes rejouées sont idempotentes ; un payload réutilisant un ID est rejeté. Les blocs humides, les sources non autorisées, les accès bloqués et les neuvièmes blocs sont refusés sans mutation.
- Ajout d’une action BUD et d’un panneau HUD de progression 0/8 ; GreenDistrict affiche chaque bloc installé à partir du même ID métier. Aucun bloc n’est créé par le rendu et aucun `MaterialLedger` agrégé n’est crédité.
- Migration additive et idempotente des sauvegardes v14 sans chantier ; `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.
- Vérification du module mural : 30 assertions, dont migration, trajet A*, emprise bloquée, huit poses, préservation des IDs, anti-rejeu, accès bloqué, refus des blocs humides, rejet de la mauvaise source, achèvement, refus d’un neuvième bloc et JSON save/load. Les vérifications construction preview.32 (27), filière tiges→bloc (251), scheduler A* (11), ravitaillement atelier (27), TypeScript strict simulation, PlayCanvas (42/42), skills (34), docs (250 liens) et transpilation TS/TSX (178 fichiers) passent.
- Limites : la pose est encore opérée par BUD, pas par un ouvrier autonome ; seule une cloison de démonstration est définie. La carrière et le four à chaux, la fabrication du liant, le transport du bloc dans les mains d’un bâtisseur PNJ, les interruptions/reprises et les bâtiments complets restent à développer. Vitest global, build Vite et navigateur/WebGL non validés faute de dépendances installées.

## 0.12.3-preview.31 — papeterie physique à partir des étoupes de chanvre

- Ajout d'une cardeuse tow à deux recettes : étoupe de teillage ou étoupe de peignage grade C → tow court cardé + fines distinctes. Bast long grade A/B refusé par les recettes papier.
- Ajout d'une cuve à pâte consommant 10 g de tow sec et 150 ml d'eau `ItemEntity` par lot. Le `PhysicalHempPulpProfile` conserve matière sèche, ml ajoutés, humidité, contamination et grade source ; le profil est validé par le cœur physique.
- Ajout d'un réservoir de papeterie 12 L vide et tag-restrictif. BUD doit puiser l'eau au puits et déposer le même ItemEntity ; propriété communauté transférée avec événement `PaperMillWaterStocked`. Le dispatcher A* apporte l'eau à la cuve ; les permissions de retrait/sacoche/automation sont explicitement limitées.
- Ajout d'une formeuse-presse-séchoir : pâte humide → trois feuilles A4 individuelles (210 × 297 mm, 48,1 g/m², 3 g de fibre sèche chacune) + une chute de bord (1 g sec). L'égouttage/séchage déclare une perte de 149,583333 g par lot ; la matière sèche est conservée. Ces spécifications sont des paramètres gameplay, pas certification papier.
- Le matcher `matchesPhysicalRecipeInput` applique filtre fibre et profil pâte à la recette, à l'auto-supply et au dépôt manuel. Le marché des biens price tow, fines, pâte, feuilles et chutes sans stock prérempli ; le même ItemEntity A4 peut être vendu.
- Tests : filière complète 232 assertions ; contrat papeterie 19 ; biens physiques 55 ; TypeScript strict simulation passé. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` conservés.
- Limites : feutre non tissé, papier recyclé, additifs, blanchiment, couchage, impression, finition/emballage commercial, valorisation physique des fines, panneau et chanvre-chaux restent à développer.

## 0.12.3-preview.28 — transformation physique des tiges de chanvre

- Ajout des ateliers physiques de rouissage extérieur, séchage et teillage mécanique avec buffers et approvisionnement autonomes.
- La récolte réelle du champ circule via le dispatcher et produit des tiges rouies, des tiges sèches puis quatre ItemEntity séparés : fibre bast longue, étoupe, chènevotte et poussières de teillage.
- Bilan du séchage et masse des coproduits documentés ; lots, qualité et provenance de récolte conservés.
- Nouvelles sorties valorisables dans le marché des biens des foyers, sans préremplissage. Les IDs legacy `chenevotte` et `poussiere_chanvre` restent séparés.
- 41 assertions du nouveau test de chaîne ; la filière graines existante reste validée. Météo/rouissage dynamique, scutching/hackling et débouchés aval restent à développer.

## 0.12.3-preview.27 — entretien autonome du compost par les résidents

- Ajout d’un ordonnanceur persistant de maintenance qui sélectionne un lot actif, un résident libre et les objets réels disponibles au râtelier. Il réserve le lot, exclut les résidents déjà engagés dans les repas, achats et transports, et journalise les affectations, blocages et achèvements.
- Les villageois empruntent les mêmes ItemEntity d’outil de jardinage et de récipient d’eau, suivent A* jusqu’au puits puis à l’aire de manutention du composteur, hydratent ou retournent le lot, puis remettent le matériel au râtelier. Les transactions s’effectuent uniquement sur ticks de simulation.
- Le râtelier communal est une ContainerEntity vide à la migration ; BUD doit y déposer un outil et un récipient réellement présents dans son sac. Aucun matériel ni stock d’eau n’est créé pour rendre un ordre possible.
- Le lot est verrouillé pendant l’ordre : commandes manuelles et épandage concurrent sont refusés. Les lots contaminés, trop humides, dépourvus d’outils/eau ou sans résident libre reçoivent un avis persistant.
- GreenDistrict projette la position physique du résident et les objets portés ; le HUD des villages affiche les tâches, avis, nombre d’objets au râtelier et réserve du puits.
- `check:physical-organic-compost-workers` couvre 36 assertions, notamment arrosage, retournement, retour des mêmes outils, bilan de la source/recharge, anti-concurrence, quarantaine, absence de stock fictif, exclusions et sauvegarde JSON.
- Correction du cas où un puisage exactement consommé produisait une quantité d’ItemEntity nulle : l’objet consommé conserve sa quantité historique, conforme au contrat des autres transactions physiques.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés. Build navigateur/Vite et Vitest complet à exécuter après restauration des dépendances.

## 0.12.3-preview.26 — eau physique et hydratation du compost

- Ajout d'un puits environnemental fini à Basse-Rive : réserve initiale de 4 L sur monde neuf, capacité maximale de 12 L, suintement de 125 ml par tick logique. Les anciennes sauvegardes v14 reçoivent un nœud vide à la migration, sans eau gratuite.
- Ajout du puisage autoritaire : contrôle acteur/portée/ligne de vue/capacité, débit réel du puits, création d'un `ItemEntity` d'eau avec provenance, événement et reçu idempotent.
- Ajout de l'arrosage d'un lot actif/curing à partir de l'eau portée réellement ; les ml consommés sont transférés dans la masse du même sac et le bilan matière reste conservé.
- Les charges, transferts, transports et bilans d'intrants des work orders tiennent compte de `massKgPerUnit` lorsqu'il diffère du poids catalogue.
- Ajout du puits 3D/collider et des interactions `E` de puisage et d'hydratation.
- `check:physical-organic-compost-water` : 22 assertions, dont migration, idempotence, bilan matière en aval et round-trip JSON. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.
- Limites : le retournement autonome par PNJ, la dépollution/rebut de quarantaine, la distribution régionale, l'évaporation/ruissellement et une hydrologie météo complète restent à développer.

## 0.12.3-preview.25 — maturation physique du compost

- Chaque sac de compost issu d'un vrai work order reçoit un état de lot persistant indexé par le même `ItemEntity.id` : humidité de recette, température, maturité, contamination, aération et retournements.
- Séparation active (0–64,9 %), curing (65–99,9 %) et mûr (100 %). La maturité n'avance que sur ticks de simulation lorsque l'humidité est dans la fenêtre 45–65 % et que la dette d'aération est sous le seuil. Un sac déplacé hors de l'aire de maturation est mis en pause.
- Le retournement est une commande physique manuelle : acteur à portée/ligne de vue, sac encore sur la sortie du composteur, outil réel `outil_jardin` dans un conteneur accessible, outil non réservé, usure persistée, une opération par lot et par tick, reçu idempotent et événement auditable.
- Les intrants contaminés ou rejetés sont détectés depuis provenance/tags et placés en quarantaine ; les lots ainsi classés ne peuvent pas être retournés, collectés ou épandus. Les lots des anciennes sauvegardes sans métadonnées sont migrés comme matière historique mûre afin de préserver les stocks existants.
- `physicalWorldAutomation` enregistre seulement les outputs réellement présents sur la sortie du poste ; `physicalAgriculture` et la collecte BUD bloquent les lots immatures ou contaminés. Nouveau feedback HUD/interaction E pour retourner les lots actifs.
- Aucun système d'eau n'existant encore, l'humidité reste une donnée de lot issue de la recette : aucune eau n'est créée et les lots hors plage stagnent plutôt que d'être artificiellement corrigés. Le retournement par BUD est livré ; la planification d'un travailleur PNJ autonome, l'arrosage physique et la dépollution/réception des lots sont des étapes suivantes.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` conservés. Tests spécifiques : 33 assertions du cycle complet et 26 assertions de gestion/migration/quarantaine/anti-rejeu.

# Changelog — Ganja Dynasty

## 0.12.3-preview.19 — Physical household pantry interaction

- Ajout de cinq meubles garde-manger visibles dans les cottages de Basse-Rive, chacun lié à son ContainerEntity persistant.
- Projection des mêmes ItemEntity IDs sur les étagères ; aucune quantité de denrée n'est créée par le rendu.
- Interaction `E` depuis la porte et commande store avec contrôle du foyer, du type `shelf` et de la portée ; panneau HUD d'inspection des résidents, lots, quantités, qualité, condition et fraîcheur.
- L'ouverture/fermeture reste en lecture seule ; aucun retrait de stock n'est simulé.
- Tests supplémentaires pour l'accès, la portée, l'absence de mutation des stocks et les projections 3D/HUD.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` conservés.


## [0.12.3-preview.17] — 2026-12-11

- Ajout du marché physique coopératif Basse-Rive, de son registre de bourses/trésorerie et des transactions de vente/achat ItemEntity idempotentes.
- Ajout de la cuisine chanvrière : huile + farines de graines → galette + résidus, ravitaillement autonome par Mireille et production sur ticks.
- Ajout de la consommation réelle par BUD et de la satiété persistée ; synchronisation du portefeuille physique avec les récompenses/trades historiques.
- Ajout du skill `physical-hemp-food-and-market`, de la documentation et des tests headless.

## 0.12.3-preview.24 — commerce physique des biens des foyers

- Ajout du magasin des foyers, distinct du comptoir coopératif alimentaire/chanvrier, avec étal et conteneur de stock indépendants ; stock initial volontairement vide.
- Ajout de catégories physiques (outils, vêtements, matériaux, dérivés chanvriers) et de prix producteur/étal en unités mineures, ajustés par qualité et saison avec coefficients archivés dans les listings/transactions.
- Ajout de cinq coffres de foyer et de paniers privés de résidents, tous comme `ContainerEntity` persistés.
- Les foyers planifient leurs besoins par taille, assignent un résident disponible, utilisent A* et paient seulement à l'arrivée ; le même `ItemEntity` revient au coffre du foyer.
- Les courses biens sont mutuellement exclusives avec repas, achats alimentaires et transport de travail ; les achats sont idempotents et l'historique est visible dans le HUD.
- Le magasin reconnaît notamment le véritable coproduit `huile_chanvre_physique` de la presse à graines ; le catalogue ne crée aucun stock. Les chaînes de production pour tous les outils/vêtements/matériaux restent à développer.
- Intégration de l'étal 3D, des coffres visibles et de l'interaction `E` ; ajout de deux tests et mise à jour des contrats skills/docs.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.


## 0.12.3-preview.30 — filature grade-aware et cordage physique

- Ajout d'un rouet mécanique et d'un banc de retordage comme ateliers physiques séparés, avec acteurs, buffers bornés, capacités finies, politiques autoSupply/autoStart et projection 3D.
- La filature fine consomme seulement la fibre longue peignée grade A admissible (P10, longueur moyenne, humidité, hurd résiduel et fines vérifiés) ; la filature standard consomme grade B avec des seuils distincts. Grade C, étoupe et autres fractions ne sont pas substitués.
- Les commandes de recette, le choix du scheduler, l'approvisionnement automatique et le dépôt manuel partagent `matchesPhysicalHempFiberRequirement`, afin de garder les contraintes de grade cohérentes dans tous les chemins d'entrée.
- Le fil produit un profil persistant (classe, grade source, longueur moyenne, Tex, torsion) et les déchets de filature sont un ItemEntity distinct. 0,060 kg fibre → 0,054 kg fil + 0,006 kg déchets.
- Le retordage consomme deux lots de fil déjà filés et produit un cordage deux brins avec profil grade source, plus déchets de torsion. 0,108 kg de fils → 0,100 kg cordage + 0,008 kg déchets. Aucun fil brut/fibre brute n'est accepté par le twister.
- Le marché des biens a des prix producteur/étal pour fil fin/standard, cordage fin/standard et déchets ; aucun item n'est précréé. Les IDs restent distincts des anciens agrégats `fil` et `corde`.
- Le test bout en bout cultive et récolte deux lots de tiges, vérifie 31 transports A*, deux filatures grade A et un cordage fin ; des fixtures grade B valident fil/cordage standard et un grade C est refusé. Bilan matière contrôlé à 0,720 kg pour deux lots secs de 0,360 kg.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés. Le tissage, la confection, le cardage/papier des étoupes, le hemp-lime, le compost des déchets et la météo de rouissage/séchage restent à développer.

## 0.12.3-preview.29 — cassage, scutching et peignage physiques du chanvre

- Étend la chaîne réelle des tiges à cinq postes : rouissage, séchage, rouleaux de cassage, teilleuse à lames (scutching) et peigne mécanique (hackling). Les deux nouveaux ateliers ont leurs propres buffers bornés, acteurs d'automatisation, politiques autoSupply et obstacles/aires d'approche communs à A*/Rapier.
- Les lots bast cassé et bast teillé sont des intermédiaires physiques ; les fractions restantes sont produites séparément : chènevotte, poussières du cassage, étoupe de teillage, fines de teillage, fibre longue peignée, étoupe de peignage et fines de peignage. Les recettes conservent la masse à chaque poste.
- Ajoute `ItemEntity.hempFiberProfile` : classe fibre longue/étoupe, grade A/B/C de gameplay, P10/moyenne/P90, chènevotte résiduelle, fines et humidité. Le noyau valide les profils et les commandes de recette les attachent aux lots enfants.
- Le marché des biens ajoute prix producteur/étal pour les nouveaux IDs et accepte un lot de fibre longue peignée avec profil sans remplacer son ItemEntity. Le rendu montre les rouleaux, lames, peignes et projections physiques fibre/tow/fines avec grades.
- L'ID de la station décorticator preview.28 est conservé pour les rouleaux. L'ancienne recette `hemp-stalk-mechanical-decortication` reste enregistrée pour les work orders en vol ; les nouveaux lots utilisent la recette cassage. Pas de changement de `SAVE_VERSION=14` ni de `physicalWorld.schemaVersion=1`.
- Les proportions de masse et les grades restent des paramètres gameplay explicites, pas des valeurs industrielles certifiées. La filature, corde, toile, papier, hemp-lime, compost des fines et séchage/rouissage météo-dépendants sont à venir.

## 0.12.3-preview.32 — Hemp-lime construction materials

- Added physical hurd cleaning, hydraulic-lime mixing, block pressing and logical-tick curing stations with finite empty buffers.
- Added empty water reservoir, binder pallet and construction-site staging; physical water/binder stocking, resident hauling permissions and market quotes.
- Added hurd/binder/product profiles and shared recipe matching, contamination/grade gates and explicit dry-matter/water mass accounting.
- Kept imported lime as an external physical input; no migration stock or recipe-created binder/water. No legacy MaterialLedger mirror or wall-placement transaction yet.
- Preserved save v14 / physical schema v1.
