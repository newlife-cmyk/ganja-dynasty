# Catalogue des systèmes et contrats entre domaines

## Carte des domaines

| Domaine | Autorité | État actuel (à re-vérifier dans le code) | Extension cible |
|---|---|---|---|
| Bud / contrôleur | entités + input | actif partiel | contrôleur, interactions, skills, sauvegarde d'équipement |
| Monde 3D | monde + renderer | zones jouables existantes; PlayCanvas isolé | régions streamées, environnements, LOD/HLOD, world events |
| Construction | simulation + monde | bâtiments/accès testés, catalogue incomplet | placement robuste, modules, upgrades et états de chantier |
| PNJ / workforce | simulation | routines/emplois et trajets locaux présents | besoins persistants, priorités multi-niveaux, crowd et réputation |
| Pathfinding | graphe/A* | autorité historique présente | navmesh/crowd en candidat, sans couper oracle/fallback |
| Économie | simulation | ménages, marchés, commandes et audits présents | multi-régions, demandes élastiques, contrats et monnaie équilibrée |
| Ledger physique | `materialLedger` + bridge | partiel | lots/provenance, toutes filières, réservations, pertes et retours |
| Commerce global | simulation/logistique | exports physiques limités | réseau de ports/comptoirs, assurances, douanes fictives, multi-produits |
| Agriculture | simulation/world | parcelles et cultures partielles | rotation, sol, variété, météo, biodiversité et chaîne alimentaire |
| RPG / quêtes | systèmes de progression | à auditer | graphes de quêtes, arcs habitants et conséquences persistantes |
| Survie | simulation | partiel/à auditer | besoins de Bud, climat, équipement, abri et paramètres difficulté |
| Persistance | save system | `SAVE_VERSION=14` documentée | migrations additives et fixtures multi-version |
| Audio / feedback | audio systems | à auditer | soundscape spatial, météo, animation et feedback contextuel |
| PlayCanvas | `src/engine/playcanvas` | prototype isolé | parité monde, physique, UI, nav, assets et benchmark |

## Contrats inter-domaines

### Simulation ↔ renderer

Simulation émet état et événements; renderer lit un snapshot/version et le représente. Le renderer ne valide aucune commande métier et ne modifie aucun stock. Toutes les animations sont des projections d'états autoritaires.

### Bâtiment ↔ route ↔ emploi

Un bâtiment publié comme opérationnel fournit ses points d'accès, postes, zones de dépôt, capacités et horaires. Le planificateur ne doit pas proposer un poste inaccessible. Une route réserve ses intersections et emprises; le placement d'une construction respecte ces emprises.

### Atelier ↔ ledger ↔ transport

Un batch réserve des intrants; le transport possède une allocation et un état de transit; l'atelier ne démarre que si les inputs sont reçus à son emplacement. Les sorties et coproduits sont commités une seule fois.

### Quête ↔ économie ↔ monde

Une quête consomme/accorde uniquement des objets et comptes réels. Ses événements modifient l'état métier puis sont affichés par l'UI. Un objectif de livraison attend un reçu, non une simple proximité du joueur.

### Sauvegarde ↔ tous domaines

Toute entité persistante a un identifiant stable et une version. Les migrations sont additives, idempotentes, testées sur anciennes fixtures et ne créent pas de matière/population sans règle explicite.

## États obligatoires

Pour chaque système dans les rapports, utiliser : `ACTIF ET VÉRIFIÉ`, `ACTIF PARTIEL`, `PROTOTYPE NON BRANCHÉ`, `CIBLE NON IMPLÉMENTÉE`, `NON VÉRIFIÉ`, `HISTORIQUE`, `RETIRÉ`.

## Modèle de données suggéré

Privilégier des identifiants stables, enums discriminés, unités explicites, horodatages simulés, événements versionnés et relations sérialisables. Toute donnée qui peut être reconstruite ne doit pas être dupliquée dans plusieurs sources de vérité. Les choix définitifs de schéma suivent les patterns du code existant.


## Contrat universel des items et interactions

Aucun objet manipulable n'est un simple compteur ou un mesh décoratif. Chaque objet/stack a une identité métier stable, un propriétaire et un emplacement unique ; un conteneur représente physiquement sac, coffre, poste, étal, machine ou cargo. Ramasser, porter, ranger, récolter, transformer, équiper, consommer, acheter et livrer sont des transitions réelles et sauvegardées. Le rendu et le HUD ne sont que des projections.

La chaîne canonique est définie dans [`docs/architecture/physical-items-and-interactions.md`](../architecture/physical-items-and-interactions.md), le backend de commandes dans [`authoritative-gameplay-backend.md`](../architecture/authoritative-gameplay-backend.md) et les automatismes dans [`world-automation-and-job-runtime.md`](../architecture/world-automation-and-job-runtime.md). Ces documents distinguent la cible du code actuellement actif.


## Matrice d’automatisation et d’objets réels

Les workflows du domaine doivent se conformer à [`world-item-automation-matrix.md`](../architecture/world-item-automation-matrix.md) : les mêmes IDs/quantités passent du monde aux conteneurs, PNJ, machines, cargos, marchés et quêtes par des commandes transactionnelles.
