# Historique Git consolidé — Ganja Dynasty

> Snapshot généré le 2026-12-13T15:47:06.432Z. Branche active : `feature/playcanvas-engine-migration-preview47-netlify-build-repair`.
> Tous les commits accessibles par les références Git au moment de cette génération sont listés ci-dessous, dans l’ordre chronologique, avec leur SHA complet, parent(s), auteur, date, décorations et statistiques de fichiers.
> `.git` demeure la source de vérité pour le graphe complet, les objets, les diffs et les reflogs. Ce fichier est un export texte consultable; le commit qui enregistre une mise à jour de ce fichier ne peut pas contenir son propre SHA dans son contenu, et apparaîtra dans la génération suivante.

## Références Git (4)

```text
f99d321af735a84b4351b98eb060d7e4f15d0df9 refs/heads/feature/playcanvas-engine-migration-preview45
dd2541b0f758755eb5ec536c5c6bb20e9be7d39b refs/heads/feature/playcanvas-engine-migration-preview46
f44651bb39b695d7949fc6a7309e8b3d2b4a1112 refs/heads/feature/playcanvas-engine-migration-preview47-netlify-build-repair
e224f6c618fb39ec6ac471c70e2b3d8e37aa93b6 refs/heads/main
```

## Commits (57, chronologiques)

### cf80fe8 — feat: preload playable session and establish project memory

- SHA : `cf80fe872be1ad5b6e4d0a28ae3975dad5d82acb`
- Date : 2026-12-11T03:09:29Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : (racine)

```text
 .gitattributes                                     |    7 +
 .gitignore                                         |   14 +
 .nvmrc                                             |    1 +
 AAA_REMAINING_TASKS.md                             |   34 +
 AGENTS.md                                          |   35 +
 AI_HANDOFF.md                                      |   20 +
 ARCHITECTURE.md                                    |   50 +
 BACKLOG.md                                         |   44 +
 ...0.12.3-preview.11-preload-and-project-memory.md |   78 ++
 CHECKS.md                                          |   48 +
 DEV-WORKFLOW.md                                    |   31 +
 LANCER-JEU.bat                                     |   36 +
 LANCER-JEU.sh                                      |    7 +
 MEMORY.md                                          |   58 +
 NEXT_TASK.md                                       |   21 +
 PRESERVED_SYSTEMS.md                               |   17 +
 PROJECT_AUDIT.md                                   |   39 +
 README.md                                          |   62 +
 RELEASE_NOTES-v0.12.3-preview.11.md                |   20 +
 SKILLS_REFERENCE.md                                |   19 +
 TECHNICAL_RISKS.md                                 |   21 +
 docs/README.md                                     |   34 +
 docs/adr/0001-preserve-browser-engine-stack.md     |   13 +
 docs/adr/0002-preload-entire-playable-session.md   |   13 +
 .../0003-navigation-adapter-before-replacement.md  |   10 +
 docs/ai/AGENT_SKILLS_FORMAT.md                     |   32 +
 docs/architecture/adaptive-world-simulation.md     |   35 +
 docs/architecture/current-system-map.md            |   44 +
 docs/architecture/hemp-industrial-value-chain.md   |  140 +++
 .../architecture/material-lots-and-traceability.md |  207 +++
 .../architecture/regional-economy-and-contracts.md |   95 ++
 docs/architecture/regional-exports.md              |   37 +
 .../architecture/regulatory-science-and-biotech.md |   61 +
 docs/architecture/simulation-world-bridge.md       |  237 ++++
 docs/architecture/visual-world-and-assets.md       |   70 ++
 .../architecture/physical-workshop-batches.md      |   72 ++
 docs/archive/build-reports/BUILD_REPORT-v0.11.0.md |   47 +
 docs/archive/build-reports/BUILD_REPORT-v0.12.0.md |  105 ++
 .../BUILD_REPORT-v0.12.1-preview.1.md              |  117 ++
 .../BUILD_REPORT-v0.12.2-preview.1.md              |   91 ++
 .../BUILD_REPORT-v0.12.2-preview.2.md              |   95 ++
 .../BUILD_REPORT-v0.12.2-preview.4.md              |   98 ++
 .../BUILD_REPORT-v0.12.3-preview.1.md              |  120 ++
 ...-v0.12.3-preview.10-performance-optimization.md |   55 +
 .../BUILD_REPORT-v0.12.3-preview.2.md              |  115 ++
 .../BUILD_REPORT-v0.12.3-preview.3.md              |   21 +
 .../BUILD_REPORT-v0.12.3-preview.5-devtools.md     |   45 +
 .../BUILD_REPORT-v0.12.3-preview.5.md              |   37 +
 .../BUILD_REPORT-v0.12.3-preview.6-navigation.md   |   65 +
 ...EPORT-v0.12.3-preview.7-autonomous-workforce.md |   37 +
 ...D_REPORT-v0.12.3-preview.8-netlify-bootstrap.md |   22 +
 ...UILD_REPORT-v0.12.3-preview.9-typescript-fix.md |   11 +
 docs/archive/design/MASTERPROMPT-legacy.md         |  196 +++
 .../design/v0.12.0-recruitment-and-autonomy.md     |  142 +++
 docs/archive/legacy-skills/00-engine-setup.md      |   13 +
 docs/archive/legacy-skills/01-camera.md            |    6 +
 docs/archive/legacy-skills/02-animation.md         |   51 +
 docs/archive/legacy-skills/03-player-controller.md |   39 +
 docs/archive/legacy-skills/04-npc-ai-dialogues.md  |   10 +
 docs/archive/legacy-skills/05-quests-reputation.md |    8 +
 .../archive/legacy-skills/06-inventory-crafting.md |   12 +
 docs/archive/legacy-skills/07-combat-nonlethal.md  |    6 +
 docs/archive/legacy-skills/08-ui-hud.md            |   10 +
 docs/archive/legacy-skills/09-save-load.md         |   25 +
 docs/archive/legacy-skills/10-audio.md             |    6 +
 docs/archive/legacy-skills/11-world-design.md      |    6 +
 .../legacy-skills/12-performance-optimization.md   |   25 +
 docs/archive/legacy-skills/13-asset-pipeline.md    |   31 +
 docs/archive/legacy-skills/14-qa-testing.md        |   21 +
 docs/archive/legacy-skills/15-world-economy.md     |   20 +
 docs/archive/legacy-skills/16-npc-personality.md   |   15 +
 docs/archive/legacy-skills/17-hemp-industries.md   |   21 +
 docs/archive/legacy-skills/18-village-life.md      |   15 +
 .../legacy-skills/19-character-art-direction.md    |   43 +
 docs/archive/legacy-skills/20-world-scale-audit.md |   44 +
 .../legacy-skills/21-ai-engineering-contract.md    |  491 ++++++++
 .../legacy-skills/22-village-architecture.md       |   34 +
 .../legacy-skills/23-cottage-collision-geometry.md |   20 +
 .../legacy-skills/24-bud-face-eye-assembly.md      |   36 +
 .../legacy-skills/25-bud-botanical-detail.md       |   41 +
 .../legacy-skills/26-bud-facial-expression.md      |   26 +
 .../27-bud-hoodie-and-safe-zone-transition.md      |   22 +
 .../legacy-skills/28-city-stability-scale-audit.md |   22 +
 .../legacy-skills/29-town-lod-ground-collisions.md |   19 +
 .../30-city-render-and-workshop-proxies.md         |   21 +
 docs/archive/legacy-skills/30-shoulder-arm-rig.md  |   17 +
 .../31-startup-resilience-and-asset-fallback.md    |   16 +
 .../32-runtime-startup-and-recovery.md             |   30 +
 .../legacy-skills/33-foliage-and-npc-textiles.md   |    8 +
 docs/archive/legacy-skills/circular-economy.md     |   25 +
 docs/archive/legacy-skills/engineering-qa.md       |  160 +++
 .../legacy-skills/world-ai-and-settlement.md       |  280 +++++
 docs/archive/memory/MEMORY-legacy.md               |  681 ++++++++++
 docs/archive/operations/DEVLOG.md                  |  736 +++++++++++
 docs/archive/operations/DOCUMENTATION_REFACTOR.md  |   88 ++
 docs/archive/operations/HOTFIX_NETLIFY.md          |   17 +
 docs/archive/operations/HOTFIX_NETLIFY_PREVIEW4.md |   13 +
 docs/archive/operations/HOTFIX_RUNTIME_PREVIEW5.md |   46 +
 docs/archive/operations/HOTFIX_RUNTIME_WEBGL.md    |   10 +
 docs/archive/operations/REBUILD_ROADMAP.md         |   17 +
 docs/archive/operations/roadmap-v0.11.00.0.md      |   62 +
 .../archive/release-notes/RELEASE_NOTES-v0.11.0.md |   23 +
 .../archive/release-notes/RELEASE_NOTES-v0.12.0.md |   40 +
 .../RELEASE_NOTES-v0.12.1-preview.1.md             |   32 +
 .../RELEASE_NOTES-v0.12.2-preview.1.md             |   28 +
 .../RELEASE_NOTES-v0.12.2-preview.2.md             |   24 +
 .../RELEASE_NOTES-v0.12.2-preview.4.md             |   28 +
 .../RELEASE_NOTES-v0.12.3-preview.1.md             |   30 +
 .../RELEASE_NOTES-v0.12.3-preview.10.md            |   21 +
 .../RELEASE_NOTES-v0.12.3-preview.2.md             |   30 +
 .../RELEASE_NOTES-v0.12.3-preview.3.md             |   12 +
 .../RELEASE_NOTES-v0.12.3-preview.5.md             |   22 +
 .../RELEASE_NOTES-v0.12.3-preview.6.md             |   19 +
 .../RELEASE_NOTES-v0.12.3-preview.7.md             |   17 +
 .../RELEASE_NOTES-v0.12.3-preview.8.md             |   17 +
 .../RELEASE_NOTES-v0.12.3-preview.9.md             |    6 +
 .../research/aholo-viewer-performance-review.md    |   70 ++
 .../browser-aaa-loading-and-diagnostics.md         |   74 ++
 .../browser-navigation-pathfinding-review.md       |   73 ++
 .../archive/research/v0.12.0-simulation-sources.md |   63 +
 .../verification/verification-docs-v0.10.40.0.md   |   43 +
 .../verification/verification-v0.10.27.1.md        |   38 +
 .../verification/verification-v0.10.29.0.md        |   61 +
 .../verification/verification-v0.10.30.0.md        |   44 +
 .../verification/verification-v0.10.31.0.md        |   45 +
 .../verification/verification-v0.10.35.0.md        |   70 ++
 .../verification/verification-v0.10.36.0.md        |   75 ++
 .../verification/verification-v0.10.37.0.md        |   32 +
 .../verification/verification-v0.10.38.0.md        |   23 +
 .../verification/verification-v0.10.39.0.md        |   31 +
 .../verification/verification-v0.10.40.0.md        |   50 +
 .../verification/verification-v0.10.41.0.md        |   54 +
 .../verification/verification-v0.10.42.0.md        |   37 +
 .../verification/verification-v0.10.43.0.md        |   32 +
 .../verification/verification-v0.10.44.0.md        |   51 +
 .../verification/verification-v0.10.45.0.md        |   40 +
 .../verification/verification-v0.10.47.0.md        |   31 +
 .../verification/verification-v0.10.48.0.md        |   34 +
 .../verification/verification-v0.10.49.0.md        |   59 +
 .../verification/verification-v0.10.50.0.md        |   72 ++
 .../verification/verification-v0.10.51.0.md        |   68 +
 .../verification/verification-v0.10.52.0.md        |  115 ++
 .../verification/verification-v0.10.53.0.md        |  136 ++
 .../verification/verification-v0.10.55.0.md        |   79 ++
 .../verification/verification-v0.10.56.0.md        |  107 ++
 .../verification/verification-v0.10.57.0.md        |  120 ++
 .../verification/verification-v0.10.59.0.md        |  163 +++
 .../verification/verification-v0.10.61.0.md        |   88 ++
 .../hemp-value-chain-and-farming-gameplay.md       |   76 ++
 docs/quality/acceptance-matrix.md                  |   38 +
 docs/research/HEMP_RESEARCH_REFERENCES.md          |   49 +
 docs/research/RESEARCH_REFERENCES.md               |   26 +
 ...pen-world-settlement-and-browser-tech-review.md |  121 ++
 docs/simulation/autonomous-workforce.md            |   49 +
 index.html                                         |   15 +
 netlify.toml                                       |   13 +
 package.json                                       |   92 ++
 public/brand/ganja-dynasty-mark.svg                |   19 +
 public/models/hemp-village-cottage.glb             |  Bin 0 -> 3704304 bytes
 public/models/hemp-village-cottage.meta.json       |   54 +
 public/textures/village/dark-wood-normal.png       |  Bin 0 -> 72774 bytes
 public/textures/village/dark-wood-roughness.png    |  Bin 0 -> 15156 bytes
 public/textures/village/dark-wood.png              |  Bin 0 -> 293843 bytes
 public/textures/village/glass-normal.png           |  Bin 0 -> 33773 bytes
 public/textures/village/glass-roughness.png        |  Bin 0 -> 809 bytes
 public/textures/village/glass.png                  |  Bin 0 -> 178124 bytes
 public/textures/village/hemp-plaster-normal.png    |  Bin 0 -> 83030 bytes
 public/textures/village/hemp-plaster-roughness.png |  Bin 0 -> 19488 bytes
 public/textures/village/hemp-plaster.png           |  Bin 0 -> 340693 bytes
 public/textures/village/iron-normal.png            |  Bin 0 -> 72580 bytes
 public/textures/village/iron-roughness.png         |  Bin 0 -> 25044 bytes
 public/textures/village/iron.png                   |  Bin 0 -> 351261 bytes
 public/textures/village/linen-clay-normal.png      |  Bin 0 -> 80439 bytes
 public/textures/village/linen-clay-roughness.png   |  Bin 0 -> 18631 bytes
 public/textures/village/linen-clay.png             |  Bin 0 -> 465362 bytes
 public/textures/village/roads/cobble-color.png     |  Bin 0 -> 106809 bytes
 public/textures/village/roads/cobble-normal.png    |  Bin 0 -> 713639 bytes
 public/textures/village/roads/cobble-roughness.png |  Bin 0 -> 122214 bytes
 public/textures/village/roads/gravel-color.png     |  Bin 0 -> 295349 bytes
 public/textures/village/roads/gravel-normal.png    |  Bin 0 -> 393317 bytes
 public/textures/village/roads/gravel-roughness.png |  Bin 0 -> 92161 bytes
 .../textures/village/roads/packed-earth-color.png  |  Bin 0 -> 324747 bytes
 .../textures/village/roads/packed-earth-normal.png |  Bin 0 -> 1562566 bytes
 .../village/roads/packed-earth-roughness.png       |  Bin 0 -> 215433 bytes
 .../textures/village/roads/service-track-color.png |  Bin 0 -> 302840 bytes
 .../village/roads/service-track-normal.png         |  Bin 0 -> 1506571 bytes
 .../village/roads/service-track-roughness.png      |  Bin 0 -> 211358 bytes
 public/textures/village/stone-normal.png           |  Bin 0 -> 96558 bytes
 public/textures/village/stone-roughness.png        |  Bin 0 -> 24743 bytes
 public/textures/village/stone.png                  |  Bin 0 -> 342248 bytes
 public/textures/village/thatch-normal.png          |  Bin 0 -> 95453 bytes
 public/textures/village/thatch-roughness.png       |  Bin 0 -> 22285 bytes
 public/textures/village/thatch.png                 |  Bin 0 -> 470474 bytes
 public/textures/village/weathered-wood-normal.png  |  Bin 0 -> 72844 bytes
 .../textures/village/weathered-wood-roughness.png  |  Bin 0 -> 15593 bytes
 public/textures/village/weathered-wood.png         |  Bin 0 -> 304692 bytes
 references/character/bud-closeup.webp              |  Bin 0 -> 257398 bytes
 references/character/bud-full-body.webp            |  Bin 0 -> 247656 bytes
 reports/audit-village-economy-120d-v0.10.52.0.json |  142 +++
 reports/audit-village-economy-120d-v0.10.53.0.json |  179 +++
 reports/audit-village-economy-120d-v0.10.54.0.json |  179 +++
 reports/audit-village-economy-120d-v0.10.55.0.json |  179 +++
 reports/audit-village-economy-120d-v0.10.56.0.json |  205 +++
 reports/audit-village-economy-120d-v0.10.57.0.json |  621 +++++++++
 reports/audit-village-economy-120d-v0.10.58.0.json |  621 +++++++++
 reports/audit-village-economy-120d-v0.10.59.0.json |  624 +++++++++
 reports/audit-village-economy-120d-v0.10.60.0.json |  624 +++++++++
 reports/audit-village-economy-120d-v0.10.61.0.json |  626 +++++++++
 reports/audit-village-economy-365d-v0.10.52.0.json |  142 +++
 reports/audit-village-economy-365d-v0.10.55.0.json |  179 +++
 reports/audit-village-economy-365d-v0.10.56.0.json |  205 +++
 reports/audit-village-economy-365d-v0.10.57.0.json |  621 +++++++++
 reports/audit-village-economy-365d-v0.10.58.0.json |  622 +++++++++
 reports/audit-village-economy-365d-v0.10.59.0.json |  624 +++++++++
 reports/audit-village-economy-365d-v0.10.60.0.json |  624 +++++++++
 reports/audit-village-economy-365d-v0.10.61.0.json |  626 +++++++++
 reports/village-resilience-120d-v0.10.54.0.json    |  120 ++
 reports/village-resilience-120d-v0.10.55.0.json    |  120 ++
 reports/village-resilience-120d-v0.10.56.0.json    |  120 ++
 reports/village-resilience-120d-v0.10.57.0.json    |  120 ++
 reports/workshop-incidents-v0.10.55.0.json         |  216 ++++
 reports/workshop-incidents-v0.10.56.0.json         |  216 ++++
 reports/workshop-incidents-v0.10.57.0.json         |  216 ++++
 scripts/netlify-build.mjs                          |   96 ++
 skills/README.md                                   |   30 +
 skills/adaptive-world-simulation/SKILL.md          |   53 +
 skills/asset-pipeline/SKILL.md                     |   27 +
 skills/browser-startup-cache-pipeline/SKILL.md     |   54 +
 skills/bud-character-art/SKILL.md                  |   57 +
 skills/gameplay-ui-and-progression/SKILL.md        |   56 +
 skills/hemp-value-chain/SKILL.md                   |   35 +
 skills/npc-ai-and-navigation/SKILL.md              |   64 +
 skills/open-world-settlement-design/SKILL.md       |   55 +
 skills/persistence-and-transactions/SKILL.md       |   36 +
 skills/project-onboarding/SKILL.md                 |   38 +
 skills/quality-engineering-and-release/SKILL.md    |   33 +
 skills/recruitment-and-village-employment/SKILL.md |   71 ++
 skills/science-regulation-biotech/SKILL.md         |   32 +
 skills/simulation-economy/SKILL.md                 |   33 +
 skills/threejs-webgl-art-direction/SKILL.md        |   33 +
 skills/world-rendering-and-performance/SKILL.md    |   84 ++
 src/core/store.ts                                  |  438 +++++++
 src/core/types.ts                                  |   36 +
 src/data/dialogues.ts                              |   18 +
 src/data/quests.ts                                 |    7 +
 src/entities/npcs/Botanist.tsx                     |   26 +
 src/entities/npcs/Scavenger.tsx                    |   47 +
 src/entities/npcs/VillagerAvatar.tsx               |  240 ++++
 src/entities/player/BudCharacter.tsx               |  539 ++++++++
 src/entities/player/BudEye.tsx                     |  152 +++
 src/entities/player/Player.tsx                     |  212 ++++
 src/entities/player/budBotany.ts                   |  202 +++
 src/entities/player/budClothing.ts                 |  101 ++
 src/entities/player/budExpression.ts               |   27 +
 src/entities/player/budFace.ts                     |   67 +
 src/entities/player/budGeometry.ts                 |   82 ++
 src/entities/player/budMouth.ts                    |  101 ++
 src/entities/player/budRig.ts                      |   32 +
 src/entities/player/movement.ts                    |   79 ++
 src/main.tsx                                       |   49 +
 src/simulation/buildingRoadAccess.ts               |   86 ++
 src/simulation/economy.ts                          |  196 +++
 src/simulation/localPedestrianNavigation.ts        |  308 +++++
 src/simulation/logisticsYardLayout.ts              |   82 ++
 src/simulation/materialLedger.ts                   |  641 ++++++++++
 src/simulation/materialLots.ts                     |  134 ++
 src/simulation/npcRoutines.ts                      |  207 +++
 src/simulation/npcWorkMotion.ts                    |   32 +
 src/simulation/regionalExports.ts                  |  200 +++
 src/simulation/residentTravel.ts                   |  366 ++++++
 src/simulation/roadJunctionGeometry.ts             |  113 ++
 src/simulation/roadNetwork.ts                      |  453 +++++++
 src/simulation/roadRouting.ts                      |  516 ++++++++
 src/simulation/shipmentMotion.ts                   |   66 +
 src/simulation/simulationClock.ts                  |    2 +
 src/simulation/social.ts                           |   64 +
 src/simulation/villageEmployment.ts                |  297 +++++
 src/simulation/villageLayout.ts                    |  364 ++++++
 src/simulation/villages.ts                         | 1329 ++++++++++++++++++++
 src/simulation/workshopIncidents.ts                |  170 +++
 src/simulation/workshopLedgerBridge.ts             |  343 +++++
 src/simulation/workshopOrders.ts                   |  320 +++++
 src/simulation/workshopProduction.ts               |  378 ++++++
 src/simulation/workshopYardActivity.ts             |   54 +
 src/simulation/worldRegions.ts                     |   70 ++
 src/systems/assets/preloadDomAssets.ts             |   85 ++
 src/systems/assets/preloadGameAssets.ts            |  185 +++
 src/systems/assets/preloadWorldModules.ts          |   70 ++
 src/systems/assets/proceduralMaterials.ts          |  301 +++++
 src/systems/assets/scaleContract.ts                |  110 ++
 src/systems/assets/startupPreloader.ts             |  105 ++
 src/systems/assets/worldAssetManifest.ts           |   49 +
 src/systems/camera/FollowCamera.tsx                |  102 ++
 src/systems/camera/cameraOcclusion.ts              |   28 +
 src/systems/diagnostics/PerformanceProbe.tsx       |  174 +++
 src/systems/diagnostics/RenderIntegrityMonitor.tsx |  259 ++++
 src/systems/diagnostics/WebGLContextMonitor.tsx    |   42 +
 src/systems/diagnostics/gameDiagnostics.ts         |  596 +++++++++
 src/systems/diagnostics/performanceBenchmark.ts    |  237 ++++
 src/systems/diagnostics/performanceMetrics.ts      |   12 +
 src/systems/diagnostics/renderGeometryIntegrity.ts |  304 +++++
 src/systems/diagnostics/worldLod.ts                |   22 +
 src/systems/economy/trade.ts                       |  142 +++
 src/systems/input/inputState.ts                    |   68 +
 src/systems/inventory/inventory.ts                 |   70 ++
 src/systems/inventory/workshopCrafting.ts          |   68 +
 .../rendering/AdaptiveGraphicsController.tsx       |   61 +
 src/systems/rendering/NpcAnimationSystem.tsx       |   18 +
 src/systems/rendering/adaptiveGraphics.ts          |  154 +++
 src/systems/rendering/graphicsQuality.ts           |   62 +
 src/systems/rendering/npcAnimationRegistry.ts      |   24 +
 src/systems/rendering/villagerVisualLod.ts         |   15 +
 src/systems/rendering/visualAnimationScheduler.ts  |   40 +
 src/systems/save/saveGame.ts                       |  367 ++++++
 src/tests/adaptiveGraphics.test.ts                 |   93 ++
 src/tests/budBotany.test.ts                        |   62 +
 src/tests/budClothing.test.ts                      |   54 +
 src/tests/budExpression.test.ts                    |   29 +
 src/tests/budFace.test.ts                          |   64 +
 src/tests/budMouth.test.ts                         |   45 +
 src/tests/budRig.test.ts                           |   27 +
 src/tests/buildingFrontage.test.ts                 |  116 ++
 src/tests/cameraOcclusion.test.ts                  |   32 +
 src/tests/forestLayout.test.ts                     |   21 +
 src/tests/gameDiagnostics.test.ts                  |   41 +
 src/tests/houseCutaway.test.ts                     |   27 +
 src/tests/houseGeometry.test.ts                    |   37 +
 src/tests/inputState.test.ts                       |   33 +
 src/tests/inventory.test.ts                        |   34 +
 src/tests/logisticsYardLayout.test.ts              |   24 +
 src/tests/materialLedger.test.ts                   |  128 ++
 src/tests/materialLedgerIntegration.test.ts        |   66 +
 src/tests/materialLedgerProduction.test.ts         |  158 +++
 src/tests/materialLots.test.ts                     |   41 +
 src/tests/movement.test.ts                         |   42 +
 src/tests/npcRoutines.test.ts                      |   42 +
 src/tests/npcWorkMotion.test.ts                    |   50 +
 src/tests/performanceBenchmark.test.ts             |   76 ++
 src/tests/plantGeometry.test.ts                    |   38 +
 src/tests/progression.test.ts                      |  445 +++++++
 src/tests/regionalExports.test.ts                  |  182 +++
 src/tests/renderGeometryIntegrity.test.ts          |  169 +++
 src/tests/residentTravel.test.ts                   |  127 ++
 src/tests/roadGeometry.test.ts                     |   45 +
 src/tests/roadRouting.test.ts                      |  144 +++
 src/tests/saveGame.test.ts                         |  150 +++
 src/tests/scaleContract.test.ts                    |   66 +
 src/tests/shipmentMotion.test.ts                   |   62 +
 src/tests/trade.test.ts                            |  147 +++
 src/tests/travelRoutes.test.ts                     |   28 +
 src/tests/villageEmployment.test.ts                |  150 +++
 src/tests/villagerVisualLod.test.ts                |   26 +
 src/tests/visualAnimationScheduler.test.ts         |   45 +
 src/tests/workshopCrafting.test.ts                 |   38 +
 src/tests/workshopGeometry.test.ts                 |   39 +
 src/tests/workshopIncidents.test.ts                |   59 +
 src/tests/workshopLedgerBridge.test.ts             |  273 ++++
 src/tests/workshopOrders.test.ts                   |  146 +++
 src/tests/workshopProduction.test.ts               |  146 +++
 src/tests/workshopYardActivity.test.ts             |   49 +
 src/tests/worldLod.test.ts                         |   17 +
 src/tests/worldNavigation.test.ts                  |   34 +
 src/tests/worldTransactions.test.ts                |  103 ++
 src/tests/worldTransition.test.ts                  |   49 +
 src/ui/App.tsx                                     |  406 ++++++
 src/ui/AssetLoadingScreen.tsx                      |   77 ++
 src/ui/DiagnosticConsole.tsx                       |   51 +
 src/ui/Dialogue.tsx                                |   19 +
 src/ui/EmploymentBoard.tsx                         |   98 ++
 src/ui/HUD.tsx                                     |   74 ++
 src/ui/PerformanceOverlay.tsx                      |   88 ++
 src/ui/WorkshopOrdersBoard.tsx                     |  103 ++
 src/ui/WorldSceneBoundary.tsx                      |   47 +
 src/ui/styles.css                                  |   78 ++
 src/world/BasseRiveQuarter.tsx                     |  405 ++++++
 src/world/GreenDistrict.tsx                        |  361 ++++++
 src/world/Greenhouse.tsx                           |   88 ++
 src/world/PlantField.tsx                           |   85 ++
 src/world/RegionalVillages.tsx                     |  674 ++++++++++
 src/world/WorldLightingRig.tsx                     |   98 ++
 src/world/architecture/FarmBarn.tsx                |  157 +++
 src/world/architecture/HempHouse.tsx               |  217 ++++
 src/world/architecture/houseCutaway.ts             |   16 +
 src/world/architecture/houseGeometry.ts            |   69 +
 src/world/forestLayout.ts                          |   57 +
 src/world/groundCoverLayout.ts                     |   68 +
 src/world/plantGeometry.ts                         |   42 +
 src/world/roadGeometry.ts                          |  105 ++
 src/world/travelRoutes.ts                          |   21 +
 src/world/workshopGeometry.ts                      |   70 ++
 src/world/worldNavigation.ts                       |   49 +
 src/world/worldTransition.ts                       |   40 +
 tools/agent-context.mjs                            |   39 +
 tools/audit-performance-capture.mjs                |  227 ++++
 tools/audit-runtime-report.mjs                     |  230 ++++
 tools/audit-village-economy.cjs                    |  295 +++++
 tools/build_town_surface_textures.py               |  174 +++
 tools/build_village_assets.py                      |  364 ++++++
 tools/check-environment.mjs                        |    9 +
 tools/run-annual-economy-audit.cjs                 |  107 ++
 tools/validate-agent-skills.mjs                    |   87 ++
 tools/validate-markdown-links.mjs                  |   59 +
 tools/validate_village_assets.py                   |  192 +++
 tools/verify-026-rebuild.mjs                       |  292 +++++
 tools/verify-adaptive-graphics.cjs                 |  105 ++
 tools/verify-annual-audit-runner.cjs               |   44 +
 tools/verify-autonomous-workforce.mjs              |  112 ++
 tools/verify-brand-rendering.mjs                   |   82 ++
 tools/verify-economy-checkpoint.cjs                |   38 +
 tools/verify-food-production.cjs                   |   30 +
 tools/verify-graphics-quality.cjs                  |   57 +
 tools/verify-graphics-safety.mjs                   |   26 +
 tools/verify-household-market-economy.cjs          |  197 +++
 tools/verify-ledger-copy-on-write.cjs              |   92 ++
 tools/verify-live-market-display.mjs               |   59 +
 tools/verify-logistics-layout.mjs                  |   45 +
 tools/verify-market-restock-planner.cjs            |  200 +++
 tools/verify-mendicant-economy.cjs                 |  122 ++
 tools/verify-money-normalization.cjs               |   68 +
 tools/verify-netlify-build-fixes.mjs               |   33 +
 tools/verify-pedestrian-pathfinding.mjs            |   83 ++
 tools/verify-performance-benchmark.cjs             |   66 +
 tools/verify-performance-capture-audit.mjs         |   87 ++
 tools/verify-regional-physical-exports.mjs         |  180 +++
 tools/verify-render-integrity.mjs                  |  125 ++
 tools/verify-repair.mjs                            |  315 +++++
 tools/verify-resident-travel.mjs                   |  119 ++
 tools/verify-road-geometry.mjs                     |  138 ++
 tools/verify-road-routing.mjs                      |  136 ++
 tools/verify-runtime-diagnostics.mjs               |   99 ++
 tools/verify-runtime-report-audit.mjs              |   74 ++
 tools/verify-secondhand-clothing.cjs               |  137 ++
 tools/verify-shipment-motion.mjs                   |   56 +
 tools/verify-startup-preload.mjs                   |   56 +
 tools/verify-textile-chain.mjs                     |  137 ++
 tools/verify-village-employment.mjs                |  127 ++
 tools/verify-village-market.mjs                    |   46 +
 tools/verify-village-resilience.cjs                |  157 +++
 tools/verify-visual-animation-budget.cjs           |   50 +
 tools/verify-workshop-economy.mjs                  |  196 +++
 tools/verify-workshop-incidents.cjs                |  145 +++
 tools/verify-workshop-ledger-selection.mjs         |  208 +++
 tools/verify-workshop-physical-stock-index.cjs     |   74 ++
 tools/verify-world-dressing.mjs                    |   28 +
 tools/verify-world-forest.mjs                      |   23 +
 tsconfig.app.json                                  |    1 +
 tsconfig.json                                      |    1 +
 tsconfig.node.json                                 |    1 +
 vite.config.ts                                     |   31 +
 449 files changed, 46262 insertions(+)
```

### e224f6c — docs: refine open-world research and preload map

- SHA : `e224f6c618fb39ec6ac471c70e2b3d8e37aa93b6`
- Date : 2026-12-11T03:09:50Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : cf80fe872be1ad5b6e4d0a28ae3975dad5d82acb
- Références : main

```text
 docs/architecture/current-system-map.md                        | 4 ++++
 docs/research/open-world-settlement-and-browser-tech-review.md | 4 ++--
 2 files changed, 6 insertions(+), 2 deletions(-)
```

### 14185e3 — fix: stabilize village buildings carts and NPC rendering

- SHA : `14185e3306f99c17455547f904b6fa35fff261cb`
- Date : 2026-12-11T03:32:08Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : e224f6c618fb39ec6ac471c70e2b3d8e37aa93b6

```text
 AI_HANDOFF.md                                      |   7 +-
 ARCHITECTURE.md                                    |   2 +-
 ...ORT-v0.12.3-preview.12-settlement-physics-ui.md |  53 ++++++++
 CHECKS.md                                          |  10 +-
 MEMORY.md                                          |  12 +-
 NEXT_TASK.md                                       |  22 ++--
 README.md                                          |   2 +-
 RELEASE_NOTES-v0.12.3-preview.12.md                |  21 ++++
 docs/architecture/current-system-map.md            |   2 +-
 docs/architecture/hemp-industrial-value-chain.md   |   2 +-
 .../architecture/material-lots-and-traceability.md |   2 +-
 .../architecture/regional-economy-and-contracts.md |   2 +-
 docs/architecture/regional-exports.md              |   2 +-
 docs/architecture/simulation-world-bridge.md       |   4 +-
 docs/architecture/visual-world-and-assets.md       |   2 +-
 docs/quality/acceptance-matrix.md                  |   2 +-
 ...pen-world-settlement-and-browser-tech-review.md |   4 +-
 docs/simulation/autonomous-workforce.md            |   2 +-
 index.html                                         |   2 +-
 package.json                                       |   7 +-
 scripts/netlify-build.mjs                          |   2 +-
 skills/project-onboarding/SKILL.md                 |   2 +-
 src/entities/npcs/VillagerAvatar.tsx               | 133 ++++++++++++++-------
 src/main.tsx                                       |   2 +-
 src/simulation/cartVisual.ts                       |  64 ++++++++++
 src/systems/diagnostics/performanceBenchmark.ts    |   4 +-
 src/tests/cartVisual.test.ts                       |  28 +++++
 src/ui/HUD.tsx                                     |  27 ++++-
 src/ui/styles.css                                  | 131 ++++++++++++++++++++
 src/world/GreenDistrict.tsx                        |  99 +++++++++------
 tools/audit-performance-capture.mjs                |   4 +-
 tools/audit-runtime-report.mjs                     |   4 +-
 tools/verify-netlify-build-fixes.mjs               |   2 +-
 tools/verify-performance-capture-audit.mjs         |   2 +-
 tools/verify-resident-travel.mjs                   |  10 +-
 tools/verify-runtime-diagnostics.mjs               |   2 +-
 tools/verify-runtime-report-audit.mjs              |   2 +-
 tools/verify-settlement-cart-fixes.mjs             |  45 +++++++
 tools/verify-startup-preload.mjs                   |   2 +-
 39 files changed, 596 insertions(+), 131 deletions(-)
```

### 10b59ee — untracked files on feature/daylight-shadows-preview13: 14185e3 fix: stabilize village buildings carts and NPC rendering

- SHA : `10b59ee190cbf0f4cec9398556d7f8a6b94d6a45`
- Date : 2026-12-11T03:41:29Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : (racine)

```text
 src/systems/rendering/daylight.ts          | 49 ++++++++++++++++++++++++++++++
 src/systems/rendering/lightingTelemetry.ts | 33 ++++++++++++++++++++
 2 files changed, 82 insertions(+)
```

### 46d673c — index on feature/daylight-shadows-preview13: 14185e3 fix: stabilize village buildings carts and NPC rendering

- SHA : `46d673cca998d0ac45307207a220f1d23fe08118`
- Date : 2026-12-11T03:41:29Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 14185e3306f99c17455547f904b6fa35fff261cb

### aa11187 — On feature/daylight-shadows-preview13: wip-preview13-daylight-shadow-prototype-before-engine-migration

- SHA : `aa111870cefee967bfeb79246fde49a9542a54dc`
- Date : 2026-12-11T03:41:29Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 14185e3306f99c17455547f904b6fa35fff261cb 46d673cca998d0ac45307207a220f1d23fe08118 10b59ee190cbf0f4cec9398556d7f8a6b94d6a45
- Références : refs/stash

```text
 src/entities/npcs/VillagerAvatar.tsx            |  12 +-
 src/systems/diagnostics/PerformanceProbe.tsx    |  15 ++
 src/systems/diagnostics/performanceBenchmark.ts |  12 +-
 src/systems/rendering/adaptiveGraphics.ts       |  19 ++-
 src/systems/rendering/graphicsQuality.ts        |   9 +-
 src/tests/adaptiveGraphics.test.ts              |   3 +-
 src/tests/performanceBenchmark.test.ts          |   3 +
 src/ui/PerformanceOverlay.tsx                   |   2 +
 src/world/RegionalVillages.tsx                  |  10 +-
 src/world/WorldLightingRig.tsx                  | 202 ++++++++++++++++++------
 tools/verify-adaptive-graphics.cjs              |   8 +-
 tools/verify-brand-rendering.mjs                |   2 +-
 tools/verify-graphics-quality.cjs               |   8 +-
 13 files changed, 231 insertions(+), 74 deletions(-)
```

### 6be6127 — feat: add isolated PlayCanvas renderer migration lab

- SHA : `6be6127f2b1582c65087ce58a2792ac4b912a7f4`
- Date : 2026-12-11T04:34:20Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 14185e3306f99c17455547f904b6fa35fff261cb

```text
 AAA_REMAINING_TASKS.md                             |  35 +-
 AGENTS.md                                          |  55 +-
 AI_HANDOFF.md                                      |  23 -
 ARCHITECTURE.md                                    |  88 +--
 BACKLOG.md                                         |  81 ++-
 ...0.12.3-preview.11-preload-and-project-memory.md |  78 --
 ...ORT-v0.12.3-preview.12-settlement-physics-ui.md |  53 --
 ...T-v0.12.3-preview.14-playcanvas-renderer-lab.md |  89 +++
 CHECKS.md                                          |  47 +-
 DEV-WORKFLOW.md                                    |  26 +-
 MEMORY.md                                          | 102 ++-
 NEXT_TASK.md                                       |  60 +-
 PRESERVED_SYSTEMS.md                               |  15 +-
 PROJECT_AUDIT.md                                   |  85 ++-
 README.md                                          |  76 +-
 RELEASE_NOTES-v0.12.3-preview.11.md                |  20 -
 RELEASE_NOTES-v0.12.3-preview.12.md                |  21 -
 RELEASE_NOTES-v0.12.3-preview.14.md                |  22 +
 SKILLS_REFERENCE.md                                |  11 +-
 TECHNICAL_RISKS.md                                 |  39 +-
 docs/adr/0001-preserve-browser-engine-stack.md     |  16 +-
 docs/adr/0004-playcanvas-renderer-migration.md     |  94 +++
 docs/architecture/current-system-map.md            |  36 +-
 docs/architecture/hemp-industrial-value-chain.md   |   2 +-
 .../architecture/material-lots-and-traceability.md |   6 +-
 .../architecture/regional-economy-and-contracts.md |   2 +-
 docs/architecture/regional-exports.md              |   2 +-
 docs/architecture/simulation-world-bridge.md       |   2 +-
 docs/architecture/visual-world-and-assets.md       |   2 +-
 ...0.12.3-preview.11-preload-and-project-memory.md |  78 ++
 ...ORT-v0.12.3-preview.12-settlement-physics-ui.md |  53 ++
 docs/archive/legacy-notes/AI_HANDOFF-preview12.md  |  23 +
 docs/archive/legacy-notes/DEVLOG.md                | 736 +++++++++++++++++++
 .../archive/legacy-notes/DOCUMENTATION_REFACTOR.md |  88 +++
 docs/archive/legacy-notes/HOTFIX_NETLIFY.md        |  17 +
 .../legacy-notes/HOTFIX_NETLIFY_PREVIEW4.md        |  13 +
 .../legacy-notes/HOTFIX_RUNTIME_PREVIEW5.md        |  46 ++
 docs/archive/legacy-notes/HOTFIX_RUNTIME_WEBGL.md  |  10 +
 docs/archive/legacy-notes/MASTERPROMPT.md          | 196 +++++
 docs/archive/legacy-notes/REBUILD_ROADMAP.md       |  17 +
 docs/archive/legacy-notes/memory.md                | 681 ++++++++++++++++++
 .../RELEASE_NOTES-v0.12.3-preview.11.md            |  20 +
 .../RELEASE_NOTES-v0.12.3-preview.12.md            |  21 +
 docs/art-direction/visual-production-bible.md      | 101 +++
 docs/quality/acceptance-matrix.md                  |   2 +-
 .../browser-engine-rendering-decision-2026-12.md   | 143 ++++
 ...pen-world-settlement-and-browser-tech-review.md |   2 +-
 docs/simulation/autonomous-workforce.md            |   2 +-
 package.json                                       |  11 +-
 public/models/engine-preview/README.md             |  19 +
 public/models/engine-preview/hemp-field.glb        | Bin 0 -> 655292 bytes
 public/models/engine-preview/medieval-cart.glb     | Bin 0 -> 47488 bytes
 public/models/engine-preview/oak-tree.glb          | Bin 0 -> 121992 bytes
 skills/README.md                                   |   3 +-
 skills/playcanvas-engine-migration/SKILL.md        |  56 ++
 skills/project-onboarding/SKILL.md                 |   2 +-
 skills/world-rendering-and-performance/SKILL.md    |  39 +-
 .../playcanvas/PlayCanvasMigrationPreview.tsx      | 113 +++
 src/engine/playcanvas/PlayCanvasWorldRuntime.ts    | 799 +++++++++++++++++++++
 src/engine/playcanvas/playcanvas-preview.css       |   3 +
 src/main.tsx                                       |  89 ++-
 src/systems/diagnostics/performanceBenchmark.ts    |   5 +-
 src/ui/App.tsx                                     |   4 +
 src/ui/HUD.tsx                                     |   3 +-
 src/ui/styles.css                                  |   7 +-
 src/version.ts                                     |   2 +
 tools/audit-performance-capture.mjs                |   4 +-
 tools/audit-runtime-report.mjs                     |   4 +-
 tools/generate_playcanvas_preview_assets.py        | 239 ++++++
 tools/verify-performance-capture-audit.mjs         |   2 +-
 tools/verify-playcanvas-migration.mjs              |  87 +++
 tools/verify-runtime-diagnostics.mjs               |   3 +-
 tools/verify-runtime-report-audit.mjs              |   2 +-
 tools/verify-startup-preload.mjs                   |   2 +-
 tools/verify-version-contract.mjs                  |  24 +
 vite.config.ts                                     |   1 +
 76 files changed, 4344 insertions(+), 616 deletions(-)
```

### 8de5565 — feat: add physical hemp dust co-product logistics

- SHA : `8de5565be088f6d91d90640a79ae3345f523ef88`
- Date : 2026-12-11T05:02:49Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 6be6127f2b1582c65087ce58a2792ac4b912a7f4

```text
 ARCHITECTURE.md                                    |  4 +-
 BACKLOG.md                                         | 12 ++++-
 ....3-preview.15-physical-industrial-coproducts.md | 58 ++++++++++++++++++++++
 CHECKS.md                                          |  9 +++-
 MEMORY.md                                          | 44 +++++++++-------
 NEXT_TASK.md                                       | 57 +++++++++++----------
 README.md                                          |  6 ++-
 RELEASE_NOTES-v0.12.3-preview.15.md                | 33 ++++++++++++
 TECHNICAL_RISKS.md                                 |  6 +--
 docs/architecture/current-system-map.md            |  5 +-
 docs/architecture/hemp-industrial-value-chain.md   | 10 ++--
 .../architecture/material-lots-and-traceability.md |  2 +-
 docs/architecture/physical-workshop-batches.md     | 36 ++++++++++++++
 .../architecture/regional-economy-and-contracts.md |  2 +-
 docs/architecture/regional-exports.md              |  2 +-
 docs/architecture/simulation-world-bridge.md       |  2 +-
 docs/architecture/visual-world-and-assets.md       |  2 +-
 docs/quality/acceptance-matrix.md                  |  2 +-
 docs/simulation/autonomous-workforce.md            |  2 +-
 index.html                                         |  2 +-
 package.json                                       |  2 +-
 skills/project-onboarding/SKILL.md                 |  2 +-
 src/simulation/workshopLedgerBridge.ts             |  6 +--
 src/simulation/workshopProduction.ts               | 14 ++++--
 src/tests/workshopProduction.test.ts               | 11 +++-
 src/ui/styles.css                                  |  2 +-
 src/version.ts                                     |  2 +-
 tools/audit-performance-capture.mjs                |  4 +-
 tools/audit-runtime-report.mjs                     |  4 +-
 tools/verify-brand-rendering.mjs                   |  6 +--
 tools/verify-performance-capture-audit.mjs         |  2 +-
 tools/verify-repair.mjs                            | 25 ++++++----
 tools/verify-runtime-diagnostics.mjs               |  2 +-
 tools/verify-runtime-report-audit.mjs              |  2 +-
 tools/verify-startup-preload.mjs                   |  2 +-
 tools/verify-textile-chain.mjs                     | 37 +++++++++++++-
 tools/verify-version-contract.mjs                  |  2 +-
 37 files changed, 313 insertions(+), 108 deletions(-)
```

### 6a0d939 — docs(ai): add Ganja Dynasty production prompt and skill pack

- SHA : `6a0d939040b68133079a94288886c4f062dc6626`
- Date : 2026-12-11T05:11:58Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 8de5565be088f6d91d90640a79ae3345f523ef88

```text
 AGENTS.md                                          |   6 +
 AI_PRODUCTION_PACK.md                              |  61 ++++++++
 BUILD_REPORT-AI-PRODUCTION-PACK.md                 |  37 +++++
 CHECKS.md                                          |   5 +
 MEMORY.md                                          |  11 ++
 PROJECT_AUDIT.md                                   |   2 +-
 README.md                                          |   4 +
 ai/AGENT_WORKFLOW.md                               |  48 ++++++
 ai/MEMORY_PROTOCOL.md                              |  39 +++++
 ai/plugins/PLUGIN_AUTHORING.md                     |  27 ++++
 ai/plugins/PLUGIN_REGISTRY.md                      |  33 ++++
 ai/plugins/README.md                               |   5 +
 docs/README.md                                     |  17 ++-
 docs/ai/AGENT_SKILLS_FORMAT.md                     |   4 +-
 docs/game-design/ACCEPTANCE_GATES.md               |  52 +++++++
 docs/game-design/CONTENT_BLUEPRINT.md              |  67 ++++++++
 docs/game-design/EDUCATIONAL_DESIGN.md             |  32 ++++
 docs/game-design/GAMEPLAY_LOOP_AND_PROGRESSION.md  |  60 ++++++++
 .../HEMP_VALUE_CHAIN_AND_GLOBAL_TRADE.md           |  50 ++++++
 docs/game-design/PILLARS.md                        |  43 ++++++
 docs/game-design/REFERENCE_ANALYSIS.md             |  48 ++++++
 docs/game-design/ROADMAP_VERTICAL_SLICES.md        |  87 +++++++++++
 docs/game-design/SYSTEM_CATALOG_AND_CONTRACTS.md   |  50 ++++++
 docs/game-design/VISION.md                         |  34 +++++
 docs/game-design/WORLD_AND_FACTIONS.md             |  33 ++++
 prompts/MASTER_PROMPT_GANJA_DYNASTY.md             | 169 +++++++++++++++++++++
 prompts/README.md                                  |  30 ++++
 prompts/agents/00-PRODUCER-ORCHESTRATOR.md         |  25 +++
 prompts/agents/01-TECHNICAL-AUDITOR.md             |  25 +++
 prompts/agents/02-OPEN-WORLD-LEVEL-DESIGNER.md     |  25 +++
 .../agents/03-HEMP-INDUSTRY-AND-GLOBAL-ECONOMY.md  |  25 +++
 .../agents/04-AUTONOMOUS-NPCS-AND-PATHFINDING.md   |  25 +++
 prompts/agents/05-RPG-QUESTS-AND-SURVIVAL.md       |  25 +++
 prompts/agents/06-BUD-CHARACTER-AND-NARRATIVE.md   |  25 +++
 .../agents/07-BROWSER-3D-ENGINE-AND-RENDERING.md   |  25 +++
 prompts/agents/08-UI-UX-ACCESSIBILITY.md           |  25 +++
 prompts/agents/09-ASSET-AUDIO-VFX-PIPELINE.md      |  25 +++
 prompts/agents/10-QA-PERFORMANCE-AND-RELEASE.md    |  25 +++
 .../11-EDUCATIONAL-SCIENCE-AND-REGULATION.md       |  25 +++
 .../agents/12-GAME-SYSTEMS-AND-PLUGIN-ARCHITECT.md |  25 +++
 skills/README.md                                   |  54 ++++---
 skills/ai-tooling-and-plugin-integrations/SKILL.md |  26 ++++
 skills/bud-character-and-narrative/SKILL.md        |  26 ++++
 skills/global-trade-network/SKILL.md               |  30 ++++
 skills/immersion-audio-and-game-feel/SKILL.md      |  26 ++++
 .../open-world-quest-and-faction-design/SKILL.md   |  30 ++++
 skills/survival-gameplay-and-progression/SKILL.md  |  26 ++++
 skills/worldbuilding-and-systemic-events/SKILL.md  |  26 ++++
 48 files changed, 1599 insertions(+), 24 deletions(-)
```

### a75fc09 — docs(gameplay): redesign fun loops and browser engine roadmap

- SHA : `a75fc09503b1619918e5809c46f01c3001f28a7d`
- Date : 2026-12-11T05:32:21Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 6a0d939040b68133079a94288886c4f062dc6626

```text
 AI_PRODUCTION_PACK.md                              |  12 +-
 BUILD_REPORT-MECHANICS-REDESIGN.md                 |  68 ++++
 CHECKS.md                                          |  12 +
 MEMORY.md                                          |   9 +
 NEXT_TASK.md                                       |  22 +-
 PROJECT_AUDIT.md                                   |   4 +-
 SKILLS_REFERENCE.md                                |  12 +-
 docs/README.md                                     |   5 +-
 docs/game-design/ACCEPTANCE_GATES.md               |  20 +-
 docs/game-design/GAMEPLAY_LOOP_AND_PROGRESSION.md  |  77 ++--
 docs/game-design/MECHANICS_REDESIGN.md             | 431 +++++++++++++++++++++
 docs/game-design/REFERENCE_ANALYSIS.md             | 119 ++++--
 .../browser-open-world-engine-review-2026-12.md    | 140 +++++++
 prompts/MASTER_PROMPT_GANJA_DYNASTY.md             |  11 +-
 prompts/README.md                                  |   1 +
 prompts/agents/02-OPEN-WORLD-LEVEL-DESIGNER.md     |   4 +
 .../agents/03-HEMP-INDUSTRY-AND-GLOBAL-ECONOMY.md  |   4 +
 .../agents/04-AUTONOMOUS-NPCS-AND-PATHFINDING.md   |   4 +
 prompts/agents/05-RPG-QUESTS-AND-SURVIVAL.md       |   4 +
 skills/README.md                                   |   3 +-
 skills/gameplay-fun-and-loop-design/SKILL.md       |  75 ++++
 21 files changed, 958 insertions(+), 79 deletions(-)
```

### 9eb770d — feat(backend): add physical world commands and item transactions

- SHA : `9eb770daeff143bf501ac76f53605d905a47cc15`
- Date : 2026-12-11T06:09:50Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : a75fc09503b1619918e5809c46f01c3001f28a7d

```text
 AGENTS.md                                          |  10 +-
 AI_PRODUCTION_PACK.md                              |  23 +-
 ARCHITECTURE.md                                    |  15 +
 BUILD_REPORT-BACKEND-REARCHITECTURE.md             |  79 ++
 BUILD_REPORT-MECHANICS-REDESIGN.md                 |   8 +-
 CHECKS.md                                          |  63 ++
 MEMORY.md                                          |  16 +
 NEXT_TASK.md                                       |  87 +-
 PRESERVED_SYSTEMS.md                               |  13 +-
 PROJECT_AUDIT.md                                   | 106 ++-
 README.md                                          |   9 +
 ...OTES-v0.12.3-preview.15-backend-architecture.md |  33 +
 SKILLS_REFERENCE.md                                |   5 +-
 ai/AGENT_WORKFLOW.md                               |  14 +
 ai/MEMORY_PROTOCOL.md                              |   7 +
 ai/plugins/PLUGIN_REGISTRY.md                      |   5 +
 .../0006-authoritative-physical-world-backend.md   |  59 ++
 .../architecture/authoritative-gameplay-backend.md | 182 ++++
 .../content-catalog-and-recipe-contracts.md        | 142 +++
 docs/architecture/current-system-map.md            |  62 ++
 .../physical-items-and-interactions.md             | 204 +++++
 .../world-automation-and-job-runtime.md            | 135 +++
 docs/architecture/world-item-automation-matrix.md  | 146 +++
 docs/archive/build-reports/BUILD_REPORT-v0.12.0.md |   6 +-
 .../BUILD_REPORT-v0.12.1-preview.1.md              |   8 +-
 .../BUILD_REPORT-v0.12.2-preview.1.md              |   8 +-
 .../BUILD_REPORT-v0.12.2-preview.2.md              |   8 +-
 .../BUILD_REPORT-v0.12.2-preview.4.md              |   8 +-
 .../BUILD_REPORT-v0.12.3-preview.1.md              |   8 +-
 .../BUILD_REPORT-v0.12.3-preview.2.md              |   8 +-
 .../BUILD_REPORT-v0.12.3-preview.6-navigation.md   |   4 +-
 docs/archive/design/MASTERPROMPT-legacy.md         |   6 +-
 .../design/v0.12.0-recruitment-and-autonomy.md     |   2 +-
 docs/archive/operations/DEVLOG.md                  |   4 +-
 docs/archive/operations/DOCUMENTATION_REFACTOR.md  |   8 +-
 .../archive/release-notes/RELEASE_NOTES-v0.12.0.md |   6 +-
 .../research/aholo-viewer-performance-review.md    |  10 +-
 .../browser-aaa-loading-and-diagnostics.md         |   6 +-
 .../browser-navigation-pathfinding-review.md       |   4 +-
 .../verification/verification-v0.10.27.1.md        |   2 +-
 .../verification/verification-v0.10.29.0.md        |   2 +-
 .../verification/verification-v0.10.36.0.md        |   2 +-
 .../verification/verification-v0.10.37.0.md        |   2 +-
 .../verification/verification-v0.10.40.0.md        |   2 +-
 .../verification/verification-v0.10.44.0.md        |   2 +-
 .../verification/verification-v0.10.45.0.md        |   2 +-
 .../verification/verification-v0.10.49.0.md        |   2 +-
 .../verification/verification-v0.10.50.0.md        |   4 +-
 .../verification/verification-v0.10.51.0.md        |   4 +-
 .../verification/verification-v0.10.52.0.md        |   4 +-
 .../verification/verification-v0.10.53.0.md        |   4 +-
 .../verification/verification-v0.10.55.0.md        |   6 +-
 .../verification/verification-v0.10.56.0.md        |   6 +-
 .../verification/verification-v0.10.57.0.md        |   6 +-
 .../verification/verification-v0.10.59.0.md        |   6 +-
 .../verification/verification-v0.10.61.0.md        |   8 +-
 docs/game-design/CONTENT_BLUEPRINT.md              |  17 +
 docs/game-design/GAMEPLAY_LOOP_AND_PROGRESSION.md  |  12 +
 .../HEMP_VALUE_CHAIN_AND_GLOBAL_TRADE.md           |  12 +
 docs/game-design/MECHANICS_REDESIGN.md             |  14 +-
 docs/game-design/SYSTEM_CATALOG_AND_CONTRACTS.md   |  12 +
 docs/game-design/WORLD_AND_FACTIONS.md             |  12 +
 .../browser-open-world-engine-review-2026-12.md    |   4 +-
 .../game-backend-systems-review-2026-12.md         | 156 ++++
 package.json                                       |   6 +-
 prompts/MASTER_PROMPT_GANJA_DYNASTY.md             |  28 +
 prompts/agents/00-PRODUCER-ORCHESTRATOR.md         |  13 +
 prompts/agents/01-TECHNICAL-AUDITOR.md             |  13 +
 prompts/agents/02-OPEN-WORLD-LEVEL-DESIGNER.md     |  13 +
 .../agents/03-HEMP-INDUSTRY-AND-GLOBAL-ECONOMY.md  |  13 +
 .../agents/04-AUTONOMOUS-NPCS-AND-PATHFINDING.md   |  13 +
 prompts/agents/05-RPG-QUESTS-AND-SURVIVAL.md       |  13 +
 prompts/agents/06-BUD-CHARACTER-AND-NARRATIVE.md   |  13 +
 .../agents/07-BROWSER-3D-ENGINE-AND-RENDERING.md   |  13 +
 prompts/agents/08-UI-UX-ACCESSIBILITY.md           |  13 +
 prompts/agents/09-ASSET-AUDIO-VFX-PIPELINE.md      |  13 +
 prompts/agents/10-QA-PERFORMANCE-AND-RELEASE.md    |  13 +
 .../11-EDUCATIONAL-SCIENCE-AND-REGULATION.md       |  13 +
 .../agents/12-GAME-SYSTEMS-AND-PLUGIN-ARCHITECT.md |  13 +
 skills/README.md                                   |  17 +-
 skills/adaptive-world-simulation/SKILL.md          |   8 +
 skills/ai-tooling-and-plugin-integrations/SKILL.md |   4 +
 skills/asset-pipeline/SKILL.md                     |   8 +
 skills/authoritative-gameplay-backend/SKILL.md     |  98 ++
 skills/browser-startup-cache-pipeline/SKILL.md     |   4 +
 skills/bud-character-and-narrative/SKILL.md        |   8 +
 skills/bud-character-art/SKILL.md                  |   4 +
 skills/gameplay-fun-and-loop-design/SKILL.md       |   8 +
 skills/gameplay-ui-and-progression/SKILL.md        |   8 +
 skills/global-trade-network/SKILL.md               |   8 +
 skills/hemp-value-chain/SKILL.md                   |   8 +
 skills/immersion-audio-and-game-feel/SKILL.md      |   8 +
 skills/npc-ai-and-navigation/SKILL.md              |   8 +
 .../open-world-quest-and-faction-design/SKILL.md   |   8 +
 skills/open-world-settlement-design/SKILL.md       |   8 +
 skills/persistence-and-transactions/SKILL.md       |   8 +
 .../physical-world-items-and-interactions/SKILL.md |  97 ++
 skills/playcanvas-engine-migration/SKILL.md        |   8 +
 skills/project-onboarding/SKILL.md                 |  10 +-
 skills/quality-engineering-and-release/SKILL.md    |   8 +
 skills/recruitment-and-village-employment/SKILL.md |   8 +
 skills/science-regulation-biotech/SKILL.md         |   8 +
 skills/simulation-economy/SKILL.md                 |   8 +
 skills/survival-gameplay-and-progression/SKILL.md  |   8 +
 skills/threejs-webgl-art-direction/SKILL.md        |   8 +
 .../world-item-automation-and-simulation/SKILL.md  |  87 ++
 skills/world-rendering-and-performance/SKILL.md    |   8 +
 skills/worldbuilding-and-systemic-events/SKILL.md  |   8 +
 src/simulation/physicalWorldCommands.ts            | 986 +++++++++++++++++++++
 src/simulation/physicalWorldCore.ts                | 760 ++++++++++++++++
 tools/verify-physical-world-commands.mjs           | 222 +++++
 tools/verify-physical-world-core.mjs               | 236 +++++
 112 files changed, 4542 insertions(+), 184 deletions(-)
```

### 526f27e — feat(backend): harden physical item work orders

- SHA : `526f27efaa5b1dccea8b28b52e9a4c89f5848170`
- Date : 2026-12-11T06:21:52Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 9eb770daeff143bf501ac76f53605d905a47cc15

```text
 AI_PRODUCTION_PACK.md                              |   4 +-
 BUILD_REPORT-BACKEND-REARCHITECTURE.md             |  10 +-
 CHECKS.md                                          |   2 +-
 MEMORY.md                                          |   2 +-
 NEXT_TASK.md                                       |   4 +-
 PRESERVED_SYSTEMS.md                               |   2 +-
 PROJECT_AUDIT.md                                   |   2 +-
 README.md                                          |   2 +-
 ...OTES-v0.12.3-preview.15-backend-architecture.md |   2 +-
 .../architecture/authoritative-gameplay-backend.md |  10 +-
 .../physical-items-and-interactions.md             |   8 +-
 .../world-automation-and-job-runtime.md            |   6 +
 src/simulation/physicalWorldCommands.ts            |  89 ++++++++++-----
 src/simulation/physicalWorldCore.ts                |  80 ++++++++++---
 tools/verify-physical-world-commands.mjs           | 125 ++++++++++++++++++++-
 15 files changed, 284 insertions(+), 64 deletions(-)
```

### e782d48 — feat(world): automate physical repair work orders

- SHA : `e782d48de1ba6e87cd6b440f24c2e3d7aa8149da`
- Date : 2026-12-11T06:52:38Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 526f27efaa5b1dccea8b28b52e9a4c89f5848170

```text
 BUILD_REPORT-PHYSICAL-AUTOMATION.md                |  64 ++++
 CHECKS.md                                          | 334 ++++++++++++++-------
 MEMORY.md                                          |  21 +-
 NEXT_TASK.md                                       |  90 +++---
 PRESERVED_SYSTEMS.md                               |  13 +-
 PROJECT_AUDIT.md                                   |  22 +-
 README.md                                          |   4 +-
 RELEASE_NOTES-v0.12.3-preview.15.md                | 263 ++++++++++++++--
 .../architecture/authoritative-gameplay-backend.md |   6 +-
 .../basse-rive-physical-repair-slice.md            |  51 ++++
 .../physical-items-and-interactions.md             |  16 +-
 .../world-automation-and-job-runtime.md            |   5 +
 package.json                                       |   3 +-
 skills/authoritative-gameplay-backend/SKILL.md     |   9 +-
 skills/persistence-and-transactions/SKILL.md       |   2 +
 .../physical-world-items-and-interactions/SKILL.md |  17 +-
 .../world-item-automation-and-simulation/SKILL.md  |   5 +
 src/core/store.ts                                  | 258 ++++++++++++----
 src/core/types.ts                                  |   3 +
 src/simulation/physicalWorldAutomation.ts          |  64 ++++
 src/simulation/physicalWorldCommands.ts            |   3 +-
 src/simulation/physicalWorldCore.ts                |   2 +
 src/simulation/physicalWorldFactory.ts             | 223 ++++++++++++++
 src/simulation/physicalWorldSpatial.ts             |  63 ++++
 src/systems/save/saveGame.ts                       |  49 ++-
 src/tests/progression.test.ts                      |  66 ++--
 src/tests/saveGame.test.ts                         |  77 +++++
 src/tests/worldTransactions.test.ts                |  88 ++++--
 src/ui/App.tsx                                     |   3 +-
 src/ui/HUD.tsx                                     |   9 +-
 src/world/GreenDistrict.tsx                        |  66 +++-
 src/world/Greenhouse.tsx                           |  10 +-
 tools/verify-basse-rive-physical-loop.mjs          | 221 ++++++++++++++
 33 files changed, 1796 insertions(+), 334 deletions(-)
```

### 3f31764 — feat(npc): add physical courier delivery to repair bench

- SHA : `3f317646a57302f8de3a0f849e3dd1c751b4d64e`
- Date : 2026-12-11T10:10:51Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : e782d48de1ba6e87cd6b440f24c2e3d7aa8149da

```text
 BUILD_REPORT-PHYSICAL-NPC-COURIER.md               |  80 +++++++
 CHECKS.md                                          |   8 +
 MEMORY.md                                          |  13 ++
 NEXT_TASK.md                                       | 117 ++++++----
 PRESERVED_SYSTEMS.md                               |  10 +
 PROJECT_AUDIT.md                                   |  10 +
 README.md                                          |   4 +
 RELEASE_NOTES-v0.12.3-preview.15.md                |   9 +
 docs/architecture/physical-hauling-jobs.md         |  80 +++++++
 package.json                                       |   6 +-
 skills/npc-ai-and-navigation/SKILL.md              |  11 +-
 .../physical-world-items-and-interactions/SKILL.md |  11 +-
 .../world-item-automation-and-simulation/SKILL.md  |   9 +-
 src/core/store.ts                                  |  84 +++++--
 src/data/quests.ts                                 |   2 +-
 src/entities/npcs/VillagerAvatar.tsx               |  15 +-
 src/simulation/physicalWorldAutomation.ts          |  11 +-
 src/simulation/physicalWorldCommands.ts            | 112 +++++++++-
 src/simulation/physicalWorldCore.ts                | 126 ++++++++++-
 src/simulation/physicalWorldFactory.ts             |  49 ++++-
 src/simulation/physicalWorldHauling.ts             | 227 +++++++++++++++++++
 src/simulation/physicalWorldSpatial.ts             |  18 +-
 src/systems/save/saveGame.ts                       |   7 +-
 src/world/GreenDistrict.tsx                        |  38 +++-
 tools/verify-basse-rive-physical-courier.mjs       | 241 +++++++++++++++++++++
 tools/verify-physical-courier-store-flow.mjs       | 122 +++++++++++
 26 files changed, 1338 insertions(+), 82 deletions(-)
```

### 3d89104 — feat(logistics): add deterministic multi-worker haul scheduler

- SHA : `3d891046c51343370cdb9606cbd52ef90395dcff`
- Date : 2026-12-11T10:21:13Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 3f317646a57302f8de3a0f849e3dd1c751b4d64e

```text
 BUILD_REPORT-PHYSICAL-HAULING-SCHEDULER.md         |  56 ++++++++
 MEMORY.md                                          |   5 +
 NEXT_TASK.md                                       |  12 +-
 RELEASE_NOTES-PHYSICAL-HAULING-SCHEDULER.md        |  20 +++
 docs/architecture/physical-hauling-scheduler.md    |  31 ++++
 package.json                                       |   5 +-
 skills/README.md                                   |   3 +-
 skills/authoritative-gameplay-backend/SKILL.md     |   5 +
 skills/autonomous-physical-logistics/SKILL.md      |  53 +++++++
 .../physical-world-items-and-interactions/SKILL.md |   5 +
 src/simulation/physicalHaulingScheduler.ts         | 158 +++++++++++++++++++++
 src/simulation/physicalWorldCommands.ts            |  10 +-
 src/simulation/physicalWorldCore.ts                |  31 +++-
 src/simulation/physicalWorldHauling.ts             |  63 ++------
 src/simulation/physicalWorldSpatial.ts             |  10 +-
 tools/verify-physical-hauling-scheduler.mjs        |  61 ++++++++
 16 files changed, 463 insertions(+), 65 deletions(-)
```

### bca693e — feat: automate workstation physical supply

- SHA : `bca693eba172a868fa9ea1aea50589a6f92e521e`
- Date : 2026-12-11T10:36:13Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 3d891046c51343370cdb9606cbd52ef90395dcff

```text
 BUILD_REPORT-PHYSICAL-WORKSTATION-SUPPLY.md        |  37 ++++++
 MEMORY.md                                          |  15 +++
 NEXT_TASK.md                                       | 133 +++++++++------------
 RELEASE_NOTES-PHYSICAL-WORKSTATION-SUPPLY.md       |   8 ++
 docs/architecture/physical-hauling-jobs.md         |   7 ++
 docs/architecture/physical-hauling-scheduler.md    |  52 +++++---
 .../world-automation-and-job-runtime.md            |   9 ++
 package.json                                       |   5 +-
 skills/README.md                                   |   4 +-
 skills/autonomous-physical-logistics/SKILL.md      |  22 +++-
 .../physical-world-items-and-interactions/SKILL.md |  10 +-
 .../world-item-automation-and-simulation/SKILL.md  |  13 +-
 src/core/store.ts                                  |   3 +-
 src/simulation/physicalHaulingScheduler.ts         |  37 ++++--
 src/simulation/physicalWorkstationSupply.ts        | 115 ++++++++++++++++++
 src/simulation/physicalWorldAutomation.ts          | 107 ++++++++++++++++-
 src/simulation/physicalWorldCommands.ts            |  29 +++--
 src/simulation/physicalWorldCore.ts                |  61 ++++++++--
 src/simulation/physicalWorldFactory.ts             |  43 +++++--
 src/simulation/physicalWorldSpatial.ts             |  20 ++--
 tools/verify-physical-workstation-supply.mjs       | 110 +++++++++++++++++
 21 files changed, 690 insertions(+), 150 deletions(-)
```

### c89e003 — feat: add physical hemp seed processing industry

- SHA : `c89e0034ffb33d53054e8da1ddfd017424b1eacc`
- Date : 2026-12-11T11:26:57Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : bca693eba172a868fa9ea1aea50589a6f92e521e

```text
 ...REPORT-v0.12.3-preview.16-HEMP-SEED-INDUSTRY.md |  63 +++
 MEMORY.md                                          |  30 ++
 NEXT_TASK.md                                       | 106 +++--
 README.md                                          |   2 +-
 ..._NOTES-v0.12.3-preview.16-HEMP-SEED-INDUSTRY.md |  27 ++
 .../basse-rive-physical-repair-slice.md            |   2 +-
 .../content-catalog-and-recipe-contracts.md        |   8 +-
 docs/architecture/current-system-map.md            |   2 +-
 docs/architecture/hemp-industrial-value-chain.md   | 187 +++++----
 .../architecture/material-lots-and-traceability.md |   2 +-
 docs/architecture/physical-agriculture.md          | 105 +++++
 docs/architecture/physical-hemp-seed-industry.md   |  55 +++
 docs/architecture/physical-workshop-batches.md     |   2 +-
 .../architecture/regional-economy-and-contracts.md |   2 +-
 docs/architecture/regional-exports.md              |   2 +-
 docs/architecture/simulation-world-bridge.md       |   2 +-
 docs/architecture/world-item-automation-matrix.md  |   3 +
 docs/game-design/HEMP_PRODUCT_CATALOG.md           |  87 ++++
 .../HEMP_VALUE_CHAIN_AND_GLOBAL_TRADE.md           |  59 ++-
 docs/quality/acceptance-matrix.md                  |   2 +-
 docs/research/HEMP_RESEARCH_REFERENCES.md          |  12 +
 docs/simulation/autonomous-workforce.md            |   2 +-
 index.html                                         |   2 +-
 package.json                                       |   9 +-
 skills/README.md                                   |   3 +-
 skills/autonomous-physical-logistics/SKILL.md      |  14 +-
 skills/hemp-value-chain/SKILL.md                   |  22 +-
 skills/physical-agriculture-and-harvest/SKILL.md   |  56 +++
 .../physical-world-items-and-interactions/SKILL.md |   5 +
 .../world-item-automation-and-simulation/SKILL.md  |   7 +
 src/core/store.ts                                  | 178 +++++++-
 src/simulation/physicalAgriculture.ts              | 451 +++++++++++++++++++++
 src/simulation/physicalHaulingScheduler.ts         |   4 +-
 src/simulation/physicalHempIndustry.ts             | 177 ++++++++
 src/simulation/physicalHempIndustryLayout.ts       |  36 ++
 src/simulation/physicalWorkstationSupply.ts        |  25 +-
 src/simulation/physicalWorldAutomation.ts          |  15 +-
 src/simulation/physicalWorldCommands.ts            |  22 +-
 src/simulation/physicalWorldCore.ts                | 107 ++++-
 src/simulation/physicalWorldFactory.ts             |  60 ++-
 src/simulation/physicalWorldSpatial.ts             |  22 +-
 src/simulation/villageLayout.ts                    |   6 +
 src/ui/styles.css                                  |   2 +-
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        | 130 ++++++
 tools/audit-performance-capture.mjs                |   4 +-
 tools/audit-runtime-report.mjs                     |   4 +-
 tools/verify-performance-capture-audit.mjs         |   2 +-
 tools/verify-physical-agriculture-store.mjs        | 139 +++++++
 tools/verify-physical-agriculture.mjs              | 184 +++++++++
 tools/verify-physical-hemp-seed-chain.mjs          | 152 +++++++
 tools/verify-physical-workstation-supply.mjs       |   3 +-
 tools/verify-runtime-diagnostics.mjs               |   2 +-
 tools/verify-runtime-report-audit.mjs              |   2 +-
 tools/verify-startup-preload.mjs                   |   2 +-
 tools/verify-version-contract.mjs                  |   2 +-
 56 files changed, 2394 insertions(+), 219 deletions(-)
```

### 0fd584e — docs: record preview 16 hemp industry delivery

- SHA : `0fd584e191c7848d295c665eff203a8f21ca9a1d`
- Date : 2026-12-11T11:27:06Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : c89e0034ffb33d53054e8da1ddfd017424b1eacc

```text
 BUILD_REPORT-v0.12.3-preview.16-HEMP-SEED-INDUSTRY.md | 2 ++
 reports/preview16-implementation-commit.txt           | 3 +++
 2 files changed, 5 insertions(+)
```

### 728fa9a — feat: add physical hemp market and cooking loop

- SHA : `728fa9abc98fe3ee3d04409b67bc98e4cfbb2c6f`
- Date : 2026-12-11T15:01:33Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 0fd584e191c7848d295c665eff203a8f21ca9a1d

```text
 ARCHITECTURE.md                                    |   2 +-
 CHANGELOG.md                                       |   7 +
 CHECKS.md                                          |   7 +
 MEMORY.md                                          |  20 +-
 NEXT_TASK.md                                       |  93 +++---
 PRESERVED_SYSTEMS.md                               |   9 +
 README.md                                          |   4 +-
 SKILLS_REFERENCE.md                                |   4 +-
 docs/architecture/current-system-map.md            |   5 +-
 docs/architecture/physical-agriculture.md          |   6 +-
 docs/architecture/physical-hemp-market-and-food.md |  56 ++++
 docs/architecture/physical-hemp-seed-industry.md   |   7 +-
 docs/architecture/physical-workshop-batches.md     |   2 +-
 .../architecture/regional-economy-and-contracts.md |   2 +-
 docs/architecture/simulation-world-bridge.md       |   2 +-
 docs/quality/acceptance-matrix.md                  |   2 +-
 docs/simulation/autonomous-workforce.md            |   2 +-
 package.json                                       |   7 +-
 ...D_REPORT-v0.12.3-preview.17-HEMP-MARKET-FOOD.md |  79 +++++
 ...SE_NOTES-v0.12.3-preview.17-HEMP-MARKET-FOOD.md |  21 ++
 skills/README.md                                   |   3 +-
 skills/autonomous-physical-logistics/SKILL.md      |   2 +-
 skills/hemp-value-chain/SKILL.md                   |  16 +-
 skills/physical-hemp-food-and-market/SKILL.md      |  45 +++
 .../physical-world-items-and-interactions/SKILL.md |   1 +
 src/core/store.ts                                  | 121 +++++++-
 src/core/types.ts                                  |   2 +-
 src/simulation/physicalHempCommerce.ts             | 329 +++++++++++++++++++++
 src/simulation/physicalHempIndustry.ts             |  26 +-
 src/simulation/physicalHempIndustryLayout.ts       |   3 +
 src/simulation/physicalWorldAutomation.ts          |  13 +
 src/simulation/physicalWorldCommands.ts            |   1 -
 src/simulation/physicalWorldCore.ts                | 131 +++++++-
 src/simulation/physicalWorldFactory.ts             |  15 +-
 src/simulation/physicalWorldHauling.ts             |   2 +-
 src/simulation/physicalWorldSpatial.ts             |   5 +-
 src/simulation/villageLayout.ts                    |   1 +
 src/systems/save/saveGame.ts                       |   9 +-
 src/tests/progression.test.ts                      |  27 ++
 src/tests/saveGame.test.ts                         |  18 +-
 src/ui/App.tsx                                     |   1 +
 src/ui/HUD.tsx                                     |  15 +-
 src/ui/styles.css                                  |   8 +
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  35 ++-
 tools/verify-physical-agriculture-store.mjs        |  26 ++
 tools/verify-physical-hemp-market.mjs              | 198 +++++++++++++
 tools/verify-physical-hemp-seed-chain.mjs          |   4 +-
 tools/verify-version-contract.mjs                  |   2 +-
 49 files changed, 1295 insertions(+), 103 deletions(-)
```

### ed291c1 — feat: add physical household food service

- SHA : `ed291c13582f6c71c50517002366532f4ee4833a`
- Date : 2026-12-11T15:33:38Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 728fa9abc98fe3ee3d04409b67bc98e4cfbb2c6f

```text
 CHECKS.md                                          |  25 +-
 MEMORY.md                                          |  16 +-
 NEXT_TASK.md                                       |  55 +++-
 PROJECT_AUDIT.md                                   |  13 +-
 docs/architecture/physical-hemp-market-and-food.md |  17 +-
 docs/architecture/world-item-automation-matrix.md  |   4 +-
 package.json                                       |   8 +-
 ...T-v0.12.3-preview.18-PHYSICAL-HOUSEHOLD-FOOD.md |  52 +++
 ...S-v0.12.3-preview.18-PHYSICAL-HOUSEHOLD-FOOD.md |  25 ++
 skills/physical-hemp-food-and-market/SKILL.md      |  15 +
 src/core/store.ts                                  |  33 +-
 src/simulation/economy.ts                          |   9 +-
 src/simulation/physicalHempIndustry.ts             |   2 +-
 src/simulation/physicalHouseholdFood.ts            | 365 +++++++++++++++++++++
 src/simulation/physicalWorldAutomation.ts          |  25 +-
 src/simulation/physicalWorldCommands.ts            |   3 +
 src/simulation/physicalWorldCore.ts                |  86 ++++-
 src/simulation/physicalWorldFactory.ts             |   5 +
 src/simulation/physicalWorldSpatial.ts             |   3 +-
 src/simulation/villages.ts                         |  10 +-
 src/systems/save/saveGame.ts                       |   8 +-
 src/version.ts                                     |   2 +-
 tools/verify-physical-hemp-market.mjs              |   1 +
 tools/verify-physical-household-food-store.mjs     |  92 ++++++
 tools/verify-physical-household-food.mjs           | 125 +++++++
 tools/verify-version-contract.mjs                  |   2 +-
 26 files changed, 967 insertions(+), 34 deletions(-)
```

### e1eecab — feat: add physical household pantries and inspection

- SHA : `e1eecabbab3c5566f925442757414aee6fdb543e`
- Date : 2026-12-11T16:05:04Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : ed291c13582f6c71c50517002366532f4ee4833a

```text
 AGENTS.md                                          |   2 +-
 CHANGELOG.md                                       |  11 ++
 MEMORY.md                                          |  31 ++---
 NEXT_TASK.md                                       | 129 ++++++---------------
 SKILLS_REFERENCE.md                                |   3 +-
 docs/architecture/physical-hemp-market-and-food.md |  16 +--
 docs/architecture/world-item-automation-matrix.md  |   4 +-
 package.json                                       |   2 +-
 ...v0.12.3-preview.19-PHYSICAL-HOUSEHOLD-PANTRY.md |  89 ++++++++++++++
 ...v0.12.3-preview.19-PHYSICAL-HOUSEHOLD-PANTRY.md |  24 ++++
 skills/README.md                                   |   3 +-
 skills/physical-hemp-food-and-market/SKILL.md      |  11 +-
 .../SKILL.md                                       |  49 ++++++++
 src/core/store.ts                                  |  30 ++++-
 src/simulation/physicalHaulingScheduler.ts         |   7 +-
 src/simulation/physicalHouseholdFood.ts            |  33 ++++--
 src/simulation/physicalHouseholdPantryLayout.ts    |  45 +++++++
 src/simulation/physicalWorldCommands.ts            |   5 +-
 src/simulation/physicalWorldCore.ts                |   9 +-
 src/simulation/physicalWorldSpatial.ts             |   6 +-
 src/ui/HUD.tsx                                     |   5 +-
 src/ui/styles.css                                  |  16 +++
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  75 +++++++++++-
 tools/verify-physical-household-food-store.mjs     |  31 ++++-
 tools/verify-physical-household-food.mjs           |  26 +++++
 tools/verify-version-contract.mjs                  |   2 +-
 27 files changed, 508 insertions(+), 158 deletions(-)
```

### 8a7fe74 — feat(npc): add physical resident meal journeys and communal dining

- SHA : `8a7fe74b87d1bcdb32863ac031ca7ce6f7b4d8c1`
- Date : 2026-12-11T16:43:31Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : e1eecabbab3c5566f925442757414aee6fdb543e

```text
 NEXT_TASK.md                                       |  90 ++--
 package.json                                       |   2 +-
 ...T-v0.12.3-preview.20-PHYSICAL-RESIDENT-MEALS.md |  50 +++
 ...S-v0.12.3-preview.20-PHYSICAL-RESIDENT-MEALS.md |  30 ++
 skills/physical-hemp-food-and-market/SKILL.md      |   7 +-
 .../SKILL.md                                       |  23 +-
 src/entities/npcs/VillagerAvatar.tsx               |  28 +-
 src/simulation/physicalHaulingScheduler.ts         |   8 +-
 src/simulation/physicalHouseholdDiningLayout.ts    |  17 +
 src/simulation/physicalHouseholdFood.ts            | 475 ++++++++++++++++++---
 src/simulation/physicalWorldCore.ts                |  55 ++-
 src/simulation/villageLayout.ts                    |   8 +-
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  57 ++-
 tools/audit-performance-capture.mjs                |   4 +-
 tools/audit-runtime-report.mjs                     |   4 +-
 tools/verify-performance-capture-audit.mjs         |   2 +-
 tools/verify-physical-household-food-store.mjs     |  25 +-
 tools/verify-physical-household-food.mjs           |  96 ++++-
 tools/verify-runtime-diagnostics.mjs               |   2 +-
 tools/verify-runtime-report-audit.mjs              |   2 +-
 tools/verify-startup-preload.mjs                   |   2 +-
 tools/verify-version-contract.mjs                  |   2 +-
 23 files changed, 839 insertions(+), 152 deletions(-)
```

### 2c454e7 — feat(sim): add physical organic compost and soil amendment

- SHA : `2c454e7e435534520c55bad7f518e326c6e8a339`
- Date : 2026-12-11T17:24:31Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 8a7fe74b87d1bcdb32863ac031ca7ce6f7b4d8c1

```text
 MEMORY.md                                          |  12 ++
 NEXT_TASK.md                                       |  41 +++--
 docs/architecture/physical-hemp-market-and-food.md |  13 +-
 .../world-automation-and-job-runtime.md            |   5 +
 docs/game-design/HEMP_PRODUCT_CATALOG.md           |   3 +-
 package.json                                       |   5 +-
 ...-v0.12.3-preview.21-PHYSICAL-ORGANIC-COMPOST.md |  72 ++++++++
 ...-v0.12.3-preview.21-PHYSICAL-ORGANIC-COMPOST.md |  26 +++
 skills/README.md                                   |   3 +-
 skills/autonomous-physical-logistics/SKILL.md      |   5 +
 skills/physical-agriculture-and-harvest/SKILL.md   |   5 +
 skills/physical-hemp-food-and-market/SKILL.md      |  13 +-
 .../SKILL.md                                       |   4 +-
 skills/physical-organic-compost-and-soil/SKILL.md  |  46 ++++++
 .../world-item-automation-and-simulation/SKILL.md  |   5 +
 src/core/store.ts                                  |  41 +++--
 src/simulation/localPedestrianNavigation.ts        |   6 +-
 src/simulation/physicalAgriculture.ts              |  95 ++++++++++-
 src/simulation/physicalCompostTypes.ts             |   2 +
 src/simulation/physicalHempIndustry.ts             |   2 +-
 src/simulation/physicalHempIndustryLayout.ts       |   2 +
 src/simulation/physicalOrganicCompost.ts           | 182 +++++++++++++++++++++
 src/simulation/physicalWorkstationSupply.ts        |   7 +-
 src/simulation/physicalWorldAutomation.ts          |   7 +-
 src/simulation/physicalWorldCore.ts                |  10 +-
 src/simulation/physicalWorldFactory.ts             |   7 +-
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  28 +++-
 tools/audit-performance-capture.mjs                |   4 +-
 tools/audit-runtime-report.mjs                     |   4 +-
 tools/verify-performance-capture-audit.mjs         |   2 +-
 tools/verify-physical-organic-compost.mjs          | 157 ++++++++++++++++++
 tools/verify-runtime-diagnostics.mjs               |   2 +-
 tools/verify-runtime-report-audit.mjs              |   2 +-
 tools/verify-startup-preload.mjs                   |   2 +-
 tools/verify-version-contract.mjs                  |   2 +-
 36 files changed, 747 insertions(+), 77 deletions(-)
```

### abf5945 — feat(sim): add paid autonomous household market shopping

- SHA : `abf5945c4d13c3016c75cba93c1b807c4645b50a`
- Date : 2026-12-11T18:02:16Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 2c454e7e435534520c55bad7f518e326c6e8a339

```text
 MEMORY.md                                          |  30 +-
 NEXT_TASK.md                                       |  46 +--
 docs/architecture/physical-hemp-market-and-food.md |  20 +-
 package.json                                       |   7 +-
 ....3-preview.22-PAID-HOUSEHOLD-MARKET-SHOPPING.md |  74 +++++
 ....3-preview.22-PAID-HOUSEHOLD-MARKET-SHOPPING.md |  22 ++
 skills/README.md                                   |   3 +-
 skills/physical-hemp-food-and-market/SKILL.md      |   6 +-
 .../SKILL.md                                       |  14 +-
 .../SKILL.md                                       |  48 ++++
 src/core/store.ts                                  |  34 ++-
 src/simulation/physicalHaulingScheduler.ts         |  11 +-
 src/simulation/physicalHempCommerce.ts             |  29 +-
 src/simulation/physicalHouseholdFood.ts            | 309 ++++++++++++++++++++-
 src/simulation/physicalWorldAutomation.ts          |   6 +-
 src/simulation/physicalWorldCore.ts                |  59 +++-
 src/simulation/physicalWorldSpatial.ts             |   1 +
 src/ui/HUD.tsx                                     |   4 +-
 src/ui/styles.css                                  |   9 +
 src/version.ts                                     |   2 +-
 tools/audit-performance-capture.mjs                |   4 +-
 tools/audit-runtime-report.mjs                     |   4 +-
 tools/verify-performance-capture-audit.mjs         |   2 +-
 tools/verify-physical-household-food-store.mjs     |  12 +
 tools/verify-physical-household-purchases.mjs      | 193 +++++++++++++
 tools/verify-runtime-diagnostics.mjs               |   2 +-
 tools/verify-runtime-report-audit.mjs              |   2 +-
 tools/verify-startup-preload.mjs                   |   2 +-
 tools/verify-version-contract.mjs                  |   2 +-
 29 files changed, 871 insertions(+), 86 deletions(-)
```

### 511e4db — feat(npc): seat residents for physical household meals

- SHA : `511e4dba3d02aa15d4add35530fe60c38ac9e284`
- Date : 2026-12-11T19:39:58Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : abf5945c4d13c3016c75cba93c1b807c4645b50a

```text
 ARCHITECTURE.md                                    |  2 +-
 CHECKS.md                                          | 16 +++++-
 MEMORY.md                                          | 10 ++--
 NEXT_TASK.md                                       | 23 ++++++---
 ...TES-v0.12.3-preview.23-resident-meal-seating.md | 24 +++++++++
 package.json                                       |  7 +--
 .../SKILL.md                                       | 13 +++--
 src/entities/npcs/VillagerAvatar.tsx               | 42 +++++++++++-----
 src/entities/npcs/villagerMealPose.ts              | 31 ++++++++++++
 src/simulation/physicalHouseholdDiningLayout.ts    | 45 +++++++++++++++--
 src/simulation/physicalHouseholdFood.ts            | 22 ++++++++-
 src/version.ts                                     |  2 +-
 src/world/GreenDistrict.tsx                        | 34 +++++++++++--
 tools/verify-physical-household-food.mjs           | 28 +++++++++++
 tools/verify-version-contract.mjs                  |  2 +-
 tools/verify-villager-meal-pose.mjs                | 57 ++++++++++++++++++++++
 16 files changed, 315 insertions(+), 43 deletions(-)
```

### 70ce5e4 — feat(households): add physical non-food goods market

- SHA : `70ce5e4a362dd4e92c0d5f642ad85d510146d3e3`
- Date : 2026-12-11T20:46:31Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 511e4dba3d02aa15d4add35530fe60c38ac9e284

```text
 AAA_REMAINING_TASKS.md                             |   2 +
 ARCHITECTURE.md                                    |   9 +-
 BACKLOG.md                                         |   7 +
 ...-v0.12.3-preview.24-household-goods-commerce.md |  69 +++
 CHANGELOG.md                                       |  11 +
 CHECKS.md                                          |  10 +
 MEMORY.md                                          |  10 +-
 NEXT_TASK.md                                       |  32 +-
 PRESERVED_SYSTEMS.md                               |   1 +
 ...-v0.12.3-preview.24-household-goods-commerce.md |  38 ++
 package.json                                       |   8 +-
 skills/README.md                                   |   2 +-
 .../SKILL.md                                       |  14 +-
 src/core/store.ts                                  |  15 +-
 src/simulation/physicalHaulingScheduler.ts         |   5 +-
 src/simulation/physicalHempCommerce.ts             |  30 +-
 src/simulation/physicalHouseholdFood.ts            |   9 +-
 src/simulation/physicalHouseholdGoods.ts           | 492 +++++++++++++++++++++
 src/simulation/physicalHouseholdGoodsPricing.ts    |  57 +++
 src/simulation/physicalWorldAutomation.ts          |   8 +-
 src/simulation/physicalWorldCore.ts                | 111 +++++
 src/systems/save/saveGame.ts                       |   8 +-
 src/ui/HUD.tsx                                     |  12 +-
 src/ui/styles.css                                  |   1 +
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  75 ++++
 tools/verify-physical-agriculture-store.mjs        |   8 +-
 tools/verify-physical-household-goods-store.mjs    |  98 ++++
 tools/verify-physical-household-goods.mjs          | 179 ++++++++
 tools/verify-version-contract.mjs                  |   2 +-
 30 files changed, 1273 insertions(+), 52 deletions(-)
```

### 1ac6780 — feat(compost): add physical batch maturation and turning

- SHA : `1ac6780e0824df0329adfa65ee013a2579b0ba63`
- Date : 2026-12-11T21:19:12Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 70ce5e4a362dd4e92c0d5f642ad85d510146d3e3

```text
 AAA_REMAINING_TASKS.md                             |   9 +
 ARCHITECTURE.md                                    |  10 +-
 BACKLOG.md                                         |   2 +-
 ....12.3-preview.25-physical-compost-management.md |  55 ++++
 CHANGELOG.md                                       |  10 +
 MEMORY.md                                          |  21 +-
 NEXT_TASK.md                                       |  23 +-
 ....12.3-preview.25-physical-compost-management.md |  34 +++
 SKILLS_REFERENCE.md                                |   2 +-
 package.json                                       |   5 +-
 skills/README.md                                   |   2 +-
 skills/physical-organic-compost-and-soil/SKILL.md  |  12 +-
 src/core/store.ts                                  |  53 +++-
 src/simulation/physicalAgriculture.ts              |   9 +
 src/simulation/physicalOrganicCompost.ts           | 340 ++++++++++++++++++++-
 src/simulation/physicalWorldAutomation.ts          |   4 +
 src/simulation/physicalWorldCore.ts                |  69 ++++-
 src/simulation/physicalWorldFactory.ts             |   3 +
 src/simulation/physicalWorldHauling.ts             |  10 +
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  23 +-
 tools/verify-physical-courier-store-flow.mjs       |   4 +
 .../verify-physical-organic-compost-management.mjs | 217 +++++++++++++
 tools/verify-physical-organic-compost.mjs          |  39 ++-
 tools/verify-version-contract.mjs                  |   2 +-
 25 files changed, 926 insertions(+), 34 deletions(-)
```

### dbc2a54 — feat(compost): add physical well and batch hydration

- SHA : `dbc2a54585261bd20ce6c76ba789f3f8c092496d`
- Date : 2026-12-11T22:04:32Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 1ac6780e0824df0329adfa65ee013a2579b0ba63

```text
 AAA_REMAINING_TASKS.md                             |   5 +-
 ARCHITECTURE.md                                    |  12 +-
 BACKLOG.md                                         |   2 +-
 ...RT-v0.12.3-preview.26-physical-compost-water.md |  78 ++++++
 CHANGELOG.md                                       |  10 +
 CHECKS.md                                          |  12 +-
 MEMORY.md                                          |  23 +-
 NEXT_TASK.md                                       |  33 ++-
 README.md                                          |   4 +-
 ...ES-v0.12.3-preview.26-physical-compost-water.md |  36 +++
 package.json                                       |   7 +-
 skills/physical-organic-compost-and-soil/SKILL.md  |  21 +-
 src/core/store.ts                                  |  51 +++-
 src/simulation/physicalHaulingScheduler.ts         |   3 +-
 src/simulation/physicalOrganicCompost.ts           | 279 +++++++++++++++++++--
 src/simulation/physicalWorldCommands.ts            |  16 +-
 src/simulation/physicalWorldCore.ts                |  48 +++-
 src/simulation/villageLayout.ts                    |   2 +
 src/ui/HUD.tsx                                     |   3 +
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  32 ++-
 tools/verify-physical-organic-compost-water.mjs    | 186 ++++++++++++++
 tools/verify-runtime-diagnostics.mjs               |   2 +-
 tools/verify-version-contract.mjs                  |   2 +-
 24 files changed, 805 insertions(+), 64 deletions(-)
```

### 56810fc — feat(compost): automate resident compost maintenance

- SHA : `56810fc17e1ea2ca09c3e16791a7e90b6480a2fe`
- Date : 2026-12-11T22:37:57Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : dbc2a54585261bd20ce6c76ba789f3f8c092496d

```text
 AAA_REMAINING_TASKS.md                             |   2 +-
 ARCHITECTURE.md                                    |  11 +-
 ...0.12.3-preview.27-autonomous-compost-workers.md |  58 +++
 CHANGELOG.md                                       |  11 +
 CHECKS.md                                          |   7 +
 MEMORY.md                                          |  33 +-
 NEXT_TASK.md                                       |  26 +-
 PRESERVED_SYSTEMS.md                               |  10 +
 README.md                                          |   4 +-
 ...0.12.3-preview.27-autonomous-compost-workers.md |  25 +
 package.json                                       |   7 +-
 skills/physical-organic-compost-and-soil/SKILL.md  |  12 +
 src/core/store.ts                                  |  47 +-
 src/simulation/physicalAgriculture.ts              |   3 +
 src/simulation/physicalHouseholdGoods.ts           |   5 +-
 src/simulation/physicalOrganicCompost.ts           |  69 ++-
 src/simulation/physicalOrganicCompostWorkers.ts    | 501 +++++++++++++++++++++
 src/simulation/physicalWorldAutomation.ts          |  21 +-
 src/simulation/physicalWorldCore.ts                |  81 +++-
 src/simulation/physicalWorldSpatial.ts             |   6 +-
 src/simulation/villageLayout.ts                    |   1 +
 src/ui/HUD.tsx                                     |  31 +-
 src/version.ts                                     |   3 +-
 src/world/GreenDistrict.tsx                        |  61 ++-
 tools/verify-physical-organic-compost-workers.mjs  | 265 +++++++++++
 tools/verify-version-contract.mjs                  |   2 +-
 26 files changed, 1263 insertions(+), 39 deletions(-)
```

### 00f094f — feat(hemp): add physical stalk retting and decortication

- SHA : `00f094f136722f75baaeabc8db147a05053d6589`
- Date : 2026-12-11T23:08:32Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 56810fc17e1ea2ca09c3e16791a7e90b6480a2fe

```text
 ARCHITECTURE.md                                    |   8 +-
 ...ORT-v0.12.3-preview.28-hemp-stalk-processing.md |  66 ++++++++++
 CHANGELOG.md                                       |   8 ++
 CHECKS.md                                          |   9 ++
 MEMORY.md                                          |  29 ++++-
 NEXT_TASK.md                                       |  30 ++++-
 README.md                                          |   5 +-
 ...TES-v0.12.3-preview.28-hemp-stalk-processing.md |  23 ++++
 docs/architecture/hemp-industrial-value-chain.md   |  16 ++-
 .../architecture/material-lots-and-traceability.md |   4 +
 .../architecture/physical-hemp-stalk-processing.md |  60 +++++++++
 docs/architecture/world-item-automation-matrix.md  |   2 +-
 docs/quality/acceptance-matrix.md                  |   6 +-
 package.json                                       |   7 +-
 skills/hemp-value-chain/SKILL.md                   |   8 ++
 src/core/store.ts                                  |   4 +-
 src/simulation/physicalHempIndustry.ts             |  69 ++++++++++-
 src/simulation/physicalHempIndustryLayout.ts       |   5 +
 src/simulation/physicalHouseholdGoods.ts           |   2 +
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  42 +++++--
 tools/verify-physical-hemp-stalk-chain.mjs         | 138 +++++++++++++++++++++
 tools/verify-physical-household-goods.mjs          |  19 ++-
 tools/verify-version-contract.mjs                  |   2 +-
 24 files changed, 528 insertions(+), 36 deletions(-)
```

### e4b42dd — feat(hemp): add physical fibre grading and hackling stages

- SHA : `e4b42ddd8e5376d74a30680c59fa69a58f2906ad`
- Date : 2026-12-11T23:23:56Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 00f094f136722f75baaeabc8db147a05053d6589

```text
 ARCHITECTURE.md                                    |   6 +-
 ...REPORT-v0.12.3-preview.29-hemp-fibre-grading.md |  66 +++++++
 CHANGELOG.md                                       |  10 +
 CHECKS.md                                          |   7 +
 MEMORY.md                                          |  21 +++
 NEXT_TASK.md                                       | 147 +++------------
 PRESERVED_SYSTEMS.md                               |   9 +
 README.md                                          |   4 +-
 ..._NOTES-v0.12.3-preview.29-hemp-fibre-grading.md |  22 +++
 .../architecture/physical-hemp-stalk-processing.md | 107 +++++++----
 package.json                                       |   2 +-
 skills/hemp-value-chain/SKILL.md                   |  14 +-
 src/simulation/physicalHempIndustry.ts             | 162 +++++++++++++---
 src/simulation/physicalHempIndustryLayout.ts       |   3 +
 src/simulation/physicalHouseholdGoods.ts           |   6 +
 src/simulation/physicalWorldCommands.ts            |  10 +-
 src/simulation/physicalWorldCore.ts                |  44 +++++
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  64 +++++--
 tools/verify-physical-hemp-stalk-chain.mjs         | 210 ++++++++++++++-------
 tools/verify-physical-household-goods.mjs          |   9 +-
 tools/verify-version-contract.mjs                  |   2 +-
 22 files changed, 647 insertions(+), 280 deletions(-)
```

### 7b611c0 — feat(hemp): add physical spinning and cordage line

- SHA : `7b611c03373b314dff01b0ced530cdadc385d29e`
- Date : 2026-12-12T00:48:35Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : e4b42ddd8e5376d74a30680c59fa69a58f2906ad

```text
 ARCHITECTURE.md                                    |   8 +-
 ...ORT-v0.12.3-preview.30-hemp-spinning-cordage.md |  56 ++++++++++
 CHANGELOG.md                                       |  11 ++
 CHECKS.md                                          |  13 ++-
 MEMORY.md                                          |  23 +++-
 NEXT_TASK.md                                       |  51 +++++----
 PRESERVED_SYSTEMS.md                               |  16 +--
 README.md                                          |   4 +-
 ...TES-v0.12.3-preview.30-hemp-spinning-cordage.md |  26 +++++
 docs/architecture/hemp-industrial-value-chain.md   |  10 +-
 .../architecture/physical-hemp-stalk-processing.md |  35 +++++-
 docs/architecture/world-item-automation-matrix.md  |   2 +-
 index.html                                         |   2 +-
 package.json                                       |   2 +-
 skills/hemp-value-chain/SKILL.md                   |  17 +--
 src/core/store.ts                                  |  21 ++--
 src/simulation/physicalHempIndustry.ts             | 100 ++++++++++++++++-
 src/simulation/physicalHempIndustryLayout.ts       |   3 +
 src/simulation/physicalHouseholdGoods.ts           |   4 +
 src/simulation/physicalWorkstationSupply.ts        |  13 ++-
 src/simulation/physicalWorldAutomation.ts          |   4 +-
 src/simulation/physicalWorldCommands.ts            |  25 ++++-
 src/simulation/physicalWorldCore.ts                | 106 +++++++++++++++++-
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  22 +++-
 tools/verify-physical-hemp-stalk-chain.mjs         | 123 +++++++++++++++++++--
 tools/verify-physical-household-goods-store.mjs    |  42 +++++++
 tools/verify-physical-household-goods.mjs          |  10 +-
 tools/verify-startup-preload.mjs                   |   2 +-
 tools/verify-version-contract.mjs                  |   2 +-
 30 files changed, 654 insertions(+), 101 deletions(-)
```

### b7fae26 — feat(hemp): add physical tow papermaking line

- SHA : `b7fae265cebae4c623154131d0424970b9dc5e53`
- Date : 2026-12-12T01:16:00Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 7b611c03373b314dff01b0ced530cdadc385d29e

```text
 AAA_REMAINING_TASKS.md                             |   2 +-
 ARCHITECTURE.md                                    |  10 +-
 BACKLOG.md                                         |   6 +-
 ...ORT-v0.12.3-preview.31-hemp-paper-production.md |  62 +++++++++
 CHANGELOG.md                                       |  10 ++
 CHECKS.md                                          |   9 ++
 MEMORY.md                                          |  17 ++-
 NEXT_TASK.md                                       |  62 ++++-----
 PRESERVED_SYSTEMS.md                               |   9 ++
 README.md                                          |   7 +-
 ...TES-v0.12.3-preview.31-hemp-paper-production.md |  26 ++++
 TECHNICAL_RISKS.md                                 |   2 +-
 docs/architecture/hemp-industrial-value-chain.md   |   9 +-
 .../architecture/physical-hemp-paper-processing.md |  68 ++++++++++
 .../architecture/physical-hemp-stalk-processing.md |  10 +-
 docs/architecture/world-item-automation-matrix.md  |   2 +-
 index.html                                         |   2 +-
 package.json                                       |   7 +-
 skills/hemp-value-chain/SKILL.md                   |  12 ++
 src/core/store.ts                                  |  58 ++++++++-
 src/simulation/physicalHempIndustry.ts             | 125 +++++++++++++++++-
 src/simulation/physicalHempIndustryLayout.ts       |  11 ++
 src/simulation/physicalHouseholdGoods.ts           |   4 +
 src/simulation/physicalOrganicCompost.ts           |  10 +-
 src/simulation/physicalWorkstationSupply.ts        |   8 +-
 src/simulation/physicalWorldAutomation.ts          |   4 +-
 src/simulation/physicalWorldCommands.ts            |  20 ++-
 src/simulation/physicalWorldCore.ts                | 113 +++++++++++++++-
 src/simulation/physicalWorldSpatial.ts             |   6 +-
 src/simulation/villageLayout.ts                    |   3 +-
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  53 +++++++-
 tools/verify-physical-hemp-paper-contract.mjs      |  85 ++++++++++++
 tools/verify-physical-hemp-stalk-chain.mjs         | 145 +++++++++++++++++++--
 tools/verify-physical-household-goods.mjs          |  31 ++++-
 tools/verify-startup-preload.mjs                   |   2 +-
 tools/verify-version-contract.mjs                  |   2 +-
 37 files changed, 917 insertions(+), 97 deletions(-)
```

### dfef7ea — feat(hemp): add physical hemp-lime construction line

- SHA : `dfef7ea9f813f4d997a4ff974f533f610d6192cc`
- Date : 2026-12-12T02:12:44Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : b7fae265cebae4c623154131d0424970b9dc5e53

```text
 ARCHITECTURE.md                                    |   4 +
 ...RT-v0.12.3-preview.32-hemp-lime-construction.md |  38 +++
 CHANGELOG.md                                       |   8 +
 CHECKS.md                                          |  10 +
 MEMORY.md                                          |  16 +-
 NEXT_TASK.md                                       |  63 ++---
 ...ES-v0.12.3-preview.32-hemp-lime-construction.md |  19 ++
 .../physical-hemp-lime-construction.md             |  36 +++
 package.json                                       |   7 +-
 skills/hemp-value-chain/SKILL.md                   |   8 +
 src/core/store.ts                                  |  48 +++-
 src/simulation/physicalHempCommerce.ts             |   5 +
 src/simulation/physicalHempConstruction.ts         | 289 +++++++++++++++++++++
 src/simulation/physicalHempConstructionLayout.ts   |  65 +++++
 src/simulation/physicalHempIndustry.ts             |  17 +-
 src/simulation/physicalWorkstationSupply.ts        |   4 +
 src/simulation/physicalWorldAutomation.ts          |   3 +-
 src/simulation/physicalWorldCommands.ts            |  23 +-
 src/simulation/physicalWorldCore.ts                | 251 ++++++++++++++++--
 src/simulation/physicalWorldFactory.ts             |   5 +-
 src/simulation/physicalWorldSpatial.ts             |   7 +-
 src/simulation/villageLayout.ts                    |  14 +-
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  91 +++++++
 tools/verify-physical-hemp-construction.mjs        | 119 +++++++++
 tools/verify-physical-hemp-stalk-chain.mjs         |  90 ++++++-
 tools/verify-version-contract.mjs                  |   2 +-
 27 files changed, 1168 insertions(+), 76 deletions(-)
```

### 8a4aea0 — feat(construction): place physical hemp-lime wall blocks

- SHA : `8a4aea0192b52652d6060d854b5ee4209c0bf197`
- Date : 2026-12-12T02:25:35Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : dfef7ea9f813f4d997a4ff974f533f610d6192cc

```text
 BACKLOG.md                                         |   6 +-
 ...12.3-preview.33-physical-hemp-wall-placement.md |  51 +++++
 CHANGELOG.md                                       |  10 +
 MEMORY.md                                          |  16 +-
 NEXT_TASK.md                                       |  70 +++----
 PRESERVED_SYSTEMS.md                               |  10 +
 ...12.3-preview.33-physical-hemp-wall-placement.md |  36 ++++
 .../architecture/authoritative-gameplay-backend.md |   5 +
 .../physical-hemp-lime-construction.md             |   7 +-
 package.json                                       |   5 +-
 .../physical-world-items-and-interactions/SKILL.md |  10 +
 src/core/store.ts                                  |  39 +++-
 src/simulation/physicalHempConstruction.ts         |  42 ++++-
 src/simulation/physicalHempConstructionLayout.ts   |  15 ++
 src/simulation/physicalWorldCommands.ts            |  99 +++++++++-
 src/simulation/physicalWorldCore.ts                |  71 ++++++-
 src/simulation/physicalWorldFactory.ts             |   2 +-
 src/simulation/physicalWorldSpatial.ts             |   6 +-
 src/ui/HUD.tsx                                     |  10 +-
 src/ui/styles.css                                  |  39 ++++
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  13 +-
 tools/verify-026-rebuild.mjs                       |  10 +
 tools/verify-physical-hemp-wall-construction.mjs   | 207 +++++++++++++++++++++
 tools/verify-version-contract.mjs                  |   2 +-
 25 files changed, 726 insertions(+), 57 deletions(-)
```

### d0ba8a7 — feat: add autonomous hemp-lime construction workers

- SHA : `d0ba8a7fab008ddf25f9b395bccf8fd5617e31a7`
- Date : 2026-12-12T02:55:03Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 8a4aea0192b52652d6060d854b5ee4209c0bf197

```text
 ...-v0.12.3-preview.34-autonomous-hemp-builders.md |  50 ++++
 CHANGELOG.md                                       |  10 +
 CHECKS.md                                          |   7 +
 MEMORY.md                                          |  13 +-
 NEXT_TASK.md                                       |  57 ++--
 ...-v0.12.3-preview.34-autonomous-hemp-builders.md |  30 ++
 .../physical-hemp-lime-construction.md             |   7 +-
 package.json                                       |   5 +-
 skills/hemp-value-chain/SKILL.md                   |  11 +
 src/entities/npcs/VillagerAvatar.tsx               |   3 +-
 src/simulation/physicalHempConstruction.ts         |   3 +-
 src/simulation/physicalHempConstructionWorkers.ts  | 320 +++++++++++++++++++++
 src/simulation/physicalWorldAutomation.ts          |  16 +-
 src/simulation/physicalWorldCommands.ts            |  40 ++-
 src/simulation/physicalWorldCore.ts                | 138 ++++++++-
 src/simulation/physicalWorldFactory.ts             |   2 +-
 src/simulation/physicalWorldSpatial.ts             |   2 +
 src/ui/HUD.tsx                                     |  23 +-
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  34 ++-
 tools/verify-026-rebuild.mjs                       |   6 +-
 .../verify-physical-hemp-construction-workers.mjs  | 209 ++++++++++++++
 tools/verify-physical-world-commands.mjs           |  24 ++
 tools/verify-version-contract.mjs                  |   2 +-
 24 files changed, 957 insertions(+), 57 deletions(-)
```

### fef53aa — feat: add local limestone quarry and hydraulic lime industry

- SHA : `fef53aa1490ec05c1eeb88f57d5f7bafa42e763f`
- Date : 2026-12-12T03:34:22Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : d0ba8a7fab008ddf25f9b395bccf8fd5617e31a7

```text
 ARCHITECTURE.md                                    |   5 +
 BACKLOG.md                                         |  12 +-
 ...preview.35-limestone-hydraulic-lime-industry.md |  66 +++
 CHANGELOG.md                                       |  11 +
 MEMORY.md                                          |  13 +-
 NEXT_TASK.md                                       |  72 +--
 PRESERVED_SYSTEMS.md                               |  11 +
 README.md                                          |   4 +-
 ...preview.35-limestone-hydraulic-lime-industry.md |  26 +
 .../physical-limestone-local-hydraulic-lime.md     |  56 +++
 package.json                                       |   7 +-
 skills/hemp-value-chain/SKILL.md                   |  11 +
 src/simulation/physicalHaulingScheduler.ts         |  12 +-
 src/simulation/physicalLimeIndustry.ts             | 532 +++++++++++++++++++++
 src/simulation/physicalLimeIndustryLayout.ts       |  52 ++
 src/simulation/physicalWorldAutomation.ts          |  18 +-
 src/simulation/physicalWorldCommands.ts            |  11 +-
 src/simulation/physicalWorldCore.ts                | 206 +++++++-
 src/simulation/physicalWorldFactory.ts             |  11 +-
 src/simulation/physicalWorldHauling.ts             |  14 +-
 src/simulation/physicalWorldSpatial.ts             |   9 +
 src/simulation/villageLayout.ts                    |   2 +
 src/ui/HUD.tsx                                     |  41 +-
 src/ui/styles.css                                  |   2 +-
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        | 123 ++++-
 tools/verify-026-rebuild.mjs                       |  10 +-
 tools/verify-physical-lime-industry.mjs            | 325 +++++++++++++
 tools/verify-version-contract.mjs                  |   2 +-
 29 files changed, 1598 insertions(+), 68 deletions(-)
```

### 9abae4e — Add profiled hemp fuel and autonomous lime water supply

- SHA : `9abae4ea08fa74bfcb786ff04165a3e248665754`
- Date : 2026-12-12T04:08:37Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : fef53aa1490ec05c1eeb88f57d5f7bafa42e763f

```text
 ARCHITECTURE.md                                    |   9 +
 BACKLOG.md                                         |   8 +
 ...view.36-biogenic-fuel-and-lime-water-workers.md |  93 ++++++++
 CHANGELOG.md                                       |  12 ++
 MEMORY.md                                          |   4 +-
 NEXT_TASK.md                                       |  86 +++++---
 PRESERVED_SYSTEMS.md                               |   4 +
 README.md                                          |   4 +-
 ...view.36-biogenic-fuel-and-lime-water-workers.md |  37 ++++
 .../physical-limestone-local-hydraulic-lime.md     |  10 +-
 package.json                                       |   2 +-
 skills/hemp-value-chain/SKILL.md                   |   9 +
 src/simulation/physicalHempIndustry.ts             |   9 +-
 src/simulation/physicalLimeIndustry.ts             | 237 ++++++++++++++++++++-
 src/simulation/physicalOrganicCompost.ts           |  11 +-
 src/simulation/physicalOrganicCompostWorkers.ts    |   2 +
 src/simulation/physicalWorldAutomation.ts          |  20 +-
 src/simulation/physicalWorldCommands.ts            |   9 +-
 src/simulation/physicalWorldCore.ts                | 111 +++++++++-
 src/simulation/physicalWorldSpatial.ts             |   2 +-
 src/ui/HUD.tsx                                     |  27 ++-
 src/version.ts                                     |   2 +-
 tools/verify-026-rebuild.mjs                       |   2 +-
 tools/verify-physical-hemp-stalk-chain.mjs         |   8 +
 tools/verify-physical-lime-industry.mjs            | 106 ++++++++-
 tools/verify-physical-organic-compost-workers.mjs  |  15 +-
 tools/verify-version-contract.mjs                  |   2 +-
 27 files changed, 757 insertions(+), 84 deletions(-)
```

### 822545c — feat: integrate field-grown hemp fuel and task skill routing

- SHA : `822545c4a8b1e40f184e10a1ae0e2170176e43e3`
- Date : 2026-12-12T08:13:46Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 9abae4ea08fa74bfcb786ff04165a3e248665754

```text
 AGENTS.md                                          |    6 +-
 ARCHITECTURE.md                                    |   11 +-
 ...PORT-v0.12.3-preview.37-harvest-to-kiln-fuel.md |   60 +
 CHANGELOG.md                                       |   11 +
 MEMORY.md                                          |   11 +-
 NEXT_TASK.md                                       |   77 +-
 PRESERVED_SYSTEMS.md                               |    6 +-
 README.md                                          |    6 +-
 ...OTES-v0.12.3-preview.37-harvest-to-kiln-fuel.md |   30 +
 .../physical-limestone-local-hydraulic-lime.md     |    8 +-
 package.json                                       |   11 +-
 references/skills-rpg-ganja-cbd-original.zip       |  Bin 0 -> 341076 bytes
 .../skills-rpg-ganja-cbd-original.zip.sha256       |    1 +
 references/skills-rpg-ganja-cbd/00_INDEX.md        |   90 ++
 .../00_fondations/architecture_jeu/SKILL.md        |   66 ++
 .../architecture_jeu/exemples/scenario_minimal.md  |   19 +
 .../00_fondations/architecture_jeu/references.md   |   30 +
 .../00_fondations/data_driven_design/SKILL.md      |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../00_fondations/data_driven_design/references.md |   30 +
 .../00_fondations/performance_profiling/SKILL.md   |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../performance_profiling/references.md            |   30 +
 .../00_fondations/prototype_rapide/SKILL.md        |   66 ++
 .../prototype_rapide/exemples/scenario_minimal.md  |   19 +
 .../00_fondations/prototype_rapide/references.md   |   30 +
 .../00_fondations/tests_et_debug/SKILL.md          |   66 ++
 .../tests_et_debug/exemples/scenario_minimal.md    |   19 +
 .../00_fondations/tests_et_debug/references.md     |   30 +
 references/skills-rpg-ganja-cbd/01_MANIFEST.json   | 1232 ++++++++++++++++++++
 .../biomes_et_terrain_procedural/SKILL.md          |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../biomes_et_terrain_procedural/references.md     |   30 +
 .../meteo_cycle_jour_nuit/SKILL.md                 |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../meteo_cycle_jour_nuit/references.md            |   30 +
 .../navmesh_et_pathfinding/SKILL.md                |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../navmesh_et_pathfinding/references.md           |   30 +
 .../01_monde_ouvert_3d/persistance_monde/SKILL.md  |   66 ++
 .../persistance_monde/exemples/scenario_minimal.md |   19 +
 .../persistance_monde/references.md                |   30 +
 .../01_monde_ouvert_3d/streaming_monde/SKILL.md    |   66 ++
 .../streaming_monde/exemples/scenario_minimal.md   |   19 +
 .../streaming_monde/references.md                  |   30 +
 .../vegetation_et_ecosystemes/SKILL.md             |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../vegetation_et_ecosystemes/references.md        |   30 +
 .../world_partition_lod/SKILL.md                   |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../world_partition_lod/references.md              |   30 +
 .../world_tools_et_telemetrie/SKILL.md             |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../world_tools_et_telemetrie/references.md        |   30 +
 references/skills-rpg-ganja-cbd/02_SOURCES.md      |   95 ++
 .../02_rpg_gameplay/animation_et_feedback/SKILL.md |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../animation_et_feedback/references.md            |   30 +
 .../02_rpg_gameplay/combat/SKILL.md                |   66 ++
 .../combat/exemples/scenario_minimal.md            |   19 +
 .../02_rpg_gameplay/combat/references.md           |   30 +
 .../02_rpg_gameplay/controles_camera_3d/SKILL.md   |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../controles_camera_3d/references.md              |   30 +
 .../02_rpg_gameplay/crafting/SKILL.md              |   66 ++
 .../crafting/exemples/scenario_minimal.md          |   19 +
 .../02_rpg_gameplay/crafting/references.md         |   30 +
 .../dialogue_et_reputation/SKILL.md                |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../dialogue_et_reputation/references.md           |   30 +
 .../interaction_3d_et_inspection/SKILL.md          |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../interaction_3d_et_inspection/references.md     |   30 +
 .../02_rpg_gameplay/inventaire_equipement/SKILL.md |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../inventaire_equipement/references.md            |   30 +
 .../02_rpg_gameplay/quetes/SKILL.md                |   66 ++
 .../quetes/exemples/scenario_minimal.md            |   19 +
 .../02_rpg_gameplay/quetes/references.md           |   30 +
 .../02_rpg_gameplay/sauvegarde/SKILL.md            |   66 ++
 .../sauvegarde/exemples/scenario_minimal.md        |   19 +
 .../02_rpg_gameplay/sauvegarde/references.md       |   30 +
 .../02_rpg_gameplay/stats_et_progression/SKILL.md  |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../stats_et_progression/references.md             |   30 +
 references/skills-rpg-ganja-cbd/03_LICENSES.md     |   48 +
 .../chaines_de_production/SKILL.md                 |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../chaines_de_production/references.md            |   46 +
 .../commerce_et_agents_marchands/SKILL.md          |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../commerce_et_agents_marchands/references.md     |   30 +
 .../consommation_et_besoins/SKILL.md               |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../consommation_et_besoins/references.md          |   46 +
 .../equilibrage_economique/SKILL.md                |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../equilibrage_economique/references.md           |   30 +
 .../factions_et_contrats/SKILL.md                  |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../factions_et_contrats/references.md             |   30 +
 .../logistique_et_caravanes/SKILL.md               |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../logistique_et_caravanes/references.md          |   30 +
 .../03_economie_realiste/prix_et_marches/SKILL.md  |   66 ++
 .../prix_et_marches/exemples/scenario_minimal.md   |   19 +
 .../prix_et_marches/references.md                  |   38 +
 .../simulation_offre_demande/SKILL.md              |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../simulation_offre_demande/references.md         |   30 +
 .../simulation_stocks_et_entrepots/SKILL.md        |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../simulation_stocks_et_entrepots/references.md   |   30 +
 references/skills-rpg-ganja-cbd/04_ROADMAP.md      |   73 ++
 .../besoins_et_schedules/SKILL.md                  |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../besoins_et_schedules/references.md             |   46 +
 .../construction_et_colonie/SKILL.md               |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../construction_et_colonie/references.md          |   46 +
 .../emergent_behavior_et_debug/SKILL.md            |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../emergent_behavior_et_debug/references.md       |   30 +
 .../job_system_et_priorites/SKILL.md               |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../job_system_et_priorites/references.md          |   54 +
 .../pathfinding_crowds/SKILL.md                    |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../pathfinding_crowds/references.md               |   30 +
 .../relations_sociales_et_reputation_npc/SKILL.md  |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../references.md                                  |   30 +
 .../simulation_lod_npc/SKILL.md                    |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../simulation_lod_npc/references.md               |   38 +
 .../transport_ressources/SKILL.md                  |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../transport_ressources/references.md             |   46 +
 .../utility_ai_goap/SKILL.md                       |   66 ++
 .../utility_ai_goap/exemples/scenario_minimal.md   |   19 +
 .../utility_ai_goap/references.md                  |   30 +
 .../skills-rpg-ganja-cbd/05_SKILL_TEMPLATE.md      |   51 +
 .../conformite_et_rating/SKILL.md                  |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../conformite_et_rating/references.md             |   38 +
 .../cultivation_et_varietes/SKILL.md               |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../cultivation_et_varietes/references.md          |   30 +
 .../ecology_durabilite_et_ethique/SKILL.md         |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../ecology_durabilite_et_ethique/references.md    |   30 +
 .../narration_et_quests/SKILL.md                   |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../narration_et_quests/references.md              |   30 +
 .../reglementation_fictive/SKILL.md                |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../reglementation_fictive/references.md           |   30 +
 .../retail_et_marches/SKILL.md                     |   66 ++
 .../retail_et_marches/exemples/scenario_minimal.md |   19 +
 .../retail_et_marches/references.md                |   30 +
 .../transformation_extraction/SKILL.md             |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../transformation_extraction/references.md        |   30 +
 .../worldbuilding_fictif/SKILL.md                  |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../worldbuilding_fictif/references.md             |   30 +
 references/skills-rpg-ganja-cbd/06_CANDIDATES.md   |   64 +
 .../06_production_et_outils/audio_et_ui/SKILL.md   |   66 ++
 .../audio_et_ui/exemples/scenario_minimal.md       |   19 +
 .../audio_et_ui/references.md                      |   38 +
 .../06_production_et_outils/ci_cd/SKILL.md         |   66 ++
 .../ci_cd/exemples/scenario_minimal.md             |   19 +
 .../06_production_et_outils/ci_cd/references.md    |   30 +
 .../06_production_et_outils/documentation/SKILL.md |   66 ++
 .../documentation/exemples/scenario_minimal.md     |   19 +
 .../documentation/references.md                    |   30 +
 .../gestion_projet_et_production/SKILL.md          |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../gestion_projet_et_production/references.md     |   30 +
 .../git_et_versioning/SKILL.md                     |   66 ++
 .../git_et_versioning/exemples/scenario_minimal.md |   19 +
 .../git_et_versioning/references.md                |   30 +
 .../localisation_et_accessibilite/SKILL.md         |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../localisation_et_accessibilite/references.md    |   30 +
 .../modding_et_data/SKILL.md                       |   66 ++
 .../modding_et_data/exemples/scenario_minimal.md   |   19 +
 .../modding_et_data/references.md                  |   46 +
 .../outils_editeur/SKILL.md                        |   66 ++
 .../outils_editeur/exemples/scenario_minimal.md    |   19 +
 .../outils_editeur/references.md                   |   38 +
 .../pipeline_assets_3d/SKILL.md                    |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../pipeline_assets_3d/references.md               |   30 +
 .../release_qa_et_telemetrie/SKILL.md              |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../release_qa_et_telemetrie/references.md         |   38 +
 .../securite_privacy_et_supply_chain/SKILL.md      |   66 ++
 .../exemples/scenario_minimal.md                   |   19 +
 .../securite_privacy_et_supply_chain/references.md |   30 +
 .../skills-rpg-ganja-cbd/07_RESEARCH_GAPS.md       |   23 +
 .../skills-rpg-ganja-cbd/99_annexes/glossaire.md   |   20 +
 .../99_annexes/idees_a_tester.md                   |   17 +
 .../99_annexes/references_brutes.md                |    3 +
 references/skills-rpg-ganja-cbd/README.md          |   23 +
 skills/ACTIVE_TASK.json                            |   89 ++
 skills/PACK_SKILL_FUSION_MAP.md                    |   74 ++
 skills/README.md                                   |   25 +-
 skills/SOURCE_SKILL_FUSION.json                    |  811 +++++++++++++
 skills/TASK_ROUTING.json                           |  229 ++++
 skills/hemp-value-chain/SKILL.md                   |    2 +-
 .../SKILL.md                                       |   32 +
 .../exemples/scenario_minimal.md                   |    9 +
 .../references.md                                  |   12 +
 skills/open-world-streaming-and-lod/SKILL.md       |   33 +
 .../exemples/scenario_minimal.md                   |    9 +
 skills/open-world-streaming-and-lod/references.md  |   14 +
 skills/project-onboarding/SKILL.md                 |    9 +-
 .../rpg-combat-and-character-progression/SKILL.md  |   31 +
 .../exemples/scenario_minimal.md                   |    9 +
 .../references.md                                  |   12 +
 skills/weather-biomes-and-ecosystems/SKILL.md      |   33 +
 .../exemples/scenario_minimal.md                   |    9 +
 skills/weather-biomes-and-ecosystems/references.md |   16 +
 skills/world-authoring-and-telemetry/SKILL.md      |   31 +
 .../exemples/scenario_minimal.md                   |    9 +
 skills/world-authoring-and-telemetry/references.md |   12 +
 src/simulation/physicalAgriculture.ts              |    3 +
 src/simulation/physicalWorldCommands.ts            |    2 +-
 src/simulation/physicalWorldCore.ts                |    4 +-
 src/simulation/physicalWorldSpatial.ts             |   50 +-
 src/version.ts                                     |    2 +-
 tools/resolve-agent-skills.mjs                     |   57 +
 tools/validate-agent-skills.mjs                    |   58 +-
 tools/verify-026-rebuild.mjs                       |   13 +-
 ...verify-physical-lime-field-fuel-integration.mjs |  202 ++++
 tools/verify-physical-lime-industry.mjs            |   31 +
 tools/verify-version-contract.mjs                  |    2 +-
 238 files changed, 10897 insertions(+), 82 deletions(-)
```

### e70fd4d — feat: integrate full hemp-to-hydraulic-lime production chain

- SHA : `e70fd4dbbd66e971a3bfee59388bc17bd54e8891`
- Date : 2026-12-12T10:33:28Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 822545c4a8b1e40f184e10a1ae0e2170176e43e3

```text
 ARCHITECTURE.md                                    |  10 +-
 ....12.3-preview.38-full-lime-chain-integration.md |  71 ++++
 CHANGELOG.md                                       |   8 +
 CHECKS.md                                          |   6 +
 MEMORY.md                                          |   8 +-
 NEXT_TASK.md                                       |  64 ++--
 PRESERVED_SYSTEMS.md                               |  11 +-
 README.md                                          |   8 +-
 ....12.3-preview.38-full-lime-chain-integration.md |  17 +
 .../physical-limestone-local-hydraulic-lime.md     |   6 +-
 package.json                                       |   8 +-
 skills/ACTIVE_TASK.json                            |  14 +-
 skills/hemp-value-chain/SKILL.md                   |   7 +
 src/version.ts                                     |   2 +-
 tools/verify-026-rebuild.mjs                       |   6 +-
 ...verify-physical-lime-full-chain-integration.mjs | 425 +++++++++++++++++++++
 tools/verify-version-contract.mjs                  |   2 +-
 17 files changed, 608 insertions(+), 65 deletions(-)
```

### 9cc6031 — feat: quarantine off-spec lime kiln fuel

- SHA : `9cc60317dced12387b75a11cf248a3a7c4dde1b0`
- Date : 2026-12-12T11:37:57Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : e70fd4dbbd66e971a3bfee59388bc17bd54e8891

```text
 ARCHITECTURE.md                                    |  16 +-
 BACKLOG.md                                         |  14 ++
 ...-v0.12.3-preview.39-biogenic-fuel-quarantine.md |  73 +++++++
 CHANGELOG.md                                       |   9 +
 CHECKS.md                                          |   8 +
 MEMORY.md                                          |  13 +-
 NEXT_TASK.md                                       | 110 +++++------
 PRESERVED_SYSTEMS.md                               |   6 +-
 PROJECT_AUDIT.md                                   |   8 +-
 README.md                                          |   6 +-
 ...-v0.12.3-preview.39-biogenic-fuel-quarantine.md |  31 +++
 .../physical-lime-fuel-quality-quarantine.md       |  59 ++++++
 package.json                                       |   8 +-
 skills/ACTIVE_TASK.json                            |  37 ++--
 skills/TASK_ROUTING.json                           |  47 +++++
 src/simulation/physicalLimeIndustry.ts             | 164 +++++++++++++++-
 src/simulation/physicalLimeIndustryLayout.ts       |   2 +
 src/simulation/physicalWorldAutomation.ts          |   9 +-
 src/simulation/physicalWorldCore.ts                |  47 +++++
 src/simulation/physicalWorldFactory.ts             |   1 +
 src/ui/HUD.tsx                                     |  13 +-
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  14 +-
 tools/verify-026-rebuild.mjs                       |  10 +-
 tools/verify-physical-lime-fuel-quarantine.mjs     | 212 +++++++++++++++++++++
 tools/verify-version-contract.mjs                  |   2 +-
 26 files changed, 817 insertions(+), 104 deletions(-)
```

### e827793 — feat: restore physical hemp fuel reconditioning preview40

- SHA : `e8277934f3bea41c6d6e19ff5258b426a5d3e7cc`
- Date : 2026-12-12T18:40:16Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 9cc60317dced12387b75a11cf248a3a7c4dde1b0

```text
 ARCHITECTURE.md                                    |   8 +-
 ...iew.40-physical-biogenic-fuel-reconditioning.md |  41 ++++
 CHANGELOG.md                                       |   7 +
 CHECKS.md                                          |   6 +
 MEMORY.md                                          |   4 +-
 NEXT_TASK.md                                       |  78 +++----
 PRESERVED_SYSTEMS.md                               |   8 +-
 PROJECT_AUDIT.md                                   |  10 +-
 README.md                                          |   6 +-
 ...iew.40-physical-biogenic-fuel-reconditioning.md |  12 +
 package.json                                       |   8 +-
 skills/ACTIVE_TASK.json                            |  10 +-
 skills/TASK_ROUTING.json                           |   2 +-
 src/simulation/physicalHaulingScheduler.ts         |   9 +-
 src/simulation/physicalLimeIndustry.ts             | 246 ++++++++++++++++++++-
 src/simulation/physicalLimeIndustryLayout.ts       |   4 +
 src/simulation/physicalOrganicCompost.ts           |  12 +-
 src/simulation/physicalWorldAutomation.ts          |   8 +-
 src/simulation/physicalWorldCore.ts                |  58 ++++-
 src/simulation/physicalWorldFactory.ts             |   2 +
 src/ui/HUD.tsx                                     |  14 +-
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  18 +-
 tools/verify-026-rebuild.mjs                       |  12 +-
 tools/verify-physical-lime-fuel-treatment.mjs      | 208 +++++++++++++++++
 tools/verify-version-contract.mjs                  |   2 +-
 26 files changed, 705 insertions(+), 90 deletions(-)
```

### 5345f6b — feat: add physical industrial machine maintenance

- SHA : `5345f6bfcf309904788d2d2cec7f89dd4cc4d5a4`
- Date : 2026-12-12T19:11:42Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : e8277934f3bea41c6d6e19ff5258b426a5d3e7cc

```text
 ARCHITECTURE.md                                    |  12 +-
 ...preview.41-industrial-maintenance-resilience.md |  63 +++
 CHANGELOG.md                                       |  10 +
 CHECKS.md                                          |  10 +
 MEMORY.md                                          |   4 +-
 NEXT_TASK.md                                       |  70 +--
 PRESERVED_SYSTEMS.md                               |   6 +-
 PROJECT_AUDIT.md                                   |  10 +-
 README.md                                          |   6 +-
 ...preview.41-industrial-maintenance-resilience.md |  23 +
 .../physical-industrial-maintenance-resilience.md  |  45 ++
 package.json                                       |   8 +-
 skills/ACTIVE_TASK.json                            |  18 +-
 skills/TASK_ROUTING.json                           |  47 ++
 src/simulation/physicalHempConstruction.ts         |   2 +-
 src/simulation/physicalIndustrialMaintenance.ts    | 579 +++++++++++++++++++++
 src/simulation/physicalLimeIndustry.ts             |  11 +-
 src/simulation/physicalWorkstationSupply.ts        |   2 +-
 src/simulation/physicalWorldAutomation.ts          |  22 +-
 src/simulation/physicalWorldCommands.ts            |  12 +-
 src/simulation/physicalWorldCore.ts                | 162 +++++-
 src/simulation/physicalWorldFactory.ts             |   3 +-
 src/ui/HUD.tsx                                     |  20 +-
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |   9 +-
 tools/verify-026-rebuild.mjs                       |  13 +-
 tools/verify-physical-lime-machine-maintenance.mjs | 266 ++++++++++
 tools/verify-version-contract.mjs                  |   2 +-
 28 files changed, 1344 insertions(+), 93 deletions(-)
```

### a359344 — feat: add specialized industrial maintenance procedures

- SHA : `a359344d220e5dd0c42f8b293b3b7c8c84185213`
- Date : 2026-12-13T03:46:04Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 5345f6bfcf309904788d2d2cec7f89dd4cc4d5a4

```text
 ...preview.42-industrial-maintenance-procedures.md |  51 ++++
 CHANGELOG.md                                       |   9 +
 MEMORY.md                                          |   5 +-
 NEXT_TASK.md                                       |  53 ++--
 README.md                                          |   6 +-
 ...preview.42-industrial-maintenance-procedures.md |  30 ++
 .../physical-industrial-maintenance-resilience.md  |  55 ++--
 package.json                                       |   8 +-
 skills/ACTIVE_TASK.json                            |  10 +-
 skills/TASK_ROUTING.json                           |   2 +-
 src/simulation/physicalIndustrialMaintenance.ts    | 311 +++++++++++++++------
 src/simulation/physicalLimeIndustry.ts             |  69 ++++-
 src/simulation/physicalLimeIndustryLayout.ts       |   2 +
 src/simulation/physicalWorldCore.ts                | 101 +++++--
 src/simulation/physicalWorldSpatial.ts             |   6 +-
 src/ui/HUD.tsx                                     |  11 +-
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |  13 +-
 tools/verify-026-rebuild.mjs                       |  10 +-
 ...-physical-industrial-maintenance-procedures.mjs | 214 ++++++++++++++
 tools/verify-version-contract.mjs                  |   2 +-
 21 files changed, 800 insertions(+), 170 deletions(-)
```

### 40bafbb — docs: align preview42 release metadata

- SHA : `40bafbb47c72438da28ca1a901066c587ea3c577`
- Date : 2026-12-13T03:51:14Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : a359344d220e5dd0c42f8b293b3b7c8c84185213

```text
 ...preview.42-industrial-maintenance-procedures.md | 60 ++++++----------------
 MEMORY.md                                          |  2 +-
 NEXT_TASK.md                                       |  2 +-
 PROJECT_AUDIT.md                                   | 10 ++--
 ...preview.42-industrial-maintenance-procedures.md | 43 +++++++---------
 5 files changed, 43 insertions(+), 74 deletions(-)
```

### ec6b652 — feat: add industrial diagnostics and streamline Netlify release

- SHA : `ec6b652d9297b2737f719d02e816808b89fd7e2f`
- Date : 2026-12-13T04:13:48Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 40bafbb47c72438da28ca1a901066c587ea3c577

```text
 .gitignore                                         |    2 +
 AGENTS.md                                          |    7 +
 AI_PRODUCTION_PACK.md                              |    4 +-
 ARCHITECTURE.md                                    |  166 +-
 BUILD_REPORT-AI-PRODUCTION-PACK.md                 |   37 -
 BUILD_REPORT-BACKEND-REARCHITECTURE.md             |   81 -
 BUILD_REPORT-MECHANICS-REDESIGN.md                 |   68 -
 BUILD_REPORT-PHYSICAL-AUTOMATION.md                |   64 -
 BUILD_REPORT-PHYSICAL-HAULING-SCHEDULER.md         |   56 -
 BUILD_REPORT-PHYSICAL-NPC-COURIER.md               |   80 -
 BUILD_REPORT-PHYSICAL-WORKSTATION-SUPPLY.md        |   37 -
 ...T-v0.12.3-preview.14-playcanvas-renderer-lab.md |   89 -
 ....3-preview.15-physical-industrial-coproducts.md |   58 -
 ...REPORT-v0.12.3-preview.16-HEMP-SEED-INDUSTRY.md |   65 -
 ...-v0.12.3-preview.24-household-goods-commerce.md |   69 -
 ....12.3-preview.25-physical-compost-management.md |   55 -
 ...RT-v0.12.3-preview.26-physical-compost-water.md |   78 -
 ...0.12.3-preview.27-autonomous-compost-workers.md |   58 -
 ...ORT-v0.12.3-preview.28-hemp-stalk-processing.md |   66 -
 ...REPORT-v0.12.3-preview.29-hemp-fibre-grading.md |   66 -
 ...ORT-v0.12.3-preview.30-hemp-spinning-cordage.md |   56 -
 ...ORT-v0.12.3-preview.31-hemp-paper-production.md |   62 -
 ...RT-v0.12.3-preview.32-hemp-lime-construction.md |   38 -
 ...12.3-preview.33-physical-hemp-wall-placement.md |   51 -
 ...-v0.12.3-preview.34-autonomous-hemp-builders.md |   50 -
 ...preview.35-limestone-hydraulic-lime-industry.md |   66 -
 ...view.36-biogenic-fuel-and-lime-water-workers.md |   93 -
 ...PORT-v0.12.3-preview.37-harvest-to-kiln-fuel.md |   60 -
 ....12.3-preview.38-full-lime-chain-integration.md |   71 -
 ...-v0.12.3-preview.39-biogenic-fuel-quarantine.md |   73 -
 ...iew.40-physical-biogenic-fuel-reconditioning.md |   41 -
 ...preview.41-industrial-maintenance-resilience.md |   63 -
 ...preview.42-industrial-maintenance-procedures.md |   25 -
 CHANGELOG.md                                       |  204 --
 CHECKS.md                                          |  450 +---
 GIT_HISTORY.md                                     | 2393 ++++++++++++++++++++
 MEMORY.md                                          |  409 +---
 NEXT_TASK.md                                       |   77 +-
 PRESERVED_SYSTEMS.md                               |  124 +-
 PROJECT_AUDIT.md                                   |  135 +-
 README.md                                          |  104 +-
 RELEASE_NOTES-PHYSICAL-HAULING-SCHEDULER.md        |   20 -
 RELEASE_NOTES-PHYSICAL-WORKSTATION-SUPPLY.md       |    8 -
 RELEASE_NOTES-v0.12.3-preview.14.md                |   22 -
 ...OTES-v0.12.3-preview.15-backend-architecture.md |   33 -
 RELEASE_NOTES-v0.12.3-preview.15.md                |  255 ---
 ..._NOTES-v0.12.3-preview.16-HEMP-SEED-INDUSTRY.md |   27 -
 ...TES-v0.12.3-preview.23-resident-meal-seating.md |   24 -
 ...-v0.12.3-preview.24-household-goods-commerce.md |   38 -
 ....12.3-preview.25-physical-compost-management.md |   34 -
 ...ES-v0.12.3-preview.26-physical-compost-water.md |   36 -
 ...0.12.3-preview.27-autonomous-compost-workers.md |   25 -
 ...TES-v0.12.3-preview.28-hemp-stalk-processing.md |   23 -
 ..._NOTES-v0.12.3-preview.29-hemp-fibre-grading.md |   22 -
 ...TES-v0.12.3-preview.30-hemp-spinning-cordage.md |   26 -
 ...TES-v0.12.3-preview.31-hemp-paper-production.md |   26 -
 ...ES-v0.12.3-preview.32-hemp-lime-construction.md |   19 -
 ...12.3-preview.33-physical-hemp-wall-placement.md |   36 -
 ...-v0.12.3-preview.34-autonomous-hemp-builders.md |   30 -
 ...preview.35-limestone-hydraulic-lime-industry.md |   26 -
 ...view.36-biogenic-fuel-and-lime-water-workers.md |   37 -
 ...OTES-v0.12.3-preview.37-harvest-to-kiln-fuel.md |   30 -
 ....12.3-preview.38-full-lime-chain-integration.md |   17 -
 ...-v0.12.3-preview.39-biogenic-fuel-quarantine.md |   31 -
 ...iew.40-physical-biogenic-fuel-reconditioning.md |   12 -
 ...preview.41-industrial-maintenance-resilience.md |   23 -
 ...preview.42-industrial-maintenance-procedures.md |   25 -
 docs/architecture/current-system-map.md            |    2 +-
 .../physical-industrial-maintenance-resilience.md  |   18 +-
 .../physical-lime-fuel-quality-quarantine.md       |    4 +-
 docs/archive/build-reports/BUILD_REPORT-v0.11.0.md |   47 -
 docs/archive/build-reports/BUILD_REPORT-v0.12.0.md |  105 -
 .../BUILD_REPORT-v0.12.1-preview.1.md              |  117 -
 .../BUILD_REPORT-v0.12.2-preview.1.md              |   91 -
 .../BUILD_REPORT-v0.12.2-preview.2.md              |   95 -
 .../BUILD_REPORT-v0.12.2-preview.4.md              |   98 -
 .../BUILD_REPORT-v0.12.3-preview.1.md              |  120 -
 ...-v0.12.3-preview.10-performance-optimization.md |   55 -
 ...0.12.3-preview.11-preload-and-project-memory.md |   78 -
 ...ORT-v0.12.3-preview.12-settlement-physics-ui.md |   53 -
 .../BUILD_REPORT-v0.12.3-preview.2.md              |  115 -
 .../BUILD_REPORT-v0.12.3-preview.3.md              |   21 -
 .../BUILD_REPORT-v0.12.3-preview.5-devtools.md     |   45 -
 .../BUILD_REPORT-v0.12.3-preview.5.md              |   37 -
 .../BUILD_REPORT-v0.12.3-preview.6-navigation.md   |   65 -
 ...EPORT-v0.12.3-preview.7-autonomous-workforce.md |   37 -
 ...D_REPORT-v0.12.3-preview.8-netlify-bootstrap.md |   22 -
 ...UILD_REPORT-v0.12.3-preview.9-typescript-fix.md |   11 -
 docs/archive/legacy-notes/AI_HANDOFF-preview12.md  |   23 -
 docs/archive/legacy-notes/DEVLOG.md                |  736 ------
 .../archive/legacy-notes/DOCUMENTATION_REFACTOR.md |   88 -
 docs/archive/legacy-notes/HOTFIX_NETLIFY.md        |   17 -
 .../legacy-notes/HOTFIX_NETLIFY_PREVIEW4.md        |   13 -
 .../legacy-notes/HOTFIX_RUNTIME_PREVIEW5.md        |   46 -
 docs/archive/legacy-notes/HOTFIX_RUNTIME_WEBGL.md  |   10 -
 docs/archive/legacy-notes/MASTERPROMPT.md          |  196 --
 docs/archive/legacy-notes/REBUILD_ROADMAP.md       |   17 -
 docs/archive/legacy-notes/memory.md                |  681 ------
 docs/archive/memory/MEMORY-legacy.md               |  681 ------
 docs/archive/operations/DEVLOG.md                  |  736 ------
 docs/archive/operations/DOCUMENTATION_REFACTOR.md  |   88 -
 docs/archive/operations/HOTFIX_NETLIFY.md          |   17 -
 docs/archive/operations/HOTFIX_NETLIFY_PREVIEW4.md |   13 -
 docs/archive/operations/HOTFIX_RUNTIME_PREVIEW5.md |   46 -
 docs/archive/operations/HOTFIX_RUNTIME_WEBGL.md    |   10 -
 docs/archive/operations/REBUILD_ROADMAP.md         |   17 -
 docs/archive/operations/roadmap-v0.11.00.0.md      |   62 -
 .../archive/release-notes/RELEASE_NOTES-v0.11.0.md |   23 -
 .../archive/release-notes/RELEASE_NOTES-v0.12.0.md |   40 -
 .../RELEASE_NOTES-v0.12.1-preview.1.md             |   32 -
 .../RELEASE_NOTES-v0.12.2-preview.1.md             |   28 -
 .../RELEASE_NOTES-v0.12.2-preview.2.md             |   24 -
 .../RELEASE_NOTES-v0.12.2-preview.4.md             |   28 -
 .../RELEASE_NOTES-v0.12.3-preview.1.md             |   30 -
 .../RELEASE_NOTES-v0.12.3-preview.10.md            |   21 -
 .../RELEASE_NOTES-v0.12.3-preview.11.md            |   20 -
 .../RELEASE_NOTES-v0.12.3-preview.12.md            |   21 -
 .../RELEASE_NOTES-v0.12.3-preview.2.md             |   30 -
 .../RELEASE_NOTES-v0.12.3-preview.3.md             |   12 -
 .../RELEASE_NOTES-v0.12.3-preview.5.md             |   22 -
 .../RELEASE_NOTES-v0.12.3-preview.6.md             |   19 -
 .../RELEASE_NOTES-v0.12.3-preview.7.md             |   17 -
 .../RELEASE_NOTES-v0.12.3-preview.8.md             |   17 -
 .../RELEASE_NOTES-v0.12.3-preview.9.md             |    6 -
 .../verification/verification-docs-v0.10.40.0.md   |   43 -
 .../verification/verification-v0.10.27.1.md        |   38 -
 .../verification/verification-v0.10.29.0.md        |   61 -
 .../verification/verification-v0.10.30.0.md        |   44 -
 .../verification/verification-v0.10.31.0.md        |   45 -
 .../verification/verification-v0.10.35.0.md        |   70 -
 .../verification/verification-v0.10.36.0.md        |   75 -
 .../verification/verification-v0.10.37.0.md        |   32 -
 .../verification/verification-v0.10.38.0.md        |   23 -
 .../verification/verification-v0.10.39.0.md        |   31 -
 .../verification/verification-v0.10.40.0.md        |   50 -
 .../verification/verification-v0.10.41.0.md        |   54 -
 .../verification/verification-v0.10.42.0.md        |   37 -
 .../verification/verification-v0.10.43.0.md        |   32 -
 .../verification/verification-v0.10.44.0.md        |   51 -
 .../verification/verification-v0.10.45.0.md        |   40 -
 .../verification/verification-v0.10.47.0.md        |   31 -
 .../verification/verification-v0.10.48.0.md        |   34 -
 .../verification/verification-v0.10.49.0.md        |   59 -
 .../verification/verification-v0.10.50.0.md        |   72 -
 .../verification/verification-v0.10.51.0.md        |   68 -
 .../verification/verification-v0.10.52.0.md        |  115 -
 .../verification/verification-v0.10.53.0.md        |  136 --
 .../verification/verification-v0.10.55.0.md        |   79 -
 .../verification/verification-v0.10.56.0.md        |  107 -
 .../verification/verification-v0.10.57.0.md        |  120 -
 .../verification/verification-v0.10.59.0.md        |  163 --
 .../verification/verification-v0.10.61.0.md        |   88 -
 docs/art-direction/visual-production-bible.md      |    4 +-
 netlify.toml                                       |   18 +-
 package.json                                       |   18 +-
 ...D_REPORT-v0.12.3-preview.17-HEMP-MARKET-FOOD.md |   79 -
 ...T-v0.12.3-preview.18-PHYSICAL-HOUSEHOLD-FOOD.md |   52 -
 ...v0.12.3-preview.19-PHYSICAL-HOUSEHOLD-PANTRY.md |   89 -
 ...T-v0.12.3-preview.20-PHYSICAL-RESIDENT-MEALS.md |   50 -
 ...-v0.12.3-preview.21-PHYSICAL-ORGANIC-COMPOST.md |   72 -
 ....3-preview.22-PAID-HOUSEHOLD-MARKET-SHOPPING.md |   74 -
 ...SE_NOTES-v0.12.3-preview.17-HEMP-MARKET-FOOD.md |   21 -
 ...S-v0.12.3-preview.18-PHYSICAL-HOUSEHOLD-FOOD.md |   25 -
 ...v0.12.3-preview.19-PHYSICAL-HOUSEHOLD-PANTRY.md |   24 -
 ...S-v0.12.3-preview.20-PHYSICAL-RESIDENT-MEALS.md |   30 -
 ...-v0.12.3-preview.21-PHYSICAL-ORGANIC-COMPOST.md |   26 -
 ....3-preview.22-PAID-HOUSEHOLD-MARKET-SHOPPING.md |   22 -
 reports/audit-village-economy-120d-v0.10.52.0.json |  142 --
 reports/audit-village-economy-120d-v0.10.53.0.json |  179 --
 reports/audit-village-economy-120d-v0.10.54.0.json |  179 --
 reports/audit-village-economy-120d-v0.10.55.0.json |  179 --
 reports/audit-village-economy-120d-v0.10.56.0.json |  205 --
 reports/audit-village-economy-120d-v0.10.57.0.json |  621 -----
 reports/audit-village-economy-120d-v0.10.58.0.json |  621 -----
 reports/audit-village-economy-120d-v0.10.59.0.json |  624 -----
 reports/audit-village-economy-120d-v0.10.60.0.json |  624 -----
 reports/audit-village-economy-120d-v0.10.61.0.json |  626 -----
 reports/audit-village-economy-365d-v0.10.52.0.json |  142 --
 reports/audit-village-economy-365d-v0.10.55.0.json |  179 --
 reports/audit-village-economy-365d-v0.10.56.0.json |  205 --
 reports/audit-village-economy-365d-v0.10.57.0.json |  621 -----
 reports/audit-village-economy-365d-v0.10.58.0.json |  622 -----
 reports/audit-village-economy-365d-v0.10.59.0.json |  624 -----
 reports/audit-village-economy-365d-v0.10.60.0.json |  624 -----
 reports/audit-village-economy-365d-v0.10.61.0.json |  626 -----
 reports/preview16-implementation-commit.txt        |    3 -
 reports/village-resilience-120d-v0.10.54.0.json    |  120 -
 reports/village-resilience-120d-v0.10.55.0.json    |  120 -
 reports/village-resilience-120d-v0.10.56.0.json    |  120 -
 reports/village-resilience-120d-v0.10.57.0.json    |  120 -
 reports/workshop-incidents-v0.10.55.0.json         |  216 --
 reports/workshop-incidents-v0.10.56.0.json         |  216 --
 reports/workshop-incidents-v0.10.57.0.json         |  216 --
 scripts/netlify-build.mjs                          |   52 +-
 skills/ACTIVE_TASK.json                            |   17 +-
 skills/TASK_ROUTING.json                           |    2 +-
 skills/bud-character-art/SKILL.md                  |    2 +-
 skills/gameplay-ui-and-progression/SKILL.md        |    2 +-
 skills/world-rendering-and-performance/SKILL.md    |    2 +-
 src/simulation/physicalLimeDiagnostics.ts          |  295 +++
 src/ui/HUD.tsx                                     |    9 +-
 src/ui/styles.css                                  |    2 +-
 src/version.ts                                     |    2 +-
 tools/update-git-history.mjs                       |   51 +
 tools/verify-026-rebuild.mjs                       |  366 ---
 tools/verify-netlify-pipeline.mjs                  |   43 +
 tools/verify-physical-lime-diagnostics.mjs         |  157 ++
 tools/verify-project-regressions.mjs               |  366 +++
 tools/verify-repository-hygiene.mjs                |   32 +
 tools/verify-version-contract.mjs                  |    2 +-
 210 files changed, 3666 insertions(+), 20791 deletions(-)
```

### ef2e804 — docs: refresh consolidated Git history for preview43

- SHA : `ef2e804b0f31b91c8b3df4031f570d727d65f581`
- Date : 2026-12-13T04:13:51Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : ec6b652d9297b2737f719d02e816808b89fd7e2f

```text
 GIT_HISTORY.md | 230 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++-
 1 file changed, 226 insertions(+), 4 deletions(-)
```

### f3525bb — docs: include preview43 release commit in Git history

- SHA : `f3525bb2aad85cf073d25635b41375c4964456b9`
- Date : 2026-12-13T04:14:57Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : ef2e804b0f31b91c8b3df4031f570d727d65f581

```text
 GIT_HISTORY.md | 20 ++++++++++++++++----
 1 file changed, 16 insertions(+), 4 deletions(-)
```

### 98328fa — docs: capture latest preview43 Git graph

- SHA : `98328fa40990d46752ad5fc37a9de2a78d1b9ce1`
- Date : 2026-12-13T04:15:46Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : f3525bb2aad85cf073d25635b41375c4964456b9

```text
 GIT_HISTORY.md | 20 ++++++++++++++++----
 1 file changed, 16 insertions(+), 4 deletions(-)
```

### c29d54b — feat: add persisted lime industrial instrumentation

- SHA : `c29d54bdac9bfad28be2d439ce820d9ed56cd2db`
- Date : 2026-12-13T04:43:28Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 98328fa40990d46752ad5fc37a9de2a78d1b9ce1

```text
 ARCHITECTURE.md                                    |   4 +-
 CHECKS.md                                          |  39 ++--
 MEMORY.md                                          |  44 ++--
 NEXT_TASK.md                                       |  45 ++---
 PROJECT_AUDIT.md                                   |  51 ++---
 README.md                                          |   8 +-
 docs/architecture/physical-lime-instrumentation.md |  27 +++
 package.json                                       |   7 +-
 skills/ACTIVE_TASK.json                            |  66 ++----
 skills/TASK_ROUTING.json                           |  28 +++
 src/simulation/physicalIndustrialMaintenance.ts    |   2 +
 src/simulation/physicalLimeDiagnostics.ts          |  32 ++-
 src/simulation/physicalLimeInstrumentation.ts      | 222 +++++++++++++++++++++
 src/simulation/physicalWorldAutomation.ts          |   7 +-
 src/simulation/physicalWorldCore.ts                | 104 ++++++++++
 src/ui/HUD.tsx                                     |   2 +-
 src/version.ts                                     |   2 +-
 tools/verify-netlify-pipeline.mjs                  |   2 +-
 tools/verify-physical-lime-instrumentation.mjs     | 152 ++++++++++++++
 tools/verify-project-regressions.mjs               |  18 +-
 tools/verify-repository-hygiene.mjs                |   4 +-
 21 files changed, 704 insertions(+), 162 deletions(-)
```

### 74f955f — docs: record preview44 instrumentation commit

- SHA : `74f955f49ad38f39e871975e2cd8970875ac07ce`
- Date : 2026-12-13T04:43:33Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : c29d54bdac9bfad28be2d439ce820d9ed56cd2db

```text
 GIT_HISTORY.md | 52 ++++++++++++++++++++++++++++++++++++++++++++++++----
 1 file changed, 48 insertions(+), 4 deletions(-)
```

### d632968 — feat: add autonomous industrial preventive maintenance

- SHA : `d63296888ed660a6e27764d3438052d2953c8426`
- Date : 2026-12-13T05:19:48Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 74f955f49ad38f39e871975e2cd8970875ac07ce

```text
 ARCHITECTURE.md                                    |   4 +-
 CHECKS.md                                          |  42 ++--
 MEMORY.md                                          |  17 +-
 NEXT_TASK.md                                       |  33 ++-
 PROJECT_AUDIT.md                                   |  58 ++---
 README.md                                          |   6 +-
 .../physical-industrial-maintenance-resilience.md  |  15 +-
 .../physical-industrial-preventive-maintenance.md  |  40 +++
 index.html                                         |   2 +-
 package.json                                       |   7 +-
 skills/ACTIVE_TASK.json                            |  45 ++--
 skills/TASK_ROUTING.json                           |  34 +++
 src/simulation/physicalIndustrialMaintenance.ts    | 273 ++++++++++++++++++---
 src/simulation/physicalLimeDiagnostics.ts          |  17 ++
 src/simulation/physicalWorldAutomation.ts          |   3 +
 src/simulation/physicalWorldCommands.ts            |   4 +
 src/simulation/physicalWorldCore.ts                |   7 +-
 src/version.ts                                     |   2 +-
 tools/verify-netlify-pipeline.mjs                  |   2 +-
 ...-physical-industrial-preventive-maintenance.mjs | 236 ++++++++++++++++++
 tools/verify-physical-lime-machine-maintenance.mjs |  52 ++--
 tools/verify-project-regressions.mjs               |  15 +-
 tools/verify-repository-hygiene.mjs                |   4 +-
 tools/verify-version-contract.mjs                  |   4 +-
 24 files changed, 770 insertions(+), 152 deletions(-)
```

### 524b196 — docs: record preview45 task receipt

- SHA : `524b1961928542ba2cd61db5a60e4ffa9c9f4a04`
- Date : 2026-12-13T05:19:59Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : d63296888ed660a6e27764d3438052d2953c8426

```text
 skills/ACTIVE_TASK.json | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
```

### f99d321 — docs: refresh consolidated git history

- SHA : `f99d321af735a84b4351b98eb060d7e4f15d0df9`
- Date : 2026-12-13T05:20:00Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : 524b1961928542ba2cd61db5a60e4ffa9c9f4a04
- Références : feature/playcanvas-engine-migration-preview45

```text
 GIT_HISTORY.md | 67 ++++++++++++++++++++++++++++++++++++++++++++++++++++++----
 1 file changed, 63 insertions(+), 4 deletions(-)
```

### fcda558 — feat: thermal lime kiln and full Netlify release audit

- SHA : `fcda5583da7a278b3fa7be86969c74b590d933d3`
- Date : 2026-12-13T11:01:45Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : f99d321af735a84b4351b98eb060d7e4f15d0df9

```text
 ARCHITECTURE.md                                    |   6 +-
 CHECKS.md                                          | 173 +++++--
 MEMORY.md                                          |  30 +-
 NEXT_TASK.md                                       |  34 +-
 PROJECT_AUDIT.md                                   |  78 +--
 README.md                                          |  12 +-
 TECHNICAL_RISKS.md                                 |  12 +-
 .../physical-lime-kiln-thermal-process.md          |  35 ++
 index.html                                         |   2 +-
 netlify.toml                                       |   2 +-
 package.json                                       |  17 +-
 scripts/netlify-build.mjs                          |   1 +
 skills/ACTIVE_TASK.json                            |  46 +-
 skills/TASK_ROUTING.json                           |  29 ++
 .../playcanvas/PlayCanvasMigrationPreview.tsx      |   5 +-
 src/engine/playcanvas/PlayCanvasWorldRuntime.ts    |  64 +--
 src/entities/npcs/VillagerAvatar.tsx               |  20 +-
 src/simulation/cartVisual.ts                       |   2 +-
 src/simulation/physicalHempCommerce.ts             |   4 +-
 src/simulation/physicalHempConstruction.ts         |   9 +-
 src/simulation/physicalHempConstructionWorkers.ts  |   4 -
 src/simulation/physicalHempIndustry.ts             |   3 +-
 src/simulation/physicalHouseholdFood.ts            |  10 +-
 src/simulation/physicalHouseholdGoods.ts           |   2 +-
 src/simulation/physicalIndustrialMaintenance.ts    |  11 +-
 src/simulation/physicalLimeDiagnostics.ts          |  16 +-
 src/simulation/physicalLimeIndustry.ts             |  32 +-
 src/simulation/physicalLimeInstrumentation.ts      |   4 +-
 src/simulation/physicalLimeKilnIds.ts              |  10 +
 src/simulation/physicalLimeKilnThermalProcess.ts   | 545 +++++++++++++++++++++
 src/simulation/physicalOrganicCompost.ts           |   3 +-
 src/simulation/physicalOrganicCompostWorkers.ts    |   9 -
 src/simulation/physicalWorldAutomation.ts          |   2 +
 src/simulation/physicalWorldCommands.ts            | 135 ++++-
 src/simulation/physicalWorldCore.ts                | 203 +++++++-
 src/simulation/physicalWorldItemIds.ts             |   2 +
 src/ui/HUD.tsx                                     |  14 +-
 src/version.ts                                     |   2 +-
 src/world/GreenDistrict.tsx                        |   6 +-
 tools/verify-netlify-pipeline.mjs                  |   8 +-
 tools/verify-package-dependencies.mjs              |  78 +++
 tools/verify-physical-lime-diagnostics.mjs         |  24 +
 ...verify-physical-lime-full-chain-integration.mjs |   9 +
 tools/verify-physical-lime-industry.mjs            |  55 ++-
 tools/verify-playcanvas-migration.mjs              |   9 +-
 tools/verify-project-regressions.mjs               |   3 +-
 tools/verify-repository-hygiene.mjs                |   6 +-
 tools/verify-road-geometry.mjs                     |   5 +-
 tools/verify-source-imports.mjs                    |  72 +++
 tools/verify-startup-preload.mjs                   |   3 +-
 50 files changed, 1569 insertions(+), 297 deletions(-)
```

### dd2541b — docs: refresh consolidated git history for preview46

- SHA : `dd2541b0f758755eb5ec536c5c6bb20e9be7d39b`
- Date : 2026-12-13T11:01:50Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : fcda5583da7a278b3fa7be86969c74b590d933d3
- Références : feature/playcanvas-engine-migration-preview46

```text
 GIT_HISTORY.md | 85 ++++++++++++++++++++++++++++++++++++++++++++++++++++++----
 1 file changed, 80 insertions(+), 5 deletions(-)
```

### f44651b — fix: harden Netlify dependency install and build verification

- SHA : `f44651bb39b695d7949fc6a7309e8b3d2b4a1112`
- Date : 2026-12-13T15:47:02Z
- Auteur : Ganja Dynasty Maintainer <maintainer@localhost>
- Parent(s) : dd2541b0f758755eb5ec536c5c6bb20e9be7d39b
- Références : HEAD -> feature/playcanvas-engine-migration-preview47-netlify-build-repair

```text
 .npmrc                                |  10 ++
 CHECKS.md                             |  26 ++-
 MEMORY.md                             |  23 ++-
 NEXT_TASK.md                          |  34 ++--
 PROJECT_AUDIT.md                      |  25 ++-
 README.md                             |  51 +++---
 index.html                            |   2 +-
 netlify.toml                          |   6 +-
 package.json                          |  38 ++---
 scripts/netlify-build.mjs             | 305 ++++++++++++++++++++++++++++------
 scripts/netlify-lockfile.mjs          |  84 ++++++++++
 scripts/smoke-vite-preview.mjs        |  49 ++++++
 skills/ACTIVE_TASK.json               |  46 +----
 skills/TASK_ROUTING.json              |  16 ++
 src/version.ts                        |   2 +-
 tools/test-netlify-build-wrapper.mjs  | 232 ++++++++++++++++++++++++++
 tools/verify-netlify-pipeline.mjs     |  50 +++++-
 tools/verify-package-dependencies.mjs |   4 +-
 18 files changed, 834 insertions(+), 169 deletions(-)
```



## Consolidation PlayCanvas stable et preview48 — 2026-12-15

- La stratégie de branche stable devient `main` unique; branche d'intégration temporaire `integration/playcanvas-stable`, puis PR vers main. Les lignes durables par preview/moteur sont abandonnées après intégration.
- Intégration prévue avec merge à trois parents: main `afc3a453bee21da170ed7da79a0b92da4b31b4f3`, PlayCanvas production `e5dde621d4ef315d4c59e8d1cdc50607d6f2a6e1`, recovery/visuel preview48 `df06da0e8d41df5630149a22985eb5ad5eee740d`.
- Conserver le runtime PlayCanvas production, le lockfile sync-ammo, les snapshots, Ammo, pickup idempotent, tests player movement avec jump buffer 200 ms et les vérifications économiques/main. Ne pas importer les workflows/bootstrap preview47 ponctuels, les ZIP internes ou le rapport d'archive.
- Reprendre preview48: React useShallow/React #185, Three rollback art direction (Sky, terrain PBR, canopées), tests, Netlify comparison packager, économie/pathfinding/workforce audits et profil GPU logiciel PlayCanvas.
- Profil logiciel: SwiftShader/llvmpipe/softpipe/WARP démarre Low, DPR <=0.60, ombres/post-effets lourds réduits; si identité GPU masquée, deux fenêtres lentes FPS<=10 et P95>=80ms déclenchent Low. Le backend réel et frames warmup sont visibles.
- Version package/lock/runtime/html alignée `0.12.3-preview.48`; save v14/schema1 inchangés. Aucun basculement renderer avant parité complète.


## Résidents PlayCanvas et certification de release — 2026-12-15

### eae8083 — feat(playcanvas): animate residents on cached pedestrian routes

- SHA : `eae80835d54c4783234312ac790f6d6bf622f907`
- PR : #14, squash-merge depuis `work/playcanvas-resident-commute`
- Ajoute `playCanvasResidentMotion.ts`: cache des trajets piétons et progression de pose hors pathfinding par frame.
- Snapshot résident: expose le stade de tâche persisté, sans mutation de l'économie.
- PlayCanvas: animation centralisée marche/portage/travail/repos/blocage; les états workforce déterminent la destination; collisions résidents ignorées par le raycast de caméra.
- Tests: commute, portage, operating, off-shift, blocked, activité périmée et lecture du stade de tâche.
- Runtime browser: 40 résidents projetés; déplacement/saut/atterrissage de Bud, ramassage physique et rejeu idempotent verts.

### 710e4f8 — docs(checks): certify PlayCanvas resident merge and Netlify release

- SHA : `710e4f885b082060931acfa5fbb9e0c855f09fac`
- CHECKS.md documente la certification stable du 15 décembre: Vitest, A*, workforce, économie 120 jours, Netlify Drop, runtime PlayCanvas et rollback Three.

### 2e5c01a — docs(memory): record merged resident projection and current CI certification

- SHA : `2e5c01acafcfdc6b16d79e0515dce3d73ba5dd4b`
- MEMORY.md actualise le HEAD, les preuves CI, les artefacts et le nettoyage Git restant.

### 82f1cf6 — docs(plan): mark resident PlayCanvas slice complete and start cart cargo

- SHA : `82f1cf627c83ca9fbab250143c168253fcf771f3`
- NEXT_TASK.md ferme la tranche résidents et définit la prochaine tranche charrettes/cargo réel.

### Preuves de certification

- Browser runtime: run `49451323445`, artifact `16838262023`.
- Stable Netlify + gameplay: run `49451323447`, artifacts `16839600115` (Netlify Drop) et `16838003609` (renderer evidence).
- Netlify Drop SHA-256: `5cf76d8ce52008e2dc5aa9c273d9770215d1ff727c13b9d685f793cf057d23e7`.

## Charrette physique de Mireille — PR #15 en validation

- Branche courte : `work/playcanvas-cart-cargo`.
- PR : https://github.com/newlife-cmyk/ganja-dynasty/pull/15
- Base main vérifiée au départ : `4cd4eafbc48146180f5ad81ba621b633fb825660`.
- HEAD observé lors de la dernière revue : `84b310304791ec3d0152d0804cfa875814e9e4d8` (les workflows peuvent créer un nouveau HEAD si la revue continue).
- Ajout/migration du conteneur physique `mireille-push-cart` (80 kg, 160 L, 16 slots), propriétaire Mireille; panier de secours conservé.
- Dispatcher cart-first, fallback panier si capacité saturée, réservation de masse/volume/slots au commit d'affectation.
- Déplacement logique du conteneur à 0,85 m derrière le worker, point d'interaction au porteur, sans pathfinding par frame.
- Snapshot PlayCanvas expose owner, heading, haulingJob et ItemEntity contenus (ID, quantité, réservation, condition, provenance/qualité/lot).
- PlayCanvas réutilise le GLB de charrette et projette un cargo mesh par ItemEntity réellement contenue; pas de world drop en double. Le collider/interactabilité dédiée de la charrette n'est pas encore implémentée/certifiée.
- Tests/scripts étendus : `check:physical-courier`, `check:physical-courier-store`, `check:physical-hauling-scheduler`, plus tests snapshot/projection et télémétrie Chromium.
- Revue documentaire : `docs/architecture/physical-hauling-jobs.md` corrige l'ancien énoncé erroné qui disait la réservation destination encore non implémentée.
- Statut de release : PR ouverte, pas de merge; runs CI retournent `pending` et jobs non encore publiés dans l'API au dernier contrôle. Aucun PASS PR #15 revendiqué.



## Cart cargo physique Mireille — PR #15 intégrée — 15 décembre 2026

- PR: https://github.com/newlife-cmyk/ganja-dynasty/pull/15
- Feature branch: `work/playcanvas-cart-cargo`, head certifié `2f8b4146497c43360fd295fbe73cf71880364af8`.
- Squash merge: `c68ed1d739d74f679a8bade7e454c4ef7f8cfb27` sur `main`.
- Ajoute/migre `mireille-push-cart` (80 kg / 160 L / 16 slots), cart-first et panier fallback, transform trailing 0,85 m, réservation des capacités entrantes.
- Snapshot PlayCanvas expose le cart et ses ItemEntity exactes; GLB, collider cinématique monde et cargo mesh par ID réel, sans duplication de world item. Cart filtré du picking générique en attendant un inventaire UI spécifique.
- Tests: migration v14, idempotence, dispatch multi-worker et réserve destination, full-cart fallback, livraison/blocage/reprise/save/split; snapshot et runtime.
- Browser runtime run `49459028053` PASS; artéfact `16840673714`. Bud marche 0,322 m, saut 0,650 m, erreur atterrissage 0,012 m; ferraille ItemEntity même ID ramassée, monde -1; replay accepté sans second transfert; save v14 une seule parenté, reçu et événement; 0 console/page/network/HTTP error.
- Stable release run `49459028073` PASS: Vitest, TS strict, npm audit, A*/workforce, économie/matières 120 jours, Netlify build/smoke/zip, PlayCanvas default et rollback Three. Artifacts Netlify `16842108203`, stable evidence `16842476745`.
- SHA-256 du ZIP payload Netlify: `93f48fdfc6e84b6139e8aea12bc7c2d966f06ab7b853a4bebeace312389c30de`.
- Les workflows push post-merge sur `c68ed1d` (`49459494549` stable, `49459494521` browser) étaient queued lors du dernier contrôle; ils doivent être consultés séparément avant de traiter leur propre résultat comme certification du HEAD main.
- Prochaine tranche: interaction/inventaire cart et transferts sacoche ↔ cart par commandes transactionnelles idempotentes, UI read-only, vérification capacité/réservations/save/load; branche créée depuis main: `work/playcanvas-cart-interactions`.


## 2026-12-15 — PlayCanvas cart inventory interaction

- Branche courte: `work/playcanvas-cart-interactions`.
- Ajout du droit d'accès explicite Bud sur le chariot appartenant à Mireille; anciennes sauvegardes reçoivent ce droit via la migration additive existante.
- Inventaire de charrette read-only basé sur ItemEntity réelles; commandes aller/retour via `executeTransferItem`, reçus idempotents, contrôle de portée, permissions, réservations et capacités de destination.
- Le root du chariot devient une cible PlayCanvas `container`; les meshes cargo restent non-pickables.
- Tests ajoutés pour ouverture, rejets sans mutation, aller-retour, identité/provenance, quantités réservées et fermeture portée/zone.
- Résultats CI et statut de PR à compléter après exécution des workflows.


## 2026-12-15 — PR #16 cart inventory, CI findings and fixture correction

- Feature commit: `d48389d985ddfa1b5a0aed93c30b3ad87245a637`.
- Skill receipt / UI cleanup commit: `e2968886bbd00408c8f076bf6615a80a4c9a6bab`.
- Stable CI on e296: skill/repository contract check PASS; Vitest failed only in `physicalCartInventory.test.ts` (4 failed, 410 passed, 4 skipped). All four failures were in opening the cart because test fixture did not apply the additive Basse-Rive courier infrastructure migration first.
- Runtime CI on e296: audit, pickup replay, movement/persistence, TypeScript strict and production build PASS; browser step cancelled as branch HEAD advanced.
- Fixture fix commit: `0b6faa779924f22f23afcca3a299430df1815f26`, calling `ensureBasseRiveCourierInfrastructure(createBasseRivePhysicalWorld().state)` before positioning Bud at the cart interaction point.
- Documentation commit: NEXT_TASK and MEMORY updated to keep PR #16 active until stable + runtime pass.
- Latest verification must be performed on current PR HEAD; previous job outcomes do not certify later commits. Do not merge before both workflows are green.


## 2026-12-15 — PR #16 merged; cart Chromium E2E follow-up

- PR #16 `feat(playcanvas): interact with physical cart inventory` merged to main as `5ee60b0d64ac98ee7c8ab3e9397f7e2afe1865ba`; feature head was `ab4b02110a183c406eaef0666a6d83251ad09ffd`.
- The merged slice includes Bud's explicit delegated access on Mireille's owner-controlled cart, additively migrated both for new worlds and on actual save hydration; a read-only item/capacity panel; transactional `executeTransferItem` transfers; and close-on-range/zone/access behavior.
- PR CI on `ab4b021`: stable `49463192614` PASS; runtime `49463192624` PASS. Post-merge runs on `5ee60b0`: stable `49463931714` and runtime `49463931706` must be checked independently.
- Follow-up branch created from main: `work/playcanvas-cart-browser-e2e`. It adds a browser test for real cart-root raycast, same saved scrap ItemEntity backpack/cart/backpack transfer, v14 ledger and out-of-range close. This is intentionally separate from the already merged feature slice.
- SAVE_VERSION 14 and physicalWorld.schemaVersion 1 remain unchanged.



## 2026-12-15 — PR #30 Sculta cart visual + PR #31 concurrent courier logistics

### PR #30 — Sculta courier cart visual — MERGED

- PR: https://github.com/newlife-cmyk/ganja-dynasty/pull/30
- Feature head certifié: `384b49e3e3ab499e61699c671df1bcac19eef670`.
- Squash merge `49320044394b8d96ed9b5b8053d109ec4eac0f93` dans `main`.
- Le GLB Sculta est un enfant visuel de la racine physique de chaque `ContainerEntity(kind=cart)`. Le collider, rigidbody, propriétaire, interactions et cargo restent sur l'entité métier.
- Le modèle historique reste pour les convois scénarisés et comme fallback. Le cargo suit les IDs ItemEntity sur 16 emplacements visuels.
- CI PR: stable/Netlify, A*, économie 120 jours, Vitest/TypeScript, PlayCanvas Chromium/Ammo et preuves click/inventory/round-trip du même ItemEntity PASS sur le HEAD PR.
- Chromium/SwiftShader uniquement; revue GPU matériel non faite. La tournée complète multi-coursiers n'était pas encore couverte en E2E navigateur.

### PR #31 — concurrent two-courier dispatch + v14 recovery — ACTIVE

- PR: https://github.com/newlife-cmyk/ganja-dynasty/pull/31
- Branch: `work/playcanvas-two-courier-save-reload`; base `main@49320044394b8d96ed9b5b8053d109ec4eac0f93`.
- Commits de la tranche au dernier relevé: `d99d76d80e43e30971c283524f6ebe214d032968` (réservation quantité partielle), `2b6ea5a9b3cd1f3dd04b7fd46ba16518b2b03c62` (test multi-courier/overbooking/save), `3a416d21bbfb231ff0cf0d15b1c1562ee78c6349` (synchronisation workforce pour tous les coursiers).
- Défaut corrigé: un verrou binaire empêchait plusieurs hauls sur des unités disjointes d'une même pile. Le Command Gateway autorise maintenant des réservations cumulées uniquement si elles ne dépassent pas la quantité réelle; le verrou exclusif reste sur chaque worker.
- Le pickup fractionné crée un child ItemEntity déterministe et rattache le job à ce child ; le reliquat et la réservation du second job restent sur la pile parent.
- Le store synchronise `hauling/blocked/off_shift` par `workerActorId` pour tous les résidents coursiers et non uniquement Mireille.
- Le nouveau test recrute deux coursiers par action publique, dispatch deux portions d'une pile vers deux charrettes possédées, refuse une troisième demande, reprend le même monde en save/load v14 en route puis vérifie la livraison et la quantité totale inchangée.
- Dernier CI observé sur `3a416d21...`: Vitest complet PASS (426 passés, 4 ignorés), TypeScript strict PASS et build PlayCanvas PASS. Workflow stable `49616912834` était au check A*/autonomie ; workflow Chromium `49616912626` à l'installation Playwright au dernier relevé. Ces workflows doivent être vérifiés de nouveau sur le HEAD final de PR après mises à jour documentaires.
- PR #31 reste ouverte; aucun merge n'est revendiqué à ce stade.



- Renforcement du scénario post-livraison : commit `4466700cba7df6e08de83b8d6939f015c54335c7` ajoute un tick store après livraison, vérifie `hauling → off_shift` pour les deux coursiers et conserve cet état dans le second save/load v14.
