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
- [ ] Construire une chaîne minérale réelle : extraction de calcaire physique, transport, combustible/énergie, four, rendement, pertes/émissions documentées et production de liant hydraulique.
- [ ] Développer les bâtisseurs PNJ autonomes : plan de travail, réservation de blocs/outils, portage physique, A*, pose, progression, pauses, blocages, reprise et réaffectation.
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
