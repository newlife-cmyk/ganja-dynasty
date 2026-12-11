# Runtime WebGL hotfix — v0.12.3-preview.3

The supplied browser report showed a repeated Three.js `TypeError` in `renderBufferDirect` (3,231 occurrences in the aggregate). Render snapshots identified the Drei `SkyShader` and Bud's 481-vertex procedural mouth meshes as suspicious draw paths.

This hotfix removes both custom GPU paths:

1. The sky now uses a native `MeshBasicMaterial` dome, with fog and depth writing disabled.
2. Bud's mouth no longer uses morph attributes. Jaw opening is a bounded Object3D Y-scale with a compensating Y offset to keep the mouth center fixed.

The previous `RenderIntegrityMonitor` and Netlify TypeScript fixes remain included. A successful production build and a fresh deployed browser test are still required; the archive must not be considered fully runtime-verified until those checks pass.
