# GANJA DYNASTY — MASTERPROMPT DE DÉVELOPPEMENT ET DE DIRECTION PRODUIT

> **Nature du document :** vision produit et cible d’architecture, pas inventaire des fonctionnalités actives. Pour l’état effectif du code v0.12.1-preview.1, lire `PROJECT_AUDIT.md`; pour la prochaine tâche unique, lire `NEXT_TASK.md`.
**Base de code :** v0.10.61.0  
**Horizon majeur :** v0.12.0+ (recrutement, autonomie et délégation)  
**Genre :** RPG 3D, simulation villageoise, stratégie économique et civilisation industrielle botanique.  
**Référence obligatoire :** le code et les tests de l'archive active priment sur ce document.

---

## 1. Vision

Faire de Ganja Dynasty une simulation de civilisation où le chanvre relie l'agriculture, l'artisanat, les industries, les marchés, la construction, la science, l'environnement et la vie quotidienne. Le joueur commence dans une société médiévale, développe les villages et les routes, organise les manufactures, puis ouvre des branches industrielles et biotechnologiques fictives.

La plante n'est pas un simple objet de récolte : elle est une source de fractions et de matières aux propriétés différentes. Une récolte peut alimenter plusieurs chaînes, mais seulement après séparation, contrôle, stockage et transport réels.


## Priorité produit renforcée — le jeu avant le tableur

La profondeur de simulation doit soutenir une boucle RPG agréable, pas transformer le joueur en gestionnaire de formulaires. Toute nouvelle mécanique doit répondre à une question : quelle action intéressante le joueur peut-il faire, quel choix peut-il prendre et quel changement visible obtient-il ?

- Concevoir les systèmes à trois échelles : joueur (interaction/exploration), village (habitants/ateliers) et région (commerce/routes).
- Appliquer une fidélité adaptative : agents détaillés près du joueur, tâches agrégées en zone active, bilans déterministes à distance. Les changements de fidélité ne modifient jamais les totaux de matière ou de monnaie.
- Offrir des niveaux de contrôle assisté, standard et expert. L'assistance explique et recommande; elle ne passe pas de commande et ne dépense pas de ressources sans autorisation.
- Afficher les causes des blocages et proposer des alternatives compréhensibles. Protéger le joueur des spirales punitives et automatiser les tâches répétitives après apprentissage.
- Prioriser les contrôles, caméra, collisions, navigation, accès bâtiments, routes et livraisons avant d'ajouter une longue liste de recettes ou d'usines.
- Une animation, un effet sonore ou une marchandise visible doit refléter un état métier réel.

## Méthode de livraison par tranche verticale

Chaque lot de développement doit inclure une interaction ou un résultat joueur accessible, ses règles métier pures, ses tests, sa persistance si nécessaire, son feedback UI/monde, et un rapport de validation. Ne pas démarrer plusieurs grandes branches simultanément. Un prototype de domaine non branché au jeu est explicitement marqué EXPÉRIMENTAL et ne compte pas comme fonctionnalité jouable.

## 2. Identité de jeu

- **Monde vivant :** trois villages, personnages avec routines, métiers, besoins, relations et activités visibles.
- **Économie physique :** stocks, réservations, transformations, contrats et transports doivent correspondre à des quantités réellement disponibles.
- **Progression libre :** agriculture, construction, textile, alimentation, logistique, science et automatisation peuvent progresser à des rythmes différents.
- **Conséquences :** manque de matière, panne, retard, loi, pollution, surproduction et mauvaise implantation ont des effets lisibles.
- **Humour et identité :** préserver le ton original du projet et son personnage Bud sans sacrifier la lisibilité de la simulation.

## 3. Règles de vérité

1. Ne pas réécrire un système fonctionnel sans audit et test de caractérisation.
2. Ne pas confondre documentation, prototype, donnée illustrative et code jouable.
3. Toute ressource a une origine, une quantité, une qualité, un détenteur, une destination et une utilité.
4. Toute transformation explique les intrants, produits principaux, coproduits et pertes.
5. Toute transaction monétaire et tout déplacement de marchandise sont conservatifs et idempotents.
6. La simulation est indépendante du rendu. La scène 3D est une projection des états métier.
7. Les sauvegardes sont migrées et testées; le schéma actuel est v12.
8. Aucune preuve ne peut être revendiquée si le contrôle correspondant n'a pas été exécuté.

## 4. Architecture de matière et traçabilité — priorité fondatrice

Faire évoluer le registre actuel de quantités agrégées vers des lots traçables sans supprimer prématurément les agrégats existants.

Un lot cible doit décrire au minimum : identifiant stable, matière, quantité d'usage, masse, humidité, qualité, origine, variété, parcelle, date, propriétaire, emplacement, péremption, catégorie réglementaire, destination autorisée, coût, historique et lots parents.

Chaque transformation crée un enregistrement reliant exactement les lots entrants, les sorties principales, coproduits, résidus et pertes documentées. Les bilans massiques s'appuient sur des unités de masse cohérentes (par exemple grammes entiers) et distinguent matière sèche, eau et ajouts externes. Les quantités de jeu peuvent rester des unités de stock, mais elles ne remplacent pas la masse physique.

Le système démarre sur une seule tranche verticale de la filière tige → fractions. Les stocks v12 migrés sans origine identifiable reçoivent une provenance historique explicitement inconnue; ne jamais inventer une parcelle, une variété ou une date.

## 5. Filières intégrales du chanvre

### 5.1 Culture, génétique et sélection

Variétés fictives définies par cycle, orientation (fibre, graine, botanique), besoins, résistance, compatibilité climatique, qualité et rendement. La génétique influence la matière récoltée; elle ne doit pas garantir un rendement universel.

### 5.2 Fractions végétales

- **Graines :** graines entières/décortiquées, huile de graines, farine, protéines, tourteau, nourriture et usages techniques/cosmétiques selon normes.
- **Tiges :** fibres libériennes, chènevotte et poussières après séparation.
- **Fibres :** fil, tissu, vêtements, corde, filets, géotextiles, papier et composites.
- **Chènevotte :** blocs chaux-chanvre, enduits, panneaux, isolation, litière, paillage et substrats.
- **Feuilles/fleurs :** filière botanique distincte et réglementée, pouvant soutenir recherche, analyses et produits autorisés dans les juridictions fictives.
- **Résidus :** compost, amendements, biomasse, biochar ou valorisation énergétique dans les installations appropriées.

Les débouchés ne sont pas automatiquement rentables. Le joueur arbitre entre vente, stockage, transformation, recyclage ou élimination.

### 5.3 Transformation et capacité

Chaque bâtiment possède une capacité, des horaires, un personnel, des intrants, une énergie, un temps de cycle, un coût d'entretien, une qualité de sortie, une file d'attente, une probabilité de panne documentée et des contraintes de stockage. Les lots sont réservés avant traitement, transférés dans l'atelier et clôturés exactement une fois.

### 5.4 Alimentaire

Créer progressivement des graines alimentaires, huile, farine, protéines, tourteaux et recettes. Les habitants, marchés, cuisines, boulangers et tavernes achètent/consomment de vrais stocks. La qualité nutritionnelle est documentée comme paramètre de jeu; les graines ne sont jamais présentées comme psychotropes.

### 5.5 Textile et mode

Étendre la chaîne fibre → fil → tissu → vêtement avec qualité, teinture, réparation, seconde main, demande saisonnière et tenues visibles. Ne pas confondre un article porté, un article en stock, un article en transit et un article usé.

### 5.6 Construction biosourcée

Les matériaux modifient coût, durée de construction, isolation, confort, entretien et disponibilité. Le bilan environnemental inclut énergie, liants, transports, durée de vie, réparation et fin de vie; le chanvre n'est pas automatiquement à bilan carbone négatif.

## 6. Qualité, science et réglementation

Mettre en place des laboratoires virtuels, certificats d'analyse, quarantaines et décisions de libération/rejet. Les analyses sont des résultats de simulation attachés à un lot et à un laboratoire, avec méthode, unité, plage de référence, incertitude et date.

Distinguer les catégories moléculaires : cannabinoïdes majeurs et secondaires, formes acides/neutres, terpènes, flavonoïdes et autres métabolites. Le modèle de données doit stocker identité, famille, origine, statut de recherche, méthode de caractérisation, résultat analytique, niveau de preuve et classification réglementaire.

La connaissance est classée : observation, hypothèse, préclinique, clinique, autorisation réglementaire. Ne pas transformer un mécanisme biologique ou un résultat préclinique en bénéfice médical établi.

Chaque territoire fictif décrit les licences, catégories de produits, limites, taxes, import/export, contrôles, sanctions et dates d'entrée en vigueur. Les règles réelles citées dans les documents servent de références comparatives uniquement; aucune loi d'un pays n'est universelle.

## 7. CBD, THC et filières sensibles

Distinguer chanvre industriel, matière botanique, CBD, THC, produits autorisés, produits médicaux autorisés, produits récréatifs permis par une juridiction fictive et produits interdits. Les processus de transformation sont modélisés à un niveau abstrait de simulation (étapes, coût, qualité, capacité, conformité, rendement global et risque), sans protocoles réels de fabrication, extraction ou contournement de la loi.

L'économie clandestine est un système de gameplay de conséquences : demande, instabilité, risque de saisie, corruption abstraite, réputation, pertes et sanctions. Elle ne doit pas devenir une instruction opérationnelle ni une source de richesse sans contrepartie.

## 8. Biotechnologies et futur

Branches possibles : sélection assistée, cultures cellulaires, fermentation industrielle, enzymes, bioproduction, matériaux intelligents, serres connectées, robotique et IA d'optimisation. Les bâtiments emploient chercheurs et techniciens, consomment budgets et consommables, passent des jalons de validation et peuvent échouer.

Les résultats sont abstraits : aucun protocole de laboratoire exploitable, aucune séquence biologique opératoire et aucun mode d'emploi réel de production de substances contrôlées.

## 9. Commerce, contrats et macro-économie

Les acteurs peuvent signer des contrats d'approvisionnement et de livraison avec quantité, prix, spécification qualité, échéance, pénalité, réserves, acompte, règlement final et preuve de réception. Les prix sont révisés à des instants déterminés en fonction de l'offre, la demande solvable, les stocks, coûts, concurrence, qualité, distance, taxes et contrats.

Les événements économiques sont déterministes, explicables et journalisés. Utiliser des graines aléatoires fixes ou des scénarios reproductibles; ne pas introduire des fluctuations qui masquent les causes. Une entreprise peut investir, embaucher, produire, réparer, rembourser, se développer ou faire faillite selon des règles visibles.

## 10. Écologie et circularité

Suivre eau, énergie, fertilité, matière organique, érosion, biodiversité, émissions, déchets, transports, durée de vie, réparation et recyclage. Les impacts dépendent du lieu, de l'énergie, du procédé et de la distance. Les filières de compost, réemploi et récupération sont des décisions de coût/bénéfice, pas des bonus automatiques.

## 11. Monde 3D et direction artistique

Conserver la continuité visuelle médiéval → industriel → cyber-botanique par des matériaux, silhouettes, motifs et formes communes. Les nouvelles usines ont une place, des accès, zones de chargement, stocks et sorties cohérents. Les marchandises sont visibles uniquement lorsqu'un état métier les justifie.

Créer des assets Blender avec high-poly de référence si nécessaire, retopologie, UV, baking, matériaux PBR, LOD, collisions séparées et export GLB. Budgets polygonaux et texture définis par niveau de qualité et distance.

Créer des atlas/spritesheets uniquement pour les familles d'assets qui partagent réellement une texture, une animation ou un pipeline. Préférer KTX2/Basis pour textures GPU adaptées, et valider le chargement Three.js avant migration globale. Les atlas ne doivent pas devenir des images géantes qui nuisent au streaming.

## 12. Performance et stabilité

- Séparer état, simulation et rendu.
- Instancier végétation, marchandises répétées et éléments statiques.
- Utiliser LOD, culling, partage de matériaux, budgets de textures et chargement à la demande.
- Libérer explicitement géométries, matériaux, textures et ImageBitmap possédés.
- Garder des profils low/balanced/high réellement mesurés.
- Instrumenter draw calls, triangles, temps CPU/GPU, mémoire, chargement et stabilité.
- Tester perte/restauration WebGL, démarrage et transitions de zone.

## 13. UI et lisibilité

Le joueur doit comprendre l'origine d'une matière, son lot, sa qualité, son propriétaire, sa destination, les réservations, les transformations, les coproduits et les marges. Ajouter des vues de filière, arbre technologique, carnet de recettes, marché, logistique, carte de qualité et encyclopédie. Les interfaces synthétisent les états métier; elles ne créent pas leur propre économie.

## 14. Priorités de développement

1. Lots, traçabilité, bilan matière, stockage et logistique.
2. Première transformation multipartite et coproduits physiques.
3. Alimentaire, textile, construction, contrats et consommation PNJ.
4. Qualité, analyses, CBD et réglementation fictive.
5. Molécules, biotechnologies, automatisation et cyber-botanique.
6. Économie clandestine abstraite et commerce interrégional avancé.

Chaque tranche doit être jouable, testée et documentée avant la suivante. La feuille de route détaillée se trouve dans `docs/roadmap/v0.11.00.0.md`.

## 15. Tests et acceptation

Toute évolution importante comprend tests unitaires, intégration, conservation matière/monnaie, traçabilité, compatibilité de sauvegarde et scénario de simulation. Exécuter les audits à 120, 365 et 1 000 jours lorsque le changement touche l'économie de long terme. Ne pas les lancer à chaque compilation. La QA graphique exige une vraie session navigateur/WebGL et des mesures reproductibles.

## 16. Livrables et passation

Un lot de livraison comporte code, tests, docs à jour, rapport de vérification, versions et empreinte SHA-256. Une autre IA doit pouvoir identifier la tâche active et les limites sans relire toute l'histoire. Maintenir `NEXT_TASK.md` avec une seule tâche de développement prioritaire.

---

**Règle finale :** Ganja Dynasty est une simulation systémique. Aucun stock, revenu, effet, niveau technologique, certificat ou résultat scientifique ne doit apparaître sans provenance, coût, condition et preuve dans les systèmes concernés.


## 17. Direction produit prioritaire — une société que le joueur dirige

La boucle centrale devient : explorer/construire → attirer des voyageurs → recruter → loger → affecter à un métier → ordonner une production → gérer les ressources → former → développer le village. Le joueur est le fondateur et l'organisateur; il ne doit pas cliquer individuellement pour faire chaque action de production répétitive.

- Toute fonction répétitive réalisable doit pouvoir devenir une tâche autonome d'un habitant ou d'un atelier, dès lors que logement, métier, outil, accès, horaire, intrants et coût sont réunis.
- La Maison des Métiers est un bâtiment visible, améliorable et associé au recrutement. Le poste de travail reste situé dans le bâtiment industriel approprié. Domicile, employeur et lieu de repos sont des concepts séparés.
- Les habitants recrutés sont des personnes persistantes avec identité, besoins, traits, compétence, niveau, salaire, logement, relations et mémoire sociale bornée. Les candidats proviennent de visiteurs/itinérants existants; aucun effectif n'est créé par magie.
- L'autonomie est une simulation locale déterministe, explicable, hors ligne et testable. Aucune IA générative externe ne décide d'un transfert de stock, d'un paiement, d'une réservation, d'un résultat de recette ou d'une migration.
- Les priorités du joueur guident les affectations, mais la faim, la santé, le repos, les horaires et la sécurité demeurent des contraintes. Une tâche ne démarre que si sa capacité, son atelier, son accès, ses outils et ses intrants sont disponibles.
- Les ordres de travail sont séparés des postes et des personnes : les ateliers ont leurs files de production, quantités cibles, seuils, récurrence, priorité et cause de blocage. Ils réservent les intrants via le ledger et se clôturent par reçu idempotent.
- La croissance démographique découle de logement, nourriture, eau, santé, activité et relations; elle ne doit pas être un multiplicateur gratuit. Les salaires sont transférés et suivis dans une comptabilité cohérente.
- Les métiers apportent une connaissance ludique réelle : agriculture, fractions de chanvre, filature, tissage, matériaux, conservation, logistique, prix, marge, durabilité et réglementation. Les capsules éducatives sont contextuelles, facultatives et humoristiques; les faits réels ne doivent pas être présentés comme des simplifications scientifiques.

### Séquence d'implémentation

1. `v0.12.0-preview` : Maison des Métiers, candidatures, embauche, lits, salaires, priorités et XP.
2. `v0.12.1` : ordres persistants par atelier, réservations, seuils de stock, files et diagnostics de blocage.
3. `v0.12.2` : outils, formation, logements séparés des lieux de travail, besoins et événements de vie.
4. `v0.13` : migration, marchés du travail inter-villages, croissance contrôlée et fidélité adaptative.
5. Ères industrielles : contremaîtres, chercheurs, robotique, automatisation et IA industrielle simulée.

### Performance Web

Ne pas exécuter un LLM par PNJ. Garder le domaine indépendant du DOM et du rendu. Mesurer avant d'introduire un Web Worker central pour le calcul des ticks; utiliser des messages compacts, versionnés et déterministes. `requestIdleCallback()` est optionnel et de faible priorité, jamais le moteur d'horloge. L'IndexedDB est une future option de persistance transactionnelle volumineuse, avec export/import et récupération obligatoires.
