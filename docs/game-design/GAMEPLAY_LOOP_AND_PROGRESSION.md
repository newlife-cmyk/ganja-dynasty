# Boucles de jeu, progression et campagnes

> **Contrat de conception actif :** ce document résume la progression. Pour le détail des boucles, de la survie, de l'agriculture, de l'industrie, des PNJ, du commerce, des quêtes, des anti-patterns et des playtests, lire [`MECHANICS_REDESIGN.md`](MECHANICS_REDESIGN.md). Cette conception est une cible à prototyper, pas une liste de fonctions déjà toutes implémentées.

## Boucle courte — action et feedback (20 à 60 secondes)

Observer un besoin → comprendre le contexte → choisir une action → agir → recevoir un feedback visuel/sonore et un changement d'état clair. Une action importante doit offrir au moins un choix, une découverte ou une maîtrise, et pas seulement un clic répétitif.

## Boucle d'aventure — 5 à 12 minutes

Préparer une sortie → explorer un lieu dense → rencontrer une personne, un obstacle ou une découverte → choisir une approche → revenir avec une ressource, une connaissance, une relation ou un accès. Un voyage ne doit pas être un aller-retour vide vers un marqueur.

## Boucle de résolution — 20 à 40 minutes

Résoudre un problème communautaire ou régional par plusieurs voies crédibles : action directe, exploration, savoir, artisanat, commerce, diplomatie ou délégation. Le résultat doit changer visiblement un lieu, un service, une relation ou l'économie.

## Boucle de session — trois fils, liberté de choix

- **BUD :** histoire, exploration, compétences, relations et quête personnelle.
- **Village :** habitants, services, bâtiments, incidents et production.
- **Réseau :** commandes, marchés, contrats, convois et régions.

Le joueur choisit librement un fil et peut laisser les autres fonctionner selon les politiques qu'il a définies. Le jeu ne doit pas exiger d'ouvrir chaque panneau ou de résoudre chaque incident à chaque session.

## Progression de BUD — débloquer de nouveaux verbes

- **Survie / exploration :** préparation, orientation, observation, raccourcis et accès à de nouveaux lieux.
- **Agronomie :** diagnostic de sol, choix de parcelle, rotation, planification et délégation.
- **Artisanat :** réparation, fabrication, qualité, dépannage et spécialisation.
- **Commerce :** lecture des marchés, négociation, contrats, assurances et arbitrage.
- **Leadership :** recrutement, mentorat, politiques de bâtiments, délégation et médiation.
- **Savoir végétal :** reconnaissance des fractions, écologie, lecture de données, analyse et conformité.

Les compétences s'obtiennent par actions, mentorat et découvertes. Chaque palier important doit ouvrir une action ou un choix; les bonus passifs seuls sont secondaires.

## Progression du village

1. **Camp :** eau, abri, réserve et outils.
2. **Hameau :** habitations, parcelles, récoltes, dépôt et premiers emplois.
3. **Village :** ateliers, marché, école d'apprentissage, routes et services.
4. **Bourg :** filières interconnectées, comptoirs, contrats, énergie et défense.
5. **Pôle régional :** échanges multi-régions, industrie, laboratoire autorisé et logistique.
6. **Réseau global :** accords, routes longues, dépendances, diplomatie commerciale et gouvernance.

Les seuils dépendent de la résilience, des services, de l'emploi, de la satisfaction et de l'environnement, pas du nombre de bâtiments seul.

## Familles de quêtes

Quêtes personnelles de BUD, histoires d'habitants, problèmes communautaires, découvertes industrielles, contrats et litiges, sciences/éducation, écologie, exploration et conflits de factions. Les quêtes majeures offrent plusieurs approches et conséquences persistées.

## Contrat de quête

Une quête cible possède identifiant stable, version, donneur, contexte, préconditions, objectifs typés, étapes, alternatives, échecs/récupération, récompenses, conséquences et journal persisté. Les conditions sont vérifiées dans les événements et l'état métier; un texte d'objectif ne suffit pas.

## Rythme et anti-corvée

- Viser une découverte, décision, amélioration, relation ou récompense perceptible toutes les 5–10 minutes en playtest.
- Ne pas exiger plus de trois répétitions identiques d'une interaction avant variation, raccourci ou délégation.
- Les besoins de survie n'augmentent pas la pression dans les menus ou dialogues.
- Les travailleurs autonomes expliquent les blocages et gèrent les routines sans ordres individuels constants.
- Une erreur crée une conséquence récupérable et lisible avant de bloquer durablement la progression.

Ces valeurs sont des hypothèses de design qui doivent être validées par des joueurs, pas des métriques déjà mesurées.
