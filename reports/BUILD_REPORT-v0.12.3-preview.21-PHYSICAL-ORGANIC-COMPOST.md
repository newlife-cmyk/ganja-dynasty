# Build report — Ganja Dynasty 0.12.3-preview.21

**Date:** 11 December 2026  
**Branch:** `feature/playcanvas-engine-migration-preview14`  
**Parent:** preview.20 — physical resident meals (`8a7fe74b87d1bcdb32863ac031ca7ce6f7b4d8c1`)

## Summary

Preview.21 adds a physical organic-waste-to-soil loop in Basse-Rive. The compost yard is a real `PhysicalWorkstation` with real input/output `ContainerEntity` buffers. Its sources remain physical item entities in pantry, market, kitchen output or processing buffers; the courier moves them using the existing dispatcher and A* routes. No compost stock is created by infrastructure initialization.

## Runtime changes

### Multi-recipe workstations

- `PhysicalWorkstation.autoSupply.recipeIds` is an additive, optional, ordered list of recipe alternatives sharing one input/output buffer. Existing `recipeId` remains required as the primary compatibility field and must be included in `recipeIds` when the list is present.
- The supply planner requests missing quantities for all listed alternatives while protecting each source item against duplicate reservations.
- Automatic work-order start selects the first ready recipe and only starts one at a time for that workstation.
- Invariants reject an empty/duplicate list, missing recipe IDs or a list that omits the primary recipe.

### Organic compost yard

`src/simulation/physicalOrganicCompost.ts` adds one Basse-Rive composter, its input/output containers, automation actor and five recipes:

| Feedstock | Required amount | Compost output | Declared mass treatment |
|---|---:|---:|---|
| Spoiled hemp galette | 1 × 115 g | 2 × 45 g | 25 g moisture/volatile loss |
| Kitchen scraps | 5 × 10 g | 1 × 45 g | 5 g moisture/volatile loss |
| Hemp seed chaff | 3 × 15 g | 1 × 45 g | conserved |
| Seed processing fines | 9 × 5 g | 1 × 45 g | conserved |
| Seed hulls | 1 × 45 g | 1 × 45 g | conserved |

Each compost cycle lasts 24 simulation ticks. Feedstock stacks retain their identity/lot/provenance; partial stacks are split through the standard command path. Unused surplus remains in its real container. Recipe outputs retain input provenance and create physical `compost_amendement_physique` items (45 g per portion).

### Soil amendment

- `PhysicalCropPlot.organicMatterPercent` is additive and optional for backward compatibility; missing v14 plot values migrate to 24% without creating goods or changing existing items.
- `applyPhysicalCompostToPlot` requires a genuine compost item in the supplied source container and a player actor inside the plot interaction range.
- It consumes one compost portion through `executePhysicalWorldDomainCommand`, raises `soilQuality` and `organicMatterPercent`, improves a growing crop's quality/yield estimate, emits `CompostApplied`, and has idempotent command replay.
- A mature or withered crop must be harvested/removed first. Empty, growing or already-harvested plots can be amended.

### Scene, logistics and pathfinding

- The composter is included in `HEMP_SEED_PROCESSING_LAYOUT`, rendered as an open timber compost bin in `GreenDistrict.tsx`, and included by the shared layout in scene collision/navigation obstacles.
- Its input buffer is an explicit permitted physical hauling destination.
- BUD can interact with the composter, collect output and apply a compost portion to the hemp plot via the existing `E` interaction.
- Pedestrian segment validation now samples at 0.12 m for path smoothing and haul assignment consistency. The prior 40-resident path coverage remains green.

## Validation

Validated in this environment:

- `check:physical-organic-compost`: **29 assertions**. Exercises all five recipes, multiple physical source containers, 9 courier assignments, feedstock reservation/splitting, six compost portions, zero automation failures, provenance, mass balances, BUD collection, application to soil, `CompostApplied`, idempotent replay and JSON round-trip. Soil quality increased 76→84 and organic matter 24→34.
- `check:simulation-types`: strict TypeScript for all simulation modules passed.
- Store/save strict compile via `check:physical-courier-store` (**23**) and `check:physical-agriculture-store` (**41**) passed.
- Physical core **50**, physical commands **142**, Basse-Rive loop **62**, courier **62**, hauling scheduler **11**, workstation supply **27**, agriculture **47**, hemp seed chain **33**, hemp market **39**, household food **124**, household store **30**.
- Pedestrian navigation **29**, resident travel **754** (all 40 home-to-work links), logistics layout passed.
- Food production integration: **15 days, 1,665 meals, zero shortages**; household market economy **53**; regional physical exports **56**.
- Village employment **110**, autonomous workforce **78**, render integrity **43**, PlayCanvas migration checks **42/42**, startup preload **43**, runtime diagnostics **76**.
- `check:skills`: **33 skills** validated. `check:docs`: **242 local links across 145 Markdown files, 0 broken**. Version contract **5/5**.
- TS/TSX syntax transpilation passed for `GreenDistrict.tsx`, `store.ts`, `physicalOrganicCompost.ts` and `physicalAgriculture.ts`.
- `git diff --check` passed before commit.

## Build limitation

`npm run build` was attempted. `tsc -b` stopped because this extracted environment has no installed app dependencies/types (`zustand`, `react`, `three`, `vite`, `@vitejs/plugin-react`). The resulting implicit-any/JSX errors cascade from the missing Zustand/React type packages. Vite was not reached. No actual browser/WebGL/Netlify run is claimed. Targeted store/save strict harnesses and pure simulation type checks did compile and pass.

## Compatibility

- `SAVE_VERSION=14` retained.
- `physicalWorld.schemaVersion=1` retained.
- Compost infrastructure and organic matter migration are additive/idempotent.
- No dependency lockfile was created and no dependency versions were changed.
