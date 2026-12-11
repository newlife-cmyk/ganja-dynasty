# Contrat cible — filière industrielle intégrale du chanvre

**Statut runtime :** première sous-filière physique graines/alimentaire opérationnelle à Basse-Rive ; récolte duale tiges/graines en place. Les autres branches sont partiellement legacy, ledger-backed ou encore en conception. Voir `docs/architecture/physical-agriculture.md` pour le détail exact du code actif.
**Dépendances :** lots et bilan matière, registre physique, réservations, transport PNJ, ateliers, cuisines, marchés et conformité territoriale.

## 1. Règle de découpage

Le chanvre n'est pas une ressource unique. Une récolte doit être séparée en fractions compatibles et traçables : graines, tiges, fibres longues/courtes, chènevotte, poussières, feuilles/fleurs, racines et résidus. Chaque fraction possède sa qualité, son humidité, sa contamination, sa conservation, ses capacités, ses risques et ses débouchés.

Aucun débouché n'est disponible simplement parce qu'une matière existe dans `Material`. Il exige une recette, une installation, des intrants, une capacité, du travail, un emplacement de sortie, une chaîne logistique et un consommateur.

## 2. Matrice des fractions et statut

| Fraction | Produits intermédiaires | Débouchés | État runtime |
|---|---|---|---|
| Semence de départ | semence de cultivar | semis/replantation | ItemEntity de départ consommé par la parcelle |
| Graines récoltées | graines brutes, nettoyées, décortiquées/cœurs, coques | alimentation, huile, beurre/purée, farine, protéines | récolte, nettoyage, décorticage et transformation physique activés dans le pilote Basse-Rive |
| Huile de graines | huile de chanvre | alimentation, sauces, savons/baumes/soins et certains usages techniques | produit ItemEntity dans le buffer de presse ; usages aval/commerce physique non migrés |
| Tourteau | tourteau, farine protéinée | cuisine, ingrédients, marchés autorisés | ItemEntity produit puis moulu en farine protéinée ; cuisine/marché à raccorder |
| Tiges | tige fraîche/sèche, fibres, chènevotte, poussières | textile, corde, papier, construction, compost | tige fraîche physique ; fractionnement aval encore partiellement legacy/ledger |
| Fibres | fibre longue/courte, fil, toile | vêtements, sacs, filets, cordage, géotextiles, composites | une partie de la chaîne fibre/fil/toile existe dans le ledger historique ; unification ItemEntity à poursuivre |
| Chènevotte | copeaux/particules de cœur | chaux-chanvre, isolation, panneaux, litière, substrat, absorbants, compost | certains usages sont agrégés/legacy ; ne pas migrer avant ses consommateurs |
| Poussières/fines | fines de teillage et mouture | papier, compost, biomasse selon qualité | poussière de teillage déjà partiellement lotisée ; fines de graines physiques |
| Feuilles/fleurs | matière botanique classée | recherche, infusions ou produits réglementés selon variété/juridiction | non migré en ItemEntity complet ; la filière botanique reste abstraite/réglementée |
| Résidus | menue paille, fines, rebuts, compost | amendement, compost, énergie ou élimination | quelques coproduits physiques existent ; valorisation globale à construire |

## 3. Sous-filière graines réellement implémentée

Module : `src/simulation/physicalHempIndustry.ts`. Migration additive depuis `physicalWorldFactory.ts`, postes `PhysicalWorkstation`, buffers `ContainerEntity`, recettes `PhysicalRecipeDefinition`, dispatch `physicalHaulingScheduler.ts` et `physicalWorkstationSupply.ts`.

### 3.1 Graphe de production

```text
Récolte du champ
  ├─ tige_chanvre_fraiche  → future filière fibres
  └─ graine_chanvre_brute
       ↓ nettoyeur / séchoir
       ├─ graine_chanvre_nettoyee (9 % humidité de simulation)
       └─ menue_paille_chanvre
            ↓ réserve minimum de semence protégée
            ↓ décortiqueuse
            ├─ coeur_graines_chanvre
            │    ├─ presse
            │    │    ├─ huile_chanvre_physique
            │    │    └─ tourteau_chanvre → farine_proteinee_chanvre + fines
            │    └─ broyeur alimentaire
            │         └─ beurre_graines_chanvre + fines
            └─ coques_graines_chanvre → farine_fibres_chanvre + fines
```

Six machines ont un point d'interaction, un buffer d'entrée et de sortie, une policy d'approvisionnement, un contrôleur de recette et un emplacement dans la scène. Mireille fournit les buffers avec les vrais lots ; les recettes se terminent sur des ticks de simulation. BUD peut ramasser les graines au champ, planter de nouveau avec une graine nettoyée traçable et collecter les produits des buffers.

### 3.2 Bilan, lots et qualité

Le nettoyage de 4 unités brutes produit 4 unités propres et une menue paille ; 0,005 kg de perte d'eau est documentée pour le séchage. Décorticage, pressage et moutures déclarent des bilans conservés. Les deltas documentés apparaissent dans le journal `RecipeCompleted`. Les lots de sortie héritent qualité pondérée et provenance des lots parents.

Le planner protège au moins une unité de graine nettoyée contre le pressage/décorticage pour assurer un cycle de replantation. Cette réserve est toujours un ItemEntity localisé, pas un nombre séparé.

### 3.3 Non-connexion encore explicite

Les produits sont réellement produits et stockés dans les buffers physiques. Leur vente, paiement, demande des ménages, cuisine et recettes de savon/baume ne sont pas encore reliés à cette source ItemEntity. Le legacy `oil_press` qui crée `huile_chanvre` demeure une branche historique indépendante ; ne pas fusionner les stocks par simple renommage. La migration commerciale doit transférer l'autorité une seule fois et migrer les consommateurs en même temps.

## 4. Chaîne tiges, fibres et matériaux

### 4.1 Préparation agricole

Bottes de tiges fraîches → collecte → séchage/rouissage abstrait selon météo/variété → stockage de bottes sèches. Humidité, maturité, qualité et météo déterminent le grade et le coût. Les lots pour fibre ne doivent pas être confondus avec les résidus ou la biomasse destinée à l'énergie.

### 4.2 Teillage/décortication

`tiges sèches → fibre bast + chènevotte (hurd/shives) + dust/fines + pertes documentées`. Les rendements varient selon cultivar, lot et équipement ; la littérature donne des fourchettes, à utiliser comme références de sensibilité, pas comme constantes de jeu. La fibre et la chènevotte sont des coproduits de valeur, et la capacité de stockage de l'un peut bloquer l'ensemble du cycle.

### 4.3 Fibre

- fibre longue → peignage → fil → retordage/teinture → toile/tissu → coupe/couture → vêtements, sacs, bâches ;
- fibre courte/étoupe → corde, ficelle, filet, feutre, papier, non-tissé, isolants et renfort de composites ;
- produits réparables : durabilité, usure, réparation, seconde main, recyclage et rebut.

### 4.4 Chènevotte

Chènevotte calibrée → litière/substrat/absorbant, papier filler, panneaux, blocs et enduits chaux-chanvre. Les bâtiments possèdent qualité, isolation, confort thermique, entretien et coût. La chènevotte contaminée n'est pas automatiquement admissible au produit alimentaire ou au compost.

### 4.5 Poussières et résidus

Poussières propres → pâte à papier, compost ou biomasse autorisée ; fines et résidus sales → quarantaine, traitement ou élimination coûteuse. Une filière circulaire n'est pas un bonus magique : elle exige transport, capacité, temps et une recette de valorisation.

## 5. Alimentaire et maison à l'assiette

Les graines de chanvre possèdent plusieurs parcours concurrents et complémentaires :

- graines nettoyées entières → graines grillées/assaisonnées, garnitures, mélanges et ingrédients ;
- décorticage → cœurs de graines consommables ;
- cœurs → presse → huile alimentaire + tourteau ;
- cœurs → broyage → pâte/beurre de graines ;
- tourteau → farine protéinée ; coques → farine riche en fibres ;
- huile → assaisonnements/sauces, puis produits de soins/entretien autorisés ;
- beurre/cœurs/farines → pain, galettes, pâtisseries, sauces et menus de restauration.

La cuisine reçoit des ingrédients ItemEntity, consomme des quantités et crée des portions avec lots/qualité. Les ménages achètent au marché réel selon budget, préférences, disponibilité et distance ; les PNJ consomment et produisent des déchets compostables. L'huile de graines n'est jamais confondue avec l'huile CBD issue d'une filière botanique réglementée.

## 6. Cosmétique, entretien et usages techniques

L'huile de graines peut alimenter des recettes de savon, baume, lotion, soin, vernis ou peinture dans le modèle économique. Chaque sortie possède une catégorie réglementaire, un usage, une durée de conservation et une qualité. Une recette de cosmétique ne constitue pas une recette médicale ; le jeu ne doit pas inventer de bénéfice thérapeutique.

## 7. Botanique/CBD et conformité

Les variétés, fractions florales, lots et produits cannabinoïdes sont séparés des graines alimentaires et de l'huile de graines. La filière comprend licence par territoire, registre du cultivar, lots dédiés, analyse abstraite, certificat, inspection, étiquetage, conditionnement, rappel et statut de conformité. Aucune transformation chimique réelle ni paramètre opératoire n'est nécessaire au gameplay.

## 8. Installations, recettes et économie

Chaque installation déclare : `facilityId`, type, propriétaire, niveau technologique, recettes compatibles, durée, capacité, buffers, compétences, horaires, outils, énergie, eau/consommables, coût, maintenance, usure, panne, qualité d'entrée/sortie, accès et quai logistique. Les PNJ reçoivent des tâches automatiques mais peuvent être réaffectés par priorités/quota. Une tâche bloquée expose sa raison.

Les prix dépendent des stocks, qualité, saison, demande, contrats, réputation, concurrence, distance, péremption et transport. Les contrats ont quantités, qualité, calendrier, destination, dépôt, inspection, pénalités et règlement. Aucun stock ou paiement ne naît sans transfert et journal.

## 9. Règles de contrôle

- un item actif a une seule localisation/parent ; les machines ne copient pas leurs intrants ;
- un seul registre d'autorité par fraction et produit ; pont legacy explicite si le domaine n'est pas encore migré ;
- un produit n'apparaît qu'après un WorkOrder validé ; coproduits et pertes sont journalisés ;
- les demandes planifiées ne réservent pas une même ItemEntity deux fois dans une passe ; les demandes sans worker libre sont différées ;
- les niveaux LOD ne modifient ni quantité, ni qualité, ni bilan matière ;
- le rendu et le HUD sont des projections ;
- les règles de commercialisation/animal feed/CBD sont versionnées par territoire et période.

## 10. Ordre d'implémentation

1. Graines : boucle physique déjà active, compléter la collecte, save/load et retours visuels.
2. Tiges : séchoir/rouissage et transport PNJ des bottes fraîches.
3. Teillage : fibre + chènevotte + poussière avec bilans/containers distincts.
4. Migration du compostage et de tous les consommateurs de chènevotte.
5. Marché local : vendre un produit physique (huile ou beurre) avec débit/crédit et transfert d'ItemEntity.
6. Cuisine/restauration : ingrédients physiques → portion → service → consommation.
7. Textile, corde, papier, construction et matériaux aval migrés sans stock parallèle.
8. Contrats multi-produits interrégionaux, routes, chariots, ports et commerce global.
9. Botanique/CBD sous licences et certification par région.

Une filière n'est annoncée comme complète que si parcelle, récolte, transport, transformation, coproduits, stockage, vente, consommation, sauvegarde et représentation 3D partagent une autorité vérifiée.
