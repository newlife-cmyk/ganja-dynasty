# Next development task — preview.31

## Current base

- App version: `0.12.3-preview.30`.
- Branch: `feature/playcanvas-engine-migration-preview14`; continue from the current Git HEAD after preview.30 commit.
- Preview.30 adds grade-aware physical spinning and separate two-ply cordage twisting after the preview.29 physical stalk/fibre line.
- Persistence contracts remain `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1`.

## Next priority — short tow and paper/nonwoven route

1. Add a physical carding/preparation station that consumes only real scutching/hackling tow `ItemEntity` lots; do not route long bast grades A/B into the tow recipes.
2. Add a paper-pulp preparation stage with water as a real ItemEntity and documented wet mass/dry-matter balance. Reject contaminated tow/fines and enforce finite buffers.
3. Add a paper-forming/drying consumer that creates individual physical paper bundles or sheets with lot provenance and declared moisture loss; no market stock counters.
4. If a nonwoven/felt product is included, keep its recipe separate from papermaking and document the binder/energy/material requirements rather than sharing an unexplained output.
5. Price all new physical tow/pulp/paper products in the household-goods market; only real producer ItemEntity can be sold or bought.

## Follow-up industrial branches

- Route clean physical hurd to a dedicated hemp-lime mixer or board press with real binder/lime/water inputs, finite output capacity and contamination controls.
- Route clean fines/organic dust to a controlled compost recipe only when a consumer buffer and quarantine policy exist; do not map physical dust to legacy `MaterialLedger` stocks by name.
- After downstream lines exist, add weather-dependent field retting/drying, machine condition/wear, energy, maintenance and specialist hemp-worker skills. Keep all work orders tick-driven and transport on the existing A* dispatcher.
- Restore the full dependency graph and lockfile, then run full Vitest, Vite/Netlify and browser/WebGL scenarios. Profile draw calls, geometry/material reuse, collision and pathfinding costs.

## Acceptance gates

- Every product is an actual ItemEntity inside an actual ContainerEntity; no machine or market is prefilled with new stock.
- Every operation reserves exact inputs, respects finite capacity, is idempotent and conserves dry matter or reports explicit process loss/water addition.
- Fibre class, grade, length, moisture and contamination constraints apply equally to recipe selection, auto-supply and manual deposit.
- All child lots retain source lot/crop lineage; wet pulp distinguishes added water from dry plant mass.
- Simulation is tick-authoritative; no production/transport logic in `useFrame`.
- Preserve `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` unless migration review requires a bump.
- Update architecture, skills, `MEMORY.md`, `CHECKS.md`, `CHANGELOG.md`, reports and release notes; run targeted chain/market/supply/logistics tests, TypeScript strict simulation, skills/docs/version/asset/renderer validation.

## Preview.30 verification

- Hemp stalk/spinning/cordage chain: 166 assertions; two real crop harvest batches; 31 A* hauls; 2 grade-A spinning completions and 1 fine cordage completion; grade-B fixture validates standard yarn/cordage and grade-C fixture is rejected; overall dry mass remains 0.720 kg for two 0.360 kg batches.
- Household goods market: 52 assertions including explicit prices/categories for yarn, cordage and wastes; store flow 21.
- Additional targeted suites: workstation supply 27; hauling scheduler 11; physical core 50; world commands 142; household purchases 39; agriculture 47/store 41; hemp seed chain 33.
- Build/test/browser must be reported separately. Never claim Vitest, production Vite, Netlify or browser/WebGL passed unless actually executed successfully.
