# Références de design — audit comparatif actualisé

**Sources consultées : 11 décembre 2026.** Les jeux commerciaux sont étudiés pour leurs boucles, leurs décisions, leur rythme et leurs défauts. Les projets web sont étudiés comme preuves d'architecture ou de faisabilité, pas comme preuves d'un niveau AAA. Aucun contenu propriétaire n'est réutilisé.

## 1. Jeux de référence

### Bellwright — action, recrutement, implantation et expansion

La page Steam présente un mélange d'open world, survival, construction, colonie, RPG et stratégie. La description officielle met en avant l'établissement/agrandissement de colonies, l'aide aux villages, le recrutement et le commandement de forces. La mise à jour « The Noble Steeds » (décembre 2026) montre la profondeur d'outillage en évolution : règles de stockage séparées, gestion de stations depuis la carte, travailleurs autorisés à livrer des intrants aux stations et optimisation des cargaisons pour éviter les transports inutiles.

**À reprendre au niveau du principe :**
- L'action personnelle de BUD doit rester liée à l'expansion de son village.
- Recruter quelqu'un doit ouvrir une nouvelle capacité, pas seulement ajouter une unité de population.
- Les règles de travail doivent être visibles et configurables à plusieurs niveaux : personne, bâtiment, logistique.
- La logistique doit réduire les trajets inutiles et faire comprendre les besoins d'un atelier.

**À éviter :** des priorités ambiguës qui se concurrencent, des travailleurs qui changent de tâche en boucle et des marchandises impossibles à suivre.

Sources : [Bellwright — Steam](https://store.steampowered.com/app/1812450/Bellwright/) · [Bellwright — mise à jour The Noble Steeds](https://store.steampowered.com/news/app/1812450/view/694279538276829397) · [Guide communautaire des priorités](https://www.bellwrightcompanion.com/worker-priorities-guide).

### ASKA — colonie systémique, besoins et spécialités

La page officielle Steam décrit un survival de colonie dans un monde ouvert, avec saisons, menaces, villageois uniques, expansion et défense. Dans son explication Early Access, Sand Sailor Studio décrit une simulation dense où les villageois IA contribuent au combat, à l'artisanat, à la construction, à l'agriculture, à la collecte et à la navigation.

**À reprendre au niveau du principe :**
- Les habitants ont des besoins et compétences qui influencent leur utilité.
- Un rôle doit se rattacher à un véritable poste, à des outils, à des intrants et à un trajet.
- Le joueur planifie la communauté; il n'ordonne pas chaque déplacement.
- Saisons, météo et dangers créent des périodes de préparation et de choix.

**À éviter :** la microgestion permanente. Une analyse de retours de joueurs publiée en novembre 2026 relève des critiques sur le babysitting des travailleurs, les menus d'inventaire/construction, les raffinages trop longs et les blocages logistiques. Ces retours ne constituent pas une mesure scientifique, mais ils sont un signal de risque de design à tester.

Sources : [ASKA — Steam et déclaration de l'équipe](https://store.steampowered.com/app/1898300/ASKA/) · [Analyse de retours Steam ASKA (Steamyze, nov. 2026)](https://steamyze.com/games/1898300/aska/).

### Medieval Dynasty — progression calme, foyer et village

Le jeu relie survie à la première personne, chasse, construction, artisanat, métiers, production, consommation et développement d'une communauté sur le long terme. La revue de PC Gamer souligne que la gestion de la communauté est la principale singularité de la boucle, mais mentionne également la répétition de certaines actions de progression et une transmission de connaissances peu claire.

**À reprendre au niveau du principe :**
- Chaque séance doit laisser une preuve tangible de progrès : maison, atelier, nouvel habitant, compétence utile ou service.
- Les besoins des villageois donnent un objectif humain à la production.
- Les métiers et les bâtiments doivent former une économie qui se comprend par l'usage.

**À éviter :** progression par spam d'actions de faible valeur et savoirs cachés dans un menu sans rapport avec le contexte. Dans Ganja Dynasty, les compétences doivent débloquer de nouveaux verbes et les explications apparaître au moment où le joueur en a besoin.

Sources : [Medieval Dynasty — Steam](https://store.steampowered.com/app/1129580/Medieval_Dynasty/) · [PC Gamer — Medieval Dynasty review](https://www.pcgamer.com/medieval-dynasty-review/).

### Farmer's Dynasty — vie rurale, rénovation et liens sociaux

La description commerciale met en avant la combinaison de la vie quotidienne, de la réparation/rénovation d'une ferme, de l'agriculture, de l'exploration, de personnages et de quêtes personnelles. Le mélange est pertinent pour la chaleur de Ganja Dynasty : les lieux hérités ont une mémoire, les réparations sont visibles, les voisins donnent envie de rester.

**À reprendre au niveau du principe :**
- Restaurer un lieu doit raconter son passé et modifier son usage.
- Les histoires locales doivent être attachées à des personnes et à des lieux.
- Les activités quotidiennes doivent soutenir un rythme confortable entre aventure et gestion.

**À éviter :** la répétition sans variation. Des critiques ont notamment relevé des réparations trop mécaniques, des déplacements longs avec peu de contenu et des dialogues/manières d'interagir peu différenciés. On retient donc la fantasy de restauration, mais chaque intervention doit être une décision, une courte séquence animée ou une amélioration déléguée — pas 30 pressions de bouton.

Sources : [Farmer's Dynasty — Steam](https://store.steampowered.com/app/678900/Farmers_Dynasty/) · [Rapid Reviews UK — Farmer's Dynasty review](https://www.rapidreviewsuk.com/farmers-dynasty-review/) · [Metacritic — critiques Farmer's Dynasty](https://www.metacritic.com/game/farmers-dynasty/critic-reviews/).

## 2. Leçons transversales

| Dimension | Ce qui donne envie de continuer | Risque à éviter dans Ganja Dynasty |
|---|---|---|
| Survie | préparation, terrain, météo et danger compréhensible | besoins qui drainent le joueur pendant les menus |
| RPG | personnages, compétences qui ouvrent des choix, quêtes à conséquences | XP répétitif et quêtes de collecte sans histoire |
| Ferme | saisons, visuel des cultures, décisions de parcelle et récoltes | gestes identiques à répéter sans délégation |
| Village | habitants reconnaissables, métiers complémentaires, services visibles | PNJ interchangeables et tableaux incompréhensibles |
| Industrie | nouvelles capacités, choix qualité/débit et coproduits utiles | chaînes longues sans récompense ou arbitrage |
| Commerce | négociation, risque, route, réputation et retours de marché | prix qui changent sans explication ou cargo magique |
| Construction | amélioration visible d'un lieu et nouvelle fonction | placement frustrant et réparations répétitives |
| Monde ouvert | lieux denses, raccourcis, histoire et ressources uniques | grands espaces vides et marqueurs de carte sans surprise |

## 3. Projets web 3D ouverts examinés

Ces dépôts sont des études de faisabilité. Leurs README décrivent des prototypes et des vertical slices; ils ne démontrent ni un niveau de finition commercial ni des performances sur la machine cible de Ganja Dynasty. Il faut relire leur licence, code, dépendances, activité, qualité des assets et tests avant de reprendre une bibliothèque ou un pattern.

### Claudeage — monde 3D riche en Three.js / WebGL2

Projet browser third-person MMO prototype, sans moteur de jeu complet sous Three.js. Le README décrit un terrain procédural de 2 km, des couches PBR, environ 110 mobs animés côté GPU et une navigation A*. Cela prouve qu'un monde 3D cohérent et une foule de personnages sont possibles en WebGL2 avec une couche moteur maison bien maîtrisée.

**À étudier :** terrain, matérialité, streaming de zones, animation GPU, audio, culling et découpage des systèmes Three.js. **À ne pas supposer :** que le prototype résout la simulation économique, les sauvegardes, la ville vivante ou l'architecture complète de Ganja Dynasty.

Source : [Claudeage — GitHub](https://github.com/elberacasa/claudeage).

### Aetheria — jeu browser TypeScript / Three.js / Colyseus

Le README décrit un MMO stylisé en navigateur, avec monde en chunks, biomes, survie, farming, crafting, montures, logements, progression de métiers et serveur Colyseus. C'est un exemple utile pour la séparation client/serveur, les données partagées et les registres de contenu.

**À étudier :** streaming par chunks, séparation des données de gameplay, génération procédurale, système de contenu data-driven et serveur dédié si le multijoueur devient un objectif. **Limite :** style voxel/anime et ambition MMO différents; ne pas adopter sa complexité réseau tant que le jeu solo et sa simulation locale ne sont pas solides.

Source : [Aetheria — GitHub](https://github.com/mositron/Aetheria).

### WebCraft — monde partagé Three.js / Socket.IO

Projet browser voxel RPG, avec client Three.js et serveur Node/Socket.IO. Son README décrit des mises à jour du monde autoritaires côté serveur, synchronisation des personnages et entités partagées.

**À étudier :** contrats réseau, séparation client/serveur, réplication d'entités et autorité des transactions en cas de futur multijoueur. **Limite :** fondation de RPG voxel, pas simulation de colonie/industrie comparable à Ganja Dynasty.

Source : [WebCraft — GitHub](https://github.com/simon-borjeson/WebCraft).

## 4. Synthèse de design propre à Ganja Dynasty

Le jeu doit s'inspirer des principes suivants, puis les fusionner dans une boucle originale :

- **Bellwright :** aventure → recrutement → spécialisation → expansion de village.
- **ASKA :** besoins, compétences, routines autonomes et travail collectif.
- **Medieval Dynasty :** foyer → ferme → communauté → prospérité et héritage.
- **Farmer's Dynasty :** restauration visible, vie quotidienne et histoires de voisinage.
- **Projets web :** monde découpé en cellules, assets streamés, simulation séparée du rendu et budgets mesurés.
- **Identité Ganja Dynasty :** Échos de sève, filières du chanvre de la parcelle au produit final, coproduits visibles, restauration éco-techno et commerce traçable entre régions.

Les détails jouables et critères de fun sont définis dans [`MECHANICS_REDESIGN.md`](MECHANICS_REDESIGN.md). Cette conception est prioritaire sur les anciens résumés plus génériques, mais reste subordonnée au code/test lorsqu'il s'agit de déclarer ce qui existe.

## 5. Interdictions de copie

Ne pas reproduire cartes, personnages, noms de lieux, dialogues, quêtes, icônes, animations, modèles, sons, interface distinctive, code, assets ou présentation marketing des jeux référents. Décrire des principes abstraits et créer des expressions originales. Les références sont un benchmark de profondeur, pas un cahier de reproduction.
