# Ganja Dynasty v0.12.3-preview.28 — physical hemp-stem processing

## New

- Three physical processing stations: dew-retting area, stalk dryer and primary decorticator.
- A real post-harvest path from field stalk ItemEntities through the existing logistics dispatcher and workstation buffers.
- Four separate traceable physical coproducts: long bast fibre, tow, hurd and decortication dust.
- Explicit drying-loss accounting and a conserved primary-decortication mass balance.
- New physical items are registered separately from the older ledger-backed hurd/dust identifiers.
- The four coproduct types can be sold as actual physical items at the household-goods materials market; no market stock is prefilled.
- Three-dimensional workstation proxies, buffer-item projections, layout/collision integration and `E` interaction discovery.
- The new stalk-chain integration test is included in `npm run check:all`.

## Verification

The new end-to-end stalk test passes 41 assertions. Targeted agriculture, seed-processing, household market, logistics, compost, resident travel, rendering and PlayCanvas migration checks also pass; see `BUILD_REPORT-v0.12.3-preview.28-hemp-stalk-processing.md` for the full results and counts.

## Compatibility and limitations

- `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` are unchanged; new stations/buffers migrate empty.
- The 32-tick dew-retting duration is compressed game time and is not yet weather-driven.
- This release reaches primary decortication only. Fibre breaking/scutching/hackling and downstream textile, paper, cordage, construction and compost recipes remain future work.
- Full Vitest and Vite builds and browser/WebGL validation are blocked by missing dependencies in the provided workspace. Targeted simulation TypeScript strict compilation passed.
