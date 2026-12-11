# Browser navigation and pathfinding review — Ganja Dynasty

**Reviewed:** 10 December 2026  
**Integrated baseline:** `0.12.3-preview.6`  
**Decision:** keep the existing road graph for inter-settlement travel; use a deterministic local A* layer for last-mile pedestrian movement; evaluate Recast Navigation JS as the next full 3D navmesh/crowd phase.

## GitHub projects reviewed

### 1. Recast Navigation JS — recommended long-term navmesh and crowd layer

Repository: https://github.com/isaac-mason/recast-navigation-js

`recast-navigation-js` is a WebAssembly port of Recast/Detour. Its project documentation describes browser and Node support, TypeScript support, navmesh generation and queries, crowd simulation, temporary obstacles, and Three.js helpers. The API can generate one navmesh for small static spaces, tiled navmeshes for larger worlds, or a TileCache for temporary box/cylinder obstacles. The TileCache documentation notes a queue limit of 64 obstacle requests and requires repeated `update()` calls until the rebuild is up to date; this must be handled explicitly rather than assumed synchronous. It offers fixed-step crowd updates with interpolation, useful for preserving the project's deterministic simulation boundary.

Useful references:
- Main repository and package overview: https://github.com/isaac-mason/recast-navigation-js
- Core docs: https://github.com/isaac-mason/recast-navigation-js/tree/main/packages/recast-navigation
- Three.js helpers: https://github.com/isaac-mason/recast-navigation-js/tree/main/packages/recast-navigation-three

**Why not installed in this tranche:** the current environment has no project `node_modules`, the package install timed out, and there is no lockfile. Integrating a WASM dependency without running the Vite production build and testing the WASM asset path would create an avoidable Netlify risk. The existing world is also already described by a road graph and static rectangular obstacles; the local A* layer fixes the immediate access and placement defects without replacing the road/economy model. Recast should be integrated behind an adapter after a production-compatible dependency installation and an asset-pipeline test.

### 2. three-pathfinding — useful for a baked static navmesh, not the whole dynamic problem

Repository: https://github.com/donmccurdy/three-pathfinding

This library computes paths over a Three.js navmesh, supports multiple zones and can clamp movement steps. It does **not** create navmeshes: the geometry must be produced externally (for example with Blender or Recast) and exported as a mesh. The README also states that its API expects `THREE.BufferGeometry`; custom Recast file formats are not accepted directly. This makes it a reasonable lightweight query layer for a pre-baked static district, but it does not offer Recast's integrated TileCache/crowd lifecycle for a world with construction and moving agents.

### 3. Yuka — optional steering and agent-behavior layer

Repository: https://github.com/Mugen87/yuka

Yuka is a standalone JavaScript game-AI library, independent of the renderer. Its README lists graph/search/navigation-mesh support, steering behaviors, autonomous agents, perception and triggers, and uses the MIT license. It may help later with vehicle/agent steering and higher-level behaviors. It is not a substitute for collision-authoritative building clearance and should not become a second source of truth for resident schedules, needs, jobs or the village economy.

### 4. Upstream Recast Navigation — algorithm and architecture reference

Repository: https://github.com/recastnavigation/recastnavigation

The upstream project separates Recast mesh generation, Detour runtime queries/pathfinding, DetourTileCache for streamed/dynamic tiled navmeshes, and DetourCrowd for agent movement and avoidance. This division is the target architecture for a later full navigation layer.

## Architecture implemented in preview.6

1. **World geometry contract:** the visible road renderer and layout audit now share one shoulder width (`getRoadVisualShoulder`). Building clearance is measured against the visible carriageway plus gravel shoulder, not only the underlying carriageway width.
2. **Road graph:** the existing 40-node / 49-edge road graph remains authoritative for village-to-village and cart routing. No second economic or transport network is introduced.
3. **Local pedestrian A*:** a browser-side, deterministic, bounded 8-neighbour grid searches around oriented building, workshop and crop-plot footprints. Diagonal corner cutting is forbidden; the result is line-of-sight smoothed and every returned segment is revalidated.
4. **Hybrid resident routes:** global route selection still uses the road graph. Every strategic route segment is passed through the local path query: clear pieces remain direct, obstructed pieces invoke A*. The complete polyline is checked again against every solid footprint. Search is performed while journey data is built, never in the render tick.
5. **Collision/render alignment:** Basse-Rive cottage visuals and their Rapier wall colliders use the same frontage yaw. Twelve fixed Basse-Rive ground-level props and tavern wall colliders now come from one shared obstacle registry consumed by both Rapier and pedestrian A*. The elevated lintel is intentionally excluded from the ground-plane navigation layer. A prior axis-aligned collider could obstruct a doorway even while the rendered house was rotated.
6. **Static layout validation:** building/workshop/plot footprints are tested against the rendered road corridors using oriented rectangle-to-segment clearance. The paper-mill service road is routed around its building footprint. Each house/workshop doorstep-to-verge path is checked; the tavern doorway gap is asserted open. The hemp-roll rack and work spots colliding with a road snap point were moved to clear the route.
7. **Cache safety:** local-path cache keys include navigation options; endpoints are restored to the exact caller coordinates and segments are revalidated on a cache hit. Failed paths are not retained as negative cache entries.

## Remaining navigation milestones

- Generate and bake per-district tiled navmeshes from a stable walkable geometry layer.
- Introduce a versioned navmesh asset format and validate that every polygon belongs to the expected district/zone.
- Integrate `recast-navigation` through a `NavigationProvider` adapter; keep a deterministic A* fallback while WASM initializes or fails.
- Add TileCache obstacle registration for construction/removal; batch updates and respect the 64-request queue limit.
- Add a crowd layer (Recast DetourCrowd or a separately tested steering provider) with radius/height classes for residents, carts and large actors.
- Add off-mesh links for doors, stairs, ramps, bridges and loading bays.
- Connect the player controller to collision/navmesh constraints and verify the Rapier body never gets teleported through walls.
- Add a debug overlay showing navmesh polygons, blocked footprints, route waypoints, local A* expansions and unreachable connectors.
- Add automated route coverage for every building entrance, workshop loading bay, bridge and village transition.

## Validation performed for preview.6

- `node tools/verify-pedestrian-pathfinding.mjs` — 29 assertions, including a deliberate straight-line route through a house, a real road connector obstructed by market props, an A* detour, the passable tavern doorway, segment validation, exact endpoint cache semantics and direct-path fast path.
- `node tools/verify-resident-travel.mjs` — 754 assertions; all 40 resident journeys exist, every segment is collision-clear against buildings, plots and 12 fixed colliders, and home/work access points meet the strict walkability contract.
- `node tools/verify-road-routing.mjs` — 296 assertions, including the shared visible-shoulder width.
- `node tools/verify-road-geometry.mjs` — 900 assertions, 40 nodes, 49 connected segments, zero unconnected graph crossings and all house/workshop entry paths clear.
- `node tools/verify-logistics-layout.mjs` — all four loading-bay pads are walkable and clear of road footprints.
- `node tools/verify-runtime-report-audit.mjs` — 14 assertions.
- `node tools/verify-runtime-diagnostics.mjs` — 67 assertions.
- Strict/noUnused TypeScript check on `src/simulation/*.ts` and `src/world/architecture/houseGeometry.ts` passes with the globally available TypeScript 5.8.3.

Not run: full `npm run build`, Vitest, Firefox/Chromium, Rapier runtime collision walk-through or WebGL. The project still has no `package-lock.json`; dependency installation timed out in this environment. A static A* test does not prove that the rendered world has no collision seam; browser validation remains required.
