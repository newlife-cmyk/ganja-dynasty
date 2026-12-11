# Ganja Dynasty — catalogue vivant des produits chanvre

Ce catalogue évite que « chanvre » devienne un item fourre-tout. Il distingue les fractions, produits, co-produits, usages, consommateurs et état d'implémentation. **Le statut `en jeu` indique une ItemEntity/recette physique vérifiée ; `legacy` indique un ancien ledger ; `à construire` décrit le design, pas une fonctionnalité existante.**

## 1. Graines et alimentation

| Item | Type / propriétés | Utilisateurs et débouchés | Statut |
|---|---|---|---|
| `semence_chanvre_fibre` | semence sélectionnée, cultivar, germination | parcelle, replantation | ItemEntity de départ |
| `graine_chanvre_brute` | humidité élevée, qualité, lot/cultivar | séchoir/nettoyeur | récolte physique en jeu |
| `graine_chanvre_nettoyee` | humidité contrôlée, pureté, viabilité | replantation, décorticage, cuisine future | en jeu |
| `menue_paille_chanvre` | matière sèche légère, contaminants/grade | compost, paillage, substrat | en jeu comme coproduit |
| `coeur_graines_chanvre` | graine décortiquée, qualité alimentaire | snacks, garnitures, beurre, huile | en jeu |
| `coques_graines_chanvre` | fraction fibreuse | farine fibreuse, substrat, compost | en jeu |
| `huile_chanvre_physique` | huile fixe de graines, qualité, lot, contenant, fraîcheur | cuisine, marché, savon, baume, usages techniques | en jeu au buffer de presse ; aval à raccorder |
| `tourteau_chanvre` | coproduit pressé, humidité/qualité | farine protéinée | en jeu |
| `beurre_graines_chanvre` | pâte alimentaire de cœurs de graines | pain, sauce, galette, restauration, marché | en jeu au buffer broyeur ; cuisine/commerce à raccorder |
| `farine_proteinee_chanvre` | farine issue du tourteau, grade | pain, pâte, galette, ration culinaire | en jeu au buffer moulin ; cuisine à raccorder |
| `farine_fibres_chanvre` | mouture des coques, grade | pain/galette riche en fibres dans le système stylisé, mélange ou compost selon qualité | en jeu au buffer moulin |
| `fines_graines_chanvre` | fines de mouture | compost/valorisation | en jeu comme coproduit |
| graines entières grillées | préparation culinaire, assaisonnement | ménages, auberges, marché | à construire |
| lait de graines | boisson végétale issue d'un broyage/filtrage abstrait | cuisines, tavernes, ménages | à construire |
| farine culinaire composée | farine protéinée + céréale + eau | boulangerie, cuisine | à construire |
| pain/galette chanvre | recette cuite, portions, qualité, fraîcheur | ménage, auberge, marché | à construire |

*Beurre de graines* désigne une pâte tartinable à base de cœurs de graines, pas un produit laitier. L'huile fixe des graines n'est jamais la même chose que l'huile CBD d'une filière florale réglementée.

## 2. Tiges, fibres et textile

| Item | Transformation | Utilisateurs | Statut |
|---|---|---|---|
| `tige_chanvre_fraiche` | récolte, botte, humidité | séchoir/rouissage | récolte physique en jeu |
| tige sèche / botte sèche | séchage/rouissage, humidité cible | teillage | à construire |
| fibre longue | teillage, grade longueur/résistance | peignage, filage | legacy/ledger partiel |
| fibre courte / étoupe | teillage, grade | papier, corde, non-tissé, composites | legacy/ledger partiel |
| fil de chanvre | peignage, filage, retordage | tissage, couture, cordage | legacy/ledger à unifier |
| toile / tissu | fil + métier à tisser + teinture | sacs, vêtements, bâches, literie | legacy/ledger à unifier |
| corde / ficelle / filet | fibre courte/longue + torsion | transport, pêche, construction | à unifier en ItemEntity |
| vêtement / sac / bâche | coupe, couture, qualité, usure | BUD, villageois, marché | à unifier en ItemEntity |

## 3. Chènevotte, papier et matériaux

| Item | Transformation | Utilisateurs | Statut |
|---|---|---|---|
| chènevotte brute | teillage des tiges | calibration, construction, substrat | ledger/partiel ; vraie chaîne à migrer |
| `compost_amendement_physique` | amendement organique de 45 g par portion | fertilisation physique des parcelles, amélioration de la matière organique | en jeu à Basse-Rive preview.21 |
| poussière de teillage | fraction fine | pâte à papier, compost/biomasse selon grade | ledger/partiel |
| chènevotte calibrée | tamisage/nettoyage | blocs, panneaux, enduits, litière | à construire |
| bloc chaux-chanvre | chènevotte + liant + moule + séchage | bâtiments, isolation | à construire |
| panneau de fibres | fibre + liant + presse | construction, mobilier | à construire |
| pâte à papier / papier / carton | fibres courtes/fines + pulpage | livres, emballage, commerce | à construire |
| emballage compostable | fibre/papier + moulage | transport/vente | à construire |
| compost/amendement | galette périmée, résidus de cuisine, menue paille, fines et coques + temps | fertilité parcelles via application physique | en jeu à Basse-Rive, réseau multi-villages à construire |
| absorbant / litière / substrat | chènevotte calibrée propre | élevage, horticulture, champignons | à construire ; admissibilité territoriale paramétrée |

## 4. Huile et produits de soin/entretien

L'huile de graines peut être un ingrédient de cuisine, savon, baume, lotion, produit d'entretien, vernis ou usage technique dans la fiction. Chaque recette consomme réellement huile, emballage, eau/énergie et temps ; elle crée une nouvelle marchandise avec sa propre qualité, lot, fraîcheur et réglementation. Les sorties de soin ne portent pas d'allégations médicales. Savon et baume legacy doivent être migrés avec leurs consommateurs avant d'être raccordés aux nouvelles bouteilles d'huile physique.

## 5. Branche florale, botanique et CBD

Les fleurs/feuilles sont des fractions d'un cultivar distinct ; elles ne sont ni graines, ni huile de graines, ni fibres. Le gameplay de cette branche reste abstrait et réglementé : parcelles identifiées, lots séparés, échantillonnage, résultats d'analyse de jeu, certificats, licences, statut par région, conditionnement, inspection, rappel et contrats admissibles. La qualité peut échouer ou être rejetée. Aucun procédé chimique réel et aucune allégation médicale ne sont requis.

## 6. États communs de tous les items

Chaque item pertinent expose ou hérite de :

- identité stable, `definitionId`, `quantity`, `lotId`, localisation unique, parent/ownership et version ;
- provenance des parents, cultivar/parcelle, recette, opérateur, machine, timestamp logique ;
- qualité, humidité, contamination/grade, condition, fraîcheur/péremption et état de quarantaine éventuel ;
- masse/volume unitaire, empilabilité, fragilité, température de stockage et emballage selon besoin ;
- catégories d'usage et consommateurs autorisés ; restrictions de territoire pour alimentaire/CBD/animal feed ;
- coût de fabrication, prix potentiel, prix réel et transaction ne sont pas confondus avec l'item lui-même.

Les attributs qui ne sont pas utiles à un item n'ont pas besoin d'être remplis ; ceux qui affectent la recette, la sécurité, la vente ou la qualité doivent être persistés.

## 7. Règles d'automatisation et de gameplay

- Une machine annonce une demande exacte, priorisée, avec minimum de stock, batch cible et stock de sécurité ; le dispatcher n'invente jamais la ressource.
- Les choix d'allocation sont visibles : réserver des graines, presser l'huile ou broyer du beurre, faire une farine, vendre maintenant ou conserver pour un contrat ; chaque branche a un coût d'opportunité.
- Les co-produits remplissent des buffers. S'ils ne sont pas évacués, ils bloquent la production ; le joueur choisit une valorisation ou paie un traitement/rebut.
- Les PNJ possèdent des compétences, horaires, fatigue, outils, charge et trajets ; les bâtiments publient les tâches et le système les exécute sans micro-ordres permanents.
- Une commande de vente déplace le même item dans le stock de l'étal, vérifie qualité/quantité, débite le vendeur, crédite l'acheteur et journalise un reçu atomique. La cuisine consomme l'ingrédient pour produire portions/repas ; la consommation du PNJ diminue ce stock et produit des déchets.
- Les marchés locaux, caravanes et commerce mondial partagent les mêmes lots ; l'écart de prix doit venir de demande, qualité, saison, trajet, taxes, risque et contrat, pas d'un stock magique.

## 8. Sources et paramètres

Voir [`../research/HEMP_RESEARCH_REFERENCES.md`](../research/HEMP_RESEARCH_REFERENCES.md). Les sources guident la plausibilité des fractions et applications ; les ratios de contenu et les rendements sont des paramètres de simulation ajustables et ne constituent pas des instructions de transformation ou des rendements industriels garantis.
