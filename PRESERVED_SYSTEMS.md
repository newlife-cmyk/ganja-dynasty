# Systèmes à préserver pendant le développement

| Domaine | Source dominante | Contrat à préserver |
|---|---|---|
| Version / runtime | `package.json`, `src/main.tsx`, `src/ui/App.tsx` | preview13; PlayCanvas uniquement route opt-in; legacy renderer par défaut jusqu'à acceptation |
| Sauvegarde | `src/systems/save/saveGame.ts` | `SAVE_VERSION=14`; migration explicite, compatibilité anciennes données |
| Simulation | `src/simulation/simulationClock.ts` | horloge/tick indépendant du rendu; pas de simulation dans RAF |
| Navigation | `localPedestrianNavigation.ts`, `roadRouting.ts`, `worldNavigation.ts` | chemins dans obstacles, entrées libres, cache invalidé sur topologie |
| Routes | `roadNetwork.ts`, `roadGeometry.ts`, `roadJunctionGeometry.ts` | connectivité et accès bâtiments, pas de collision invisible |
| Emploi | `villageEmployment.ts`, `npcRoutines.ts` | capacité de poste, compétences, affectations, horaires, pauses, trajet et états de travail |
| Production | `workshopOrders.ts`, `workshopProduction.ts`, `workshopLedgerBridge.ts` | réservations et ordres persistants, idempotence, pas de sortie physique fantôme |
| Ledger | `materialLedger.ts`, `materialLots.ts` | ne pas confondre affichage agrégé et quantité physiquement disponible |
| Expédition | `regionalExports.ts`, `shipmentMotion.ts`, `trade.ts` | réservation, charge, destination, livraison et transaction |
| Assets historiques | `worldAssetManifest.ts`, `preloadGameAssets.ts` | clé URL et cache Drei cohérents; ownership/disposal explicites |
| Assets PlayCanvas | `src/engine/playcanvas/PlayCanvasWorldRuntime.ts` | 36 maps PBR + GLB; propriétaires/ressources GPU explicites; ne pas mélanger lifecycle Three et PlayCanvas |
| Diagnostics | `gameDiagnostics.ts`, `PerformanceProbe.tsx` | distinguer temps JS mesuré, compteurs renderer et backend GPU |

Toute évolution qui modifie un contrat doit ajouter ou mettre à jour un test ciblé et une note de migration. Le renderer ne crée jamais de stock, emploi ou transaction.
