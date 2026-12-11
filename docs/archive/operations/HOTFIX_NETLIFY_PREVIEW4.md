# Ganja Dynasty v0.12.3-preview.4 — Netlify TypeScript hotfix

## Correction
- Removed the unused `SUN_DIRECTION` constant from `src/world/WorldLightingRig.tsx`.
- Kept `SUN_OFFSET` and `LIGHT_TARGET`, which are used by the directional-light positioning logic.
- No TypeScript compiler settings were weakened; `noUnusedLocals` remains enforced.

## Validation
- Static source check: passed (`SUN_DIRECTION` no longer occurs in `WorldLightingRig.tsx`).
- ZIP integrity: verified with `unzip -t`.
- Full `npm run build`: not confirmed in this environment. The archive does not contain a `package-lock.json`, so `npm ci` cannot run; `npm install --no-save --package-lock=false` timed out.

Deploy this ZIP to Netlify and run a fresh deploy. If another TypeScript error appears, provide the complete next build log.
