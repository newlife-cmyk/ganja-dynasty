# Next task — Ganja Dynasty continuation

**Current app build:** `0.12.3-preview.21`
**Current branch:** `feature/playcanvas-engine-migration-preview14`
**Parent:** preview.20 physical resident meals, commit `8a7fe74b87d1bcdb32863ac031ca7ce6f7b4d8c1`.

## Mandatory continuation rules

- Continue from the current Git HEAD and preserve every existing commit, branch and `.git` metadata.
- Do not rebuild from an earlier ZIP or use prompts as a substitute for auditing runtime code.
- Every commodity remains a real `ItemEntity`; every stock remains a `ContainerEntity`; no counters or deliveries may silently create stock.
- Renderer animation is a projection of authoritative simulation state. Never advance needs, move physical actors or consume items inside `useFrame`.
- Keep `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` until a non-additive migration is truly required.

## Completed through preview.21

- Preview.20: five household pantries, persistent meal journeys, tray ItemEntity pickup, A* trip to a reserved communal seat, eat only after arrival, and return home.
- Preview.21: physical organic compost yard at Basse-Rive with one input/output pair and five alternative recipes for spoiled hemp galette, kitchen scraps, seed chaff, processing fines and hulls.
- `PhysicalWorkstation.autoSupply.recipeIds` supports ordered alternative recipes sharing buffers; the planner schedules each missing feedstock and one recipe starts at a time.
- Couriers transport actual waste and by-product ItemEntities from market, kitchen outputs and allowed stores; outputs inherit provenance and preserve mass-balance accounting.
- Compost maturation takes 24 simulation ticks and produces a physical 45 g `compost_amendement_physique` ItemEntity.
- BUD can collect the compost and apply it to the pilot plot; the command consumes one real unit, increases soil fertility and organic matter, and emits idempotent `CompostApplied`.
- `PhysicalCropPlot.organicMatterPercent` is migrated additively for old saves.
- The compost yard is rendered as a physical open timber bin, included in the shared workstation layout, obstacles, A* and dispatcher destinations.
- Pedestrian A* line-of-sight smoothing now validates at 0.12 m sample spacing to match the stricter haul assignment corridor check.

## Next priorities

1. Add individual household wallets and paid autonomous food purchasing with idempotent transactions, while retaining cooperative ration mode as a fallback.
2. Finish resident seated/eating/standing animations and synchronise them to the persisted meal journey without making animation authoritative.
3. Make compost maturity/turning, moisture and contamination qualities more expressive; expand composting to other villages and add compost sacks/bulk piles as real stack representations.
4. Expand the stalk/fibre value chain: field cut, retting, drying, breaking, scutching, hackling, long/short fibre, shives, dust and residual biomass, with physical co-products and automated supply/transport.
5. Validate the same scenario in the actual browser build after dependencies are restored; profile actor counts, draw calls, mesh/material reuse, collision and path costs.

## Preview.21 verification

- `check:physical-organic-compost` runs all five recipe alternatives, multiple source containers, courier reservations, A* segments, actual source item consumption/splitting, mass balance, output provenance, BUD collection, soil application, save JSON and command replay.
- `check:simulation-types`, physical agriculture, household, courier, logistics, resident navigation, skills, docs and version checks must remain green.
- Full Vite/Netlify/browser validation is not yet certified while React/Zustand/Three/Vite dependencies are unavailable in the environment.
