# Backlog vivant

## P0 — fiabilité et performance
- [ ] Valider en navigateur la réconciliation `renderer.getPixelRatio()` ↔ `targetPixelRatio` ajoutée en preview.11 ; journaliser les écarts persistants.
- [ ] Expliquer la croissance `renderer.info.memory.geometries` au chargement PNJ/bâtiments ; propriété et disposal des objets par zone.
- [ ] Reproduire et traiter l'échec intermittent de création WebGL sur Firefox/Windows.
- [ ] Comparer des parcours F3 identiques avant/après et conserver les captures brutes.
- [ ] Ajouter un `package-lock.json` validé et passer les installations Netlify/locales à `npm ci`.
- [ ] Benchmark InstancedMesh/BatchedMesh pour props répétitifs et habitants à distance.

## P1 — village autonome
- [ ] Décrire chaque bâtiment par postes, capacités, recettes, intrants, sorties, horaires et points d'entrée.
- [ ] Planificateur de tâches avec priorité, compétences, disponibilité, trajet, outils, besoin de manutention.
- [ ] Réserver stock/intrants et places de sortie avant exécution ; débloquer proprement les réservations expirées.
- [ ] Tests de longues journées simulées, interruptions, absence, maladies/pauses, bâtiments bloqués, route coupée.
- [ ] Simuler hors écran par ticks économiques plus lents sans rendre les meshes.

## P1 — agriculture chanvre
- [ ] Dessin de parcelles polygonales/splines et collisions/accessibilité.
- [ ] Sol, drainage, pH abstrait, fertilité, météo, saisons et calendrier cultural.
- [ ] Rotation par familles, repos, cultures associées, semences et qualité variétale fictive.
- [ ] Travail du sol, semis, désherbage, irrigation, récolte et perte.
- [ ] Compost, fumier, paillage et amendement bouclent les matières.
- [ ] Travailleur agricole autonome, outils, stockage champ et chariot.

## P1 — chaîne valeur chanvre/CBD
- [ ] Lots physiques : origine, quantité, grade, humidité fictive, profil de qualité, dates, propriétaire et statut.
- [ ] Flux tige → rouissage/traitement → fibre → fil → textile / corde ; chènevotte → béton/isolation ; graines → huile/alimentation ; biomasse → compost/énergie.
- [ ] Produits CBD fictifs : contrôle de lot, analyse, étiquetage, traçabilité, certification et conformité par territoire.
- [ ] Laboratoire/science avec coûts, recherche, compétences et délais, sans présenter les valeurs comme un conseil légal ou médical réel.
- [ ] Sous-produits, pertes et déchets valorisables ; aucune quantité créée hors transaction.

## P2 — monde et mobilité
- [ ] Bench Navcat vs Recast Navigation JS/Detour (navmesh, requêtes, foule, mémoire, build startup, sérialisation).
- [ ] Adapter à l'A* existant avec fallback et versionning de navmesh.
- [ ] Transport hippomobile/chariots et capacité route/stockage.
- [ ] Streaming de chunks monde et états distants peu coûteux.

## P2 — qualité de production
- [ ] Compression GLB / meshopt / Draco / quantification sur copie et mesures visuelles.
- [ ] Textures KTX2/Basis pour VRAM et poids de téléchargement ; garder sources PNG.
- [ ] Système audio : ambiances zonées, pas, outils, ateliers, météo, musique originale, mixage/occlusion.
- [ ] Service worker/CacheStorage offline et mise à jour proposée uniquement après sauvegarde.
- [ ] Profiling navigateur CPU/GPU avec scénarios reproductibles.
