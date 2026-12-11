# Contrat cible — Science, réglementation et qualité chanvre/CBD

**Version de conception :** preview.11 · **Runtime :** pas encore implémenté comme chaîne complète de laboratoire/licences. Les règles de jeu doivent être configurables par territoire et par période ; ce document n'est pas un avis juridique ni médical.

## 1. Modèle réglementaire par produit

Ne pas représenter la loi avec un seul booléen `cbdLegal`. Une règle doit être attachée à :
- territoire et juridiction ;
- date d'entrée en vigueur et date de fin ;
- variété / type de matière ;
- fraction (semence, tige, fibre, chènevotte, feuille, fleur, extrait) ;
- catégorie produit (matière industrielle, aliment, cosmétique, complément, produit pharmaceutique, etc.) ;
- activité (culture, import/export, transformation, stockage, mise en marché) ;
- profil/teneur de substance, méthode de production et exigences d'analyse ;
- type d'autorisation, opérateur habilité, traçabilité et étiquetage.

Les règles doivent pouvoir différer entre deux territoires voisins et évoluer avec les années de campagne. Une licence valide pour les fibres ne doit pas automatiquement couvrir les fleurs ou les extraits. Un certificat de lot ne doit pas être confondu avec une autorisation de mise sur le marché.

## 2. États réglementaires d'un lot

`unknown → pending_documentation → sampling → lab_review → compliant | restricted | rejected → released | quarantined | recalled`.
Chaque transition stocke : acteur, heure, méthode, pièces justificatives, résultats, lot-parent, laboratoire, décision et motif. Une vente ou un transport transfrontalier vérifie à nouveau les règles du lieu d'arrivée.

## 3. Laboratoire et qualité — boucle de gameplay

- Débloquer laboratoire, personnel qualifié, matériel, protocoles et financement.
- Échantillonner des lots de biomasse, graines, fleurs ou produits transformés.
- Simuler analyses de qualité et contaminants par classes abstraites : identité, homogénéité, humidité, pureté, profil de lots, résidus et sécurité microbiologique.
- Attacher le résultat au lot ; si résultat invalide ou document manquant, mettre le lot en quarantaine.
- Autoriser uniquement les recettes, marchés et contrats compatibles.
- Refaire analyses après mélange, transformation ou reconditionnement quand la règle l'exige.

Les résultats doivent être cohérents avec la filière et la qualité simulées, mais ne doivent pas fournir d'instructions opérationnelles d'extraction de substances contrôlées ni se présenter comme des protocoles réels.

## 4. Filière CBD fictive

Boucle de jeu : cultivar spécialisé → parcelle et suivi agronomique → récolte séparée → séchage/conditionnement simulé → extraction abstraite → purification/standardisation abstraite → contrôle de lot → formulation/emballage → certification/autorisation territoriale → vente ou rappel.

Les choix gameplay portent sur coûts, rendement, qualité, sécurité, consommation énergétique, équipements, compétences, délais d'analyse, capacité, traçabilité et réputation. Les recettes restent abstraites ; ne pas coder de conseils de dosage, d'allégations thérapeutiques ou de protocoles chimiques.

## 5. Sciences et recherche

Axes de progression : botanique/variétés, agronomie, fibres et matériaux, procédés industriels, qualité analytique, environnement/circularité, formulation cosmétique et science réglementaire. Les recherches déverrouillent des équipements, grades, contrats et certifications. Une découverte doit avoir un coût, une durée, des compétences, un risque d'échec et un effet mesurable sur la simulation.

## 6. Réalité documentaire à représenter avec prudence

- La Commission européenne décrit des dispositions CAP et de commerce concernant le chanvre industriel, notamment des limites de THC applicables à des usages/statuts précis ; elle précise aussi que les États membres peuvent appliquer des règles plus restrictives. Ne pas généraliser ces seuils à chaque produit fini ou à chaque pays.
- Le Parlement européen souligne la fragmentation des règles autour des différentes fractions de la plante et la distinction entre cadre agricole/CAP et commercialisation des produits.
- Pour l'alimentation, le statut Novel Food du CBD et les évaluations scientifiques sont spécifiques aux dossiers, formulations et procédés. Une évaluation provisoire de sécurité ne signifie pas une autorisation générale de tous les produits CBD.
- Il faut donc stocker des règles datées et contextualisées plutôt qu'une constante globale « THC légal/CBD légal ».

Références : [Commission européenne — Hemp](https://agriculture.ec.europa.eu/farming/crops/hemp_en) ; [Parlement européen — Industrial hemp sector in the EU (2026)](https://research.europarl.europa.eu/EPRS_BRI%282026%29797041?locale=EN) ; [Commission — Novel Food terminating decisions](https://food.ec.europa.eu/food-safety/novel-food/decisions-terminating-procedure_en) ; [EFSA — provisional safe level for CBD as a novel food, 9 February 2026](https://www.efsa.europa.eu/en/news/provisional-safe-level-cannabidiol-novel-food) ; [EFSA scientific opinion on CBD isolated from Cannabis sativa, 21 September 2026](https://onlinelibrary.wiley.com/doi/10.2903/j.efsa.2026.10318).

## 7. Invariants techniques

- La simulation ne publie pas un lot « compliant » sans enregistrement de contrôle et autorité.
- Les règles de juridiction sont des données, pas des if/else dispersés dans les composants.
- Une décision réglementaire est reproductible et auditée ; toute modification garde historique/version.
- La chaîne de lot relie parcelle, récolte, transformation, mélange, contrôle, conditionnement et vente.
- Un lot en quarantaine est indisponible pour les recettes et marchés incompatibles.
- Les données réelles doivent être sourcées et mises à jour ; les mécaniques peuvent être fictives tant que le jeu les marque comme simulation.
