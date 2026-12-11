# Systèmes à préserver pendant le développement

| Domaine | Source dominante | Contrat à préserver |
|---|---|---|
| Version / runtime | `package.json`, `src/main.tsx` | une seule version de release dans les fichiers runtime et les audits |
| Sauvegarde | `src/systems/save/saveGame.ts` | migrations explicites, `SAVE_VERSION=14`, compatibilité anciennes données |
| Simulation | `src/simulation/simulationClock.ts` | pas fixe/horloge de jeu distincts du rendu |
| Navigation | `localPedestrianNavigation.ts`, `roadRouting.ts`, `worldNavigation.ts` | chemins dans obstacles, entrées libres, cache invalidé sur topologie |
| Routes | `roadNetwork.ts`, `roadGeometry.ts`, `roadJunctionGeometry.ts` | 40 nœuds / 49 segments / connectivité et accès bâtiments |
| Emploi | `villageEmployment.ts`, `npcRoutines.ts` | capacité de poste, compétences, affectations, horaires, pauses, trajet et états de travail |
| Production | `workshopOrders.ts`, `workshopProduction.ts`, `workshopLedgerBridge.ts` | réservations et ordres persistants, idempotence, pas de sortie physique fantôme |
| Ledger | `materialLedger.ts`, `materialLots.ts` | ne pas confondre affichage agrégé et quantité physiquement disponible |
| Expédition | `regionalExports.ts`, `shipmentMotion.ts`, `trade.ts` | réservation, charge, destination, livraison et transaction |
| Assets | `worldAssetManifest.ts`, `preloadGameAssets.ts` | même URL et même clé Drei; ownership/disposal explicites |
| Diagnostics | `gameDiagnostics.ts`, `PerformanceProbe.tsx` | logs exportables, distinguer temps JS mesuré et compteurs renderer |

Toute évolution qui modifie un contrat doit ajouter ou mettre à jour un test ciblé et une note de migration.
