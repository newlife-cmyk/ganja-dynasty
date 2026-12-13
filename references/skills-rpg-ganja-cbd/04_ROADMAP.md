# Roadmap de création et d’utilisation des skills

Cette roadmap ordonne la montée en puissance d’un agent IA. Les dépendances sont plus importantes que l’ordre des dossiers lorsque le projet possède déjà un moteur/système en place.

## Phase 0 — Fondations

1. `architecture_jeu` : architecture modulaire, ownership et commandes.
2. `data_driven_design` : schémas, IDs, validation et migrations.
3. `tests_et_debug` : harness déterministe, invariants, save/load.
4. `prototype_rapide` : une verticale jouable par risque majeur.
5. `performance_profiling` : baseline et budgets hardware.

**Gate :** une scène test construit, charge, sauvegarde et valide un objet sans dépendance au rendu.

## Phase 1 — Monde ouvert 3D

6. `biomes_et_terrain_procedural`, puis `streaming_monde` et `world_partition_lod`.
7. `navmesh_et_pathfinding` et `world_tools_et_telemetrie`.
8. `meteo_cycle_jour_nuit`, `vegetation_et_ecosystemes`, `persistance_monde`.

**Gate :** traverser deux régions streamées ; NPC/ressources hors champ restent cohérents après retour et save/load.

## Phase 2 — RPG gameplay

9. `controles_camera_3d`, `interaction_3d_et_inspection`, `animation_et_feedback`.
10. `inventaire_equipement`, `stats_et_progression`, `combat`.
11. `crafting`, `quetes`, `dialogue_et_reputation`, `sauvegarde`.

**Gate :** boucle d’exploration/combat/loot/quête/sauvegarde jouable avec UI accessible.

## Phase 3 — Économie réaliste

12. `simulation_stocks_et_entrepots` et `chaines_de_production`.
13. `simulation_offre_demande`, `prix_et_marches`, `consommation_et_besoins`.
14. `logistique_et_caravanes`, `commerce_et_agents_marchands`, `factions_et_contrats`.
15. `equilibrage_economique`.

**Gate :** pénurie, transport, stock, production, prix et taxes forment une boucle testée en simulation headless.

## Phase 4 — NPC et automatisation

16. `job_system_et_priorites`, `besoins_et_schedules`, `utility_ai_goap`.
17. `pathfinding_crowds`, `transport_ressources`, `construction_et_colonie`.
18. `simulation_lod_npc`, `relations_sociales_et_reputation_npc`, `emergent_behavior_et_debug`.

**Gate :** un village continue ses tâches sans supervision directe ; deadlocks, conflits de ressources et reprise sont testés.

## Phase 5 — Univers ganja/CBD fictionnel

19. `worldbuilding_fictif` établit plantes, lieux, factions et vocabulaire inventés.
20. `cultivation_et_varietes` définit une boucle de cultures non transposable au réel.
21. `transformation_extraction` utilise recettes symboliques et abstraites, jamais des procédés réels.
22. `retail_et_marches`, `reglementation_fictive`, `narration_et_quests`.
23. `ecology_durabilite_et_ethique`, puis `conformite_et_rating`.

**Gate :** review content/rating par territoire, store surveys cohérents avec la build, aucun claim médical réel ou instruction réelle.

## Phase 6 — Production et maintenance

24. `git_et_versioning`, `documentation`, `ci_cd`.
25. `pipeline_assets_3d`, `outils_editeur`, `audio_et_ui`.
26. `localisation_et_accessibilite`, `modding_et_data`, `securite_privacy_et_supply_chain`.
27. `release_qa_et_telemetrie`, `gestion_projet_et_production`.

**Gate :** build reproductible, licences/attributions auditées, diagnostics collectés selon consentement, contenu déclaré.

## Règle d’exécution pour un agent IA

- Avant tout changement : inspecter le dépôt, les `AGENTS.md`, les skills existants, le moteur et les versions.
- Ne pas réimplémenter ce qui existe sans mesure/problème documenté.
- Une feature = données + commandes/invariants + UI/rendu + tests + sauvegarde/migration + docs.
- Chaque tranche finit avec git diff propre, tests ciblés, rapport des limites et commit descriptif.
- Tout emprunt open source exige vérification des licences fichier par fichier, lockfile et attribution.
