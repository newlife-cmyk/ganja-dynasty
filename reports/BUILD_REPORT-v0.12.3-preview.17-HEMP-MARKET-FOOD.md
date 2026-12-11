# Build report — Ganja Dynasty 0.12.3-preview.17

**Scope:** continuation from `ganja-dynasty-v0.12.3-preview.16-hemp-seed-industry-with-git.zip`, retaining the internal Git repository and `feature/playcanvas-engine-migration-preview14` branch.

## Delivered runtime work

### Physical cooperative market

- Added `src/simulation/physicalHempCommerce.ts` as a pure command layer for the Basse-Rive hemp cooperative market.
- Persisted `PhysicalWorldState.commerce`: actor purses in integer minor units, market treasury, real stock container, item listings, and transaction journal/fingerprints.
- Producer sales transfer the same `ItemEntity` from BUD's bag to the market stock, splitting stacks when needed, preserving lineage, assigning cooperative ownership, debiting market treasury and crediting the producer.
- Customer purchases transfer the same listed lot to the buyer's actual container, assign ownership, debit buyer purse and credit market treasury.
- Exact transaction retries are idempotent; reusing an ID for a different payload is rejected. Sale and purchase failures do not mutate item location or money.
- Any real departure from market stock (customer transfer or autonomous courier pickup) decreases/removes the listing in the same core transfer, preventing double sale of goods already in transit.
- Currency is integer-based in the physical ledger. Legacy rewards/trades synchronize BUD's purse to avoid a second money authority. Pocket and treasury arithmetic are range-checked.

### Physical cooking and food use

- Added a seventh hemp seed/food workstation: `basse-rive-hemp-seed-kitchen`.
- Recipe: 1 hemp seed oil + 1 protein flour from press cake + 1 hull flour → 1 hemp galette + 1 organic kitchen scrap.
- Recipe definitions conserve the declared mass (125 g in / 125 g out) and volume (0.18 L in / 0.18 L out).
- Kitchen supply policy can use market containers. Mireille receives physical haul jobs, takes the same stock ItemEntities from the cooperative shelf, walks to the kitchen, delivers to the actual input buffer, and the machine completes on simulation ticks.
- Kitchen output remains two separate traceable ItemEntities in the physical output buffer. BUD collects the real galette and can consume one unit from the backpack; the item transitions to `consumed`, a `FoodConsumed` journal event is recorded, and persisted satiety increases.
- Satiety starts at 70/100, decreases 1.25 points per simulation hour, and at zero contributes to stress. Save migration defaults older saves safely.

### World/UI integration and regression fixes

- Added a rendered cooperative stall whose stock display is derived from market container item IDs.
- Added market collider/navigation obstacle, interaction point and `E` interaction opening the physical market HUD panel.
- HUD lists real backpack items eligible for sale, market listings, integer purse balance and one-unit purchase actions. Food items also expose the eat action.
- Added kitchen machine rendering, physical output visualization and shared layout/approach points.
- Moved the kitchen and market to the eastern apron after a route regression was detected; the final location preserves the old oil-press-to-protein-mill logistics corridor.
- Implemented fair workstation supply rotation by persisting/updating `lastSupplyRequestedTick` when a supply job is assigned. This prevents the butter mill from repeatedly taking the shared seed-heart supply ahead of the oil press.
- Resolved an existing workstation type mismatch by declaring `lastSupplyRequestedTick` and resolving manual recipes through compatible workstation tags rather than an undeclared `recipeId` field.

## Persistence compatibility

- `SAVE_VERSION=14` unchanged.
- `physicalWorld.schemaVersion=1` unchanged.
- `PhysicalWorldState.commerce` is optional/additive; migration creates an empty stall and seeds BUD's physical wallet from legacy currency when the ledger is absent. Existing saved physical wallet is preserved as the authority.
- `player.satiety` is serialized and migration defaults missing values to 70.
- No renderer migration and no new npm package dependencies.

## Verification results

| Check | Result |
|---|---|
| `npm run check:physical-hemp-market` | PASS — 39 headless assertions: sale/purchase, partial split, identity/provenance, money, idempotency, poor buyer, three market-to-kitchen deliveries, galette + co-product, BUD pickup/eat, invariants and JSON round-trip |
| `npm run check:physical-agriculture-store` | PASS — real store actions for collecting physical products, consuming galette, satiety, physical market sale, purse synchronization and save/load round-trip |
| `npm run check:physical-hemp-seed-chain` | PASS — seven seed/food stations; original six processing steps still function after kitchen placement correction |
| `npm run check:physical-world-core` | PASS |
| `npm run check:physical-world-commands` | PASS |
| `npm run check:basse-rive-physical-loop` | PASS |
| `npm run check:physical-courier` | PASS |
| `npm run check:physical-courier-store` | PASS |
| `npm run check:physical-hauling-scheduler` | PASS |
| `npm run check:physical-workstation-supply` | PASS |
| `npm run check:physical-agriculture` | PASS |
| `npm run check:simulation-types` | PASS — strict simulation TypeScript compilation |
| `npm run check:skills` | PASS — 31 canonical skills |
| `npm run check:docs` | PASS — internal Markdown references valid |
| `npm run check:version` | PASS |
| `git diff --check` | PASS |

The dedicated market scenario also confirms no blocked/rejected hauling jobs in the tested market-to-kitchen chain.

## Not verified in this environment

- `npm install --ignore-scripts --no-audit --no-fund --no-package-lock --prefer-offline` timed out after the environment limit. No `node_modules` was created.
- Consequently Vite production build, complete Vitest suite, Netlify deployment build and an in-browser WebGL/PlayCanvas session were not run. This report does not claim a production build or visual browser test.
- The app-level TypeScript project cannot be fully checked without installed React/Zustand/Three/Vite typings. The pure simulation modules and store/save headless harness were checked separately.

## Remaining work

- Autonomous resident customers and household/restaurant purchase demand.
- Household pantry/table delivery and NPC meal consumption.
- Food freshness/expiry and compost routing for expired meals/kitchen scraps.
- Regional contracts, tax/dynamic price simulation and global market flows.
- Extend seed products into recipes such as bread/meals/drinks and non-food oils/soaps/care goods; extend whole-stalk line through drying/retting/decortication into long fibre, tow, shives and fines.
