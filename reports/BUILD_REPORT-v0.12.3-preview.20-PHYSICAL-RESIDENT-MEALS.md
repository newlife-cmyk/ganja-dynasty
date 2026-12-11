# Build report — Ganja Dynasty 0.12.3-preview.20

## Scope

Continued from preview.19 on `feature/playcanvas-engine-migration-preview14`. This release makes the household meal service physically traversable: residents retrieve real food from the pantry, carry it in an owner-only meal tray, pathfind to a shared canteen seat, consume only after arrival, and return to the point where their journey began.

## Implementation

- Added `physicalHouseholdDiningLayout.ts` as the shared authority for the long canteen table, two benches and sixteen seat targets.
- Registered the table and benches in the village solid-obstacle catalogue so pedestrian navigation and the existing `VillageSolids` Rapier colliders share the same footprint.
- Added `PhysicalResidentMealJourney` with persisted phases `to-pantry`, `to-table`, `eating` and `returning-home`, plus current, table and return paths.
- Added a generic owner-only tray `ContainerEntity` for each Basse-Rive resident. Infrastructure does not create food.
- Added simulation-tick A* route calculation and authoritative actor movement. `executeTransferItem` moves the same item (or a deterministic split child when a stack is shared) into the tray; `executeConsumeItem` is called only after the actor reaches the reserved seat.
- Added `ResidentMealStarted`, `ResidentMealArrived` and `ResidentMealMissed` events, and core invariants for item location, seat uniqueness, journey path validity and per-item meal claims.
- Added a concurrent 15-resident service test: each resident reserves a unique seat, receives one unit from a real shared pantry stack, carries it, eats after arrival and returns; no item counters or virtual portions are generated.
- Updated the hauling scheduler so residents on an active meal journey cannot simultaneously be assigned a courier job.
- Updated `GreenDistrict` to render the canteen and follow meal actor positions; `VillagerAvatar` now has a procedural eating gesture and shows the tray's real item as carried cargo.
- Fixed Basse-Rive resident post `br-station-4`, which overlapped the hemp protein mill and caused the layout clearance validator to fail.
- Updated household/market skills and the version contract for preview.20.

## Validation

- Physical household meal scenario: 124 assertions passed, including 80 home-to-seat A* corridors and simultaneous meals for all 15 residents.
- Household store/UI/save integration: 30 assertions passed.
- Resident travel/navigation: 754 assertions passed; all 40 resident routes valid.
- Physical World Core: 50 assertions passed.
- Physical World Commands: 142 assertions passed.
- Basse-Rive physical loop: 62 assertions passed.
- Physical courier: 62 assertions passed.
- Courier store integration: 23 assertions passed.
- Hauling scheduler: 11 assertions passed.
- Workstation supply: 27 assertions passed.
- Physical agriculture: 47 assertions passed.
- Agriculture store: 41 assertions passed.
- Hemp seed chain: 33 assertions passed.
- Hemp market: 39 assertions passed.
- Food production integration: 15-day simulation, 1,665 meals, zero shortages.
- Village employment: 110 assertions passed.
- Autonomous workforce: 78 assertions passed.
- Skills: 32 valid skills; Markdown links: 241 across 142 files; version contract 5/5; simulation TypeScript strict check passed.
- The dining path test proves all 16 seats are reachable from each of the five Basse-Rive homes (80 routes).
- TSX syntax transpilation passed for `GreenDistrict.tsx`, `VillagerAvatar.tsx` and `HUD.tsx`.

## Limitations

`npm run build` was attempted and exits at `tsc -b` because this archive has no `node_modules`: imports for `zustand`, `react`, `three`, `vite` and `@vitejs/plugin-react` cannot resolve, which also removes JSX/react contextual types. No Vite production bundle or in-browser/WebGL run is claimed. The avatar performs a procedural standing meal gesture; a fully seated skeleton animation is still outstanding. Household purchasing wallets and the physical compost station are not yet implemented.

## Persistence

`SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged. New resident trays and meal journeys are additive and validated as part of the existing physical world.
