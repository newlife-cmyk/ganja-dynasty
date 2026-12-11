# Build report — Physical NPC Courier Vertical (preview.15)

**Date:** 2026-12-11  
**Base commit:** `e782d48de1ba6e87cd6b440f24c2e3d7aa8149da`  
**Branch:** `feature/playcanvas-engine-migration-preview14`  
**App version:** `0.12.3-preview.15`  
**Save schema:** `SAVE_VERSION=14` (unchanged)  
**Scope:** one authored physical courier workflow in Basse-Rive; not a global workforce migration.

## Summary

The Basse-Rive relay repair quest now uses a real NPC hauling job instead of transferring scrap from source to workshop through an abstract inventory mutation. Mireille receives a persisted job, follows a path planned by the existing pedestrian pathfinder, picks up the actual scrap item into her owned basket, and delivers that item to the repair-bench input container. BUD physically supplies the Serre 7 seed capsule, the existing machine work order consumes both inputs and automatically produces the repair kit on logical ticks, and BUD installs that same output item in the relay socket.

The slice intentionally reuses the existing navigation and item command systems. It does not add a second pathfinder, inventory authority, stock counter, or render-loop task planner.

## Implemented

- `PhysicalHaulingJob` persistence: worker, item ID and quantity, reservation ID, worker container, destination, source/destination polylines, phase, path index, tick timestamps, speed, version, and blocked reason.
- Courier actor and owned basket for Mireille; additive save normalization for older preview.15 saves.
- Dispatcher assignment with validation of worker availability, item world location, reservation, basket ownership/capacity, destination and access paths.
- Existing A* pedestrian path planning and existing solid/clearance tests. No route is planned from `useFrame`.
- Pickup and delivery through the same physical transfer command used by the item system. A partial stack split creates a child item ID; the job follows the transported child and leaves the remainder at the source.
- Persisted blocked state when the destination buffer is full. Cargo is retained and the job can retry after capacity becomes available.
- Delivery history remains verifiable after a downstream recipe consumes or moves the delivered item; the job does not require the item to remain forever in its first destination.
- Store integration with `district_relay`: Nora's quest dispatches Mireille when the scrap remains available in the world; already recovered physical scrap is reused rather than creating a ghost courier job.
- Crafting uses the actual scrap in the bench buffer and the actual capsule carried by BUD. Inputs, tool durability and output capacity are reserved by the existing work-order system.
- The bench work order completes automatically at its logical due tick even while BUD is away.
- Mireille's renderer follows the simulation actor and displays cargo only while a real item is present in her basket. Visual interpolation does not own navigation or item movement.
- Legacy `addItem/removeItem` helpers remain forbidden from creating abstract counter mutations for `ferraille`, `capsule_graines`, and `kit_reparation`.
- Quest completion happens only after the produced kit's same item ID has been installed in the relay socket.

## Verification performed

| Check | Result |
|---|---:|
| `npm run check:physical-courier` | 62 assertions passed |
| `npm run check:physical-courier-store` | 23 assertions passed |
| `npm run check:physical-world-core` | 50 assertions passed |
| `npm run check:physical-world-commands` | 142 assertions passed |
| `npm run check:simulation-types` | passed (strict simulation TypeScript) |
| Strict targeted TypeScript for `store.ts` and `saveGame.ts` with temporary Zustand ambient stub | passed |
| `npm run check:roads` | 296 routing assertions; 900 road geometry assertions; 161 TS/TSX files parsed |
| `npm run check:residents` | 754 assertions; 40 resident home/work routes routable |
| `npm run check:village-employment` | 110 assertions passed |
| `npm run check:autonomous-workforce` | 78 assertions passed |
| `npm run check:shipments` | 22 assertions passed |
| `npm run check:trade` | 13 assertions passed |
| `npm run check:regional-exports` | 56 assertions passed |
| `npm run check:workshops` | 47 assertions passed |
| `npm run check:pedestrian-navigation` | 29 assertions passed |
| `npm run check:render-integrity` | 43 assertions passed |
| `npm run check:playcanvas-preview` | 42/42 passed |
| `npm run check:version` | 5/5 passed |
| `npm run check:skills` | 28 skills validated |
| `npm run check:docs` | 229 local links across 119 Markdown files; 0 broken |
| `git diff --check` | passed |

The two courier-specific harnesses are headless source/store verification. The store harness compiles the real store and save modules with a temporary Zustand type/runtime shim; it is not the full React application or Vitest.

## Build and browser status

`npm run build` was attempted and **failed due to missing project dependencies**, including `zustand`, `react`, `three`, `vite`, and `@vitejs/plugin-react`; downstream JSX/type errors follow from the missing React type/runtime packages. No successful Vite bundle is claimed. Vitest, Netlify deploy and real browser/WebGL interaction were not run. The checkout has no `package-lock.json`, `pnpm-lock.yaml` or `yarn.lock`; no lockfile was generated in this slice.

## Known limitations

- This is one authored courier (Mireille) and one authored route/item/workshop/quest flow. The other 39 residents still use the existing workforce runtime.
- The courier job ends on delivery. Return-to-home, daily work shifts, repeated trips and general multi-worker dispatch are not implemented.
- Destination capacity is checked on assignment and delivery but is not globally reserved across multiple concurrent hauling jobs.
- Persisted routes are not dynamically replanned when a new obstacle or construction site blocks a path; the worker retains cargo and exposes a blocked state rather than teleporting.
- The renderer uses a generic carried-load visual projection; item-specific high-fidelity 3D models/hand attachments remain future art work.
- The physical item catalog, all inventories, all production chains, markets and world stock are not yet migrated. Existing legacy systems remain authoritative for non-migrated items.
- Save version remains v14; migration is additive within the physical-world extension.

## Next implementation steps

1. Restore a reproducible dependency installation and run Vitest, Vite, Netlify and a browser save/reload walkthrough.
2. Add globally reserved destination capacity, cancellation/reassignment and dynamic route replanning.
3. Generalize the dispatcher to multiple workers and work-order/storage demand while preserving the same item IDs and command gateway.
4. Migrate further hemp production chains and their coproducts incrementally; avoid double stock authorities.
5. Extend the physical logistics model to cart loading/unloading and multi-region trade only after this local vertical is browser-validated.
