# Next task — Ganja Dynasty continuation

**Current app build:** `0.12.3-preview.20`
**Current branch:** `feature/playcanvas-engine-migration-preview14`
**Parent:** preview.19 physical household pantries, commit `e1eecabbab3c5566f925442757414aee6fdb543e`.
**Current work in this continuation:** physical resident meal journeys, shared dining table, A* seat routing, and a resident work-slot clearance correction.

## Mandatory continuation rules

- Continue from the current Git HEAD and preserve every existing commit, branch and `.git` metadata.
- Do not rebuild from an earlier ZIP or use the AI prompt pack as a substitute for auditing actual runtime code.
- Every commodity remains a real `ItemEntity`; every stock remains a `ContainerEntity`; no counters or deliveries may silently create stock.
- Renderer animation is a projection of authoritative simulation state. Never advance needs, move physical actors or consume items inside `useFrame`.
- Run the physical household, commerce, logistics, navigation, save and invariant checks after changes.
- Keep `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` until a non-additive migration is truly required.

## Completed through preview.20

- Five Basse-Rive household pantries, physical pantry inspection and additive v14 migration.
- Per-resident owner-only meal tray containers.
- Persistent meal phases `to-pantry` → `to-table` → `eating` → `returning-home`.
- A* route calculation during simulation ticks, movement of the persisted resident actor, transfer of the same food item into the resident tray, and consumption only after arrival at an authored seat.
- Sixteen unique seats around a 3D communal table with two benches; one shared coordinate authority feeds rendering, Rapier collision and pedestrian navigation.
- Resident render projection follows the physical actor and uses a procedural eating gesture; active meal journeys are excluded from haul-worker assignment.
- Fixed blocked Basse-Rive resident work slot `br-station-4`, previously overlapping the hemp protein mill.

## Next priorities

1. Complete physical food waste collection: spoiled food and kitchen scraps must be collected into real containers, transported and processed by a compost station, then returned as a real compost ItemEntity for agriculture.
2. Add per-household wallets and paid autonomous food purchasing with idempotent transactions, while retaining the cooperative ration mode as a distinct fallback.
3. Add a true seated/standing meal animation synchronized to arrival/consumption, and expose manual pantry withdrawal through validated commands (never direct itemIds mutation).
4. Expand the stalk/fibre value chain: field cut, retting, drying, breaking, scutching, hackling, long/short fibre, shives, dust and residual biomass, with physical co-products and automated supply/transport.
5. Validate the same scenario in the actual browser build after dependencies are restored; profile actor counts, draw calls, mesh/material reuse, collision and path costs.

## Preview.20 verification

- `check:physical-household-food`: now validates resident trip, same-item tray pickup, table arrival before consumption, return path, and 80 accessible home-to-seat paths.
- `check:physical-household-food-store`: checks store integration and 3D dining/render hooks.
- `check:residents`: checks all 40 resident home-to-work routes and confirms the repaired work slot.
- Continue with the complete physical and economy regression set plus strict simulation TypeScript.
