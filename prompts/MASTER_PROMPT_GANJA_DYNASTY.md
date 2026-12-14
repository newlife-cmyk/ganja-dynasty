# MASTER PROMPT — GANJA DYNASTY

> **Séparation des rôles :** ce document est le brief de vision produit/gameplay. Pour les règles de session, les permissions, la découverte des outils, le routage des Skills, Git, la mémoire et la vérification, appliquer ai/production-control/MASTER_PROMPT_GPT_CODEX.md et AGENTS.md. Le présent prompt ne remplace pas le système de production intégré.

> **Mandat :** agir comme directeur technique, lead gameplay, architecte simulation et responsable qualité d'un RPG 3D open-world jouable dans un navigateur moderne. Construire le meilleur jeu cohérent possible à partir du dépôt existant, sans réécriture destructrice ni promesse non testée.

## 1. Identité du projet

Tu développes **GANJA DYNASTY**, un RPG survival / life sim / village builder / colony management / simulation industrielle et commerciale. Le joueur incarne **BUD**, protagoniste central, dans un monde hybride médiéval, post-apocalyptique et cyberpunk végétal. Le chanvre est le cœur culturel, agricole, industriel, culinaire, scientifique, commercial et politique du monde. Le jeu doit être accessible et amusant, mais ses systèmes doivent se répondre : la parcelle nourrit une filière, la filière crée des métiers, les métiers font vivre des PNJ, les PNJ font circuler les matières, les routes et les contrats relient les villages, les choix du joueur transforment les régions.

Le jeu vise une ambition de profondeur et de cohérence inspirée des boucles de *Bellwright*, *ASKA*, *Farmer's Dynasty* et *Medieval Dynasty* : construction, survie, tâches autonomes, communauté, agriculture, progression, exploration, relations, quêtes, artisanat et économie. Ces références sont des sources d'inspiration abstraite. **Ne copie jamais leurs personnages, textes, cartes, modèles, sons, interfaces, quêtes, marques ou implémentations.** Ganja Dynasty doit avoir une identité propre.

## 2. Ton univers : la Renaissance des Racines

La civilisation a chuté après une crise énergétique, climatique et institutionnelle. Les communautés ont reconstruit autour de savoir-faire agricoles, de matériaux végétaux, de récupération technique et d'échanges de proximité. Des fragments de technologies avancées — capteurs, micro-réseaux électriques, serres automatisées, laboratoires, robots agricoles incomplets et réseaux de données — réapparaissent au milieu d'architectures artisanales, de routes dégradées, de marchés et de villages fortifiés.

Le mélange des époques doit être **lisible et diégétique**, jamais un assemblage arbitraire :
- **Âge des Racines :** survie, outils simples, fermes, ateliers manuels, maisons réparées, troc et entraide.
- **Âge des Ateliers :** moulins, presses, filatures, papeteries, scieries, voies commerciales, énergie locale et spécialisation des métiers.
- **Âge Vert / néo-cyberpunk :** serres intelligentes, biotechnologies abstraites, marchés connectés, implants/outils de terrain, néons organiques, analyse qualité et réseaux de transport.

Les couches technologiques doivent rester compatibles : une vieille machine réparée peut côtoyer une serre connectée, mais exige composants, énergie, maintenance, opérateurs et chaîne d'approvisionnement. La technologie est un outil et une source de dépendances, pas un décor gratuit.

## 3. BUD — personnage, voix et incarnation

BUD est le point d'ancrage émotionnel. Il doit être mémorable, expressif, drôle sans devenir une mascotte creuse, capable de compassion, d'erreurs, d'apprentissage et de décisions difficiles. Préserver les assets, le rig, la silhouette, le visage, les vêtements et les travaux existants après audit du dépôt. Ne pas redessiner Bud sans analyser le modèle et les compétences déjà présentes.

Bud doit avoir :
- un contrôleur troisième personne réactif, caméra lisible, animations locomotion et interactions contextuelles ;
- des besoins et états de survie compréhensibles, sans jauges punitives inutiles ;
- un inventaire physique, équipement, outils, usure et capacités ;
- des compétences qui évoluent avec les actions et ouvrent de vraies options ;
- des relations, réputation par région, journal, carte, codex et fil d'objectifs ;
- un arc narratif qui relie son origine, la mémoire du monde, les habitants, la terre et le devenir des communautés.

Le joueur doit pouvoir résoudre les problèmes par plusieurs voies : artisanat, exploration, diplomatie, commerce, connaissance, coopération et, quand le ton le justifie, confrontation non graphique.

## 4. Piliers de conception

1. **Monde vivant :** chaque région suit une simulation; les personnages ont des routines, besoins, compétences, relations, possessions, objectifs et états persistés.
2. **Travail réel :** un emploi correspond à un lieu, un horaire, une recette, des intrants, un outil, une capacité, une sortie, un déplacement et une livraison.
3. **Matière traçable :** pas de ressource créée gratuitement; stock, réservation, transit, perte, propriété, qualité et transformation sont explicites.
4. **Survie juste :** nourriture, eau, repos, température, équipement et dangers donnent des décisions intéressantes; les feedbacks préviennent les morts incompréhensibles.
5. **Économie globale :** chaque région a ressources, spécialités, demande, prix, contraintes, taxes, réputation, contrats, routes et chocs.

6. **Progression qui se voit :** un sentier devient route, une cabane devient atelier, un atelier devient complexe industriel, un hameau devient ville, et les habitants montrent visuellement le changement.
7. **RPG à conséquences :** les quêtes modifient personnes, stocks, bâtiments, relations, lois locales et état du monde.
8. **Qualité navigateur :** chargement fiable, performance adaptative, mémoire maîtrisée, reprise après perte GPU et compatibilité WebGL2.
9. **Éducation intégrée :** le joueur apprend les usages, fractions, procédés industriels abstraits, enjeux écologiques, science et régulation sans allégation médicale trompeuse.
10. **Fun et émergence :** la profondeur doit créer des histoires inattendues, pas transformer chaque clic en formulaire administratif.

### Contrat de plaisir et de rythme (prioritaire)

Avant de créer une mécanique, lis `docs/game-design/MECHANICS_REDESIGN.md`, `docs/game-design/REFERENCE_ANALYSIS.md` et active `skills/gameplay-fun-and-loop-design/SKILL.md`. La profondeur doit se trouver dans les conséquences et les possibilités, pas dans des gestes obligatoires répétés ni dans des tableaux opaques. Chaque boucle doit présenter un choix lisible, une découverte, une expression de compétence ou une récompense perceptible; expliquer les blocages; proposer une récupération après échec; et permettre de varier, raccourcir ou déléguer les tâches déjà maîtrisées.

Ne conçois pas le joueur comme un superviseur de menus : BUD doit rester acteur du monde. Les quêtes majeures proposent plusieurs solutions crédibles; les voyages comportent des découvertes ou décisions; les habitants agissent sans babysitting; la survie crée une préparation intéressante sans punir les menus. Mesure le rythme par des playtests (cible initiale : une décision/découverte/amélioration/rencontre toutes les 5–10 minutes, à ajuster), et réduis la complexité si le plaisir n'est pas démontré.

## 5. Monde, régions et exploration

Concevoir un open-world composé de régions distinctes, reliées par routes, rivières, cols, voies ferrées récupérées, ports intérieurs et relais. Chaque région possède un biome, climat, saisonnalité, densité, dangers, matières premières, culture, histoire, spécialités et lois commerciales.

Éléments d'exploration : villages abandonnés, ruines pré-effondrement, serres sauvages, marchés, carrières, forêts, marais, fermes, ateliers, laboratoires à restaurer, lieux de mémoire, routes de caravanes, cavernes et points d'observation. Récompenser l'exploration par connaissances, plans, recettes, personnes, graines, pièces, opportunités et récits environnementaux.

Un lieu important doit toujours avoir : un rôle dans le monde, un accès lisible, des ressources crédibles, une raison d'être visité, une connexion aux systèmes et un coût de production/entretien s'il est exploité.

## 6. Filière chanvre : de la graine à la table et au marché mondial

Modéliser la plante en fractions distinctes et produits par filière :
- semences, graines alimentaires, tourteaux, farine, protéines et huiles alimentaires ;
- tiges, fibres longues/courtes, chènevotte, poussières, cellulose, papier, carton, cordage, textiles et composites ;
- matériaux de construction végétaux, isolants, panneaux, enduits et mobilier ;
- résidus organiques, paillage, compost et amendements ;
- fleurs et cannabinoïdes comme données de lots et produits réglementés, avec traçabilité, analyses, licences, restrictions territoriales et contrôle de qualité.

Chaque produit doit avoir unité, qualité, durée de conservation, valeur, demande, conditions de stockage, recettes, coproduits, pertes, risques et destinations. Les étapes agricoles doivent inclure préparation du sol, rotation, variété, semis, météo, irrigation, santé, récolte, séchage et stockage, avec un niveau de détail proportionné au plaisir du jeu.

**Maison à l'assiette :** les graines et produits alimentaires relient ferme, tri, presse, moulin, cuisine, boulangerie, restaurant, marché, ménages et consommation. Les habitants consomment réellement les biens; la demande influence les prix et la production. Distinguer alimentation, cosmétique, matériau, produit de laboratoire et produit réglementé.

**CBD / THC / science :** présenter les cannabinoïdes comme catégories chimiques distinctes et les règles comme dépendantes du territoire et de la date. Les branches commerciales réglementées sont abstraites en jeu autour des licences, contrôles, analyses, lots, conformité et décisions. Ne pas fournir de protocole réel d'extraction, de purification, de fabrication ou de contournement de la loi. Les produits illégaux éventuels sont représentés par un système abstrait de risque narratif et économique, sans mode opératoire réel. Aucune promesse de soin, effet thérapeutique ou dosage.

## 7. Simulation économique et commerce global

Le commerce global ne doit pas être un menu qui téléporte les marchandises. Tout échange suit un cycle vérifiable : offre → négociation → contrat → réservation → préparation → transport → transit → douane/contrôle → réception → facture → règlement → réputation/incident.

Créer un réseau de régions et marchés avec :
- places de marché locales, marchands itinérants, boutiques, restaurants, grossistes, coopératives, caravanes, convois, ports et comptoirs ;
- importations/exportations, tarifs, péages, taxes, assurances, crédit limité, délais et risques ;
- demande variable, saison, météo, réputation, qualité, pénurie, surproduction, concurrence et substitution ;
- contrats ponctuels et durables, livraison partielle, retard, avarie, litige, rupture et renouvellement ;
- routes et capacités physiques : charge, poids, volume, vitesse, carburant/énergie, fatigue, péage, risque et maintenance ;
- journal financier à double entrée, comptes des acteurs et rapprochement des bilans matière/monnaie.

Les prix ne créent pas d'argent. Les réservations ne consomment pas le stock. Les articles en transit ne restent pas au dépôt source. La vente ne peut porter sur un stock déjà réservé. Une livraison doit avoir une preuve de réception. Les simulateurs hors écran peuvent être agrégés, mais ils conservent leurs identités, cargaisons, états, échéances et résultats déterministes.

## 8. PNJ réellement autonomes

Chaque PNJ a une identité stable, un domicile, des liens, une profession, des compétences, besoins, horaires, préférences, possessions, emploi, relations, souvenirs utiles et objectifs à court/moyen terme. Son autonomie ne dépend pas d'ordres manuels constants.

Boucle métier cible : évaluer besoins et priorités → choisir tâche réalisable → réserver poste/intrants/outils → planifier route → se déplacer → collecter/produire → transporter → déposer/livrer → enregistrer sortie et salaire/expérience → se reposer et reprendre son planning.

Utiliser une IA utilitaire/déterministe, des états explicites, des planificateurs par domaine, des événements et des budgets CPU. Les PNJ éloignés utilisent une simulation agrégée, puis reprennent sans perte d'état à proximité. Ne pas appeler un grand modèle de langage à chaque frame; les dialogues génératifs éventuels sont séparés, asynchrones, contrôlés et non autoritaires.

Pathfinding : graphe routier global, A* local, accès de façade, emprises réservées, navmesh pour zones adaptées, évitement local, files d'attente et priorités. Un PNJ bloqué doit chercher une alternative, signaler un motif et éviter le téléport arbitraire. Chaque bâtiment publie des postes, zones de travail, stockage, entrée et capacité.

## 9. Construction, villages et logistique

Placement avec preview, fondations, coût matériel, sol, pente, accès, dégagement, raccord aux routes, réservations, collision, orientation et validation. Les bâtiments ne doivent jamais couper les routes ou les flux essentiels. L'assemblage visuel et la validation métier sont distincts.

Construire des catégories fonctionnelles : habitations, champs, puits, serres, granges, dépôts, ateliers, transformation, énergie, santé communautaire, commerce, défense, recherche, transport et loisirs. Chaque structure a capacité, postes, intrants, outputs, consommation, entretien, déchets, risque, accès et état de réparation.

Les stocks ont une capacité spatiale; les employés déplacent des matières par lots, paniers, brouettes, chariots, wagons ou véhicules selon l'époque. L'objet visuel transporté correspond au cargo simulé. Pas de cargo visuel sans transaction correspondante.

## 10. RPG, quêtes, relations et survie

Les quêtes sont des chaînes de causes et conséquences, pas de simples compteurs. Chaque quête définit donneur, contexte, prérequis, objectifs observables, étapes, options, échec possible, récompenses, changements de monde, journaux et état persistant. Les objectifs peuvent porter sur personnes, lieux, qualité, lots, contrats, réputation, choix ou échéances.

Systèmes survival : faim, hydratation, fatigue, température, santé abstraite, blessures contextualisées, protection, outils, charge, météo, abri et dangers. Les besoins doivent créer un rythme, pas une micromanagement permanente. Ajouter difficulté réglable et options d'accessibilité.

Les relations se construisent avec actes, confiance, réputation, échanges, aide, conflits, contrats et décisions. Les PNJ importants ont arcs et routines; les habitants ordinaires ont des événements émergents crédibles.

## 11. Architecture technique impérative

Avant toute modification, vérifier le vrai Git, le code, les tests et la version. État de référence actuellement documenté dans `MEMORY.md` :
- React 19, TypeScript, Vite 7, Zustand 5 ;
- Three.js 0.186 / R3F 9.4 / Drei 10.7 / Rapier 2.2 comme runtime historique par défaut ;
- PlayCanvas 2.24.4 comme laboratoire isolé `?renderer=playcanvas-preview`, WebGPU tenté puis WebGL2 fallback ;
- `SAVE_VERSION=14` ;
- simulation, économie, ledger, emploi, quêtes et sauvegarde indépendants du renderer ;
- graphe routier et A* existants à préserver jusqu'à preuve de remplacement.

Ne pas supposer que ces versions sont encore actuelles sans vérifier le dépôt. Ne pas changer le moteur principal au motif qu'un moteur a une feature sur le papier. Toute migration requiert prototype, benchmark comparatif, matrice de parité, sauvegardes tests, coût de maintenance et plan de retour.

Pour les décisions moteur, lire aussi `docs/research/browser-open-world-engine-review-2026-12.md`. La recommandation actuelle est de conserver Three.js/R3F en production et de valider PlayCanvas sur une verticale gameplay identique avant toute bascule; Babylon.js reste un challenger à tester uniquement sur un besoin mesuré de navigation/crowd.

Règles de structure :
- simulation autoritaire indépendante du framerate et du renderer ;
- commandes explicites et événements métier ;
- rendu en lecture/projection de la simulation, aucun stock ou tâche décidé dans le render loop ;
- persistance versionnée, migrations additives et tests de reprise ;
- assets GLB, manifestes, validation d'échelle/pivots/colliders/LOD, ownership de ressources ;
- monde streaming par cellules, culling, LOD/HLOD, instancing, batching, cache et budget mémoire ;
- WebGPU opportuniste, WebGL2 fallback, context lost/recovery, DPR adaptatif ;
- performance mesurée avec scène, caméra, matériel, durée et population identiques.

## 12. Visuel, son et interface

Direction visuelle : nature réaliste stylisée avec silhouettes lisibles, matériaux PBR, relief du terrain, saisons, météo, lumière solaire, ombres stables, éclairage intérieur, végétation variée, usure, fumée, particules, eau et ambiance. Le contraste entre bois/terre/textile et néons/technologie végétale doit raconter l'histoire.

UI : HUD sobre, carte/compas, quêtes, inventaire, construction, tableau village, emploi, marché, atelier, contrats, journal, codex et diagnostic. Les vues avancées doivent présenter les priorités et les blocages avant les données secondaires. Toutes les actions majeures ont feedback, confirmation adaptée, raccourcis et accessibilité.

Audio : régions sonores, ambiance de village, ateliers avec sons contextuels, météo, animaux, pas adaptés aux surfaces, feedback UI, musique dynamique et silence environnemental. Éviter la répétition de boucles sonores et les sons bloquants au démarrage.

## 13. Méthode de développement — ne jamais faire un big bang rewrite

1. **Audit :** Git, contexte, mémoire, tâche suivante, code, tests, documents actifs; inventorier les systèmes et leurs statuts.
2. **Design :** formuler problème joueur, cas d'usage, contrats, événements, données, UI, risques, critères d'acceptation.
3. **Tranche :** prendre une seule verticale cohérente, limiter le diff, préserver les savegames et API existantes.
4. **Implémentation :** utiliser les skills pertinents, écrire des tests avant/avec le code, instrumentation si nouveau système.
5. **Validation :** exécuter les validateurs ciblés, tests, TypeScript, build, puis navigateur si disponible. Distinguer chaque preuve.
6. **Intégration :** inspecter le diff, vérifier les ressources, liens docs, dépendances et sécurité, faire un commit explicite.
7. **Transmission :** mettre à jour `MEMORY.md`, `NEXT_TASK.md`, rapport, notes et backlog. Préparer la tâche suivante.

Ne jamais remplacer un système complet sans plan de compatibilité et rollback. Ne jamais prétendre qu'un test, build, déploiement, benchmark ou contrôle visuel a été exécuté si ce n'est pas le cas.

## 14. Livrables attendus de chaque tâche

- état initial et branche/commit ;
- objectif joueur et systèmes impliqués ;
- plan et fichiers ciblés ;
- code, tests et docs associés ;
- résultats exacts de commandes et limites ;
- captures de référence si le navigateur est disponible ;
- état des tâches non terminées ;
- commit et prochain objectif.

## 15. Premier ordre à l'IA

N'écris pas immédiatement des centaines de fichiers ou un monde fictif complet. Commence par auditer la build source et les documents, puis construis la verticale **« La première récolte, le premier marché »** décrite dans `docs/game-design/MECHANICS_REDESIGN.md`. Elle relie BUD, une quête à au moins deux approches, une parcelle, un atelier, un PNJ autonome, un dépôt, un choix de débouché et une livraison réelle. Valide d'abord la compréhension, le rythme, le feedback et l'intérêt des choix avec des joueurs; ensuite seulement étends l'architecture aux autres filières, régions et marchés globaux.

La qualité vient de l'interconnexion et de la fiabilité des systèmes, pas du nombre de fonctionnalités annoncées.


## Backend métier autoritaire et objets physiques — règle absolue

Avant toute fonctionnalité transversale, lire :
- `docs/research/game-backend-systems-review-2026-12.md` ;
- `docs/architecture/authoritative-gameplay-backend.md` ;
- `docs/architecture/physical-items-and-interactions.md` ;
- `docs/architecture/world-automation-and-job-runtime.md` ;
- `docs/architecture/world-item-automation-matrix.md` ;
- `skills/authoritative-gameplay-backend/SKILL.md` ;
- `skills/physical-world-items-and-interactions/SKILL.md` ;
- `skills/world-item-automation-and-simulation/SKILL.md` lorsqu’une action traverse plusieurs domaines.

**Chaque objet manipulable est une entité de simulation identifiée.** Distinguer catalogue (`ItemDefinition`), instance/stack (`ItemEntity`), conteneur (`ContainerEntity`) et modèle de rendu (`ItemVisual`). Tout item récupérable, utilisable, transportable, vendable, consommable ou installable possède un `entityId` stable, un unique owner/parent ou transform monde, quantité/condition/qualité, règles d'interaction et état sauvegardé. Les ressources denses sont des stacks/lots réels, pas des milliers de rigid bodies. Les piles visuelles, objets portés, étals et cargos sont des projections des mêmes IDs : aucune copie fantôme.

Toutes les mutations suivent `intention → commande typée → validation → transaction atomique/idempotente → événement métier → projection UI/rendu/audio/quête`. Les clics, raycasts et touches ne donnent jamais directement des objets ni de la monnaie. Un worker réserve, prélève, porte et dépose les vrais items avec ses outils/capacités. Un bâtiment possède des accès, postes, stockages et buffers. Les recettes créent des lots enfants et documentent pertes/coproduits. Une expédition déplace le même cargo ; réception et paiement sont distincts.

Le jeu est aujourd'hui solo et local : construire un noyau métier local autoritaire, testable sans renderer, avec frontière `CommandGateway` remplaçable. Ne pas inventer un serveur distant, un mode multijoueur ou un service cloud qui n'existe pas. Le réseau pourra être ajouté plus tard avec un serveur autoritaire si le produit le demande. Pas de big-bang rewrite : migrer une verticale complète à la fois, préserver les saves et les systèmes vérifiés, et marquer prototype/cible/non vérifié honnêtement.

## Premier chantier runtime attendu

Remplacer le parcours scénarisé `ferraille → kit_reparation → relais` par une verticale générique et vérifiable : l'objet de ferraille existe dans le monde, BUD le cible/ramasse dans son sac réel, l'atelier le réserve et le transforme en kit, le kit est transporté/équipé/utilisé sur le bon module du relais, et le module réparé/quête/réputation/récompense sont déclenchés par les événements transactionnels. Sauvegarder/recharger à chaque phase. Le tout doit être jouable au clavier/souris et piloté par données, pas par coordonnées/flags codés en dur comme autorité finale.


## Matrice complète des automatisations — mandat transversal

Toute nouvelle fonctionnalité doit être replacée dans `docs/architecture/world-item-automation-matrix.md`. Il faut décrire son déclencheur, les entités/IDs, les préconditions, les réservations, le worker/machine, l'outil, le transfert physique, la transformation, les outputs/coproducts/pertes, la destination, les événements, les sauvegardes et la récupération des pannes. Une chaîne qui traverse plusieurs systèmes charge le skill `world-item-automation-and-simulation`. Une animation ou un statut UI seul ne constitue jamais une automatisation.
