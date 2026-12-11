# Ganja Dynasty — refonte des mécaniques pour une expérience réellement fun

**Version de conception :** 1.0 · **Audit de références :** 11 décembre 2026
**Statut :** cible de design à valider par vertical slices; ce document ne décrit pas des systèmes déjà tous implémentés.

**Référence technique liée :** [`../research/browser-open-world-engine-review-2026-12.md`](../research/browser-open-world-engine-review-2026-12.md). Le choix du moteur ne remplace jamais le travail sur les boucles de gameplay.

> **Promesse joueur :** je suis BUD. Chaque journée me donne une aventure à vivre, une personne à aider, une chose à apprendre ou une décision à prendre. Ce que je fais à la main aujourd'hui peut devenir le métier de quelqu'un demain, puis une filière, un village prospère et un réseau commercial vivant.

## 1. Diagnostic de design

Ganja Dynasty possède déjà des fondations intéressantes de simulation : emploi des habitants, trajets, ateliers, stocks, production, routes, marchés et fret. Mais la profondeur systémique ne suffit pas à rendre le jeu amusant. Si le joueur passe son temps à vérifier des tableaux, à transporter des sacs ou à régler des priorités incompréhensibles, il subit la simulation au lieu de jouer.

La refonte doit donc faire passer chaque système par quatre questions :

1. **Quel choix intéressant le joueur fait-il ?**
2. **Comment comprend-il immédiatement le résultat de ce choix ?**
3. **Quelle nouvelle possibilité ce résultat ouvre-t-il ?**
4. **Comment peut-il déléguer ou simplifier l'action répétée lorsqu'il la maîtrise ?**

### Règle centrale

**Profondeur dans les conséquences, simplicité dans les commandes.** Une chaîne de production peut être complexe sous le capot; son panneau doit d'abord indiquer ce qui est produit, pourquoi cela bloque et quelle décision utile le joueur peut prendre. Les détails d'optimisation viennent ensuite.

## 2. Identité ludique : ce que le joueur vient chercher

Ganja Dynasty n'est pas quatre jeux séparés (un farming sim, un city builder, un RPG et un tableur économique). C'est une seule aventure où ces activités se nourrissent mutuellement.

- **Le RPG donne une raison de sortir du village.** Explorer, rencontrer, apprendre, prendre des risques et résoudre des histoires.
- **La survie donne du poids aux expéditions.** Préparer son sac, choisir une route, lire la météo, gérer son énergie et rentrer avec quelque chose qui compte.
- **La ferme donne un rythme apaisant et des décisions concrètes.** Soigner la terre, choisir quoi planter, protéger une récolte et observer ses résultats.
- **Le village donne un attachement.** Des habitants reconnaissables, des lieux qui changent, des services qui apparaissent et des histoires qui se croisent.
- **L'industrie donne une profondeur d'optimisation.** Une matière peut nourrir plusieurs filières; les capacités, les stocks et les débouchés créent de vrais arbitrages.
- **Le commerce donne une ambition à grande échelle.** Les surplus deviennent des contrats, des convois, des alliances et des routes à sécuriser.

La boucle dominante change naturellement avec la progression : début très incarné et manuel; milieu de jeu centré sur les équipes et les ateliers; fin de jeu centrée sur la coordination de plusieurs villages sans perdre les aventures personnelles de BUD.

## 3. Boucles de jeu révisées

### 3.1 Boucle de 20 à 60 secondes — action et feedback

**Voir → comprendre → agir → ressentir → choisir la suite.**

Exemples :
- Repérer une pompe qui fuit, suivre les traces d'eau, trouver la pièce compatible et la réparer; l'irrigation reprend visiblement.
- Observer une parcelle, comparer l'état du sol et le stade des plantes, choisir récolte ou attente; le résultat change la qualité du lot.
- Parler à un habitant, écouter un souci concret et choisir d'aider, de négocier ou de proposer un plan.
- Examiner un lot au dépôt et découvrir qu'il est réservé pour une commande; décider de produire davantage ou de renégocier le contrat.

Chaque action importante possède une animation lisible, un retour sonore, un changement dans le monde et une mise à jour de journal ou d'objectif lorsqu'elle est pertinente.

### 3.2 Boucle de 5 à 12 minutes — petite aventure

Préparer une activité courte → quitter le hub → rencontrer une opportunité ou un imprévu → faire un choix → revenir avec une ressource, un savoir, une relation ou un accès.

Une sortie ne doit pas être uniquement un aller-retour vers un marqueur. Elle propose au moins deux éléments parmi : observation, raccourci à découvrir, petit puzzle environnemental, rencontre, collecte risquée, ruine à fouiller, choix social ou récompense de connaissance.

### 3.3 Boucle de 20 à 40 minutes — résolution d'un problème

Un problème local visible (pénurie, pompe cassée, atelier à l'arrêt, route dangereuse, conflit entre habitants) → enquête → plusieurs solutions possibles → action directe ou délégation → résultat immédiat et conséquence différée.

Le joueur doit pouvoir résoudre le même problème de plusieurs façons : compétence personnelle, matériaux, diplomatie, commerce, aide d'un spécialiste ou organisation collective.

### 3.4 Boucle de session — une journée qui raconte quelque chose

Au début de la session, le joueur identifie trois fils d'activité sans être enfermé dans un planning :
- **Mon histoire :** une piste d'exploration, un personnage ou un objectif de BUD.
- **Mon village :** une priorité communautaire, une construction ou un incident à résoudre.
- **Mon réseau :** une commande, une production, un marché ou une route à préparer.

Le joueur peut ignorer deux fils et se concentrer sur le troisième. Le jeu ne doit pas punir chaque détour.

### 3.5 Boucle longue — renaissance régionale

Découvrir un lieu → gagner la confiance locale → restaurer un service vital → accueillir des habitants ou experts → spécialiser l'économie → créer une route d'échange → régler un conflit de ressources ou de gouvernance → connecter une nouvelle région.

Le niveau d'un village dépend de sa résilience, de ses services, de ses compétences, de son identité et de ses relations, pas seulement du nombre de bâtiments.

## 4. BUD — exploration, mouvement et identité

### 4.1 Contrôle du personnage

Le déplacement doit être précis, réactif et agréable avant toute sophistication : accélération et arrêt propres, inertie limitée, rotation cohérente, caméra qui évite les murs, transitions marche/course, pente, escaliers, eau peu profonde et interaction sans lutte contre la caméra.

Capacités à débloquer par paliers : franchissement bas, escalade contextualisée sur prises prévues, équilibre sur poutres, glissade sur terrain adapté, nage courte et déplacements spécialisés avec équipement. Ne pas transformer le jeu en parkour exigeant; ces verbes servent à découvrir des passages et des raccourcis.

### 4.2 Sens végétal de BUD — mécanique signature proposée

**Échos de sève :** BUD peut se concentrer sur un lieu ou une matière et percevoir des indices écologiques/techniques : ancien flux d'eau, racines perturbées, sol appauvri, plante rare, trace d'une ancienne installation ou souvenir sensoriel attaché à un lieu.

Cette vision n'est pas un radar qui révèle tout. Elle fournit une hypothèse visuelle, que le joueur confirme par observation, dialogue, outil ou comparaison dans le carnet. Les améliorations ouvrent de nouvelles familles d'indices, pas une simple portée plus grande.

Usages : exploration, diagnostic de parcelles, restauration d'irrigation, découverte de routes oubliées, compréhension d'une ruine et quêtes de mémoire du territoire. Son fonctionnement final doit rester cohérent avec le lore déjà établi de BUD.

### 4.3 Inventaire et équipement

- Inventaire de voyage à capacité claire, avec favoris et raccourcis.
- Outils équipés par familles; roue contextuelle courte plutôt qu'une liste interminable.
- Sacs, vêtements et accessoires changent capacité, protection, apparence et confort.
- Les objets importants ont une provenance et un usage clair.
- Le dépôt est une vraie destination : déposer un item signifie qu'il n'est plus porté par BUD.
- Une action bloquée doit annoncer l'outil, le matériau, la compétence ou l'autorisation manquante avant que le joueur ne traverse toute la carte.

Le poids doit créer un choix (« je prends l'outil lourd ou plus de provisions ? »), pas obliger à faire dix voyages identiques.

## 5. Survie — tension, pas corvée

### Besoins principaux

Garder quatre besoins lisibles : alimentation, hydratation, repos et température/confort. La santé et les états de blessure sont des conséquences de situations; ne pas en faire cinq barres qui se vident en permanence.

- Les besoins évoluent lentement et les alertes arrivent assez tôt pour permettre une décision.
- Manger un repas intéressant, boire à une source sûre, se reposer dans un lieu accueillant ou s'abriter améliore réellement l'état de BUD.
- Les dangers sont contextualisés : météo, terrain, fatigue, animaux hostiles, machines instables, zones contaminées ou conflits locaux.
- La préparation compte davantage que la punition : carte, vêtements, eau, nourriture, outil, compagnon ou contrat d'escorte.
- Une erreur crée une complication récupérable (perte de temps, matériel endommagé, détour, dette, relation affectée) avant de mener à une mort permanente.

### Difficulté et rythme

Profils proposés : **Balade**, **Aventure**, **Survie** et réglages personnalisés. Le profil change la sévérité des besoins, les coûts de récupération, le danger et la tolérance aux erreurs, sans cacher du contenu narratif.

La fatigue ne doit pas obliger à dormir toutes les dix minutes réelles. Les saisons et la météo modifient la préparation et la production, mais le jeu propose des fenêtres de grâce, des prévisions et des réserves.

## 6. Agriculture du chanvre — décisions visibles, gestes courts

La culture doit être satisfaisante à regarder et intéressante à planifier. Le joueur ne doit pas labourer/cueillir manuellement des centaines de fois après avoir recruté des agriculteurs.

### Cycle de parcelle

1. **Lire la parcelle :** état du sol, eau, météo, précédent cultural, biodiversité et stade de la parcelle.
2. **Choisir une orientation :** variété/usage agricole autorisé dans le monde du jeu, rotation, association et objectif de qualité.
3. **Préparer et planter :** choisir le niveau d'intervention et les outils; une courte interaction réussie améliore la régularité sans exiger de répétition.
4. **Observer :** quelques événements de croissance visibles (stress hydrique, adventices, ravageurs, météo, maturité).
5. **Intervenir :** irriguer, pailler, protéger, demander l'avis d'un spécialiste ou accepter un risque.
6. **Récolter et trier :** décider du moment et du niveau de tri; la qualité et les fractions disponibles évoluent.
7. **Interpréter :** bilan de rendement, qualité, pertes, santé du sol et nouveaux savoirs.

### Ce qui rend la ferme amusante

- Chaque parcelle a une identité visible et un historique simple.
- La météo peut faire émerger une décision (récolter avant la pluie, investir dans l'eau, accepter une baisse de qualité).
- Les cultures offrent des objectifs différents : alimentation, fibres, semences, restauration du sol, recherche pédagogique.
- Les événements de saison sont des rendez-vous : foire des semences, récolte collective, concours de qualité, fête de la cuisine.
- Le joueur commence par apprendre et faire; il débloque ensuite l'assistance, les ouvriers, les outils et la planification automatisée.

Le jeu distingue clairement les valeurs réelles documentées des valeurs choisies pour l'équilibrage. Les processus réglementés ou de laboratoire restent abstraits et non opérationnels.

## 7. Fabrication et industrie — apprendre, optimiser, déléguer

### 7.1 Trois niveaux d'intervention

1. **Découverte manuelle :** BUD réalise une opération guidée une première fois et comprend les intrants, les sorties et les coproduits.
2. **Atelier assisté :** le joueur choisit recette, qualité cible, ordre, opérateur et priorité; l'atelier fait le travail.
3. **Chaîne automatisée :** seuils de réapprovisionnement, buffers, stockage, livraison et contrats se coordonnent sans micro-ordres.

La répétition manuelle ne doit jamais être la seule manière de produire après le tutoriel.

### 7.2 Recettes à choix

Une recette propose parfois un compromis intéressant :
- débit élevé contre qualité plus régulière;
- meilleure qualité contre consommation d'énergie/temps;
- utilisation d'un coproduit local contre approvisionnement extérieur;
- réparation de l'outil contre maintien d'un atelier en service;
- production d'un article courant contre un lot spécial demandé par un client.

Les mini-interactions sont réservées aux premières découvertes, aux commandes exceptionnelles et aux décisions de qualité. Elles durent quelques secondes, donnent un feedback clair et peuvent être désactivées ou déléguées.

### 7.3 Familles de filières

- **Maison à l'assiette :** graines, farine, huile alimentaire, tourteau, cuisine, conservation, menus, étals et restaurants.
- **Textile et équipement :** fibres, fil, toile, corde, vêtements, sacs, toiles techniques.
- **Papier et communication :** pâte, papier, carton, emballage, affiches, livres et archives.
- **Construction :** chènevotte, fibres, liants, panneaux, isolation, enduits, éléments préfabriqués.
- **Écologie :** coproduits, paillage, compost, amélioration des sols, gestion de l'eau et des déchets.
- **Recherche et conformité :** analyse abstraite de lots, certification, traçabilité, autorisation locale et qualité documentaire.
- **Récupération techno :** réparation, pièces réemployées, batteries, capteurs, pompes, serre et réseau d'énergie.

Chaque nouveau bâtiment doit ajouter un verbe ou une décision. Ne pas ajouter un bâtiment uniquement pour ajouter un menu.

### 7.4 Une usine doit raconter son état

Depuis l'extérieur, le joueur doit pouvoir lire au moins : activité, besoin prioritaire, niveau de production, stock en attente, opérateur présent et incident éventuel. Les animations visibles sont liées au vrai statut métier : un atelier bloqué ne montre pas des ouvriers qui travaillent sans raison.

## 8. Bâtiments et villages — construire des lieux qui fonctionnent

### Placement

Le joueur place un plan fantôme et voit immédiatement : emprise, pente, accès, raccord à la route, entrée, zone de travail, dégagement, proximité utile et conflit éventuel. Les avertissements distinguent « impossible », « possible mais peu efficace » et « emplacement recommandé ».

### Construction

- Le joueur choisit un plan et des matériaux; le chantier apparaît dans le monde.
- Les matériaux sont réservés puis acheminés; les ouvriers réalisent des étapes lisibles (fondations, structure, enveloppe, finition).
- BUD peut aider ponctuellement pour accélérer une étape ou améliorer la qualité.
- Les chantiers ne consomment pas la journée du joueur en répétant la même action.
- Une construction terminée ouvre de vrais postes, capacités, recettes, services ou options de quête.

### Qualité d'un village

Le score de développement repose sur : sécurité alimentaire, eau, logement, santé communautaire, accessibilité, emploi, culture, fiabilité des services, qualité environnementale et confiance. Les indicateurs donnent des explications et des solutions, pas seulement des chiffres.

### Identité visuelle

Les bâtiments, vêtements, éclairages, espaces communs et décorations évoluent avec les ressources, la culture et les choix du village. Les améliorations doivent se voir depuis la route et depuis la carte.

## 9. PNJ — autonomie lisible et attachement

### Personnes mémorables

Les personnages importants disposent d'un nom, d'une silhouette, d'une voix/ton, d'une compétence, d'un désir, d'une difficulté personnelle et d'un arc. Les habitants génériques utilisent des profils variés mais ne nécessitent pas tous un arbre narratif complet.

Le joueur voit les relations par comportements : quelqu'un salue BUD, demande conseil, partage une nouvelle, refuse un contrat, invite à un événement ou propose un apprentissage. Les jauges cachées ne remplacent pas les actes.

### Travail autonome sans babysitting

Le système de commande a trois couches simples :

1. **Profil de personne :** métier principal, spécialités, horaires, préférences et priorité personnelle.
2. **Politique du bâtiment :** recette, quantité cible, seuil d'intrants, qualité, ordre et capacité.
3. **Règles de logistique :** dépôts autorisés, zone de collecte, stock réservé, transporteur et destination.

Le joueur peut faire une configuration recommandée en un clic; les joueurs experts peuvent ouvrir les détails. Les PNJ choisissent une tâche faisable selon compétence, besoin, disponibilité, outil, stock, distance, sécurité et urgence.

### Pourquoi un PNJ ne travaille pas ?

Une seule explication principale à la fois, classée par priorité :
- pas de commande ou priorité à zéro;
- pas d'intrant / stock réservé ailleurs;
- outil ou opérateur manquant;
- capacité pleine ou sortie non évacuée;
- accès ou route bloquée;
- horaire, besoin ou incident personnel.

Chaque motif propose une action utile (ouvrir le dépôt, ajuster la recette, recruter, réparer la route, ajouter un transporteur). Pas d'écran debug nécessaire pour comprendre le fonctionnement quotidien.

### Vie sociale émergente

Les habitants peuvent développer des amitiés, rivalités, dettes, habitudes, mentorats et projets. Ces relations provoquent des événements concrets : fête, conflit d'atelier, échange de savoir, déménagement, demande de logement ou initiative collective. Elles restent peu nombreuses et lisibles plutôt qu'une simulation exhaustive de chaque conversation.

## 10. Logistique — faire du réseau un jeu

La logistique est une énigme d'organisation, pas une corvée de portage.

- **Dépôts spécialisés :** catégories acceptées, capacité, accès, protection et règles de prélèvement.
- **Zones de travail :** point de collecte, entrée atelier, quai, file d'attente et emplacement de déchargement.
- **Transporteurs :** rôle clair, capacité, trajet préféré, priorité et compatibilité avec les cargaisons.
- **Réseau routier :** largeur, état, pente, ponts, danger, trafic et saison.
- **Convois :** choix entre vitesse, capacité, coût et risque; possibilité d'escorter ou de déléguer.
- **Échelle de simulation :** les cargaisons proches sont visibles et animées; les trajets éloignés sont simulés par segments/événements tout en conservant l'état, l'identité, le contenu et l'échéance.

Le joueur gagne une vraie victoire lorsqu'il supprime un goulot d'étranglement : construire un pont, créer un dépôt tampon, former un transporteur, réorganiser les accès ou changer une route commerciale.

## 11. Commerce — négocier avant de transporter

### Contrat lisible en cinq points

Un contrat présente : produit et qualité, quantité, prix et échéance, destination, risque/conditions. Les détails juridiques (acompte, pénalité, inspection, assurance, taxe) sont accessibles sans surcharger l'écran principal.

### Décisions de marché

- vendre maintenant ou stocker en attendant un meilleur prix;
- honorer une commande urgente ou alimenter le marché local;
- accepter une qualité standard ou investir dans une amélioration;
- acheter un intrant rare ou développer une filière locale;
- faire partir un convoi léger et rapide ou lourd et économique;
- sécuriser une route, payer une assurance ou prendre le risque.

La demande doit être motivée par les besoins des ménages, les bâtiments et les régions. Un acheteur ne crée pas de ressources ou d'argent pour combler artificiellement une livraison.

### Commerce mondial comme contenu d'aventure

Chaque route longue est un petit arc : repérer une destination, obtenir une introduction, négocier, préparer les documents, organiser un convoi, gérer un incident, inspecter la marchandise et construire une relation durable. BUD peut accompagner le premier voyage puis déléguer les suivants.

## 12. RPG, quêtes et factions — des histoires qui changent le monde

### Structure d'une bonne quête

1. Une personne ou un lieu présente un problème identifiable.
2. Le joueur enquête et découvre au moins une information nouvelle.
3. Deux ou trois méthodes de résolution sont offertes (action, connaissance, commerce, construction, médiation ou aide d'un spécialiste).
4. La résolution change une personne, un lieu, un service, un contrat ou une relation.
5. Le jeu montre le changement et garde une trace dans le journal.

Éviter les quêtes « apporte 20 unités » sans contexte. Une livraison peut faire partie d'une quête si elle résout un conflit, ouvre un service, révèle un secret ou construit une relation.

### Familles de quêtes

- BUD : mémoire, origine, identité, confiance et choix moraux.
- Personnages : histoire personnelle, ambition, dette, famille, apprentissage et réconciliation.
- Village : eau, accès, logement, sécurité, alimentation, santé, fête et gouvernance.
- Industrie : découverte d'un procédé de jeu, qualité, capacité, rupture, coproduit et incident.
- Commerce : premier contrat, concurrence, convoi, litige, assurance et réputation.
- Exploration : ruines, serres, relais, archives, biomes et itinéraires oubliés.
- Écologie/science : observation, comparaison de lots, gestion des sols, eau et certification fictive.

### Factions

Chaque faction possède un intérêt principal, une ressource ou expertise, une méthode de négociation et une ligne rouge. Les décisions de BUD créent des relations croisées : une alliance commerciale peut déplaire à une coopérative écologique, mais une réparation d'infrastructure peut gagner la confiance des deux.

Ne pas multiplier les barres de réputation. Garder confiance locale, fiabilité commerciale et réputation écologique comme axes visibles; les relations individuelles restent attachées aux personnes.

## 13. Exploration, danger et conflit

Le monde ouvert ne se limite pas à marcher vers des ressources. Chaque zone contient un petit nombre de lieux denses : une histoire, un raccourci, une ressource, un danger et une raison d'y revenir.

Les activités à alterner :
- ruines à explorer avec puzzles de circuits/eau/structure;
- rencontres et négociations;
- collecte rare ou récupération de composants;
- traces écologiques et secrets du passé;
- routes à rouvrir, ponts à réparer et relais à réactiver;
- événements temporaires et expéditions;
- menaces naturelles et humaines.

Le combat ne doit pas devenir la boucle dominante. Le joueur privilégie observation, préparation, évitement, négociation et protection. Les affrontements éventuels sont courts, lisibles, esquivables et reliés à une conséquence de monde; pas de sacs de points de vie ni de grind d'ennemis sans enjeu.

## 14. Progression — débloquer de nouveaux verbes

L'expérience ne doit pas simplement donner +2 % à des statistiques. Chaque palier de maîtrise ajoute au moins une option tangible : action, raccourci, recette, outil, rôle délégué, choix de dialogue, diagnostic ou méthode de résolution.

| Voie | Déblocages utiles |
|---|---|
| Exploration | nouveaux parcours, observation plus fine, accès à des ruines et lecture des traces |
| Agronomie | diagnostic de parcelle, choix de rotation, planification multi-parcelles, qualité de récolte |
| Artisanat | réparation avancée, fabrication spécialisée, contrôle de qualité et dépannage |
| Science végétale | comparaison des fractions, codex avancé, lecture de certificats et diagnostic abstrait |
| Leadership | embauche, formation, gestion des priorités, délégation de chantiers et politiques de dépôt |
| Commerce | lecture des tendances, clauses contractuelles, négociation, assurance et arbitrage |
| Vie sociale | mentorat, médiation, accès à des ateliers/lieux privés et événements communautaires |

La progression se nourrit de pratique, de mentorat et de découvertes. Les plans sont déverrouillés par des personnes, des archives, des contrats ou des lieux; éviter les achats abstraits d'un savoir universel.

## 15. Économie et plaisir d'optimisation

L'équilibre doit créer des choix, pas imposer des pénuries permanentes.

- Les besoins locaux ont une demande lisible et des substitutions raisonnables.
- Les stocks de sécurité sont réglables par seuils; l'atelier prévient avant la rupture.
- Les recettes, coproduits et pertes sont compréhensibles.
- Les marchés ont des tendances et des raisons de variation; le joueur peut exploiter une opportunité sans suivre chaque prix minute par minute.
- Les erreurs coûtent du temps ou du rendement, mais le joueur reçoit une voie de correction.
- Les événements systémiques sont peu nombreux et mémorables; pas de crise aléatoire toutes les cinq minutes.

Un joueur peut terminer l'histoire principale sans devenir un expert de tableur. Les outils avancés offrent davantage de profondeur aux gestionnaires passionnés.

## 16. Interface et retour d'information

### Présentation en couches

- **HUD de terrain :** objectif proche, état de BUD, outil actif, interactions contextuelles et alerte prioritaire.
- **Journal :** histoires, promesses, objectifs et changements de monde.
- **Carnet de BUD :** cartes, codex végétal, matériaux, recettes connues, personnages et lieux.
- **Tableau de village :** habitants, emplois, besoins, bâtiments, incidents et trois actions recommandées.
- **Atelier/marché :** commandes, état des stocks, production, qualité, coûts et livraison.
- **Carte du réseau :** routes, temps estimés, danger, marchés, dépôts et contrats.

### Règle d'interface

Chaque panneau répond d'abord à : **« Que se passe-t-il ? Pourquoi ? Que puis-je faire ? »** Les tableaux complets sont secondaires. Toute alerte doit être actionnable ou explicitement informative.

## 17. Leçons à retenir des références

| Référence | Ce qu'on retient | Ce qu'on évite | Traduction Ganja Dynasty |
|---|---|---|---|
| Bellwright | relier action, recrutement, défense/expansion, production et logistique | ordres concurrents et transport opaque | rôles principaux/secondaires, politiques de bâtiments, règles de dépôts et planificateur qui explique ses choix |
| ASKA | habitants aux compétences et besoins, variété des tâches, saison et survie de groupe | babysitting permanent, inventaires pénibles et grind de raffinage | autonomie par couches, file de tâches fiable, modes d'automatisation et tâches compressées |
| Medieval Dynasty | progression d'un foyer en village, survie contextualisée, économie qui donne un objectif quotidien | apprentissage mal situé et progression par répétition artificielle | codex contextuel, tutoriels en situation, compétences qui ouvrent des actions |
| Farmer's Dynasty | réparer un lieu hérité, lier ferme, vie sociale et quêtes de personnages | réparations répétitives, déplacements longs sans contenu et dialogues génériques | réparation par décisions/étapes visuelles, personnages distincts et voyages avec plusieurs découvertes |

## 18. Première campagne — exemple de vertical slice ludique

### Arc « La première récolte, le premier marché »

1. BUD sort de la Serre 7 avec un sac limité, un outil et une dette morale envers les personnes qui l'ont aidé.
2. Il réactive une pompe en retrouvant une vanne et une pièce; un court puzzle de réparation explique le réseau d'eau.
3. Mara lui montre comment lire trois parcelles. Le joueur choisit une petite parcelle de chanvre et une culture alimentaire de soutien.
4. Ilyes propose de récupérer une pièce dans une remise effondrée. Le trajet révèle une route secondaire et un petit secret de l'ancien monde.
5. À Basse-Rive, BUD aide à remettre en service un dépôt. Il rencontre deux habitants ayant des priorités opposées (travail local contre exportation rapide).
6. Le joueur recrute un premier spécialiste et lui attribue un poste. Le trajet domicile-travail est visible; le tableau explique le stock manquant si l'atelier bloque.
7. Première production : BUD découvre une fraction de matière, l'atelier en tire un produit et le registre montre une sortie/coproduct.
8. Le marché propose deux débouchés : servir un besoin local ou honorer un petit contrat extérieur. Le choix a un impact visible sur les ménages et la confiance du client.
9. Le joueur livre lui-même le premier chargement ou le confie à un transporteur après avoir défini une route sûre.
10. La livraison fait évoluer le quartier : réparation, étal, fête ou nouveau personnage devient visible. Le joueur reçoit un plan, un contact ou un savoir plutôt qu'une simple pluie de monnaie.

**Fin de slice :** le joueur a vécu une aventure, compris une première chaîne, rencontré des gens, recruté un spécialiste et fait un choix économique. Il voit exactement ce que sa décision a changé.

## 19. Anti-patterns interdits

- Faire répéter la même interaction des dizaines de fois pour remplir une barre.
- Transformer la gestion en feuilles de calcul obligatoires.
- Faire dépendre chaque action d'un menu profond.
- Déplacer le joueur ou un PNJ par téléportation sans événement explicite.
- Créer des stocks, ventes, recettes ou récompenses sans source traçable.
- Faire apparaître des PNJ sans emploi, domicile, destination ou raison d'être.
- Proposer des quêtes génériques sans personne, lieu, conséquence ou découverte.
- Punir le joueur par des besoins qui se vident pendant les menus ou les écrans de gestion.
- Bloquer la progression derrière des quantités absurdes sans alternative ou automatisation.
- Débloquer uniquement des pourcentages numériques sans nouvelle décision.
- Ajouter des features au catalogue sans animation, feedback, tutoriel ou usage visible.

## 20. Mesures de fun et portes de playtest

Ces valeurs sont des objectifs de playtest à calibrer, pas des résultats acquis.

| Test | Critère qualitatif ou mesure cible |
|---|---|
| Première session de 20 minutes | le joueur sait se déplacer, réparer, récolter/observer, parler et comprendre son objectif sans guide externe |
| Toutes les 5–10 minutes | au moins une découverte, décision, amélioration, relation ou récompense visible |
| Autonomie | après une embauche et une configuration guidée, le travail démarre sans waypoint quotidien; les blocages sont compréhensibles |
| Répétition | pas plus de trois répétitions identiques d'une interaction obligatoire avant une automatisation ou une variation |
| Lisibilité | un joueur peut expliquer pourquoi un atelier est bloqué en consultant un seul panneau de résumé |
| Quête | au moins deux méthodes crédibles de résolution pour une quête majeure et une conséquence observable |
| Construction | un bâtiment nouvellement terminé apporte un usage, un poste, une quête, un service ou un choix économique |
| Commerce | le joueur comprend ce qu'il vend, à qui, pourquoi, quand et ce qu'il risque |
| Sauvegarde | reprise après sauvegarde en cours de tâche, de chantier ou de transport sans perte ni duplication |
| Performance | les boucles fun restent jouables sur profil Low; les profils supérieurs améliorent le rendu, pas l'accès au contenu |

Un playtest observe les abandons, retours au menu, tâches répétées, erreurs d'interprétation, moments d'enthousiasme, décisions discutées et temps jusqu'au premier objectif accompli. Ne pas utiliser uniquement le temps de jeu comme mesure de plaisir.

## 21. Priorité d'implémentation

1. **Verticale fondatrice :** BUD + déplacement/interactions + une quête à plusieurs solutions + une petite parcelle + un PNJ + atelier + fret + vente réelle.
2. **Autonomie satisfaisante :** panneau d'emploi clair, politique de bâtiment, stockage autorisé, explication des blocages et formation.
3. **Survie et exploration :** besoins modérés, préparation, petites expéditions, découvertes et raccourcis.
4. **RPG relationnel :** personnages mémorables, arcs personnels, factions et conséquences différées.
5. **Boucles agricoles/industrielles :** cycles saisonniers, fractions, coproduits, qualité et automatisation.
6. **Réseau régional/global :** contrats multi-produits, trajets, convois, routes et diplomatie commerciale.
7. **Finition :** événements saisonniers, loisirs, personnalisation, audio, animation, UI, accessibilité et équilibrage.

Ne pas commencer par construire une carte immense ou cinquante recettes. La première verticale doit être amusante avant d'être étendue.


## Contrat universel des items et interactions

Aucun objet manipulable n'est un simple compteur ou un mesh décoratif. Chaque objet/stack a une identité métier stable, un propriétaire et un emplacement unique ; un conteneur représente physiquement sac, coffre, poste, étal, machine ou cargo. Ramasser, porter, ranger, récolter, transformer, équiper, consommer, acheter et livrer sont des transitions réelles et sauvegardées. Le rendu et le HUD ne sont que des projections.

La chaîne canonique est définie dans [`docs/architecture/physical-items-and-interactions.md`](../architecture/physical-items-and-interactions.md), le backend de commandes dans [`authoritative-gameplay-backend.md`](../architecture/authoritative-gameplay-backend.md) et les automatismes dans [`world-automation-and-job-runtime.md`](../architecture/world-automation-and-job-runtime.md). Ces documents distinguent la cible du code actuellement actif.


## Matrice d’automatisation et d’objets réels

Les workflows du domaine doivent se conformer à [`world-item-automation-matrix.md`](../architecture/world-item-automation-matrix.md) : les mêmes IDs/quantités passent du monde aux conteneurs, PNJ, machines, cargos, marchés et quêtes par des commandes transactionnelles.
