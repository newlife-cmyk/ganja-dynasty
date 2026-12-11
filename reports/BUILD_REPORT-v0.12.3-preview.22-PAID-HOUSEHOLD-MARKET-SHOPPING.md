# Build report — Ganja Dynasty v0.12.3-preview.22

## Base and scope

Continued from preview.21 Git HEAD on `feature/playcanvas-engine-migration-preview14`; no old renderer or project archive was substituted. This slice adds shared household wallets and autonomous paid food shopping for the five Basse-Rive households.

## Runtime implementation

### Household wallet accounts

- `PhysicalFoodHousehold.walletAccountId` points to a stable `household-wallet:<slug>` account actor.
- `PhysicalHempCommerceState.walletsMinorUnits` remains the only balance ledger; no second household balance was introduced.
- Each newly initialized household receives up to 800 minor units from the Basse-Rive cooperative market treasury. The treasury is debited by exactly the amount funded and an auditable `HouseholdWalletFunded` event is recorded.
- `walletFundingInitialized` and `walletOpeningBalanceMinorUnits` make this migration idempotent. If the cooperative treasury cannot fully fund the opening allocation, only the available balance is assigned; a later treasury deposit does not silently top up an already initialized purse.

### Paid physical shopping trips

- `PhysicalFoodHousehold` persists `shoppingMode`, cooperative ration fallback policy, retry cooldown and optional `PhysicalHouseholdShoppingTrip`.
- Paid mode checks real market listings for edible, unexpired, unreserved `food + meal` ItemEntities. Available quantity is constrained by listing quantity, reservations, wallet balance, tray mass/volume and a two-meal carry cap.
- The store sends residents already working, commuting, hauling, blocked, paused, recovering, waiting on inputs/orders, or in childhood to the scheduler as unavailable. A current physical hauling job, meal journey or shopping trip also blocks assignment; the physical dispatcher now reserves active shoppers as well as diners.
- A selected adult resident follows a persisted A* path from home to `BASSE_RIVE_HEMP_MARKET_INTERACTION`. Checkout is not executed before the resident physically reaches the market.
- `buyPhysicalHempListing` now supports `walletAccountId` and `itemOwnerId`. The command validates that the physical shopper belongs to the household whose shared wallet is debited. The same command moves the real item into the shopper's tray, debits the household wallet, credits the cooperative market treasury, reduces/removes the listing, records the transaction and marks the item as household-owned.
- Replaying an identical transaction is idempotent. A shopper cannot debit another household's wallet.
- The resident walks the return route and deposits the same ItemEntity into the physical household pantry. `HouseholdFoodDelivered` is emitted only after the pantry transfer succeeds. If the pantry is blocked/full, the item remains in the tray and the trip is restored for retry.

### Cooperative fallback and interface

- The pantry UI displays the shared household purse and exposes a `paid-market` / `cooperative-ration` toggle.
- The mode cannot be changed while a physical shopping trip is active.
- If no affordable listing exists, cooperative fallback may deliver only actual unlisted stock from allowed cooperative buffers. A listed market item cannot be diverted as a free ration. Fallback can be disabled per household.

### Skills, automation and save compatibility

- Added `skills/physical-household-wallets-and-market-shopping/SKILL.md`, registered as canonical skill 34.
- Added `tools/verify-physical-household-purchases.mjs` and `npm run check:physical-household-purchases`; the command is included in `check:all`.
- Updated pantry/market skills, architecture docs, `MEMORY.md`, `NEXT_TASK.md`, and release notes.
- `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged. Wallet funding, outbound trips and paid return trips have JSON round-trip validation.

## Verification evidence

| Check | Result |
|---|---:|
| Paid household purchase / funding / replay / route / save / fallback | 39 assertions |
| Household pantry store/UI/save | 37 assertions |
| Household food, meal journeys and spoilage | 124 assertions |
| Physical hemp market | 39 assertions |
| Physical world core / commands / Basse-Rive repair | 50 / 142 / 62 assertions |
| Hauling scheduler / workstation supply / organic compost | 11 / 27 / 29 assertions |
| Agriculture / agriculture store | 47 / 41 assertions |
| Physical courier / courier store | 62 / 23 assertions |
| Hemp seed industry | 33 assertions |
| Resident travel | 754 assertions, 40 routes |
| Village employment / autonomous workforce | 110 / 78 assertions |
| 15-day food production integration | 1,665 meals, zero shortages, three villages stocked |
| Legacy household market economy | 53 assertions |
| Startup preload / runtime diagnostics / render integrity | 43 / 76 / 43 assertions |
| PlayCanvas migration / graphics quality / adaptive graphics | 42 / 22 / 28 assertions |
| Visual animation budget / performance capture / runtime report | 13 / 21 / 14 assertions |
| Netlify bootstrap regression | 11 assertions |
| Simulation TypeScript | strict targeted compilation passed |
| HUD / GreenDistrict / VillagerAvatar TSX syntax | transpile syntax checks passed |
| Canonical skills / Markdown links / version contract | 34 skills / 243 links across 148 Markdown files / 5 of 5 |

The physical household purchase test additionally checks: five funded wallets, treasury debit, migration idempotency, insufficient treasury without currency creation, paid-mode selection, resident availability exclusion, checkout after market arrival, account separation, exact wallet debit and market credit, transaction replay without double debit, household ownership, return-trip JSON persistence, pantry delivery, consumption by another family member, cross-household wallet access denial, and cooperative ration fallback.

## Build/runtime limitations

`npm run build` was attempted. It stops in `tsc -b` because this working environment has no installed app dependencies or `node_modules`: `zustand`, `react`, `three`, `vite`, `@vitejs/plugin-react` and their type declarations are unavailable. The implicit-any diagnostics in the store/UI are cascading from the unresolved Zustand and React types. The targeted simulation strict TypeScript check, store/save harness, and TSX syntax transpilation pass. No Vite production build, Netlify deployment or real browser/WebGL session is claimed.

## Remaining scope

- Household wallets are shared per household, not individual resident purses.
- The first autonomous food shopping loop is currently for Basse-Rive and meal products; non-food hemp products, other villages and global multi-market pricing/contracts remain future work.
- Seated/eating/standing animations still need final art and animation timing on top of the already-authoritative meal journeys.
