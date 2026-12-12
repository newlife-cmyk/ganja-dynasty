# Next development task — preview.35

## Current base

- App version: `0.12.3-preview.34`.
- Branch: `feature/playcanvas-engine-migration-preview14`; continue from the current Git HEAD after preview.34.
- Preview.34 adds autonomous resident construction jobs for the Basse-Rive sample 4×2 hemp-lime wall. Each worker reserves exactly one cured block and one socket, walks A* to the staging stockpile, carries the same ItemEntity in the real resident basket, then commits the existing atomic wall-placement command.
- Worker phase, path cursor, item, reservation, socket and blocked state persist in `PhysicalWorldState`; blocked paths preserve the item and reservation for replanning. The automation tick excludes builders from other resident jobs for the rest of that tick.
- `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged. Legacy ordinary-transfer command fingerprints retain their pre-preview.34 form.
- Hydraulic lime is still an imported physical ItemEntity. No limestone quarry or kiln has been delivered.

## Next priority — physical limestone quarry and hydraulic-lime supply

1. Author an actual limestone deposit with finite extractable mass, grade/composition profile, extraction faces, safe interaction positions and depletion state. Do not replenish the deposit on save migration.
2. Add an extraction command/work order that requires an eligible resident, appropriate mining tool, wear, reachable face and a free output buffer. Produce individual limestone ItemEntities with provenance and mass derived from the depleted deposit.
3. Add autonomous quarry workers with the same workforce exclusion/A* principles as compost maintenance and hemp-lime builders. They must carry stone to a real stockpile; no teleport or abstract stock counter.
4. Add kiln feed reservations and batches consuming limestone plus a real declared fuel ItemEntity. Preserve distinct limestone, fired intermediate, slaked/ground binder and rejects/dust streams.
5. Make heat exposure, batch duration, feed chemistry, fuel energy, yield, mass loss, carbon-dioxide release and quality parameters explicit and persist the batch state. Do not turn raw limestone directly into finished hydraulic lime without intermediate stages.
6. Keep imported hydraulic binder as a valid alternate physical supply route. Local kiln output must become a real `liant_chaux_hydraulique_chanvre_physique` ItemEntity that can be transported to the existing binder pallet and then consumed by the unchanged hemp-lime mixer.
7. Validate finite reserve/depletion, tool wear, fuel consumption, recipe mass/gas balance, grade rejection, no free stock on migration, save/load, transaction replay, worker contention, blocked paths, A* delivery and unchanged hemp-lime block production.

## Builder/construction follow-ups

- Add cancellation, pause, reassign/recover after resident absence or death, tools and tool wear; test a worker being removed mid-route without losing the reserved block.
- Add more building modules beyond the sample wall: foundations, posts, lintels, timber frames, floors, openings, roof and interiors. Materials must be consumed into explicit physical slots, not mirrored to an aggregate ledger.
- Add repair/demolition/salvage and weather/cure/structural gameplay properties only with transparent authored rules; never present gameplay grades as real certification.

## Required checks

- `npm run check:physical-hemp-construction` (materials, wall placement and autonomous builders).
- `npm run check:physical-world-commands` (includes pre-preview.34 transfer receipt replay compatibility).
- `npm run check:physical-hemp-stalk-chain`, `npm run check:physical-hauling-scheduler`, `npm run check:physical-workstation-supply`.
- `npm run check:simulation-types`, `npm run check:version`, `npm run check:playcanvas-preview`, `npm run check:skills`, `npm run check:docs`, `npm run check:026-rebuild`.
- Full Vitest, Vite/Netlify production build and browser/WebGL remain unvalidated until application dependencies and a reproducible lockfile are restored.
