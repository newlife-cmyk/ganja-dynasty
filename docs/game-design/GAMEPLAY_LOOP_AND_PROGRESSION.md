# Boucles de jeu, progression et campagnes

## Boucle de 30 secondes

Observer un besoin → choisir une action concrète → récolter, réparer, dialoguer, explorer ou fabriquer → recevoir un feedback immédiatement compréhensible.

## Boucle de 10 minutes

Préparer une expédition ou une journée agricole → accomplir un objectif → ramener matières/connaissances → améliorer un objet, une relation ou un bâtiment → découvrir une nouvelle possibilité.

## Boucle de 1 à 3 heures

Résoudre un problème communautaire → recruter ou former des habitants → lancer une chaîne de production → construire des connexions logistiques → terminer un arc de quête régional → débloquer une nouvelle région ou technologie.

## Boucle de dynastie

Stabiliser le village → spécialiser les métiers → exporter les surplus → signer des contrats → développer des infrastructures → relier plusieurs régions → arbitrer des choix de société → établir un réseau prospère et résilient.

## Progression de Bud

Arbre souple par usage :
- **Survie et exploration :** orientation, endurance, préparation, collecte, observation, soins de camp abstraits.
- **Agronomie :** sol, rotation, diversité de semences, planification, stockage, qualité.
- **Artisanat :** réparation, fabrication, rendement, contrôle qualité.
- **Commerce :** négociation, contrats, connaissance des marchés, gestion des risques.
- **Leadership :** recrutement, médiation, délégation, planification et résolution de conflits.
- **Savoir végétal :** reconnaissance des fractions, matériaux, écologie, analyse et conformité réglementaire.

Les compétences doivent être gagnées par les actions et enseignements. Éviter les bonus abstraits qui ne changent aucune décision.

## Progression du village

1. Camp : feu, eau, abri, réserve et outils basiques.
2. Hameau : premières habitations, parcelles, récoltes, dépôt et emplois.
3. Village : ateliers, marché, spécialités, école d'apprentissage, routes et soins communautaires.
4. Bourg : filières interconnectées, comptoirs, contrats, infrastructures, services et défense.
5. Pôle régional : échanges multi-régions, industrie propre, laboratoire autorisé, énergie et réseau logistique.
6. Réseau global : accords, routes longues, dépendances, diplomatie commerciale, événements et gouvernance.

Les seuils ne doivent pas être basés uniquement sur le nombre de bâtiments : qualité des services, stabilité alimentaire, emplois, satisfaction et empreinte écologique comptent.

## Types de quêtes

- Quêtes personnelles de Bud : origine, mémoire, confiance, choix.
- Quêtes habitantes : besoins, histoires familiales, métier, conflit ou ambition.
- Quêtes de communauté : eau, accès, nourriture, abri, école, sécurité et soin.
- Quêtes industrielles : découvrir une recette, résoudre une rupture, améliorer une qualité, gérer un coproduit.
- Quêtes de commerce : contrat, convoi, négociation, livraison, litige, concurrence.
- Quêtes scientifiques/éducatives : observation, échantillonnage abstrait, comparaison de résultats, lecture de données, certification.
- Quêtes écologiques : sols, rotation, biodiversité, déchets, eau, climat et restauration.
- Quêtes d'exploration : ruines, relais, archives, routes, grottes, serres et lieux secrets.
- Quêtes de faction : autonomie, alliance, monopole, partage de connaissances, politique de prix.

## Contrat de quête

Chaque quête possède `id`, version, donneur, contexte, préconditions, objectifs typés, étapes, alternatives, échecs/résolution, récompenses, conséquences, horodatage, statut persistant et traces de journal. Un objectif doit être vérifiable dans l'état métier; un texte seul n'est pas une condition.

## Choix et conséquences

Les choix peuvent affecter réputation par faction, contrats, accès, production, emploi, stock, conformité, état des routes, environnement et dialogues. Prévoir des conséquences différées et des chemins de réparation. Éviter le « bon choix/mauvais choix » binaire.
