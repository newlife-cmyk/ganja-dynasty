# Build report — v0.12.3-preview.3

## Changes

- Replaced Drei `Sky` custom shader with a fog-free native `MeshBasicMaterial` sky dome.
- Replaced Bud mouth GPU morph targets with a bounded, center-preserving Object3D scale/offset animation.
- Added regression tests for morph-free mouth geometry and jaw transform bounds.
- Retained the prior Netlify TypeScript hotfix.

## Verification status

- Netlify regression scan: 11 assertions passed.
- Runtime diagnostics / preload / barn audit: 66 assertions passed.
- Render integrity guard: 35 assertions passed.
- Brand / rendering contract: 259 assertions passed.
- Repair suite: 15,860 assertions passed.
- Full TS/TSX syntax transpilation: run separately; this is not a substitute for type-checking.
- Full TypeScript/Vite production build: not run because dependency installation timed out in this environment.
- Browser/WebGL runtime validation: requires deployment and a fresh browser session.

Do not treat this preview as fully verified until the Netlify build succeeds and a fresh in-game F8 report shows no repeated Three.js runtime exception.
