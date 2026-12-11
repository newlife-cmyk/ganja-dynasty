# Next task — Ganja Dynasty continuation

**Current app build:** `0.12.3-preview.22`
**Current branch:** `feature/playcanvas-engine-migration-preview14`
**Parent:** preview.21 physical organic compost, commit `2c454e7e435534520c55bad7f518e326c6e8a339`.

## Mandatory continuation rules

- Continue from the current Git HEAD and preserve every existing commit, branch and `.git` metadata.
- Do not rebuild from an earlier ZIP or use prompts as a substitute for auditing runtime code.
- Every commodity remains a real `ItemEntity`; every stock remains a `ContainerEntity`; no counters or deliveries may silently create stock.
- Renderer animation is a projection of authoritative simulation state. Never advance needs, move physical actors, transfer goods or consume items inside `useFrame`.
- Keep `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` while additions remain additive and validated.
- Money is stored only in integer minor units; each purchase must record the physical shopper separately from the shared household account.

## Completed through preview.22

- Preview.20: five household pantries, resident meal journeys, real tray pickup, A* trip to a reserved communal seat and consumption only after arrival.
- Preview.21: physical organic compost yard with five recipe alternatives, real co-product transportation, mass accounting, BUD collection and soil application.
- Preview.22: five persistent household wallets (`walletAccountId`) funded once from the cooperative treasury, with an auditable `HouseholdWalletFunded` event.
- Paid-market households select an affordable, non-expired, unreserved food listing and assign a resident to walk A* to the market, buy after physical arrival, carry the same ItemEntity home, and deposit it in the pantry.
- The marketplace debits the household wallet, credits its treasury, changes listing quantity and transfers ownership to the household in one idempotent transaction. `HouseholdFoodDelivered` is emitted only after physical pantry deposit.
- A household can switch between `paid-market` and `cooperative-ration` from its pantry UI. An active shopping journey cannot be interrupted by changing modes.
- Cooperative ration fallback uses only unlisted real stock from allowed cooperative buffers; a listed sale item cannot be diverted as a free meal.
- Added the canonical skill `physical-household-wallets-and-market-shopping` and included its test in `check:all`.

## Next priorities

1. Finish resident seated/eating/standing animations and synchronise them to the persisted meal journey, seat transform and carried plate; keep all simulation state authoritative outside the renderer.
2. Improve household commerce: price changes from stock/quality/season, transparent household purchase history, order quantities per household size and autonomous purchasing of non-food hemp products.
3. Enrich compost operations with moisture/turning/maturity and contamination grades; expand compost inputs and distribution to multiple villages.
4. Expand the stalk/fibre chain: field cutting, retting, controlled drying, breaking, scutching, hackling, long/short fibre, shives, dust and residual biomass, each as real coproducts with automated supply/transport.
5. Validate the same scenario in an actual browser build after dependencies are restored; profile actor counts, draw calls, mesh/material reuse, collision and path costs.

## Preview.22 verification

- `check:physical-household-purchases`: wallet funding/idempotence, route to market, purchase after arrival, account separation, exact debit/credit, physical carry, pantry delivery and cooperative fallback.
- Household food/store, physical market, hauling scheduler, workstation supply, compost, agriculture, courier, resident travel, workforce, simulation TypeScript, skills, docs and version checks must remain green.
- Full Vite/Netlify/browser validation is not certified while React/Zustand/Three/Vite dependencies are not installed.
