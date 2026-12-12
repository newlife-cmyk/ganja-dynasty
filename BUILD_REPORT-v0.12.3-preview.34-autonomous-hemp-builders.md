# Build report — Ganja Dynasty v0.12.3-preview.34 — autonomous hemp-lime builders

## Base and scope

- Base: preview.33, commit `8a4aea0192b52652d6060d854b5ee4209c0bf197`.
- Branch: `feature/playcanvas-engine-migration-preview14`.
- Release: `0.12.3-preview.34`.
- Save compatibility: `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`; construction worker jobs are added by an additive, idempotent migration.
- Scope: autonomous resident transport and placement of already-cured hemp-lime blocks into the preview.33 sample wall. No quarry or lime kiln is included in this release; hydraulic lime remains an imported physical input.

## Delivered

- Added persistent `PhysicalConstructionWorkerJob` records with worker/resident, target site and socket, exact block ItemEntity, one-item reservation, worker basket, phase, route, path cursor, version, timestamps and blockage reason.
- A resident is assigned only when not unavailable or committed to a courier/hauling, household meal/shopping, compost or another construction job. Assignment reserves one real cured block and one free socket; concurrent builders cannot claim the same resource.
- Builders use the existing pedestrian A* route and clearance checks. The block remains in the staging container during the first leg, then the exact same ItemEntity is atomically transferred to the resident's real household goods basket and carried to the site's access point.
- Placement calls the existing authoritative `executePlaceConstructionBlock` command. It consumes the reservation and moves the same ItemEntity into the exact reserved install socket in one transaction. No abstract material counter is decremented and no item is created by the renderer.
- Route blockage leaves the item in its last valid physical container, keeps the reservation and persists a replan reason. Active route/path progress and completed work survive JSON save/load.
- `advancePhysicalWorldWithAutomation` now advances construction work before dispatching other resident jobs and excludes builders for the remainder of the logical tick, including a resident who completes a block on that tick.
- GreenDistrict projects worker position/carry state from authoritative job/actor/item data. VillagerAvatar displays the carried block only while the real ItemEntity is in the resident basket. HUD adds a construction worker board showing phase, item, socket, path progress and blockage.
- Ordinary `transfer-item` command fingerprints retain the exact pre-preview.34 shape, preserving replay compatibility for receipts already stored in older saves. Only builder-specific transfers extend the fingerprint.
- Added `npm run check:physical-hemp-construction-workers` and included it in `check:physical-hemp-construction`.

## Validation evidence

| Check | Result |
|---|---:|
| Autonomous builders | 24 assertions |
| Hemp-lime material chain contract | 27 assertions |
| Wall placement contract | 30 assertions |
| Physical World Commands (including legacy transfer replay) | 143 assertions |
| Full stalk/fibre/paper/hemp-lime production chain | 251 assertions |
| Compost workers / household purchases | 36 / 39 assertions |
| Household food / household goods | 142 / 55 assertions |
| Hemp paper / hemp market | 19 / 39 assertions |
| Physical World Core / hauling scheduler / workstation supply | 50 / 11 / 27 assertions |
| PlayCanvas migration contract | 42/42 |
| Strict simulation TypeScript | PASS |
| Version contract | 5/5 |
| Skills / docs / assets | 34 skills / 250 links across 176 Markdown files / 36 PBR textures and 4 GLBs validated |
| Reconstruction / source transpilation | 2,169 assertions; 179 TypeScript/TSX files transpiled |

The 24 builder assertions cover competing residents, exact block/socket reservations, explicit unavailable-resident exclusion, A* movement from the residents' authored positions, persistent path progress, save/load mid-route, exact ItemEntity identity through the real basket and wall socket, reservation release, command replay, blocked-route preservation, JSON round-trip and integration through the production automation orchestrator.

## Compatibility and not delivered

- `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` are unchanged. `constructionWorkerJobs` is initialized additively for older saves.
- This release does not implement the limestone quarry or hydraulic-lime kiln. No limestone or binder is created on migration; the binder pallet remains empty unless a real imported ItemEntity is deposited. Quarry extraction, kiln fuel, temperature/quality, batch yield, emissions and binder manufacture remain next work.
- Builder cancellation/reassignment after worker death or absence, tool wear, foundation/roof/window modules, repair/demolition and full building placement beyond the sample 4×2 wall remain future work.
- The rendered carrying/laying state is a projection of persisted simulation state. Final animation polish and in-browser scene validation remain outstanding.
- `npm test` was attempted and stops immediately with `vitest: not found`. `npm run build` was attempted and stops at TypeScript project build because `zustand`, `react`, `three`, `vite`, `@vitejs/plugin-react` and their type declarations are absent; the resulting implicit-any/JSX diagnostics cascade from those missing declarations. There is no reproducible lockfile in this workspace. Browser/WebGL was not run. Do not interpret targeted headless checks as a full app build.
