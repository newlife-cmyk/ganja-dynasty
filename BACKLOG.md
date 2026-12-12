## Livré — preview.39

- Quarantaine des poussières de combustible pour le four à chaux de Basse-Rive : filtres de qualité, buffer physique fini, acheminement A*, identité/provenance, événements et audit persistants, HUD/projection.
- Les recommandations `dry`, `reject` et `compost` sont des décisions enregistrées uniquement ; les lignes de traitement correctif ne sont pas encore implémentées.

## Prochaines priorités — preview.40

1. Ajouter les flux correctifs réels de quarantaine : séchage des lots humides, tri/lavage selon profil, rebut sécurisé et compostage uniquement des matières compatibles ; les lots restent bloqués jusqu'à une nouvelle mesure conforme.
2. Ajouter panne/maintenance/reprise des ateliers concasseur, four, extincteur et broyeur (état machine persistant, outils/pièces, coûts, buffers pleins, interruption de route, reprise après JSON save/load, aucun double débit).
3. Tester sous charge la compétition entre puits, compost, papeterie, slaker et mélangeur ; allocations atomiques et planchers de réserve par usage.
4. Étendre les gisements/fours à plusieurs zones et prioriser l'approvisionnement par demande, distance et spécialisation d'ouvrier.
5. Étendre la construction au-delà du mur 4×2 : fondations, sockets d'ouverture, poteaux/poutres, planchers, charpente et toiture ; pose réelle des objets physiques et reprise après sauvegarde.
6. Quand les dépendances reproductibles sont restaurées, exécuter Vitest, Vite/Netlify et une session navigateur/WebGL réelle.

## P0 — Preview.37 : fin de boucle du combustible et résilience four

- Chaîne de test segmentée champ réel → poussière profilée → auto-supply → transport A* → buffer four → batch cuisson sans fixtures d'items, avec JSON snapshot entre les segments si nécessaire.
- Stock tampon combustible bas/haut et politique d'arrêt/reprise du four.
- Quarantaine réelle des poussières humides, contaminées, sans profil ou PCI bas, avec destination de tri/séchage/rebut au lieu de suppression.
- Reprise des work orders de cuisson/extinction après manque d'eau/combustible, panne ou route coupée; tests anti double-consommation.
- Réservations hydriques atomiques entre compost, papeterie, slaker et mélangeur.

# Backlog vivant — Ganja Dynasty

## P0 — valider le moteur cible
- [ ] Installer les dépendances et créer/verrouiller `package-lock.json`; passer local/Netlify en `npm ci`.
- [ ] TSC/Vite, Vitest ciblé/complet, build Netlify sur preview.15.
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
- [ ] Compost, fumier, paillage et amendements en boucle matière : maturation/retournement/quarantaine et eau physique/hydratation v25–26 ; restent les travailleurs PNJ, le rebut sécurisé et la distribution multi-région.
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
- [ ] Ajouter bilan énergétique, consommation/stockage du combustible, météo et entretien du four ; préserver les limites de ressource et les files d'attente.
- [ ] Développer fondations, soubassements, poteaux, linteaux, charpente, planchers, ouvertures, toiture et intérieurs avec sockets persistants.
- [ ] Ajouter interruption, réaffectation, décès/absence, outils, récupération, démolition et réparation pour les chantiers multi-bâtiments.
- [ ] Tester résistance, durabilité, qualité et exigences constructives sans appeler les grades internes des certifications.
