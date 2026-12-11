# Next development task — preview.30

## Current base

- App version: `0.12.3-preview.29`.
- Branch: `feature/playcanvas-engine-migration-preview14`; continue from the current Git HEAD.
- Preview.29 adds physical breaking, scutching and hackling to the physical hemp stalk chain. Do not revert to preview.28.
- Persistence contracts remain `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1`.

## Next priority — downstream hemp fibre manufacturing

1. Add a physical spinning station that consumes only the real grade-bearing long bast fibre ItemEntities and produces yarn lots with source-lot lineage and a documented mass/processing-loss balance. Make quality/grade and fibre length constrain which recipes can run.
2. Add rope/cordage twisting as a distinct downstream process; do not let a rope recipe consume unspun stalk fibre unless the recipe explicitly represents a coarse twisted-fibre product.
3. Give hackled tow and scutch tow a separate carding/felting/paper route. Keep long bast textile fibre and short tow as different inputs and qualities.
4. Connect physical hurd and the dust/fines fractions to explicit paper, hemp-lime/building and compost recipes only after each consumer has real buffers, contamination policy and capacity. Never route dust into legacy ledger counters.
5. Ensure the goods market prices all new physical fibre IDs, but does not create items; use same ItemEntity IDs for producer sale and buyer delivery.

## Follow-up after the downstream line

- Replace fixed 32-tick retting and 10-tick drying recipes with environmental field windrows: dew/rain, temperature, humidity, turning, maturity, over-retting/spoilage and moisture-test blockers.
- Add machine condition/wear, energy, maintenance and specialist hemp-worker skills. Keep jobs tick-driven and route all transport through the existing A* dispatcher.
- Install/reconstruct the full dependency graph and lockfile, then run full Vitest, Vite/Netlify and browser/WebGL scenarios. Profile draw calls, geometry/material reuse, collision and pathfinding costs.

## Acceptance gates

- Every product must be an actual ItemEntity in an actual ContainerEntity; no new stock counters or prefilled machines.
- Every process must conserve mass or report explicit losses, inherit lot/crop lineage, reserve exact inputs, respect buffer capacity and be idempotent.
- Every worker/haul action remains authoritative on logical ticks, never in `useFrame`.
- New physical co-products must keep IDs separate from legacy `MaterialLedger` stocks until all consumers are migrated together.
- Preserve `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` unless an explicit migration review proves a bump is required.
- Update architecture, skills, `MEMORY.md`, `CHECKS.md`, `CHANGELOG.md`, report and release notes. Run `npm run check:physical-hemp-stalk-chain`, `npm run check:physical-household-goods`, `npm run check:simulation-types`, `npm run check:skills`, `npm run check:docs`, `npm run check:version`, and targeted hemp/market/logistics regressions.

## Preview.29 verification

- `node tools/verify-physical-hemp-stalk-chain.mjs`: 114 assertions; actual crop sow/growth/harvest; five physical workstation recipes; 25 dispatcher hauls; two harvest batches; breaking/scutching/hackling intermediates and by-products; per-stage mass balance; four fibre profiles; A/B/C game grades; category routing; legacy recipe retention; invariants and JSON round-trip.
- `node tools/verify-physical-household-goods.mjs`: extended to cover all new fibre, intermediate and fines IDs and a sale of a grade-A hackled long-fibre ItemEntity.
- TypeScript strict simulation check passed after simulation changes. Full app build/test status must be recorded in the preview.29 build report; do not claim browser validation unless actually run.
