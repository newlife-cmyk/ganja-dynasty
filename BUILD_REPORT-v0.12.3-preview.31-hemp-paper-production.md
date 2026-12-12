# Build report — Ganja Dynasty v0.12.3-preview.31

## Scope delivered

Preview.31 extends the physical hemp stalk line into a short-tow papermaking branch. Three workstations are added: a tow carder with separate scutch-tow/hackled-tow recipes, a wet-pulp vat and a paper former/press/dryer. The new line uses the existing A* hauling and physical workstation automation; all new buffers and the water reservoir are empty on new worlds/migration.

The paper water reservoir is a 12 L `ContainerEntity` restricted to `paper-pulp-water`. BUD must draw water from the existing finite well as an `ItemEntity`, then deposit that exact item into the mill reservoir. The transfer records `PaperMillWaterStocked` and community ownership. The dispatcher carries water from the reservoir to the vat; explicit permissions cover resident pickup, carried-item delivery and paper-vat automation consumption from its own input only.

The item core now validates `PhysicalHempPulpProfile` and `PhysicalHempPaperProfile`, and `matchesPhysicalRecipeInput` applies the common input contracts across recipe allocation, automation, workstation supply and the manual store deposit flow. Physical paper product IDs are added to the household goods catalogue pricing.

## Mass and product parameters

- Scutch tow carding: 23 g input → 10 g carded tow + 13 g carding fines.
- Hackled tow carding: 12 g input → 10 g carded tow + 2 g carding fines.
- Pulping: 10 g dry carded tow + 150 ml actual water → 160 g wet pulp with 93.75% moisture and 120 ppm authored contamination.
- Forming/drying: 10 g dry plant matter → three individual A4 sheets (3 g dry matter each) + one edge trim (1 g dry matter), 4% finished moisture. Water drainage/drying declares 149.583333 g loss per pulp batch.
- The sheet profile records 210 × 297 mm, 48.1000481 g/m², dry plant matter and final moisture; the trimming profile records a separate 70 × 297 mm strip.

These are game-authored recipe values and profile conventions, not certified industrial yields or standards.

## Verification performed

### Papermaking-specific and market checks

- `npm run check:simulation-types` — passed (strict TypeScript across simulation modules).
- `npm run check:physical-hemp-stalk-chain` — 232 assertions passed. Two real crop harvest lots pass through the existing stalk/fibre/spinning/cordage pipeline and the new papermaking branch. Covers 32 physical hauls, four carding recipes (two scutch tow, two hackling tow), 600 ml of physically drawn and stocked water, four pulp batches, four forming batches, 12 A4 sheets, four trimmings, water provenance, declared losses, profiles, physical invariants and JSON save round-trip.
- `npm run check:physical-hemp-paper` — 19 assertions passed. Covers empty station/reservoir state, recipe registration, grade-C tow acceptance, grade-A long-bast rejection, contaminated pulp rejection, A4 sheet profile and narrow community-water permissions.
- `npm run check:physical-household-goods` — 55 assertions passed. Covers market prices/categories for carded tow, carding fines, wet pulp, sheets and trimmings, plus sale of a profiled A4 `ItemEntity` without changing its identity.
- `npm run check:physical-household-goods-store` — 21 assertions passed; store integration compiles and manual goods-store flow passes.
- `npm run check:physical-household-purchases` — 39 assertions passed.

### Regression checks

- Food/resident: `check:physical-household-food` 142; `check:physical-household-food-store` 37; `check:villager-meal-pose` 105.
- Agriculture and seeds: `check:physical-agriculture` 47; `check:physical-agriculture-store` 41; `check:physical-hemp-seed-chain` 33; `check:physical-hemp-market` 39.
- Compost and water: `check:physical-organic-compost` 33; `check:physical-organic-compost-management` 26; `check:physical-organic-compost-water` 22; `check:physical-organic-compost-workers` 36.
- World/transport: `check:physical-world-core` 50; `check:physical-world-commands` 142; `check:physical-hauling-scheduler` 11; `check:physical-workstation-supply` 27; `check:physical-courier` 62; `check:physical-courier-store` 24; `check:residents` 754.
- Rendering/migration: `check:render-integrity` 43; `check:graphics-quality` 22; `check:adaptive-graphics` 28; `check:visual-animation-budget` 13; `check:playcanvas-preview` 42/42; `check:runtime-diagnostics` 76.

### Project and asset validation

- `npm run check:version` — 5/5.
- `npm run check:startup-preload` — 43 assertions.
- `npm run check:skills` — 34 skills validated.
- `npm run check:docs` — 248 local Markdown links across 169 files; zero broken.
- `npm run assets:validate` — GLB structure, embedded PNG decode, PBR references, geometry and tileable texture borders passed.
- `src/core/store.ts` and `src/world/GreenDistrict.tsx` — TypeScript transpilation/syntax diagnostics clear.
- `git diff --check` — no whitespace errors.

### Standard test/build commands

- `npm test` — not runnable: shell reports `vitest: not found` (exit 127).
- `npm run build` — not runnable in the supplied dependency environment: `tsc -b` reports missing `zustand`, `react`, `three`, `vite`, `@vitejs/plugin-react` and React Three Fiber/Drei packages. The implicit-any/JSX errors downstream are consequences of the absent type packages; this is not reported as a successful app build.
- No browser/WebGL or Netlify build was performed.

## Release boundaries and unverified items

The full Vitest suite, full application `tsc -b`/Vite production build, Netlify build and browser/WebGL runtime have not been certified in this run. The archive inherits the known incomplete dependency environment; check `npm test` and `npm run build` separately and do not interpret targeted Node/TypeScript simulation checks as a browser build.

Nonwoven felt, paper recycling, sizing/bleaching/printing, finishing/ream packaging, hemp-lime/boards and physical consumers for carding fines remain future work. The historical ledger paper records were not aliased or merged with the new physical paper IDs.

`SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged; migrations are additive and idempotent.
