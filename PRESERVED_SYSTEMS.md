# Systèmes et invariants à préserver

Ce document décrit les contrats qui restent actifs pendant les évolutions. Les preuves et dates de changement sont dans `GIT_HISTORY.md`; il ne faut pas en faire un journal par version.

| Domaine | Sources dominantes | Invariants à préserver |
|---|---|---|
| Version / runtime | `package.json`, `src/main.tsx`, `src/ui/App.tsx` | Three.js/R3F/Rapier par défaut; PlayCanvas opt-in jusqu'à acceptation ADR 0004. |
| Sauvegarde | `src/systems/save/saveGame.ts` | `SAVE_VERSION=14`; migration explicite et additive; ne pas reseeder les items perdus/consommés. |
| Simulation | `src/simulation/simulationClock.ts`, `src/simulation/physicalWorld*` | Tick indépendant du rendu; transactions idempotentes; pas de simulation dans RAF/useFrame. |
| Navigation | `localPedestrianNavigation.ts`, `roadRouting.ts`, `worldNavigation.ts` | A* respecte obstacles, entrées et réservations; graphe routier connecté; fallback préservé. |
| Emploi / PNJ | `villageEmployment.ts`, `npcRoutines.ts`, schedulers physiques | Capacités, compétences, affectations, horaires, tâches et trajets persistants. |
| Production | `workshopOrders.ts`, `workshopProduction.ts`, `workshopLedgerBridge.ts` | Intrants réservés, ordres persistants, production au tick, sortie dans buffer; aucune sortie fantôme. |
| Stock / ledger | `materialLedger.ts`, `materialLots.ts`, `physicalWorldCore.ts` | Distinguer stock agrégé et quantité réellement disponible; identité unique des ItemEntity. |
| Marchés / foyers | `physicalHempCommerce.ts`, `physicalHouseholdFood.ts`, `physicalHouseholdGoods.ts` | Pas d'offre sans stock réel; paiement au moment autorisé; même ItemEntity transporté au coffre. |
| Filières chanvre | `physicalAgriculture.ts`, `physicalHemp*`, `physicalOrganicCompost.ts` | Conservation matière, profils mesurés, qualité des lots, eau et coproducts traçables. |
| Industrie calcaire | `physicalLimeIndustry.ts`, `physicalIndustrialMaintenance.ts`, `physicalLimeDiagnostics.ts` | Dépôt de carrière fini, buffers finis, combustible qualifié, eau partagée, maintenance avec pièces/outils physiques; HUD diagnostic read-only. |
| Rendu / assets | `worldAssetManifest.ts`, `preloadGameAssets.ts`, `src/engine/playcanvas` | Ownership/disposal GPU explicite; cache cohérent; aucun mélange de lifecycle Three et PlayCanvas. Cycle de vie device, fallback, recovery et parité suivis par `skills/engine-runtime-device-and-renderer-parity/SKILL.md`. |
| Diagnostics | `gameDiagnostics.ts`, `PerformanceProbe.tsx`, `physicalLimeDiagnostics.ts` | Distinguer mesures réelles, données historiques et sous-systèmes non instrumentés. |

## Migration progressive du backend physique

Le noyau `PhysicalWorldState` est connecté au store, aux sauvegardes v14 et aux projections de la verticale Basse-Rive. Il couvre notamment transport de pièces et ressources, postes de travail, marché, repas, compost, filières chanvre, construction et ligne de chaux. La migration n'est pas universelle : une partie du ledger, inventaire, PNJ et certains marchés conservent des systèmes historiques. Ces systèmes ne doivent pas être supprimés tant que tous leurs consommateurs, tests, imports dynamiques et données de sauvegarde n'ont pas été cartographiés.

## Transport et propriété

- Un item conserve le même identifiant lorsqu'il passe du stock au transporteur, au buffer et au destinataire. Les enfants de stack sont créés uniquement par le dispatcher dans un split normal et traçable.
- Les transports utilisent les demandes, réservations et transactions du backend; ne pas créditer directement un stock par le rendu ou par un scheduler UI.
- Les paniers privés non vides ne sont pas réaffectés à un autre résident. Le worker doit restituer outils et contenants réutilisables avant de terminer son job.

## Règle de nettoyage

Aucun module legacy n'est supprimé sur la seule base d'un graphe d'import statique. Vérifier les points d'entrée dynamiques, tests Vitest, validateurs, outils, sauvegardes, références de skills et chargements de contenu. Garder les systèmes utiles; supprimer les doublons documentaires et sorties générées obsolètes avant de supprimer du gameplay.


## Outillage IA et reprise

Le système opératoire des agents est versionné directement dans `ai/production-control/`. Les Skills méta hôte sous `.agents/skills/` orchestrent les 40 Skills métier sans dupliquer leurs contrats. `MEMORY.md`, `NEXT_TASK.md`, `skills/TASK_ROUTING.json` et `skills/ACTIVE_TASK.json` restent chacun l'unique source de vérité de leur rôle.
