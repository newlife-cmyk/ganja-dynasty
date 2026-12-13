# Index des skills — RPG 3D monde ouvert Ganja/CBD

**60 skills** · dernière vérification des sources : **2026-12-12**.

## Utilisation par l’agent

1. Lire ce fichier et `04_ROADMAP.md` pour choisir l’ordre de travail.
2. Ouvrir le `SKILL.md` ciblé et son `references.md` avant toute modification.
3. Vérifier les versions/licences actuelles et marquer `TO_VERIFY` avant d’intégrer du code ou un asset.
4. Livrer une tranche verticale, tests, notes de version et état des limites.

Priorités : **P0** fondation/bloquant, **P1** système majeur, **P2** outillage/raffinement. Confiance ≠ permission de réutilisation.

## Catalogue trié par domaine et priorité

| Domaine | Priorité | Skill | Fichier | Description |
|---|---|---|---|---|
| economie | P0 | Chaînes de production et coproducts | [`SKILL.md`](03_economie_realiste/chaines_de_production/SKILL.md) | Construire des chaînes de valeur multi-étapes avec matière, temps, énergie, travailleurs et sous-produits. |
| economie | P0 | Consommation, besoins et demande des ménages | [`SKILL.md`](03_economie_realiste/consommation_et_besoins/SKILL.md) | Relier stocks de foyers, calendriers, préférences et budgets à la demande économique. |
| economie | P0 | Logistique, routes et caravanes | [`SKILL.md`](03_economie_realiste/logistique_et_caravanes/SKILL.md) | Planifier transport physique des ressources sur réseau de routes avec coût, risque et capacité. |
| economie | P0 | Prix dynamiques et marchés | [`SKILL.md`](03_economie_realiste/prix_et_marches/SKILL.md) | Calculer prix par région depuis stocks, réserves, demande, risque et information commerciale. |
| economie | P0 | Simulation d’offre et de demande | [`SKILL.md`](03_economie_realiste/simulation_offre_demande/SKILL.md) | Simuler production, stocks, consommation et flux de biens dans une économie locale/régionale. |
| economie | P0 | Stocks, entrepôts et réservations | [`SKILL.md`](03_economie_realiste/simulation_stocks_et_entrepots/SKILL.md) | Gérer capacité, lots, ownership, seuils, FIFO/FEFO et réservations sans divergence des compteurs. |
| economie | P1 | Commerce local et agents marchands | [`SKILL.md`](03_economie_realiste/commerce_et_agents_marchands/SKILL.md) | Faire agir marchands, étals et négociants avec inventaire, préférences et stratégie d’achat/vente. |
| economie | P1 | Factions, contrats, taxes et réputation | [`SKILL.md`](03_economie_realiste/factions_et_contrats/SKILL.md) | Modéliser acteurs politiques/économiques, obligations, paiements et réputation. |
| economie | P1 | Équilibrage économique et simulation Monte Carlo | [`SKILL.md`](03_economie_realiste/equilibrage_economique/SKILL.md) | Mesurer stabilité de l’économie à long terme et détecter inflation, softlocks et stratégies dominantes. |
| monde_ouvert | P0 | Navmesh, A* et pathfinding multi-agents | [`SKILL.md`](01_monde_ouvert_3d/navmesh_et_pathfinding/SKILL.md) | Construire navigation piétonne et navigation de véhicules sur carte dynamique. |
| monde_ouvert | P0 | Persistance des régions et simulation hors champ | [`SKILL.md`](01_monde_ouvert_3d/persistance_monde/SKILL.md) | Conserver l’état du monde et faire avancer les régions non chargées sans exécuter toutes les entités. |
| monde_ouvert | P0 | Streaming de monde et cellules | [`SKILL.md`](01_monde_ouvert_3d/streaming_monde/SKILL.md) | Découper le monde en cellules streamables avec dépendances, préchargement et déchargement sûrs. |
| monde_ouvert | P0 | World partition, HLOD et LOD | [`SKILL.md`](01_monde_ouvert_3d/world_partition_lod/SKILL.md) | Organiser terrain, bâtiments, végétation et objets en niveaux de détail et proxy spatiaux. |
| monde_ouvert | P1 | Biomes, terrain et génération procédurale | [`SKILL.md`](01_monde_ouvert_3d/biomes_et_terrain_procedural/SKILL.md) | Générer un territoire cohérent et jouable avec seed, règles écologiques et points d’intérêt authored. |
| monde_ouvert | P1 | Météo, saisons et cycle jour/nuit | [`SKILL.md`](01_monde_ouvert_3d/meteo_cycle_jour_nuit/SKILL.md) | Créer un temps du monde cohérent qui influence visuel, déplacements, récoltes et schedules. |
| monde_ouvert | P1 | Végétation, faune et écosystèmes | [`SKILL.md`](01_monde_ouvert_3d/vegetation_et_ecosystemes/SKILL.md) | Simuler couvert végétal et ressources écologiques avec LOD spatial et règles de renouvellement. |
| npc | P0 | Besoins, horaires et routines | [`SKILL.md`](04_npc_emplois_automatisation/besoins_et_schedules/SKILL.md) | Simuler faim, repos, sociabilité, travail et déplacements selon calendrier. |
| npc | P0 | Construction autonome et gestion de colonie | [`SKILL.md`](04_npc_emplois_automatisation/construction_et_colonie/SKILL.md) | Transformer plans de bâtiments en chantiers avec slots, matériaux, ouvriers et progression. |
| npc | P0 | LOD de simulation NPC | [`SKILL.md`](04_npc_emplois_automatisation/simulation_lod_npc/SKILL.md) | Réduire coût des PNJ distants en conservant cohérence d’état et simulation économique. |
| npc | P0 | Pathfinding, foule et évitement | [`SKILL.md`](04_npc_emplois_automatisation/pathfinding_crowds/SKILL.md) | Gérer nombreux agents avec chemin global, évitement local et gestion des goulots. |
| npc | P0 | Système d’emplois et priorités NPC | [`SKILL.md`](04_npc_emplois_automatisation/job_system_et_priorites/SKILL.md) | Construire un planificateur de tâches avec disponibilité, compétences, priorité, réservation et reprise. |
| npc | P0 | Transport de ressources par NPC | [`SKILL.md`](04_npc_emplois_automatisation/transport_ressources/SKILL.md) | Faire porter objets/charges sur des trajets réels entre source et destination. |
| npc | P0 | Utility AI, GOAP et Behavior Trees | [`SKILL.md`](04_npc_emplois_automatisation/utility_ai_goap/SKILL.md) | Choisir une architecture décisionnelle lisible selon rôle, fréquence de décision et complexité. |
| npc | P1 | Comportements émergents et outils de debug AI | [`SKILL.md`](04_npc_emplois_automatisation/emergent_behavior_et_debug/SKILL.md) | Observer pourquoi chaque PNJ choisit une action et détecter oscillations/deadlocks. |
| npc | P1 | Relations sociales et réputation des NPC | [`SKILL.md`](04_npc_emplois_automatisation/relations_sociales_et_reputation_npc/SKILL.md) | Modéliser affinités, relations, mémoire d’événements et réputation entre individus/groupes. |
| production | P0 | Architecture globale du jeu | [`SKILL.md`](00_fondations/architecture_jeu/SKILL.md) | Définir une architecture modulaire, testable et évolutive pour un RPG monde ouvert. |
| production | P0 | Conception data-driven et schémas | [`SKILL.md`](00_fondations/data_driven_design/SKILL.md) | Modéliser objets, recettes, quêtes et tables de jeu dans des données versionnées et validées. |
| production | P0 | Documentation technique et documentation agent | [`SKILL.md`](06_production_et_outils/documentation/SKILL.md) | Maintenir architecture, systèmes, décisions, procédures et skills actionnables. |
| production | P0 | Git, branches et versionnement | [`SKILL.md`](06_production_et_outils/git_et_versioning/SKILL.md) | Organiser branches, commits, tags, migrations et releases de façon reproductible. |
| production | P0 | Profilage et budgets de performance | [`SKILL.md`](00_fondations/performance_profiling/SKILL.md) | Mesurer et optimiser CPU, GPU, mémoire, disque et simulation sans dégrader le gameplay. |
| production | P0 | Prototypage rapide et tranches verticales | [`SKILL.md`](00_fondations/prototype_rapide/SKILL.md) | Réduire un grand système en prototype jouable et mesurable. |
| production | P0 | Release QA, telemetry et certification | [`SKILL.md`](06_production_et_outils/release_qa_et_telemetrie/SKILL.md) | Préparer tests de sortie, suivi de crash, privacy et cohérence de la disclosure de contenu. |
| production | P0 | Tests, débogage et instrumentation | [`SKILL.md`](00_fondations/tests_et_debug/SKILL.md) | Construire une stratégie de tests multi-niveaux pour simulation, RPG, monde et interfaces. |
| production | P1 | Audio, UI et feedback utilisateur | [`SKILL.md`](06_production_et_outils/audio_et_ui/SKILL.md) | Construire interface et paysage sonore cohérents, réactifs, accessibles et lisibles. |
| production | P1 | CI/CD et builds reproductibles | [`SKILL.md`](06_production_et_outils/ci_cd/SKILL.md) | Automatiser lint, tests, import assets, builds et packages signés. |
| production | P1 | Localisation et accessibilité | [`SKILL.md`](06_production_et_outils/localisation_et_accessibilite/SKILL.md) | Préparer textes, formats, sous-titres, contrôles et UI pour des publics multilingues et divers. |
| production | P1 | Pipeline d’assets 3D et PBR | [`SKILL.md`](06_production_et_outils/pipeline_assets_3d/SKILL.md) | Standardiser modèles, textures, rigs, matériaux, LOD et imports. |
| production | P1 | Production, risques et gouvernance de projet | [`SKILL.md`](06_production_et_outils/gestion_projet_et_production/SKILL.md) | Organiser vertical slices, dépendances, budgets, revues et critères d’acceptation. |
| production | P1 | Sécurité, confidentialité et supply chain | [`SKILL.md`](06_production_et_outils/securite_privacy_et_supply_chain/SKILL.md) | Réduire surface d’attaque des mods, sauvegardes, CI, dépendances et télémétrie. |
| production | P2 | Modding, données et extensions sûres | [`SKILL.md`](06_production_et_outils/modding_et_data/SKILL.md) | Exposer un format mod stable et valider les contenus tiers sans exécuter du code arbitraire. |
| production | P2 | Outils d’édition du monde et télémétrie | [`SKILL.md`](01_monde_ouvert_3d/world_tools_et_telemetrie/SKILL.md) | Fournir aux designers et programmeurs outils de placement, validation et inspection du monde. |
| production | P2 | Outils éditeur et pipelines de contenu | [`SKILL.md`](06_production_et_outils/outils_editeur/SKILL.md) | Créer outils intégrés pour designer et tech artist afin de valider/éditer les données de jeu. |
| rpg | P0 | Combat, capacités et IA tactique | [`SKILL.md`](02_rpg_gameplay/combat/SKILL.md) | Construire combat lisible avec fenêtres d’action, ressources, états et réponses ennemies. |
| rpg | P0 | Contrôles 3D, caméra et locomotion | [`SKILL.md`](02_rpg_gameplay/controles_camera_3d/SKILL.md) | Concevoir un déplacement lisible, réactif et accessible à la souris/clavier et manette. |
| rpg | P0 | Crafting, recettes et ateliers | [`SKILL.md`](02_rpg_gameplay/crafting/SKILL.md) | Modéliser recettes, postes, temps, qualité, consommations et coproduits physiques. |
| rpg | P0 | Dialogue, choix et réputation | [`SKILL.md`](02_rpg_gameplay/dialogue_et_reputation/SKILL.md) | Relier dialogues, états du monde, réputation et factions sans logique cachée dans les textes. |
| rpg | P0 | Inventaire, équipement et conteneurs | [`SKILL.md`](02_rpg_gameplay/inventaire_equipement/SKILL.md) | Créer inventaire robuste avec stacks, poids, volumes, slots, équipement et transfert d’objets. |
| rpg | P0 | Quêtes, objectifs et journal | [`SKILL.md`](02_rpg_gameplay/quetes/SKILL.md) | Construire des quêtes data-driven à objectifs composables, conditions, événements et états persistants. |
| rpg | P0 | Sauvegarde, chargement et migrations RPG | [`SKILL.md`](02_rpg_gameplay/sauvegarde/SKILL.md) | Concevoir sauvegardes robustes, versionsnées, atomiques, réparable et testables. |
| rpg | P1 | Animation, locomotion et feedback visuel | [`SKILL.md`](02_rpg_gameplay/animation_et_feedback/SKILL.md) | Orchestrer animations, VFX et audio comme représentation des états autoritaires. |
| rpg | P1 | Interaction 3D, ciblage et inspection | [`SKILL.md`](02_rpg_gameplay/interaction_3d_et_inspection/SKILL.md) | Créer un système unifié de raycast, focus, affordances et interactions contextualisées. |
| rpg | P1 | Stats, compétences et progression | [`SKILL.md`](02_rpg_gameplay/stats_et_progression/SKILL.md) | Définir statistiques, compétences, talents et récompenses dans un modèle cohérent et auditable. |
| univers | P0 | Conformité contenu, rating et stores | [`SKILL.md`](05_univers_ganja_cbd/conformite_et_rating/SKILL.md) | Évaluer représentations de drogues, consommation, dialogues, visuels et marketing selon marchés visés. |
| univers | P0 | Cultures et variétés fictives | [`SKILL.md`](05_univers_ganja_cbd/cultivation_et_varietes/SKILL.md) | Concevoir cultures jouables par données de jeu : semis, saisons, maladies fictives, sélection et qualité. |
| univers | P0 | Réglementation fictive et systèmes de conformité | [`SKILL.md`](05_univers_ganja_cbd/reglementation_fictive/SKILL.md) | Créer lois inventées, licences, taxes, contrôles et sanctions cohérents avec factions et économie. |
| univers | P0 | Transformation, extraction et raffinage fictionnels | [`SKILL.md`](05_univers_ganja_cbd/transformation_extraction/SKILL.md) | Représenter la transformation des récoltes en produits par recettes abstraites, sans procédés réels. |
| univers | P0 | Worldbuilding médiéval-fantastique fictif | [`SKILL.md`](05_univers_ganja_cbd/worldbuilding_fictif/SKILL.md) | Créer un univers cohérent où plantes fictives, guildes, alchimie et traditions façonnent sociétés. |
| univers | P1 | Narration et quêtes autour de l’économie végétale | [`SKILL.md`](05_univers_ganja_cbd/narration_et_quests/SKILL.md) | Écrire histoires, dilemmes et arcs narratifs liés aux cultures fictives et aux marchés. |
| univers | P1 | Retail et marchés de produits fictifs | [`SKILL.md`](05_univers_ganja_cbd/retail_et_marches/SKILL.md) | Créer boutiques, labels, segments consommateurs et prix pour produits d’univers régulé fictif. |
| univers | P2 | Écologie, durabilité et éthique fictionnelles | [`SKILL.md`](05_univers_ganja_cbd/ecology_durabilite_et_ethique/SKILL.md) | Relier ressources, sols, biodiversité et décisions sociales dans une écologie de jeu. |

## Les 10 skills les plus critiques

1. `architecture_jeu` — frontières de systèmes et source de vérité.
2. `data_driven_design` — schémas et données versionnées.
3. `tests_et_debug` — invariants, contention et reprise.
4. `streaming_monde` — chargement spatial et budget mémoire.
5. `navmesh_et_pathfinding` — navigation et logistique réelle.
6. `persistance_monde` — cohérence du monde hors champ.
7. `simulation_offre_demande` — fondation de l’économie émergente.
8. `job_system_et_priorites` — affectations sans double réservation.
9. `chaines_de_production` — recettes, coproduits et goulots.
10. `conformite_et_rating` — sécurité de conception et distribution du contenu.
