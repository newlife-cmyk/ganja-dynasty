# Release notes — Ganja Dynasty v0.12.3-preview.8

## Netlify build bootstrap and early-failure diagnostics

- Added a root `netlify.toml` with explicit `npm run build:netlify`, `dist` publishing, Node 22.16.0 and SPA fallback.
- Added `.nvmrc` to keep Node version consistent.
- Added a Node-based build wrapper that logs a timestamped preflight before TypeScript/Vite starts.
- The wrapper writes `reports/netlify-build-report.json` and `reports/netlify-build.log` on preflight/build failures, and prints a compact JSON report between stable markers in the Netlify build log.
- Original strict build remains unchanged: `tsc -b && vite build`. No TypeScript strictness flags were relaxed.
- Autonomous workforce, navigation and save compatibility from preview.7 are preserved. `SAVE_VERSION = 14`.

## Validation status

- Node syntax check for the wrapper: passed.
- Package metadata and build command: passed.
- Simulated missing-dependency preflight: passed and produced a machine-readable failure report.
- Full dependency install and Vite build: not run; npm registry access failed with DNS `EAI_AGAIN` in the preparation environment.
