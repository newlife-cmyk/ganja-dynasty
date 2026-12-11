# Build report — v0.12.3-preview.5

## Source changes

- Runtime guard to initialize/resynchronize a renderable object's morph weights and dictionary against its current `BufferGeometry` before WebGL draw.
- F8 snapshot includes morph weights and dictionary state; repair event records the pre-repair owner state.
- Scene integrity traversal remains periodic (1.25 seconds), not per-frame.
- Deprecated shadow map enum replaced with `THREE.PCFShadowMap`.
- Build version stamps updated to `.5`; save schema remains `SAVE_VERSION = 14`.

## Targeted checks executed

| Command | Result | Scope |
|---|---:|---|
| `node tools/verify-render-integrity.mjs` | 43 assertions passed | Structural geometry/material guards and morph-owner resynchronization |
| `node tools/verify-runtime-diagnostics.mjs` | 67 assertions passed | F8 logging, morph snapshot, asset preload and build stamps |
| `node tools/verify-netlify-build-fixes.mjs` | 11 assertions passed | Previously reported TypeScript regression patterns |
| `node tools/verify-brand-rendering.mjs` | 259 assertions passed | Rendering and visual identity contracts |
| `node tools/verify-adaptive-graphics.cjs` | 15 assertions passed | Adaptive rendering tiers |
| `node tools/verify-visual-animation-budget.cjs` | 13 assertions passed | NPC animation cadence and lifecycle |
| `node tools/verify-performance-benchmark.cjs` | 16 assertions passed | F3 capture schema and lifecycle |
| `node tools/verify-graphics-quality.cjs` | 22 assertions passed | Graphics tier and render defaults |
| `node tools/verify-graphics-safety.mjs` | 11 assertions passed | WebGL context loss and recovery contracts |
| `node tools/validate-agent-skills.mjs` | 14 skills valid | Installed project skills and local references |
| `node tools/validate-markdown-links.mjs` | 108 links / 142 Markdown files; 0 broken | Documentation links |
| `node tools/verify-026-rebuild.mjs` | 2,160 assertions; 145 TS/TSX files transpiled | Syntax/transpilation continuation check |

## Not verified

- `npm run build` / `tsc -b && vite build`: not run; dependencies are not installed and no `package-lock.json` is present. The earlier npm installation attempt timed out.
- `npm test` / Vitest: not run for the same dependency limitation.
- Browser, Firefox/Chromium, WebGL and transitions: not run.
- F3 performance capture: not run. No FPS gain is claimed.

## Required release validation

Deploy `.5` to Netlify, confirm the exact `appVersion` in a fresh F8 report, reproduce Serre 7 → zone verte → Basse-Rive, and compare the new render error summary. Then capture F3 with the same camera, resolution, scene state and device profile before changing performance systems.
