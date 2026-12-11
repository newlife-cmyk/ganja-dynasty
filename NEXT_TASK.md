# Next task — Ganja Dynasty continuation

**Current app build:** `0.12.3-preview.24`
**Current branch:** `feature/playcanvas-engine-migration-preview14`
**Parent:** preview.23 resident meal seating, commit `511e4dba3d02aa15d4add35530fe60c38ac9e284`.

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

## Next priorities

1. Enrich compost operations with moisture, turning, maturity, contamination grades, equipment and worker actions; extend inputs and distribution beyond Basse-Rive while retaining real lots and mass balance.
2. Expand the stalk/fibre chain: field cutting, retting, controlled drying, breaking, scutching, hackling, long/short fibre, shives, dust and residual biomass as traceable physical co-products with autonomous supply/transport.
3. Add real production/work orders and supply for the remaining household-goods catalogue (tools, clothing, textiles, building materials and hemp-derived products); do not prefill the new market.
4. Validate the same scenarios in an actual browser build after dependencies are restored; profile actor counts, draw calls, mesh/material reuse, collision and path costs.

## Preview.24 verification

- `check:physical-household-goods` (45) and `check:physical-household-goods-store` (16): pricing, physical listings, household chest/basket, A* checkout/delivery, save path, HUD/E/3D integration and real seed-oil sale.
- `check:physical-household-purchases` (39), household food (142), food store (37), agriculture store (41), seed chain (33), physical market (39), hauling scheduler (11), compost (29), agriculture (47) and meal pose (105) passed in targeted runs.
- Simulation TypeScript strict compile; HUD/GreenDistrict TSX parse; version contract (5/5), skills (34), Markdown links (243), render integrity (43), adaptive graphics (28), animation budget (13) and PlayCanvas migration (42/42) passed.
- Full Vitest, Vite/Netlify build and browser runtime remain unverified while `node_modules/` is absent.
