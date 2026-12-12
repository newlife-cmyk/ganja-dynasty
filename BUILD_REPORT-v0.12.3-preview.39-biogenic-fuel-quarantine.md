# Build report — Ganja Dynasty v0.12.3-preview.39

## Résumé

Preview.39 ajoute une quarantaine physique, persistante et traçable pour les poussières de décortication de chanvre non conformes à la recette du four à chaux. Les lots ne sont ni consommés ni re-étiquetés : un résident les transporte vers un `ContainerEntity` de quarantaine fini, et l'état qualité est conservé dans `PhysicalLimeIndustryState`.

## Implémentation

- `classifyPhysicalLimeFuelForKiln` applique les seuils de la recette du four : type `hemp-decortication-dust`, matière sèche minimale 24 g, humidité maximale 15 %, contamination maximale 5 000 ppm et PCI minimal 12 MJ/kg.
- Motifs persistés : profil absent/invalide, mauvais type de combustible, excès d'humidité, contamination excessive, matière sèche insuffisante ou PCI trop faible.
- Dispositions suggérées : séchage, rebut ou compostage. Elles restent des recommandations ; aucune action corrective n'est simulée par cette version.
- `basse-rive-lime-fuel-quarantine` est un conteneur physique vide à capacité finie (24 kg, 24 L, 48 emplacements), positionné dans le yard industriel et inclus dans les obstacles de navigation.
- `buildPhysicalLimeFuelQuarantinePlan` examine les poussières présentes dans la sortie du décorticateur et l'entrée du four, crée des demandes au dispatcher existant et respecte les réservations et capacités.
- `syncPhysicalLimeFuelQuarantineRecords` persiste le job, l'identité de l'item, l'item source, les conteneurs source/destination, le motif, la recommandation, le propriétaire éventuel, les ticks, la version, l'état et la raison de blocage bornée.
- Événements idempotents : `BiogenicFuelQuarantineRegistered`, `BiogenicFuelQuarantined`, `BiogenicFuelQuarantineBlocked`.
- L'automation orchestre la planification et la synchronisation au tick autoritaire. Le HUD et `GreenDistrict` projettent les enregistrements et le buffer physique sans modifier la simulation.
- Migration additive idempotente : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` inchangés.
- Skills : profil `lime-material-quality-resilience`, 18 skills canoniques et 22 modules sources chargés avec références/exemples. Le dépôt valide 39 skills canoniques, 60 modules du pack fourni et le reçu actif complet.

## Validation exécutée

| Contrôle | Résultat |
|---|---:|
| Quarantaine combustible chaux | 95 assertions |
| Industrie carrière / four | 117 |
| Intégration complète champ → liant local | 81 |
| Champ → combustible livré au four | 44 |
| Filière tiges chanvre (récolte, fibres, graines, papier et construction) | 252 |
| Construction chanvre-chaux | 27 |
| Mur physique | 30 |
| Ouvriers bâtisseurs | 24 |
| Compost | 33 |
| Gestion maturation / contamination compost | 26 |
| Eau compost | 22 |
| Ouvriers compost | 37 |
| Agriculture | 47 |
| Store agriculture | 41 |
| Chaîne graines | 33 |
| Papeterie | 19 |
| Marché chanvrier | 39 |
| Monde physique core | 50 |
| Commandes physiques | 143 |
| Scheduler transport | 11 |
| Ravitaillement atelier | 27 |
| Nourriture foyers | 142 |
| Store repas | 37 |
| Pose repas PNJ | 105 |
| Achats autonomes foyers | 39 |
| Biens foyers / store | 55 + 21 |
| TypeScript strict simulation | PASS |
| Contrat version | 5/5 |
| Reconstruction TS/TSX | 2 190 assertions, 181 fichiers transpilés |
| PlayCanvas migration | 42/42 |
| Assets | 36 textures PBR et 4 GLB présents/valides |
| Skills | 39 canoniques, pack 60/60, profil et reçu complets |
| Documentation | 475 liens locaux valides / 395 fichiers Markdown |

Les suites plus longues ont été relancées individuellement lorsqu'un enchaînement groupé a dépassé la fenêtre du runner. Les résultats ci-dessus correspondent aux exécutions isolées réussies.

## Limites explicitement conservées

- Le test Vitest complet n'a pas été exécuté avec succès (`vitest` absent dans l'environnement).
- `npm run build` / build Vite-React n'est pas validé : dépendances applicatives et types manquants, notamment Zustand, React, Three.js, Vite et plugin React.
- Aucun test réel navigateur/WebGL ou déploiement Netlify n'est revendiqué. Les contrôles PlayCanvas, assets et transpilation ciblée ne remplacent pas un build/runtime.
- Les dispositions séchage/rebut/compost sont des recommandations persistées, sans flux de traitement correctif implémenté.
- La surveillance automatique concerne actuellement la sortie du décorticateur et l'entrée du four de Basse-Rive ; elle n'est pas encore globale à toutes les biomasses/villages.

## Git et sauvegardes

- Branche : `feature/playcanvas-engine-migration-preview14`.
- Version package/runtime : `0.12.3-preview.39`.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` conservés.
- Le contrôle `check:physical-lime-fuel-quarantine` est inclus dans `check:all` et `check:lime-preview39`.
