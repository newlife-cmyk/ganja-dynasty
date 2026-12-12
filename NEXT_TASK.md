# Next development task — preview.32

## Current base

- App version: `0.12.3-preview.31`.
- Branch: `feature/playcanvas-engine-migration-preview14`; continue from the current Git HEAD after preview.31 commit.
- Preview.31 adds a physical short-tow/papermaking branch after the preview.30 spinning/cordage and preview.29 fibre separation line.
- Persistence contracts remain `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1`.

## Next priority — hemp hurd to physical building material

1. Inspect the physical construction/building inventory and all existing material definitions before introducing lime/binder. Keep legacy `MaterialLedger` IDs distinct from physical ItemEntity IDs.
2. Define the required physical inputs explicitly: clean hurd lot, binder/lime lot, water ItemEntity, and fuel/energy if the selected recipe actually consumes it. Do not create binder, water, fuel or building stock from migration or from the recipe itself.
3. Add a physical mixer with finite input/output buffers, contamination/moisture constraints, traceable parent lots and explicit mass balance. Reject dirty/fines-heavy hurd until a cleaning/preparation consumer exists.
4. Add a mould/board press and curing area as separate stations. The press creates physical blocks or boards; curing is tick-authoritative, persists its batch state and blocks construction use until mature/dry enough.
5. Add construction-site acceptance and a material-market price for the new physical product. The same ItemEntity must be delivered to the site or market; do not mirror it into a legacy ledger count.
6. Add a full physical test: source materials → A* transport → mixing → pressing → curing → construction/market delivery, including failed recipes, capacity, save/load and mass balance.

## Follow-up branches

- Recycle paper trimmings and wet-pulp waste into a separate recycled-paper recipe; define the water and energy/process-loss model explicitly.
- Give carding fines, scutching/hackling fines and spinning/cordage waste a real physical consumer (controlled compost or another material route) only when contamination and capacity rules exist.
- Develop textile loom/weaving and garment manufacture from fine/standard yarn, with warp/weft requirements, loom tools, quality and cloth profiles.
- Add paper finishing (sizing, pressing/flattening, cutting/reams, optional printing) and nonwoven/felt as separate recipes requiring explicit binders/energy.
- Add field-weather retting/drying, machine wear/energy/maintenance and specialist hemp-worker skills after the core material branches exist.
- Restore the full dependency graph and lockfile, then run full Vitest, Vite/Netlify and browser/WebGL scenarios. Benchmark draw calls, geometry/material reuse, collisions and pathfinding costs.

## Acceptance gates

- Every new product is an actual `ItemEntity` in an actual `ContainerEntity`; new workstations, market and water reservoir start empty.
- Every operation reserves exact inputs, respects finite capacity, is idempotent and conserves dry matter or reports an explicit addition/loss.
- Inputs use the shared recipe matcher for recipe allocation, automation, workstation supply and manual deposit.
- Profiles (fibre, pulp, paper, building batch) validate physically and child lots retain source/crop lineage.
- Water and binder must be sourced and transferred as real objects; a station never creates its own process input.
- Work orders and hauling advance on logical simulation ticks, not `useFrame`.
- Preserve `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` unless a migration review requires a bump.
- Update architecture, skill, memory, checks, changelog, reports and release notes; run targeted chain/market/supply/logistics tests, strict simulation TypeScript, skills/docs/version/asset/renderer checks.

## Preview.31 verification

- `node tools/verify-physical-hemp-stalk-chain.mjs`: 232 assertions; two actual harvest batches, previous stalk/fibre/spinning/cordage route, four tow-carding runs, 600 ml physically drawn and stocked water, four wet-pulp runs, four forming/drying runs, 12 A4 sheets and 4 edge trimmings, 32 cumulative A* hauls, profiles/provenance/mass/invariants/save-load.
- `node tools/verify-physical-hemp-paper-contract.mjs`: 19 contract assertions for empty stations/reservoir, grade-C tow gating, rejection of grade-A long bast and contaminated pulp, A4 profile and community water permissions.
- `node tools/verify-physical-household-goods.mjs`: 55 assertions; paper/card tow/fines product prices/categories and sale of an A4 sheet preserving its ItemEntity and profile. `verify-physical-household-goods-store.mjs` remains a separate manual store-flow test.
- `npm run check:simulation-types` passed. Full `npm test`, production Vite/Netlify and browser/WebGL are to be reported independently; do not claim them passed unless actually executed.
