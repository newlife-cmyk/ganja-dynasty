## Livré — statut vérifié au 14 décembre 2026

- **Quarantaine et traitement du combustible du four à chaux de Basse-Rive :** filtre qualité, bay physique fini, transport A*, audit persistant, séchage au tick, re-mesure, remise au kiln si conforme, compostage uniquement via la vraie recette, ou mise au rebut dans un bay physique fini. Validateurs : quarantaine 95 assertions, traitement 60.
- **Maintenance corrective et préventive de la ligne minérale :** incident/pause/reprise du concasseur (79 assertions), procédures physiques multipièces du four, slaker et broyeur (190), politiques préventives et fenêtre de service sur les quatre machines (76). Le magasin de pièces est fini, l'outillage/EPI est réservé et la remise en service reprend les ordres avec leurs réservations.
- **Réserve source d'eau :** le puisage du puits physique conserve désormais 1 500 ml minimum dans la transaction commune, que l'appel vienne de BUD ou du worker de chaux. Le slaker conserve en plus son tampon aval distinct de 500 ml pour le mélangeur. Test source : 30 assertions; chaîne chaux intégrée : 85.

Ces livraisons sont limitées à la verticale physique de Basse-Rive. Elles ne constituent pas encore un planificateur global multi-région, une flotte de mécaniciens ou un réseau de recyclage d'eau.

## Prochaines priorités — après preview.47

1. **Quarantaine physique du compost contaminé :** déplacer les ItemEntity des batches `quarantined` du buffer du composteur vers un bac fini dédié par dispatcher A*/réservation. Le registre grade et le refus worker existent déjà; l'item reste aujourd'hui dans le buffer de sortie. Préserver identité/provenance, capacité finie, reprise, JSON et refus de tout compostage ultérieur.
2. Ajouter le lavage/regrading seulement si une matière, une recette et un bilan physique précis le justifient. Le séchage, la re-mesure, le compostage et le bac de rebut sont déjà actifs pour le combustible du four; les seuils sont des règles de jeu, pas une certification.
3. Étendre la découverte et l'approvisionnement du combustible, des gisements et des mécaniciens à d'autres régions sans copier les ItemEntity ni leur attribuer des stocks automatiques.
4. Étendre la maintenance avec plusieurs mécaniciens, files de service, retours multi-sites et capteurs simulés dédiés (pression, fuite, vibration, alignement) ; le service actuel utilise un seul mécanicien à Basse-Rive.
5. Compléter les autres résidus, opérateurs PNJ et distribution multi-région, puis migrer les consommateurs historiques vers l'unique autorité physique.
6. Étendre la construction au-delà du mur 4×2 : fondations, sockets d'ouverture, poteaux/poutres, planchers, charpente et toiture ; pose physique et reprise après sauvegarde.

**Compétition du puits terminée :** PR #9 fusionnée en `951b4bd0530a0e58c4909668be1fed23dd725236`, test dédié 48 assertions. BUD prélève 1 000 ml au-dessus du plancher; une commande obsolète est refusée, une commande revalidée respecte le plancher, le worker conserve son job et son seau pendant le blocage, puis reprend après seepage et livre le vrai ItemEntity de 125 ml. La source ne descend jamais sous 1 500 ml.

## Preuves CI — run migration 49316008638 (14 décembre 2026)

La PR #7 est fusionnée dans `bcd988434dacb660a09e5b2462b27d426447e3c7`. Sur sa tête validée, les validateurs ciblés ont passé : eau 30, chaîne minérale 85, papeterie 19, construction chanvre-chaux/nettoyage/mur/bâtisseurs 27+30+24, ravitaillement 27, quarantaine 95, traitement combustible 60, réparation concasseur 79, procédures four/slaker/broyeur 190, préventif quatre machines 76. La même CI a exécuté Vitest complet (60 fichiers, 357 réussis, 4 ignorés), TypeScript strict, build production Netlify et smoke HTTP/SPA. Les détails sont dans `CHECKS.md`.

Limites non certifiées : GPU matériel/WebGPU matériel, Firefox, déploiement Netlify hébergé et performances sur GPU physique.
 
## P0 — Preview.37 : fin de boucle du combustible et résilience four

- Chaîne de test segmentée champ réel → poussière profilée → auto-supply → transport A* → buffer four → batch cuisson sans fixtures d'items, avec JSON snapshot entre les segments si nécessaire.
- Politique de stock tampon combustible bas/haut : à valider au-delà du test de chaîne actuel.
- Les étapes quarantaine/séchage/re-mesure/compost/rejet physique du combustible sont implémentées pour les sources authorées de Basse-Rive. Restent la découverte multi-région et le lavage/regrading générique, qui n'existent pas.
- La reprise de work order après panne mécanique est testée pour le concasseur et les procédures multipièces; manque encore une matrice complète d'interruptions eau/combustible/route pour toutes les stations.
- Le plancher de 1 500 ml du puits et le tampon aval de 500 ml du mélangeur sont implémentés. L'arbitrage hydrique global et le circuit fermé de réutilisation restent à développer.

# Backlog vivant — Ganja Dynasty

## P0 — valider le moteur cible
- [x] Dépendances reproductibles / `npm ci` vérifiés en CI sur la branche de migration.
- [x] Vitest complet, TypeScript strict, build production Netlify et smoke HTTP/SPA validés par le run `49316008638` le 14 décembre 2026; revalider à chaque nouveau commit.
- [ ] Firefox/Chrome : WebGPU, WebGL2 fallback, device refusé, perte/restauration de contexte, démontage/remontage.
- [ ] Contrôle visuel du ciel, IBL, AGX, roughness, normal maps et ombres en Low/Balanced/High.
- [ ] Benchmark identique Three/R3F vs PlayCanvas sur la GTX 980 et machine moderne, mêmes PNJ, scène, caméra, durée, viewport.
- [ ] Confirmer DPR réel/cible, p50/p95, draw calls, triangles, géométries, textures et mémoire.

## P0 — monde / fiabilité
- [ ] Terrain heightfield/chunks de la vraie région, relief, chemins intégrés et LOD/HLOD.
- [ ] Audit propriété/disposal GPU par quartier et retour stable après transitions aller-retour.
- [ ] Adapter physique indépendant de R3F; comparer Rapier standalone et Ammo avant choix.
- [ ] Intégrer routes, points d'accès, colliders, charrettes et navmesh sans régression.
- [ ] Reproduire et traiter le refus intermittent de contexte WebGL/WebGPU.

## P1 — village autonome
- [ ] Bâtiments décrits par postes, capacités, recettes, intrants/sorties, horaires et points d'accès.
- [ ] Planificateur tâches par priorité, compétences, disponibilité, trajet, outils et manutention.
- [ ] Réserver stock/intrants et places de sortie avant exécution; libérer les réservations expirées.
- [ ] Tests longues journées, interruptions, absentéisme, congestion, bâtiments inaccessibles et routes coupées.
- [ ] Simulation low-frequency hors écran sans rendre les meshes.

## P1 — agriculture et chanvre
- [x] Conserver la fibre et la poussière de teillage comme lots physiques; expédier la poussière par fret alloué et la consommer par la papeterie avec la chènevotte agrégée.
- [ ] Migrer atomiquement le compostage (`circularCycle`) vers le ledger avant de déplacer la chènevotte dans le stock physique.
- [x] Ajouter la papeterie physique tow → pâte humide → feuilles A4/chutes avec eau ItemEntity, profil pâte/papier, bilan de perte et marché vide — preview.31.
- [ ] Examiner séparément les stocks/consommateurs/export du ledger papier historique et planifier une migration transactionnelle sans fusion ni double comptage.
- [ ] Parcelles polygonales/splines, rotations, semences, sol, fertilité, météo, saisons et calendrier cultural.
- [ ] Labour, semis, désherbage, irrigation, récolte, qualité et pertes.
- [ ] Compost, fumier, paillage et amendements en boucle matière : maturation/retournement/quarantaine et eau physique/hydratation v25–26 ; restent les travailleurs PNJ, le rebut sécurisé des lots contaminés de compost et la distribution multi-région. Le rejet des lots de combustible du four est un flux séparé et déjà physique.
- [ ] Travailleur agricole autonome, outils, stockage champ, charrette et transport.
- [x] Déployer la ligne tiges → fibres → fil → cordage et la branche tow → papier A4 physique — preview.31.
- [x] Ajouter la chaîne physique chènevotte → blocs chanvre-chaux et la pose transactionnelle d’une cloison 4×2 avec huit ItemEntity curés — preview.32–33 ; pas de miroir ledger.
- [x] Construire la première chaîne minérale physique : gisement fini, mineur/pioche, concassage, four consommant poussières de chanvre, extinction à l’eau réelle, broyage, bilan CO₂ et livraison du liant grade A — preview.35. Reste à faire : énergie, météo, contrôle de résistance, extinction robuste et scénario monolithique tout-automatique.
- [x] Développer les bâtisseurs PNJ autonomes pour la cloison échantillon : réservation blocs/sockets, portage réel, A*, pose, progression et reprise — preview.34. Reste à faire : pauses, décès/absence, outils et réaffectation multi-chantiers.
- [ ] Étendre le chantier à des bâtiments multi-modules : fondations, murs, poteaux, charpente, planchers, ouvertures, toiture, réparations/démolition et contrôle des accès.
- [ ] Achever les chaînes fibre → textile, panneaux/isolation, fines → consommateur compost contrôlé, et énergie/maintenance des ateliers.
- [ ] Lots physiques : origine, quantité, grade, humidité fictive, profil qualité, dates, propriétaire et statut.
- [ ] CBD fictif : analyses, étiquetage, traçabilité, licences et conformité variable par territoire. Ne pas présenter les données de jeu comme conseil légal/médical réel.

## P2 — art/immersion
- [ ] Remplacer assets procéduraux de la preview par bâtiments et végétation haute fidélité créés/importés avec licences validées.
- [ ] Rig commun habitants, cycles de locomotion et travail, vêtements/atlas, accessoires et LOD.
- [ ] Variations saisonnières, météo, vent végétation, eau, VFX, particules, lumières intérieures.
- [ ] Audio spatial : ambiances par zone, pas, outils, ateliers, météo, mixage et occlusion.
- [ ] Terrain PBR, lightmaps/bakes statiques et intérieur sélectionné.
- [ ] Animation de jour/nuit synchronisée avec l'horloge de simulation.

## P2 — navigation et streaming
- [ ] Benchmark Navcat vs Recast/Detour (navmesh, requêtes, foule, coût startup, mémoire, sérialisation).
- [ ] Garder A* comme fallback et oracle; versionner les navmeshes.
- [ ] Instancing de végétation/props, batching par chunk/matériau, culling spatial.
- [ ] Cache hors-ligne CacheStorage/PWA versionné et activation update sans perte de save.

## P1 — marchés et besoins des foyers
- [x] Séparer le comptoir alimentaire/chanvrier du magasin de biens non alimentaires ; stocks indépendants et stock initial vide.
- [x] Prix entiers qualité/saison, historique transactionnel, portefeuille foyer partagé et achat autonome A* avec livraison de l'ItemEntity exact dans un coffre physique.
- [x] Projeter le nouvel étal, les coffres et le terminal HUD à partir des seuls contenus physiques.
- [ ] Ajouter les vrais work orders et les flux de production d'outils, vêtements, textile, matériaux et produits dérivés pour alimenter le catalogue sans stock fictif.
- [ ] Développer les besoins d'entretien/remplacement, durabilité, tailles, saisonnalité des vêtements et budgets de foyer.

## P1 — commerce global
- [ ] Étendre l'export physique unique de toile à des contrats multi-matières/multi-acheteurs pour les seuls stocks ledger-backed.
- [ ] Ajouter demande, qualité, échéance, fret, réception, transfert de propriété, règlement et frais/taxes; aucune création de stock/argent.
- [ ] Simuler relations entre marchés et régions par des commandes déterministes, délais et capacités documentés.

## P2 — production
- [ ] Compression GLB / meshopt / Draco / quantification sur copies non destructives.
- [ ] Textures KTX2/Basis pour VRAM et poids; préserver sources et comparer rendu.
- [ ] Build/test Netlify reproductible, diagnostics F3/F8 et capture de benchmark normalisée.


## P1 — carrière et construction physique
- [ ] Tester la chaîne complète d'approvisionnement de bout en bout sans fixture : récolte → poussières de décortication → transport combustible → four → extinction → broyage → palette mélangeur → production bloc → chantier → pose.
- [ ] Ajouter bilan énergétique, consommation/stockage du combustible et météo ; l'entretien physique du concasseur/four/slaker/broyeur est désormais présent à Basse-Rive, mais reste à étendre aux autres régions et à plusieurs mécaniciens.
- [ ] Développer fondations, soubassements, poteaux, linteaux, charpente, planchers, ouvertures, toiture et intérieurs avec sockets persistants.
- [ ] Ajouter interruption, réaffectation, décès/absence, outils, récupération, démolition et réparation pour les chantiers multi-bâtiments.
- [ ] Tester résistance, durabilité, qualité et exigences constructives sans appeler les grades internes des certifications.
