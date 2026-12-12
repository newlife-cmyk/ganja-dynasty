# Next development task — preview.33

## Current base

- App version: `0.12.3-preview.32`.
- Branch: `feature/playcanvas-engine-migration-preview14`; continue from current Git HEAD after preview.32.
- Preview.32 adds the physical hemp-hurd → clean hurd → lime mix → pressed block → cured block branch. It uses an explicit imported hydraulic-lime ItemEntity and physically sourced water; both supply containers start empty.
- Persistence remains `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1`.

## Next priority — close the physical construction loop

1. Add a dedicated construction-site acceptance/placement command that consumes the exact cured-block ItemEntity only after validating site access, plan/material requirements, placement capacity and idempotent command ID.
2. Keep this new physical construction path separate from legacy `MaterialLedger`; do not mirror a block into an aggregate count.
3. Add a minimal buildable wall/partition module with required block count, placement slots, progress and save/load state. The Basse-Rive yard staging stockpile must remain a stockpile until a valid placement command commits.
4. Extend the existing end-to-end test (already covers actual harvested hurd → cleaning → physical binder/water supply → mixing → pressing → 28-tick curing → A* delivery to Basse-Rive yard staging) with a dedicated wall-placement transaction. Cover blocked routes, wrong-grade binder, contaminated hurd, insufficient water, full buffers, replay and save/load.
5. Decide whether hydraulic lime remains imported or gets a separate quarry/kiln chain. If manufactured, require limestone ItemEntities, fuel/energy and explicit kiln emissions/losses; do not generate binder from migration.

## Follow-up branches

- Recycle paper trimmings and wet-pulp waste into a separate recycled-paper recipe with explicit water/process-loss model.
- Give carding/scutching/hackling/spinning/cordage fines and wastes real physical consumers only when contamination and capacity rules exist.
- Develop textile weaving and garment manufacture from fine/standard yarn, with warp/weft, loom tools, quality and cloth profiles.
- Add paper finishing (sizing, flattening, cutting/reams, optional printing) and nonwoven/felt as separate recipes requiring explicit binders/energy.
- Add weather-driven retting/drying, machine wear/energy/maintenance and specialist hemp-worker skills.
- Restore dependency graph and lockfile; run full Vitest, Vite/Netlify and browser/WebGL scenarios. Benchmark draw calls, geometry/material reuse, collisions and pathfinding costs.

## Preview.32 verification

- `node tools/verify-physical-hemp-stalk-chain.mjs`: 251 assertions; real crop-derived hurd is cleaned and turned into one cured block, then A* delivers the same ItemEntity to the Basse-Rive yard staging container. The construction sub-chain uses 500 ml water, one externally imported 600 g grade-A lime binder and records 396.8 g curing loss.
- `node tools/verify-physical-hemp-construction.mjs`: 27 assertions; four empty persistent stations, empty water/binder/site containers, raw/clean hurd gates, dirty-hurd rejection, binder grade gate, 500 ml real water input, wet/pressed/cured profiles and dimensions, explicit 396.8 g cure loss, market prices, haul destinations, resident permissions, world invariants, JSON round-trip and idempotent migration.
- `npm run check:simulation-types`: passed.
- `npm run check:version`: 5/5 passed.
- `node tools/verify-026-rebuild.mjs`: 2,160 assertions and 178 TS/TSX syntax transpiles passed.
- Full `npm test`, production build and browser/WebGL were not validated because project dependencies are absent in this workspace.
- Scope limits: binder is an external physical input with no quarry/kiln source yet; Basse-Rive yard staging receives real cured blocks but no wall-placement transaction exists yet; 28 ticks and block dimensions are gameplay parameters, not structural certification.
