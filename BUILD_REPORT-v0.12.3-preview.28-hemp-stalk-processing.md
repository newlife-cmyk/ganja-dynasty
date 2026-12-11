# Build report — Ganja Dynasty v0.12.3-preview.28

## Scope

Introduces the first fully physical stem-processing slice after crop harvest: field dew-retting, controlled drying and primary mechanical decortication. The line uses the existing physical-workstation automation and Basse-Rive dispatcher. New station buffers start empty; no stems or coproducts are injected during migration.

## Runtime changes

- Three persistent workstations were added: `basse-rive-hemp-stalk-retting`, `basse-rive-hemp-stalk-dryer` and `basse-rive-hemp-stalk-decorticator`.
- Actual harvested `tige_chanvre_fraiche` ItemEntities are hauled from the field into the retting input buffer. Subsequent recipes and hauls move the actual output items between stations.
- The chain is `tige_chanvre_fraiche` → `tige_chanvre_rouie` → `tige_chanvre_seche` → four separate coproduct ItemEntities: long bast fibre, tow, physical hurd and decortication dust.
- Crop/cultivar provenance, quality, lot IDs and item IDs are retained or inherited by the child outputs.
- New physical product IDs are separate from legacy ledger IDs `chenevotte` and `poussiere_chanvre`. The new items are registered as physical-world-only definitions, and the four coproducts are priced in the household-goods materials market. The existing market begins empty and only accepts actual items.
- New stations have physical layout positions, navigation/collision integration, visible Three.js projections, buffer-item proxies and `E`-interaction discovery.
- Save compatibility remains additive: `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` are unchanged.

## Mass model

The deterministic game recipe processes two fresh stalk items (0.90 kg total):

- Dew-retting: 0.90 kg fresh stalk → 0.90 kg retted stalk. Duration is compressed to 32 logical ticks.
- Drying: 0.90 kg retted stalk → 0.36 kg dry stalk, recording a 0.54 kg loss under `drying-evaporation-and-retting-volatiles`.
- Primary decortication: 0.36 kg dry stalk → 0.075 kg long bast fibre + 0.030 kg tow + 0.225 kg hurd + 0.030 kg dust. The four outputs sum exactly to 0.36 kg.

The yields are explicit game-balance values for this recipe, not universal agricultural constants.

## Tests and verification

| Check | Result |
|---|---:|
| `verify-physical-hemp-stalk-chain.mjs` | 41 assertions |
| `verify-physical-hemp-seed-chain.mjs` | 33 assertions |
| `verify-physical-household-goods.mjs` | 49 assertions |
| `verify-physical-household-goods-store.mjs` | 16 assertions |
| `verify-physical-agriculture.mjs` / store | 47 / 41 assertions |
| `verify-physical-workstation-supply.mjs` | 27 assertions |
| `verify-physical-hemp-market.mjs` | 39 assertions |
| `verify-physical-household-purchases.mjs` | 39 assertions |
| Compost / management / water / workers | 33 / 26 / 22 / 36 assertions |
| Physical world core / commands | 50 / 142 assertions |
| Pedestrian pathfinding / resident travel | 29 / 754 assertions |
| Household food / food store | 142 / 37 assertions |
| Simulation TypeScript strict compile | Passed |
| Version contract | 5/5 |
| Agent skills | 34 valid |
| Markdown links | 250 valid links across 160 Markdown files |
| Logistics layout | Passed |
| Render integrity / adaptive graphics / animation budget | 43 / 28 / 13 assertions |
| PlayCanvas migration contract | 42/42 |
| `git diff --check` | Passed |

The physical stalk test runs a real crop sow/growth/harvest loop, sees 15 physical hauls and three completed stalk recipes, and verifies the four separate outputs, mass balance, provenance, invariants and JSON save round-trip. Failures: none.

## Known limitations

- Dew-retting is represented as a 32-tick abstract recipe; the current implementation is not weather-driven and does not yet simulate field windrows, rainfall/dew, temperature, microbiology, turning or over-retting.
- The chain stops at primary decortication. Breaking/scutching/hackling, fibre grading, yarn, rope, cloth, paper, building products and physical coproduct consumers remain future work. Legacy ledger consumers are intentionally not connected to these new physical IDs.
- No full browser/WebGL scenario was run.
- `npm test` cannot start because `vitest` is not installed. `npm run build` stops during `tsc -b` because dependencies and type declarations are missing (first reported missing module: `zustand`; React/Three/Vite dependencies are also not installed). `node_modules/` and a package lockfile are absent in the supplied project state. The targeted simulation strict compile and checks above did pass.

## Git baseline

- Branch: `feature/playcanvas-engine-migration-preview14`
- Parent release: preview.27, commit `56810fc17e1ea2ca09c3e16791a7e90b6480a2fe`
- Save compatibility: v14 retained.
- Release commit is recorded in the delivery summary after commit creation.
