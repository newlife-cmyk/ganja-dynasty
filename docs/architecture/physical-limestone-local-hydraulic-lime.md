# Carrière de calcaire et production locale de liant hydraulique — preview.37

## Portée

Preview.35 ajoute une chaîne minérale physique à Basse-Rive. Elle fournit le même identifiant de liant que le mélangeur chanvre-chaux existant (`liant_chaux_hydraulique_chanvre_physique`). La branche est additive : `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés.

Les stocks de carrière, buffers des postes, réservoir d'eau, palette de liant et outils ne sont pas recréés sur une migration ancienne. Un seul outil de départ est installé par la migration initiale du nœud `limeIndustry`, puis son existence et son usure sont suivies par son `ItemEntity`.

## Carrière et mineur

- Gisement authored `basse-rive-limestone-quarry`, réserve finie de 24 000 g.
- Chaque extraction produit un `ItemEntity` individuel de 500 g, avec profil minéral, qualité, provenance du travailleur et du front de taille.
- Le mineur résident emprunte une pioche réelle, se déplace au point d'interaction A*, passe par une phase d'extraction sur ticks logiques, use l'outil de 2 points par lot puis retourne le même objet au râtelier.
- Un buffer de sortie plein ou un outil insuffisamment en bon état bloque l'extraction sans débiter le gisement ni créer de pierre.
- Les travailleurs de carrière sont exclus des autres tâches PNJ pendant leur affectation.

## Quatre postes et recettes

Tous les postes sont des `PhysicalWorkstation` persistants avec input/output `ContainerEntity` à capacité finie. Leur buffers sont vides à la création/migration.

| Poste | Entrées | Sorties de recette | Temps logique |
|---|---|---|---:|
| Concasseur / calibreur | 2 × 500 g calcaire brut | 2 × 400 g calcaire calibré + 200 g fines | 4 ticks |
| Four à chaux hydraulique | 2 × 400 g calcaire calibré + 4 × 30 g poussières de décortication chanvre | 546,56 g chaux vive intermédiaire | 18 ticks |
| Extincteur | 546,56 g chaux vive + 78 ml d'eau réelle | 624,56 g chaux éteinte brute | 3 ticks |
| Broyeur / finisseur | 624,56 g chaux éteinte | 600 g liant grade A + 24,56 g fines | 5 ticks |

Les propriétés minérales (carbonate, silice/alumine, magnésie, contamination, humidité, granulométrie, température, durée, conversion, indice de phase hydraulique et chaux libre) sont des profils de jeu persistants. `matchesPhysicalRecipeInput` est partagé par l'allocation, l'approvisionnement, le démarrage et le dépôt manuel ; les lots hors grade/enveloppe sont refusés.

## Combustible, eau et bilans

Preview.36 a ajouté `PhysicalBiogenicFuelProfile` aux ItemEntity de poussières physiques : matière sèche 26,4 g par unité, humidité 12 %, contamination 3 000 ppm et PCI 15 MJ/kg dans la recette authored. Le profil valide la masse unitaire par rapport à la matière sèche et à l'humidité. Le four exige par lot au moins 24 g de matière sèche, au plus 15 % d'humidité, au plus 5 000 ppm de contamination et au moins 12 MJ/kg de PCI. Le filtre est partagé par le matcher de recettes, le plan d'approvisionnement, les commandes et le dépôt manuel.

Le plan de ravitaillement choisit les ItemEntity depuis la sortie réelle du décorticateur et le dispatcher les transporte par A* au four. Le test de filière agricole prouve séparément que les poussières issues du champ reçoivent ce profil et gardent leur provenance; le test lime ajoute des lots profilés en fixture pour vérifier sélection, transport, cuisson et émissions sans coupler le très long scénario agricole complet. Le test unitaire ne doit donc pas être décrit comme une unique simulation continue champ→four.

Preview.36 a aussi ajouté un worker eau : un résident prend le même seau au râtelier, prélève un ItemEntity d'eau au puits, le dépose physiquement dans le réservoir chanvre-chaux puis retourne le récipient. La tâche, sa route et les IDs du récipient/eau sont persistés. Le réservoir vise 1 000 ml par course; le puits conserve un plancher de 1 500 ml pour le yard lime et 500 ml partagé pour les usages du compost. Le slaker garde son plancher séparé de 500 ml au réservoir chanvre-chaux pour le mélangeur.

Le four consomme quatre véritables ItemEntity de poussières issues de la décortication du chanvre. Il ne fabrique pas son combustible. La recette déclare une perte de 373,44 g, ventilée dans le profil de procédé en 253,44 g de CO₂ de calcination et 120 g de pertes de fumées/combustion. Le CO₂ est journalisé dans `massBalance.processEmissions` ; ce n'est pas encore un ItemEntity gazeux, un calcul atmosphérique ni une analyse de cycle de vie.

L'extincteur consomme 78 ml d'un ItemEntity d'eau pris dans le réservoir de la filière chanvre-chaux. La politique d'approvisionnement préserve 500 ml pour le mélangeur de blocs. Le réservoir, son eau et le liant initial sont vides sur un nouveau monde ; aucun liquide ni liant n'est créé au démarrage.

Le concassage conserve 1 000 g : 800 g calibrés + 200 g fines. La calcination consomme 800 g de roche calibrée + 120 g de poussières et livre 546,56 g de chaux vive + 253,44 g de CO₂ + 120 g de pertes de fumées. L'extinction conserve 546,56 g + 78 g d'eau = 624,56 g. Le broyage conserve 624,56 g = 600 g liant + 24,56 g fines. Ces chiffres sont des paramètres déterministes de gameplay, non des rendements industriels garantis.

## Logistique et raccordement chanvre-chaux

- Les destinations de transport comprennent les buffers de la ligne et la palette de liant existante.
- La livraison du liant fini est une course A* qui transfère le même ItemEntity du broyeur à la palette du mélangeur.
- Le mélangeur garde sa définition de liant grade A existante ; aucune recette de blocs ni aucun identifiant de produit n'est remplacé.
- Les filtres de source réservent les poussières au four et l'eau au slaker ; les 500 ml minimaux du mélangeur ne peuvent pas être siphonnés par l'extinction.
- Les transactions de transport construisent des identifiants de commande courts et déterministes à partir d'un hash 64 bits du job/request. Les IDs persistants des jobs et objets ne sont pas raccourcis. Les causes de blocage sont des messages bornés, pas des identifiants.

## Validation et limites

`npm run check:physical-lime-industry` couvre la réserve finie, la pioche, les travailleurs, l'extraction, les buffers, les filtres, les bilans, les profils, les migrations, les transferts A* de pierre et de liant et le round-trip JSON (117 assertions en preview.37). `npm run check:physical-lime-field-fuel-integration` exécute trois cultures physiques, récolte, transformation par les postes réels, production de quatre lots de poussières avec profils énergétiques, puis leur livraison A* au buffer du four sans fixture de combustible (44 assertions). Ce scénario isole volontairement le lien champ→four : le gisement y est épuisé pour ne pas confondre le test de combustible avec celui de carrière. L'extraction minérale et les recettes de chaux sont éprouvées par le test industriel séparé; un test monolithique combinant culture, extraction réelle, eau, cuisson et sortie du liant reste à livrer.

Les valeurs de température, durée et composition sont des paramètres de gameplay. Il manque encore une simulation énergétique complète du four, une météo, un contrôle de résistance/certification du liant, une modélisation environnementale du CO₂, l'entretien/remplacement du four et un test navigateur/WebGL. La carrière n'est actuellement authorée que pour Basse-Rive.

## Repères techniques externes

Le choix d'une pierre siliceuse/argileuse, d'une calcination sous 1 250 °C, puis d'une hydratation contrôlée et d'un broyage suit le schéma général décrit dans la revue d'Arizzi et Parra-Fernández (2025, *Materials and Structures*, DOI [10.1617/s11527-025-02656-3](https://doi.org/10.1617/s11527-025-02656-3)). Le document BREF du JRC de la Commission européenne décrit pour les chaux hydrauliques naturelles une calcination typique dans la plage 950–1 250 °C et souligne la nécessité de contrôler le four ([JRC, Production of Cement, Lime and Magnesium Oxide](https://bureau-industrial-transformation.jrc.ec.europa.eu/sites/default/files/2019-11/CLM_Published_def_0.pdf)).

Le réglage 1 050 °C du jeu est placé dans cette plage comme paramètre de gameplay déterministe. Il ne constitue ni consigne industrielle, ni preuve de phase minérale, ni conformité EN 459. La classification réelle requiert analyses de composition et essais mécaniques/réactivité appropriés.
