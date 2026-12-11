# Contrat cible — Filière industrielle intégrale du chanvre

**Statut :** extension de conception; le code courant v0.12.3-preview.15 en possède déjà un sous-ensemble artisanal, avec une couverture ledger partielle décrite dans `../../PROJECT_AUDIT.md`.
**Dépendances :** lots et bilan matière, registre physique, contrats, logistique et sauvegarde.

## 1. Règle de découpage

La plante est séparée par fractions. Les matériaux obtenus ne sont pas interchangeables : graines, tiges, fibres, chènevotte, poussières, feuilles/fleurs et résidus possèdent des propriétés, qualités, risques et marchés différents.

Aucun débouché ne doit être disponible simplement parce qu'une matière existe dans `Material`. Il faut une recette, une installation, des intrants, une capacité, un travailleur, une qualité minimale et un emplacement de sortie.

## 2. Matrice de filières

| Fraction | Produits de base | Débouchés aval possibles | Statut du code actuel |
|---|---|---|---|
| Graines | graines, huile | alimentation, farine/protéines/tourteaux, cosmétique/technique | semence, pressage d'huile déclarés; recettes alimentaires chanvre avancées non présentes |
| Tiges | tiges | fibres, chènevotte, poussières | récolte et recette de teillage présentes |
| Fibres | fibre, fil, toile | vêtements, corde, papier, géotextiles, composites | fibre/fil/toile physiques; corde et vêtements agrégés |
| Chènevotte | chènevotte | blocs, enduits, isolants, panneaux, litière, substrat, absorbants | coproduit de teillage conservé agrégé jusqu'à migration du compostage et de ses consommateurs |
| Poussières | poussières | papier, compost, biomasse, valorisation | coproduit de teillage stocké physiquement et expédié par lots; papier et isolation encore agrégés |
| Feuilles/fleurs | lots botaniques | recherche, analyse, filières réglementées | non implémenté |
| Résidus | matière résiduelle | compost, amendement, biochar, énergie, recyclage | quelques stocks compost/fumier et indicateurs écologiques; chaîne de valorisation complète non présente |

## 3. Filière actuelle à protéger

Le code `src/simulation/workshopProduction.ts` contient les recettes actuelles suivantes :

- `hemp_harvest`: récolte de tiges, graine restituée et fumier;
- `hemp_breaking`: teillage des tiges en fibre, chènevotte et poussière;
- `spinning`: fibre en fil;
- `weaving`: fil en toile;
- `paper_pulp`: poussière/chènevotte en papier;
- `rope_making`: fibre en corde;
- `tailoring`: toile/fil en vêtements;
- `oil_press`, `herbal_soap`, `herbal_balm`: graines en huile puis produits d'entretien;
- `hemp_lime_blocks`, `hemp_insulation`, `hemp_panels`, `tool_handles`: matériaux de construction et d'outillage.

Les sorties physiques autoritaires couvrent la fibre et la poussière du teillage, puis le fil et la toile. La chènevotte reste agrégée tant que le compostage historique (`circularCycle`) n'a pas migré dans le ledger; la recette de papeterie utilise donc la chènevotte agrégée avec la poussière physique expédiée par lot. Les recettes papier, corde, vêtements, huile et matériaux de construction ne sont pas encore toutes migrées vers le ledger; leurs sorties restent agrégées tant que leurs consommateurs, marchés et contrats ne sont pas raccordés.

## 4. Carte industrielle cible

### 4.1 Agriculture et collecte

- Parcelles et variétés dédiées aux orientations fibre, graine ou botanique.
- Rotation culturale, sol, eau, météo, pression des maladies et calendrier de récolte.
- Récolte mécanique ou artisanale, tri initial, pesée, création de lots et transport vers une collecte.
- Contrôle de maturité, humidité et qualité selon la spécialité choisie.

### 4.2 Première transformation

Bâtiments cibles : centre de collecte, séchoir, nettoyeur, trieur, séparateur de fibres, préparateur de graines, décortiqueuse et entrepôt de fraction.

Les sorties doivent se matérialiser dans le registre comme des lots distincts, avec coproduits et pertes. Capacités, énergie, personnel, coûts, maintenance, pannes, files d'attente et espace de stockage sont des attributs de bâtiment.

### 4.3 Alimentaire

Chaînes à développer :

- graines → tri/nettoyage → graines entières ou décortiquées;
- graines → presse → huile alimentaire + tourteau;
- graines → broyage → farine / protéine végétale;
- ingrédients → cuisine / boulangerie → galettes, pains, pâtisseries, sauces et plats;
- lots alimentaires → contrôle qualité → conditionnement → marché/restauration → consommation.

Chaque recette a les quantités d'intrants, rendement, temps, énergie, travail, durée de vie, qualité nutritionnelle documentée et demande. Les données alimentaires sont propres à la partie graine; aucun effet intoxicant n'est attribué.

### 4.4 Textile et mode

Chaîne cible : fibre brute → fibre préparée → fil → fil teint → tissu → pièce coupée → vêtement → entretien/réparation → seconde main → recyclage ou rebut.

Les attributs de lot et de produit contrôlent résistance, finesse, texture, couleur, confort, durabilité et prix. La demande varie selon population, richesse, météo, saison, mode régionale et prix. Les personnages portent les vêtements uniquement lorsque leur inventaire vestimentaire l'indique.

### 4.5 Construction et matériaux

Chaînes :

- chènevotte + liant approprié → mélange/enduit ou blocs;
- fibres → isolant ou panneaux;
- composants → mobilier, panneaux et emballages;
- produits de construction → chantiers avec consommation, temps, main-d'œuvre et qualité.

Les choix de matériau influencent isolation, confort, durabilité, entretien, coûts, délais et disponibilité locale. Aucun crédit carbone automatique.

### 4.6 Cosmétique et entretien

Les huiles de graines et matières végétales autorisées peuvent alimenter des savons, baumes, lotions et produits de soin fictifs. Les allégations et marchés sont soumis à la catégorie réglementaire et à la qualité du lot. L'huile issue des graines doit rester distincte d'un extrait cannabinoïde.

### 4.7 Botanique / cannabinoïdes

Cette branche reçoit des lots botaniques spécifiques et un statut juridique explicite. Ses produits ne peuvent pas être confondus avec les graines alimentaires ou les fibres industrielles. Les transformations sont abstraites et soumises à une chaîne de licences/qualité.

### 4.8 Résidus et circularité

Les résidus peuvent être vendus, stockés, compostés, réutilisés ou éliminés. Une transformation de compostage ou de valorisation énergétique possède elle aussi intrants, capacité, coût, rendement, émissions et sortie. Certains résidus n'ont pas de débouché local et coûtent à traiter.

## 5. Installations et données déclaratives

Chaque installation cible décrit :

- `facilityId`, type, village, niveau technologique et propriétaire;
- recettes compatibles, horaires et durée de cycle;
- capacité par lot et capacité journalière;
- capacité de stockage entrant/sortant;
- besoins en travailleurs, compétences et salaire;
- énergie/eau/consommables;
- coûts fixes, variables et maintenance;
- niveaux de qualité admissibles et qualité de sortie;
- files d'attente, états de panne et diagnostic;
- accès routier, zone de chargement et expédition;
- rendement et tolérance matière par version de recette.

Les valeurs sont paramétrables par niveau d'infrastructure et qualité des intrants. Ne jamais utiliser un même pourcentage de rendement pour toutes les variétés et toutes les installations.

## 6. Économie et jeu

- Le joueur choisit les orientations de culture, les marchés et les spécialisations de villages.
- Les villages n'ont pas besoin de tout produire; ils peuvent dépendre de contrats et de routes.
- Les recettes sont limitées par les intrants disponibles après réservations et par la capacité réelle.
- Les coproduits peuvent saturer un entrepôt et bloquer une production pourtant rentable.
- Les prix dépendent de la qualité et des stocks, mais restent bornés et expliquables.
- Les entreprises peuvent choisir stockage, vente immédiate ou contrat pluriannuel.

## 7. Progression

Débloquer les technologies au moyen de compétences, bâtiments, investissements, chercheurs, matières et marchés. Arbre non linéaire : agriculture/génétique, fibre, alimentation, construction, commerce, analytique, science, biotechnologie et automatisation.

Chaque découverte ouvre un débouché ou améliore un procédé; elle n'ajoute pas arbitrairement des ressources à l'inventaire.

## 8. Ordre d'implémentation

1. Lots et bilan matière sur la récolte et le teillage.
2. Séparation physique de la fibre, chènevotte et poussière.
3. Migration d'un premier consommateur aval vers lots physiques.
4. Stocks, capacités et transports de plusieurs fractions.
5. Contrats et spécialisation économique.
6. Alimentaire, textile avancé et construction.
7. Analyses, réglementation et filière botanique.
8. Biotechnologies et automatisation.

Ne pas lancer toutes les industries en parallèle. Une verticale est terminée seulement lorsque tests de conservation, sauvegarde, simulation et représentation 3D passent.
