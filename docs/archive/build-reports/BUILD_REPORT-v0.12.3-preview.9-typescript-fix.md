# Ganja Dynasty v0.12.3-preview.9 — TypeScript test typing fix

## Netlify error addressed
`src/tests/renderGeometryIntegrity.test.ts(45,50): TS2353` occurred because TypeScript inferred `morphTargetDictionary` as the narrow object type `{ blink: number }`, while the test's `updateMorphTargets()` implementation correctly adds the second morph target `smile`.

## Change
The test fixture now declares `morphTargetDictionary: Record<string, number>` and explicitly types the morph target list, influence array, and updater function. This reflects Three.js' dynamic morph-target dictionary and preserves strict TypeScript checking. No compiler flags were weakened and no production runtime code was changed.

## Validation
- Source-level patch assertions passed.
- Full `npm run build` was not run: dependency installation timed out in this environment. Netlify previously installed 169 packages successfully, so retry deployment in Netlify to obtain the authoritative build result.
