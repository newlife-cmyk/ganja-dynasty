# Next task — Ganja Dynasty continuation

**Current app build:** `0.12.3-preview.28`
**Current branch:** `feature/playcanvas-engine-migration-preview14`
**Parent:** preview.27 autonomous compost workers, commit `56810fc17e1ea2ca09c3e16791a7e90b6480a2fe` (`feat(compost): automate resident compost maintenance`).

## Mandatory continuation rules

- Continue from the current Git HEAD and preserve every existing commit, branch and `.git` metadata.
- Do not rebuild from an earlier ZIP or use prompts as a substitute for auditing runtime code.
- Every commodity remains a real `ItemEntity`; every stock remains a `ContainerEntity`; no counters or deliveries may silently create stock.
- Renderer animation is a projection of authoritative simulation state. Never advance needs, move physical actors, transfer goods or consume items inside `useFrame`.
- Keep `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` while additions remain additive and validated.
- Money is stored only in integer minor units; each purchase must record the physical shopper separately from the shared household account.

## Baseline delivered through preview.22

- Preview.20: five household pantries, resident meal journeys, real tray pickup, A* trip to a reserved communal seat and consumption only after arrival.
- Preview.21: physical organic compost yard with five recipe alternatives, real co-product transportation, mass accounting, BUD collection and soil application.
- Preview.22: five persistent household wallets (`walletAccountId`) funded once from the cooperative treasury, with an auditable `HouseholdWalletFunded` event.
- Paid-market households select an affordable, non-expired, unreserved food listing and assign a resident to walk A* to the market, buy after physical arrival, carry the same ItemEntity home, and deposit it in the pantry.
- The marketplace debits the household wallet, credits its treasury, changes listing quantity and transfers ownership to the household in one idempotent transaction. `HouseholdFoodDelivered` is emitted only after physical pantry deposit.
- A household can switch between `paid-market` and `cooperative-ration` from its pantry UI. An active shopping journey cannot be interrupted by changing modes.
- Cooperative ration fallback uses only unlisted real stock from allowed cooperative buffers; a listed sale item cannot be diverted as a free meal.
- Added the canonical skill `physical-household-wallets-and-market-shopping` and included its test in `check:all`.

## Completed in preview.23

- Residents now ease between standing and seated rig poses, turn toward the communal table and visually align with their reserved bench slot while the authoritative actor remains on its safe A* point.
- The resident-owned meal tray is physically set down by the simulation tick at the reserved tabletop cover. Its `interactionPosition` stays at the safe seat approach, preventing table geometry from blocking `executeConsumeItem` line of sight.
- The table renderer reads the tray's actual world position and the same contained `ItemEntity`; it no longer invents a second food object or independently positions the meal.
- The return journey picks the tray back up through the existing authoritative path movement; the exact meal item is consumed only through `executeConsumeItem`.
- `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged.

## Completed in preview.24

- Added a second physical market, `household-goods`, separate from the cooperative food/hemp counter. The new stall accepts only actual `ItemEntity` lots and stores them in its own `ContainerEntity`; it starts empty.
- Added catalogue classification and integer producer/shelf prices for tools, clothing, materials and hemp-derived goods. Price quotes snapshot quality and the 120-day season (four 30-day seasons), with auditable basis-point modifiers and whole minor-unit amounts.
- Added five household storage chests and per-resident shopping baskets as real containers. Household demand is sized by resident count and category; one available resident walks A* to the stall, pays from the shared household wallet only after arrival, carries the same item home and deposits it in the household chest.
- Added scheduling exclusions so a shopper cannot simultaneously perform a meal journey, food-shopping trip or active haul. Checkout remains idempotent and item ownership transfers to the household.
- Connected BUD's physical sell action, a separate HUD market/history panel, an `E` interaction and a 3D stall/chest projection. The existing physical seed-press oil co-product (`huile_chanvre_physique`) is now recognized as a hemp-derived good and can enter this market without duplication.
- Added a 45-assertion domain test and a 16-assertion store/save/scene integration test. Agriculture-store test now explicitly expects the real oil ItemEntity in the household-goods stall.
- The catalogue does not fabricate stock. Tool/clothing/material production chains are not yet all implemented; until a real producer or player supplies the matching ItemEntity, those shelves remain empty.
- `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged; `householdGoods` is an optional additive sub-state.


## Completed in preview.25 — compost batch management

- Compost work orders still consume the same physical feedstock. Only `RecipeCompleted` events whose real output item is found in the composter output buffer register a maturation batch keyed by the exact `ItemEntity.id`.
- Added process metadata for moisture, temperature, maturity, active/curing/mature/quarantined stage, traceable contamination grade/reasons, aeration debt, turn count, timestamps and version. Moisture targets are set by recipe (50–58%); maturity progresses only on simulation ticks while the lot remains in the physical yard and moisture is 45–65%. The process pauses when a lot is moved away.
- Added physical turning command with actor range/line-of-sight, item-at-yard validation, accessible tool-container policy, true garden-tool ItemEntity, reservation/durability checks, wear, one turn per tick, stable receipts/events and command replay protection. BUD can trigger it with `E` at the compost yard.
- Contaminated/rejected input provenance and definition tags quarantine the resulting lot. Quarantined/immature lots cannot be collected or applied to plots. Existing v14 compost lots with no metadata migrate as mature legacy batches without changing their item IDs or creating new stock.
- `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged. Added 26 management assertions in addition to the 33-assertion waste-to-soil integration test.
- At preview.25, there was no physical water system and moisture could not be adjusted. This was partially delivered in preview.26 below; autonomous turning, quarantine cleanup and regional distribution remain future work.

## Completed in preview.26 — physical water and compost hydration

- Added a finite environmental well node for Basse-Rive: 4,000 ml starter reserve only in a fresh world, 12,000 ml capacity and 125 ml deterministic seep recharge per logical world tick. Existing v14 saves migrate with an empty new source so no free legacy water is injected.
- Added the authoritative `drawPhysicalCompostWater` transaction. It validates actor, source, range, line of sight, destination container access and mass/volume/slot capacity; it debits the node and creates the matching quantity of a real `eau_compost_physique` ItemEntity with source provenance and idempotent receipt/event.
- Added `hydratePhysicalCompostBatch`: BUD must carry accessible physical water to the compost yard. The command transfers the required whole millilitres into the exact active/curing compost bag, updates the batch moisture and dynamic unit mass, consumes only the water used, and records a conserved mass-balance event.
- Dynamic ItemEntity mass is used for container load, transfer, hauling capacity and work-order input mass balance, so downstream recipes weigh the hydrated compost rather than its dry catalogue mass.
- Added the well collider and E affordance in GreenDistrict. E at the well draws 1 L; E at the composter hydrates an eligible dry lot first, otherwise preserves the existing turning action.
- New `check:physical-organic-compost-water` currently covers 22 assertions, including no initial inventory fabrication, finite source debit/recharge, range and atomic failure, idempotent draw/hydration, exact mass transfer, downstream recipe mass conservation, legacy v14 migration and JSON round-trip.
- `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged. The water node is a finite spring with a deterministic seep model, not a full hydrology/weather system.

## Completed in preview.27 — autonomous resident compost maintenance

- Added `physicalOrganicCompostWorkers.ts`: a deterministic, persisted order scheduler observes the exact batches in the physical maturation output, selects one clean active lot and one available resident, and chooses hydration (<52% moisture) or turning (aeration debt >=5). It will not assign quarantined, rejected, over-wet or already locked batches.
- The communal maintenance rack is a real `ContainerEntity` with no default inventory. BUD must place an actual `outil_jardin` and, for watering, an actual `seau_arrosage_compost` there. A resident borrows and returns the same ItemEntity IDs using `executeTransferItem`; tool durability is decremented by the turn command. No tools, vessels or water are fabricated by the scheduler.
- A worker job locks its batch from assignment through return. Manual turning, hydration and plot application cannot race the worker. Resident selection excludes meal trips, household shopping, physical hauling, caller-reserved shifts and non-empty private bags.
- The resident follows authoritative A* paths to the locker, well and compost handling apron on logical ticks. The well debits its finite reserve at arrival; the same compost bag receives the water mass. Turning/hydration commands run as the worker actor. Equipment is returned before the job is marked completed.
- Jobs and notices survive JSON save/load, with assigned/blocked/completed events and deterministic IDs. `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged.
- GreenDistrict follows the physical resident actor and projects the actual carried item. The village HUD shows active compost jobs, blockers, rack inventory and the well reserve.
- `check:physical-organic-compost-workers` passes 36 assertions for water/turn cycles, item custody, wear, spring recharge accounting, lot locks, no-stock migration, quarantine/over-wet/no-worker notices and JSON round-trip.
- Build report: [`BUILD_REPORT-v0.12.3-preview.27-autonomous-compost-workers.md`](BUILD_REPORT-v0.12.3-preview.27-autonomous-compost-workers.md); release notes: [`RELEASE_NOTES-v0.12.3-preview.27-autonomous-compost-workers.md`](RELEASE_NOTES-v0.12.3-preview.27-autonomous-compost-workers.md).

## Next priorities

1. Quarantine management: isolate contaminants, identify a safe rejection route, physically carry unusable lots to a controlled disposal/recovery point and record irreversible loss/provenance; never allow contaminated compost into plots or markets.
2. Compost distribution beyond Basse-Rive: reserve mature lots for village farms, haul the same ItemEntity by basket/cart/vehicle, receive at a real regional buffer and use only after arrival.
3. Expand the stalk/fibre chain: field cutting, retting, controlled drying, breaking, scutching, hackling, long/short fibre, shives, dust and residual biomass as traceable physical co-products with autonomous supply/transport.
4. Add real production/work orders and supply for the remaining household-goods catalogue (tools, clothing, textiles, building materials and hemp-derived products); do not prefill the new market.
5. Restore dependencies and run Vitest, Vite/Netlify and browser scenarios; profile actor counts, draw calls, mesh/material reuse, collision and path costs.

## Preview.24 verification

- `check:physical-household-goods` (45) and `check:physical-household-goods-store` (16): pricing, physical listings, household chest/basket, A* checkout/delivery, save path, HUD/E/3D integration and real seed-oil sale.
- `check:physical-household-purchases` (39), household food (142), food store (37), agriculture store (41), seed chain (33), physical market (39), hauling scheduler (11), compost (29), agriculture (47) and meal pose (105) passed in targeted runs.
- Simulation TypeScript strict compile; HUD/GreenDistrict TSX parse; version contract (5/5), skills (34), Markdown links (243), render integrity (43), adaptive graphics (28), animation budget (13) and PlayCanvas migration (42/42) passed.
- Full Vitest, Vite/Netlify build and browser runtime remain unverified while `node_modules/` is absent.

## Preview.25 verification

- `check:physical-organic-compost` (33): five real compost recipes, logistics, physical output, maturation, tool wear, plot application, soil/organic matter, replay and save serialization.
- `check:physical-organic-compost-management` (26): moisture stalls when too dry/wet, pause after the same ItemEntity leaves the yard, tool access/ownership, turning and tool wear, per-tick guard, command idempotency, rejected contamination quarantine, no application of quarantined output, legacy v14 migration and JSON round-trip.
- `check:physical-courier-store` (24) also verifies the carried basket follows the courier. This exposed and fixed a previous stale container transform that could block a delivery at the far end of a route. `check:simulation-types` strict TypeScript compilation passed after compost changes. Remaining targeted regressions, docs/skills/version and final Git checks are listed in the preview.25 build report.
- Full Vite/Vitest/Netlify and browser runtime remain unverified without `node_modules`; no visual runtime claim is made.

## Preview.26 verification

- `check:physical-organic-compost-water` : 22 assertions covering fresh/legacy source setup, finite draw and recharge, range checks, physical water ItemEntity, idempotence, water-to-compost mass transfer, downstream work-order mass balance, atomic insufficient-water failure, invariant checks and v14 JSON round-trip.
- `check:physical-organic-compost` (33) and `check:physical-organic-compost-management` (26) remain required regression suites; `check:simulation-types` must compile all simulation TypeScript strictly.
- The full Vite/Vitest/browser runtime is not certified unless dependencies are restored and those commands are executed.
- Release note: [`RELEASE_NOTES-v0.12.3-preview.26-physical-compost-water.md`](RELEASE_NOTES-v0.12.3-preview.26-physical-compost-water.md). Build report: [`BUILD_REPORT-v0.12.3-preview.26-physical-compost-water.md`](BUILD_REPORT-v0.12.3-preview.26-physical-compost-water.md).


## Completed in preview.28 — physical hemp stems and primary decortication

- Added three physical workstations: outdoor dew-retting area, stem dryer and mechanical decorticator. Each has its own empty input/output `ContainerEntity`, an automation actor, a recipe and the shared Basse-Rive logistics dispatcher. Existing harvest stalks are picked from the actual field location; no stalk/fibre stock is prefilled.
- The physical flow is `tige_chanvre_fraiche` → `tige_chanvre_rouie` → `tige_chanvre_seche` → four coproduct ItemEntities: long bast fibre, tow, physical hurd and decortication dust. The same parent crop/cultivar provenance follows the child lots.
- Two stalks (0.90 kg fresh/rotted) become 0.36 kg dry stalk with a documented 0.54 kg drying/volatile loss. Primary decortication splits that exact 0.36 kg into 0.075 kg long bast, 0.030 kg tow, 0.225 kg hurd and 0.030 kg dust. This is a deterministic game recipe, not a universal agronomic yield.
- The new coproduct IDs `chenevotte_teillage_chanvre_physique` and `poussiere_teillage_chanvre_physique` deliberately do not reuse legacy `chenevotte` or `poussiere_chanvre`; the legacy ledger consumers remain separate. The bast/tow/hurd/dust are tagged as physical hemp materials and priced in the household-goods materials category, but actual downstream textile/paper/building/compost consumers are not yet connected to these IDs.
- Added the new stations to scene proxies, input/output projections, `E` interaction discovery, haul destination whitelist and physical-world-only store item IDs. Layout geometry is shared with Rapier/nav obstacles. Save contract stays `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.
- `node tools/verify-physical-hemp-stalk-chain.mjs` passes 41 assertions, including a real crop grow/harvest, 15 physical hauls, three completed recipes, mass-balance event, four output items, inherited crop provenance, distinct legacy IDs, world invariants and JSON round-trip.
- Science limits: the 32-tick dew-retting step is compressed game time and is not weather-driven yet; the preview has no rainfall/dew/temperature/microbiology, field windrow turning, scutching, hackling or fibre grading. Research sources describe dew-retting as several weeks and drying below approximately 14–15% before storage; see `docs/architecture/physical-hemp-stalk-processing.md`.

## Next priorities

1. Split primary teillage into breaking, scutching and hackling/peignage with quality grades, length distribution, dust/fines and capacity constraints; retain the same ItemEntity lineage.
2. Connect the new physical long fibre and tow to real downstream workstations for yarn, cordage and cloth; connect physical hurd and dust to paper, hemp-lime/building products and compost only through explicit recipes, capacities and contamination rules. Do not merge legacy ledger stocks until consumers are migrated together.
3. Make dew retting and drying environmental: field windrows, rain/dew, temperature, humidity, turning, drying weather/energy, moisture tests and spoilage/over-retting blockers.
4. Introduce specialized hemp workers/skills, machine wear, energy and maintenance without breaking the current dispatcher/job reservations.
5. Continue quarantine management/distribution, then install full app dependencies and validate Vitest, Vite/Netlify and browser/WebGL.

## Preview.28 verification

- `node tools/verify-physical-hemp-stalk-chain.mjs` : 41 assertions ; strict module compilation, empty new buffers, actual crop sow/growth/harvest, A* hauling to retting/drying/decortication, all outputs, mass balance, traceability, category routing, legacy-ID separation, invariants and save round-trip.
- `node tools/verify-physical-hemp-seed-chain.mjs` : 33 assertions; seed, oil, butter, meal and flour chain remains green. `node tools/verify-logistics-layout.mjs` and version contract (5/5) pass.
- Full app Vitest/Vite/browser/WebGL remain unverified without the repo's dependencies and lockfile.
- Build report: [`BUILD_REPORT-v0.12.3-preview.28-hemp-stalk-processing.md`](BUILD_REPORT-v0.12.3-preview.28-hemp-stalk-processing.md); release notes: [`RELEASE_NOTES-v0.12.3-preview.28-hemp-stalk-processing.md`](RELEASE_NOTES-v0.12.3-preview.28-hemp-stalk-processing.md).
