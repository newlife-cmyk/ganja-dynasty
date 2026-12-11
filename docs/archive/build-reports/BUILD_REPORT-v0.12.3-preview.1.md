# BUILD REPORT — GANJA DYNASTY v0.12.3-preview.1

**Date:** 10 décembre 2026  
**Baseline:** `ganja-dynasty-v0.12.2-preview.4.zip`  
**Game package:** `0.12.3-preview.1`  
**Save schema:** `SAVE_VERSION = 14` (unchanged)  
**Status:** preview — local static validation passed; Netlify build of this exact archive and browser/WebGL crash reproduction still required.

## Executive summary

This release focuses on diagnosability, startup and region loading, a visible textured farm barn, and bundle splitting. It does not replace the existing React 19 / Three.js / React Three Fiber / Rapier engine. That stack already owns world rendering, collisions, physics, NPCs, and the deterministic village simulation; replacing it wholesale would multiply risk without evidence that the engine itself is the cause of the reported crash.

The user's Netlify log confirms that **preview.4** passed `tsc -b && vite build`, transformed 674 modules, and deployed successfully. That same log showed a single 3.90 MB minified JS bundle (1.31 MB gzip) and a 9.35 MB source map. These figures are the baseline for the Vite split added here. They are not measurements of preview.1.

## Implemented

### 1. Local runtime diagnostics — F8

`src/systems/diagnostics/gameDiagnostics.ts` now records a bounded local event stream with up to 350 entries. Records are mirrored to `localStorage` and exported only when the player clicks the export button. There is no automatic telemetry upload or analytics endpoint.

Captured events include:

- Global JavaScript errors, unhandled promise rejections, and `console.error` / `console.warn` from the application and libraries (with repeated-message deduplication).
- Three.js loading manager starts/completions/failures, DOM resource failures, slow resource timings, and long JavaScript tasks.
- Scene error boundaries, WebGL context loss/restoration, startup metadata, page visibility/network changes, and zone transition request/start/commit timings.
- Device/browser context when available: user agent, platform, viewport, DPR, hardware concurrency, device memory hint and JS heap estimate.

Sensitive-looking keys (`password`, `token`, `authorization`, `cookie`, `secret`, API key) are redacted. URL query strings and fragments are removed. Detail payloads and strings have explicit size limits. F8 opens the in-game console; the player can filter errors/warnings, inspect details, clear the buffer, and export a JSON file.

### 2. Zone transition observability and recovery

`App.tsx` logs transition requests, starts, duplicate requests ignored, and the React/R3F commit with elapsed time. The Rapier `<Physics>` root is keyed by zone so the old physical world is unmounted before the new one is mounted. `WorldSceneBoundary` isolates render failures and exposes a return-to-Serre-7 recovery path. `WebGLContextMonitor` records context loss/restoration.

This is a defensive correction, not proof that the user's crash is fixed. A runtime F8 export is still required if the crash reproduces.

### 3. Dedicated textured farm barn

`HempHouse` no longer renders the generic cottage GLB for `variant="farm"`. It renders `FarmBarn`, with the existing weathered-wood, thatch, stone, and dark-wood PBR maps, plus a procedural textured fallback if an asset fails.

The barn wall positions use `COTTAGE_GEOMETRY`, leaving the same 1.20 m central doorway and matching the established collider footprint. Barn PBR maps/materials are cloned/shared once per texture cache key rather than once per building. Texture transform changes mark the clones for GPU upload.

### 4. Staged preload and cache reuse

The preload is deliberately tiered:

1. **Initial playable tier:** Greenhouse, Player, Botanist, Scavenger and FollowCamera code are preloaded before the first scene is considered ready.
2. **Destination code tier:** the Basse-Rive/GreenDistrict chunk is scheduled after the initial gameplay mount, with an idle callback and a bounded timeout.
3. **Regional asset tier:** 24 road/barn PBR textures and the shared cottage GLB are scheduled separately in the background. The initial loading overlay never reappears over active gameplay when these background loads start.

Three/Drei's loader cache is reused by the visible scene. The larger destination tier may still show the existing Suspense fallback if the player reaches it before the background preload finishes; this is preferable to blocking the entire initial start screen. Future assets are not preloaded until there is a memory budget and a reason to load them.

### 5. Production bundle delivery

`vite.config.ts` separates React, Three.js, R3F/Drei, Rapier and Zustand into vendor chunks. Dynamic zone components remain lazy imports. Production sourcemaps are disabled; development sourcemaps remain enabled. The Vite chunk-size warning is not hidden by raising the threshold.

### 6. Research and engine decision

`docs/research/browser-aaa-loading-and-diagnostics.md` records the GitHub/documentation review of React Three Fiber, PlayCanvas asset streaming, glTF-Transform/Meshopt/KTX2, Spector.js and OpenTelemetry browser instrumentation. The chosen approach preserves the present engine and adopts proven loading, cache, logging and profiling practices. Babylon.js and PlayCanvas are useful reference engines, not drop-in replacements for this physics/simulation stack.

## Files and systems touched

- `src/systems/diagnostics/gameDiagnostics.ts`
- `src/systems/diagnostics/WebGLContextMonitor.tsx`
- `src/systems/assets/preloadGameAssets.ts`
- `src/systems/assets/preloadWorldModules.ts`
- `src/ui/App.tsx`, `AssetLoadingScreen.tsx`, `DiagnosticConsole.tsx`, `WorldSceneBoundary.tsx`, `HUD.tsx`, styles
- `src/world/architecture/FarmBarn.tsx`, `HempHouse.tsx`
- `src/main.tsx`, `vite.config.ts`, `package.json`
- `src/tests/gameDiagnostics.test.ts`
- `tools/verify-runtime-diagnostics.mjs`, `verify-repair.mjs`
- `README.md`, `NEXT_TASK.md`, `AI_HANDOFF.md`, `ARCHITECTURE.md`, `PROJECT_AUDIT.md`, `CHECKS.md`, `DEVLOG.md`, this report and release notes.

## Validations executed in this workspace

| Command | Result |
|---|---:|
| `node tools/verify-runtime-diagnostics.mjs` | 62 assertions PASS |
| `node tools/verify-netlify-build-fixes.mjs` | 11 assertions PASS |
| `node tools/verify-brand-rendering.mjs` | 256 assertions PASS |
| `node tools/validate-agent-skills.mjs` | 14 skills PASS |
| `node tools/verify-performance-benchmark.cjs` | 16 assertions PASS |
| `node tools/verify-adaptive-graphics.cjs` | 15 assertions PASS |
| `node tools/verify-visual-animation-budget.cjs` | 13 assertions PASS |
| `node tools/verify-graphics-quality.cjs` | 22 assertions PASS |
| `node tools/verify-graphics-safety.mjs` | 11 assertions PASS |
| `node tools/verify-world-forest.mjs` | 769 deterministic trees PASS |
| `node tools/verify-world-dressing.mjs` | 2,855 tufts / 1,041 shrubs / 351 stones PASS |
| `node tools/verify-road-routing.mjs` | 247 assertions PASS |
| `node tools/verify-road-geometry.mjs` | 796 assertions PASS |
| `node tools/verify-resident-travel.mjs` | 520 assertions PASS |
| `node tools/verify-village-employment.mjs` | 102 assertions PASS |
| `node tools/verify-workshop-economy.mjs` | 47 assertions PASS |
| `node tools/verify-workshop-ledger-selection.mjs` | 52 assertions PASS |
| `node tools/verify-regional-physical-exports.mjs` | 56 assertions PASS |
| `node tools/verify-shipment-motion.mjs` | 22 assertions PASS |
| `node tools/verify-textile-chain.mjs` | 33 assertions PASS |
| `node tools/verify-026-rebuild.mjs` | 2,160 assertions; 142 TS/TSX files transpiled |
| `node tools/verify-repair.mjs` | 15,860 assertions PASS |
| `python tools/validate_village_assets.py` | GLB valide; 2,418 triangles, 8 matériaux, 24 images PNG décodées et bordures de textures raccordables |

The targeted strict simulation TypeScript check (`npm run check:simulation-types`) also passed; 11 touched TS/TSX/Vite sources passed syntax transpilation. The diagnostics logger also isolates failing UI subscribers and redacts free-form bearer/token strings before persistence. The above checks are deterministic/static Node verifiers. They are not a live WebGL test and not a complete application typecheck.

## Not yet verified

- **Netlify `npm run build` for preview.1:** not yet run. Only preview.4 has a successful production log. The new manual chunk layout must be checked in the next Netlify log, including actual output chunk sizes and source map absence.
- **Vitest:** not run in this workspace because `node_modules` is not installed here.
- **Browser/WebGL/physics transition:** not reproduced in Chromium/Firefox. No claim that the barn-exit crash is fixed.
- **F3 FPS / p95 improvement:** no measured performance gain claimed; capture comparable runs in both zones.
- **GPU memory:** Three renderer counters and browser JS heap hints are not a complete VRAM meter.

## Player action needed for the remaining crash

Launch this preview, reproduce the exit from the barn/Serre 7 once, press **F8**, choose **EXPORTER JSON**, then attach the downloaded `ganja-dynasty-diagnostics-*.json` here. The transition timeline and exact engine error will let us distinguish a Rapier step/teardown error, stale physics handle, missing asset, WebGL context loss, or a render exception.

## Save/gameplay impact

- Save version remains `14`; no save migration or persistent game data was changed.
- No economy, currency, population, workshop order, inventory or material ledger rules were changed.
- Barn visuals follow the existing wall/collider dimensions. The transition now remounts the physical world by zone.
- No NPC, simulation tick, collision or gameplay task is removed by the preload or chunking changes.
