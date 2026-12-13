# Blueprint de contenu — catalogue jouable

Ce document donne un cadre de production, pas une liste de fonctionnalités prétendument déjà livrées. Chaque entrée doit passer par un vertical slice, des contrats de données et des tests avant d'être considérée active.

## Catégories de ressources

- Ressources naturelles : eau, terre, pierre, argile, sable, bois, fibres sauvages, plantes, graines, nourriture sauvage et minerais.
- Fractions du chanvre : semences, graines, tiges, fibres longues/courtes, chènevotte, poussières, feuilles/fleurs et résidus organiques.
- Matières transformées : fil, toile, corde, pâte, papier, carton, huile, farine, panneaux, isolants, composites et emballages.
- Biens de consommation : repas, vêtements, outils, mobilier, fournitures, produits de soin non médicaux et objets culturels.
- Produits réglementés simulés : catégories CBD/cannabinoïdes et produits de laboratoire abstraits, liés à des règles locales, certificats et contrôles.
- Composants techno : câbles, capteurs, batteries, pièces récupérées, électronique, modules de serre et pièces de réparation.

Chaque ressource possède un identifiant stable, une unité canonique, une description, un groupe, des propriétés de qualité, des emplacements compatibles, une conservation, un prix de référence et des catégories réglementaires éventuelles.

## Familles de bâtiments

| Famille | Exemples | Services fournis |
|---|---|---|
| Habitat | abri, maison, foyer collectif | couchage, capacité, repos, relation |
| Eau et services | puits, citerne, station filtrante | eau, réserve, service communautaire |
| Agriculture | parcelle, serre, pépinière, séchoir | culture, irrigation, semences et récolte |
| Élevage / vivant | enclos, poulailler, rucher | ressources animales et entretien, si validé au design |
| Stockage | grenier, dépôt, cave, silo | capacité par catégorie, accès et conservation |
| Transformation | teillage, filature, moulin, presse alimentaire, papeterie | batchs, recettes, intrants, sorties et coproduits |
| Commerce | étal, marché, boutique, restaurant, comptoir | demande, vente, contrats, services et réputation |
| Recherche | école, atelier d'analyse, laboratoire fictif autorisé | apprentissage, expertise, certificats simulés |
| Infrastructure | route, pont, quai, relais, voie ferrée réparée | déplacement, capacité et connexions régionales |
| Énergie | générateur, solaire récupéré, réseau local | production, stockage et consommation d'énergie |
| Culture / loisir | place, salle commune, atelier d'art, scène | moral, événements et identité culturelle |
| Défense / secours | poste de garde, atelier de réparation, abri collectif | protection, incident et résilience |

Un bâtiment ne doit pas être uniquement un mesh : il expose entrées, emprises, points de travail, postes, stockage, capacité, besoins, coûts, entretien, accès et état de chantier.

## Métiers et rôles PNJ

Cultivateur, jardinier, semencier, récolteur, manutentionnaire, magasinier, transporteur, conducteur, éleveur éventuel, cuisinier, boulanger, artisan textile, papetier, charpentier, maçon, réparateur, mécanicien, vendeur, marchand, comptable, inspecteur de lots, chercheur, médiateur, garde, soigneur communautaire, enseignant et éclaireur.

Un métier décrit compétences, outils, horaires, postes compatibles, objectifs, recettes, salaire, formation, risques, besoins et conditions de blocage. Les métiers sont data-driven, mais les tâches restent testables et explicables.

## Types d'objets

Outils et consommables, armes/outils de défense non militarisés si le design en a besoin, vêtements, sacs, protections météo, nourriture, meubles, matériaux, plans, documents, graines, composants, objets de quête, cartes et artefacts de mémoire.

Chaque objet possède poids/encombrement, état/durabilité, stackability, valeur, catégories, usage, restrictions, provenance et règles de sauvegarde. Éviter les objets sans fonction ou plusieurs items synonymes qui complexifient les menus.

## Faune et environnement

Faune locale, insectes pollinisateurs, animaux domestiques éventuels, espèces nuisibles et prédateurs sont définis par biome et chaîne écologique simplifiée. Ils ne sont pas décoratifs seulement : habitats, saisons, nourriture et dérangement influencent leur présence.

## Contenu narratif

- arcs de Bud et mémoire de l'effondrement ;
- histoires personnelles liées aux métiers et aux familles ;
- conflits d'accès à l'eau, aux terres et aux routes ;
- contrats et rivalités entre comptoirs ;
- découverte de savoirs végétaux et réparation de machines ;
- événements saisonniers, fêtes, foires et crises ;
- quêtes de choix communautaires et réconciliation.

## Règles de production de contenu

1. Un item/building/job/quest a un usage et une source d'équilibre.
2. Les données sont versionnées et localisables.
3. Les icônes, assets, textes et sons ont licence/provenance.
4. Le contenu doit être relié au monde ou à une boucle de progression.
5. Mesurer l'impact sur performance, mémoire, UI et économie avant d'étendre le catalogue.


## Contrat universel des items et interactions

Aucun objet manipulable n'est un simple compteur ou un mesh décoratif. Chaque objet/stack a une identité métier stable, un propriétaire et un emplacement unique ; un conteneur représente physiquement sac, coffre, poste, étal, machine ou cargo. Ramasser, porter, ranger, récolter, transformer, équiper, consommer, acheter et livrer sont des transitions réelles et sauvegardées. Le rendu et le HUD ne sont que des projections.

La chaîne canonique est définie dans [`docs/architecture/physical-items-and-interactions.md`](../architecture/physical-items-and-interactions.md), le backend de commandes dans [`authoritative-gameplay-backend.md`](../architecture/authoritative-gameplay-backend.md) et les automatismes dans [`world-automation-and-job-runtime.md`](../architecture/world-automation-and-job-runtime.md). Ces documents distinguent la cible du code actuellement actif.


## Matrice d’automatisation et d’objets réels

Les workflows du domaine doivent se conformer à [`world-item-automation-matrix.md`](../architecture/world-item-automation-matrix.md) : les mêmes IDs/quantités passent du monde aux conteneurs, PNJ, machines, cargos, marchés et quêtes par des commandes transactionnelles.


## Contrat des catalogues

Chaque définition de contenu doit suivre [`content-catalog-and-recipe-contracts.md`](../architecture/content-catalog-and-recipe-contracts.md) : les sources de création, usages/débouchés, unités, capacités, affordances et liens de recettes doivent être référencés et validables. Une définition seule n'ajoute pas de stock au monde.
