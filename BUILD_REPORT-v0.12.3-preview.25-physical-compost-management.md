# Build report — v0.12.3-preview.25

## Base

- Parent: `70ce5e4` — `feat(households): add physical non-food goods market`.
- Branch retained: `feature/playcanvas-engine-migration-preview14`.
- Save contract retained: `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.
- Project remains a browser RPG using the existing Three.js/R3F runtime by default; PlayCanvas is still an opt-in renderer lab.

## Implementation

- `physicalWorldCore.ts`: additive optional organic compost batch state, batch types/events and invariant validation.
- `physicalOrganicCompost.ts`: recipe moisture values, real output-event registration, per-world-tick maturation/temperature, movement pause when the original ItemEntity leaves the maturation yard, contamination classification, quarantine, physical turning with an accessible garden tool, tool wear, reservation/range/LOS/version checks and idempotent command receipts.
- `physicalWorldAutomation.ts`: batch registration only after an actual compost recipe completion output is on the physical output buffer; maturation advances on simulation ticks.
- `physicalAgriculture.ts`: immature/quarantined material cannot be applied to soil.
- `store.ts` + `GreenDistrict.tsx`: BUD collection gate, manual turning action, readable process feedback and E interaction. The renderer remains a read-only projection.
- `verify-physical-organic-compost-management.mjs`: additional management regression coverage.
- `physicalWorldHauling.ts`: carried worker container position/interaction point now follows its resident carrier each movement tick; the courier-store regression asserts the physical bag stays aligned for pickup/drop-off.

## Process rules

- Output moisture is recipe-derived; supported starting recipes are set between 50 and 58%.
- Maturation progresses only in-yard and within a 45–65% moisture window. The process pauses outside that window or after the physical bag is moved from the output container.
- Aeration debt accumulates on ticks. A physical turning command requires a real `outil_jardin` item in an actor-accessible container and wears its condition by one point.
- Contaminated/rejected provenance or input definition tags quarantine the batch. Quarantined and immature batches are not collectible or applicable to plots.
- Existing save-v14 compost stocks with no process metadata are migrated as `legacy` mature batches, preserving item IDs and quantities.

## Tests

- `check:physical-organic-compost`: 33 assertions.
- `check:physical-organic-compost-management`: 26 assertions.
- `check:physical-courier-store`: 24 assertions, including the carried-container transform.
- `check:physical-agriculture-store`: 41 assertions; `check:physical-hemp-seed-chain`: 33 assertions.
- `check:physical-world-commands`: 142; `check:physical-world-core`: 50; `check:basse-rive-physical-loop`: 62; `check:physical-courier`: 62; `check:physical-hauling-scheduler`: 11; `check:physical-workstation-supply`: 27.
- `check:physical-household-purchases`: 39; `check:physical-household-food`: 142; `check:physical-household-food-store`: 37; `check:physical-household-goods`: 45; `check:physical-household-goods-store`: 16; `check:villager-meal-pose`: 105.
- `check:render-integrity`: 43; `check:adaptive-graphics`: 28; `check:visual-animation-budget`: 13; `check:playcanvas-preview`: 42/42.
- `check:version`: 5/5; `check:skills`: 34 skills; `check:docs`: 243 local links across 155 Markdown files, zero broken.
- `check:simulation-types`: strict simulation TypeScript compile; `git diff --check`: clean.

All above are targeted/headless checks, not a substitute for the full app build or a browser session. Tests that exceeded the long combined-run window were rerun independently and passed.

## Not validated

- Full `npm test` / Vitest.
- Vite production build, Netlify build/deploy.
- Real browser/WebGL session, visual compost animation, GPU/performance profiling.

`npm run build` was attempted and fails because this supplied workspace has no `node_modules`, no npm lockfile, and cannot resolve installed project modules (`zustand`, `react`, `three`, `vite`, `@vitejs/plugin-react`). The many implicit-any/JSX errors shown afterwards cascade from those missing module/type declarations; they are not reported as a successful UI type-check. Restore dependencies from a trusted lockfile/setup before release validation. No browser runtime quality claim is made.

## Follow-up

1. Add physical water, tool and hydration commands with conserved item/water mass.
2. Add an autonomous resident compost worker with route, availability/skill, tool reservation and interruptions.
3. Add contamination separation, safe disposal and broader compost distribution.
4. Return to the hemp stalk/fibre treatment chain.
