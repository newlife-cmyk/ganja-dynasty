# Build report — Ganja Dynasty 0.12.3-preview.16

## Base exacte

- Source archive: `ganja-dynasty-v0.12.3-preview.15-workstation-supply-with-git.zip`
- Parent commit: `bca693eba172a868fa9ea1aea50589a6f92e521e`
- Working branch: `feature/playcanvas-engine-migration-preview14`
- Application version: `0.12.3-preview.16`
- Save version: `14` (unchanged)
- Physical world schema: `1` (unchanged; additive migration)

## What changed

### Dual-purpose physical harvest

`PhysicalCropEntity` stores independent stalk and seed yields. Harvest consumes the crop's mature state and creates two physical `ItemEntity` outputs on the field: fresh stalks and raw seed. Both preserve quantity, quality, moisture, lot ID, crop/plot/cultivar provenance and stable item references. A migration fills the additive seed-yield field for pre-existing crop records without spawning an extra harvest.

### Physical seed industry

`physicalHempIndustry.ts` creates six real workstations and their input/output containers: seed cleaner/dryer, dehuller, oil press, seed-butter mill, press-cake protein mill and hull mill. The product branches create oil, seed butter/spread, press cake, protein flour, hull flour, chaff and milling fines as physical items. Pressing and butter grinding compete for the same hearts, with fair supply rotation. The seed reserve floor protects one cleaned seed for the next planting cycle.

### Physical automation and accounting

- Workstation demand uses physical source items, including upstream `workbench-output` buffers.
- The supply planner respects priority, least-recently-supplied tick, source-item exclusivity, active haul reservations and seed reserve floors.
- The courier dispatcher assigns residents only; BUD is never misidentified as a workforce NPC.
- A request without a free resident is deferred and retried on a future tick; it is not logged as a business failure or fabricated inventory.
- Output lots inherit weighted quality and parent provenance. The documented 0.005 kg drying loss has a reason and is persisted in `RecipeCompleted` mass-balance metadata.

### World geometry and direct interaction

`physicalHempIndustryLayout.ts` is shared by workstation positions, loading aprons, A*/Rapier solids and the 3D props. Input/output crates and machine bodies are visible and solid; worker approach points remain outside their collision bounds. BUD can pick up field seeds, deposit a compatible backpack item into a station input buffer, collect an item from its output buffer, and replant with a cleaned seed carrying the correct cultivar provenance. Input/output item visuals project the actual `entityId`.

### Game design, memory and skills

Updated the hemp value-chain design, product catalog, research references, physical agriculture/industry contracts, automation matrix, memory, next-task roadmap and the hemp/agriculture/logistics/item-interaction skills.

## Validation

Targeted checks were run for:

- physical world core and command invariants;
- Basse-Rive repair loop, courier and courier store integration;
- physical hauling scheduler and workstation supply;
- agriculture growth/harvest and store interactions (including manual seed deposit and product pickup);
- complete physical hemp seed chain (cultivation → dual harvest → six stations → oil/butter/cake/flours/coproduits → seed reserve → replantation → save/load);
- strict simulation TypeScript checks;
- routes, layout, skills, documentation links and version contract;
- runtime diagnostics, startup preloading and runtime/performance report audits.

The broad `npm run check:all` run exceeded the 120-second execution window during `check:food-production`; it did not complete, so it is not reported as a full-suite pass. Dependency installation also exceeded its execution window. No successful Vite production build, full Vitest run, Netlify deploy or real browser session is claimed. The seed-branch checks are headless simulation/store tests, not a browser performance benchmark.

## Known limits — do not overstate completion

1. Physical oil, seed butter and flour products currently remain in machine buffers or BUD's backpack. Physical market sale, payment, restaurant/kitchen consumption and household demand are the next work.
2. The legacy aggregate `oil_press`/soap/balm economy remains separate. It has not yet been migrated to the same ItemEntity authority; no claim of unified stocks is made.
3. Fresh stalks are now physical, but physical drying/rotting/decortication into long fibre, short fibre, hurd and dust remains to be implemented and connected to the existing compost/material consumers.
4. Global hemp trade, regional licences and the abstract CBD/botanical compliance line remain future integrations.
5. No new browser-rendered benchmark is available for the GTX 980/Firefox scenario.

## Acceptance rule

A hemp line is not considered end-to-end until the same authoritative items flow from field to physical processing, buffers, NPC transport, market transaction, kitchen/household use, save/load and 3D representation, with byproducts and mass balances accounted for.

Implementation commit: `c89e0034ffb33d53054e8da1ddfd017424b1eacc`
