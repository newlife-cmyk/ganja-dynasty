# Next development task — preview.34

## Current base

- App version: `0.12.3-preview.33`.
- Branch: `feature/playcanvas-engine-migration-preview14`; continue from the current Git HEAD after preview.33.
- Preview.33 adds one persistent Basse-Rive 4×2 hemp-lime partition (eight sockets) and the authoritative `place-construction-block` transaction. BUD can place only real cured block ItemEntities from the dedicated staging stockpile. The same IDs become installed on the wall; progress and completion persist.
- `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged.
- Current placement is player-operated. Hydraulic lime remains a real imported ItemEntity input; quarry/kiln manufacture is not present.

## Next priority — autonomous resident builders

1. Reuse the existing resident availability, A* navigation and physical logistics rather than adding a second resident simulation.
2. Add a persisted construction work order that reserves exactly one cured block and one free placement socket for one available resident. A resident already on a meal, market, courier, compost or other job must not be double-booked.
3. Make the block travel physically from staging to the worker's real basket/hand container, then to the wall access point. The worker must not teleport or decrement an abstract stock counter.
4. Add a validated pickup/placement path for the assigned worker. Keep command idempotency, same ItemEntity identity, socket checks, ACL, LOS, interaction range and rollback on blocked route.
5. Persist the worker phase, path progress, carried item, reservation, job ID and target socket; save/load and resume must not duplicate or lose the block.
6. Add cancellation, pause, route blockage, replan, worker absence/death, tool requirements if appropriate, reassignment and return-to-work states.
7. Add world projections for carrying and laying the block, using authoritative worker/job/item state. Animations must not create or install the block.
8. Test two builders contending for one block/socket, worker exclusion against meals/shopping/courier/compost, blocked A*, interrupted save/load, command replay, same-item return and completed wall invariants.

## Follow-up — hydraulic lime supply

- Add a true limestone quarry only when it yields physical limestone ItemEntities from authored deposits with finite extraction rates and accessible work faces.
- Add hauling to a lime kiln, fuel/energy consumption, batch work orders, temperature/quality constraints and explicit mass/yield/loss/emissions. Hydraulic lime must never appear through migration or a free recipe.
- Keep imported binder as a valid alternative supply route, with separate provenance and market pricing.

## Broader construction follow-ups

- Expand the site model to foundations, posts, lintels, timber frame, floors, openings, roof and interior modules, not a single generic wall counter.
- Add weather/curing and structural/insulation gameplay grades only with measured inputs and transparent authored rules; do not present game grades as real certifications.
- Add repair/demolition/reuse with material condition and salvage outputs.

## Existing verification baseline

- `npm run check:physical-hemp-construction` runs material tests and the 30-assertion wall placement suite.
- `npm run check:physical-hemp-stalk-chain`: 251 assertions.
- `npm run check:physical-hauling-scheduler`: 11 assertions.
- `npm run check:physical-workstation-supply`: 27 assertions.
- `npm run check:simulation-types`, `check:playcanvas-preview`, `check:version`, `check:skills`, `check:docs` and `verify-026-rebuild` have passed for preview.33 (see build report for exact scope).
- Full Vitest, Vite/Netlify production build and browser/WebGL remain unvalidated until dependencies and a reproducible lockfile are restored.
