# Systèmes à préserver pendant le développement

| Domaine | Source dominante | Contrat à préserver |
|---|---|---|
| Version / runtime | `package.json`, `src/main.tsx`, `src/ui/App.tsx` | preview.15; PlayCanvas uniquement route opt-in; legacy renderer par défaut jusqu'à acceptation |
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

## Items physiques et interactions — migration progressive

- Inventaire de BUD v14 (`id + count`), ledger partiel et module de lots isolé restent les sources historiques actuelles. Ne pas les remplacer tous ensemble.
- Toute verticale migrée doit établir une source autoritaire unique, transférer des IDs stables et préserver la compatibilité des autres consommateurs.
- Le même item/lot doit être traçable du sol ou du dépôt au conteneur, au PNJ, à la machine, au cargo, au marché puis au destinataire. Une projection graphique n'est pas une seconde copie.
- La première migration prescrite est `ferraille → kit de réparation → relais` dans `NEXT_TASK.md`.

## Backend items preview.15 (prototype à préserver sans surdéclarer)

`src/simulation/physicalWorldCore.ts` et `physicalWorldCommands.ts` sont des modules TypeScript purs isolés : transferts, dépôt au sol, consommation, installation, réservations, work orders `start/cancel/complete`, usure d'outils et capacité de sortie réservée. Les contrôles headless dédiés passent (50 + 142 assertions). Ils ne sont pas intégrés au store/save/PNJ/renderer ; ne pas les présenter comme une migration complète. La verticale doit les adapter en conservant les systèmes métiers vérifiés.
