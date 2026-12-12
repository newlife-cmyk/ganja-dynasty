# v0.12.3-preview.32 — Hemp-lime construction materials

This preview adds the first physical hemp-lime building-material line in Hautes-Tiges:

- Clean raw hemp hurd into a clean hurd lot plus cleaning fines.
- Mix clean hurd with a real grade-A hydraulic-lime ItemEntity and 500 ml of physically sourced water.
- Press a dimensioned wet block and cure it for 28 logical simulation ticks.
- Retain a mass/provenance profile on mix, wet block and cured block; curing declares the water lost during drying.
- Add finite empty machine buffers, a water reservoir, a binder pallet, a construction-site receiving stockpile, A* hauling destinations and visible world projections.
- Allow the player to deposit water and binder from the physical backpack; residents can transport community-owned inputs.
- Add market pricing for the binder and cured blocks without pre-populating market stock.

The hydraulic lime itself is an external input, not produced by this preview. The construction receiving stockpile does not yet place blocks into buildings or mutate the legacy material ledger. Save contracts remain v14/schema 1.

Validation: 25 construction-contract assertions, strict simulation TypeScript, version 5/5 and 2,160 continuation assertions / 178 TS/TSX syntax transpiles. Full Vitest, Vite build and browser/WebGL remain unverified because project dependencies are not installed in the workspace.

The paper vat and lime mixer now have per-item source-container allowlists: paper water cannot be consumed by the lime mixer, and lime-yard water/binder cannot be diverted into papermaking. The end-to-end hemp chain test now continues through the curing yard and A* delivery to the construction-site stockpile.

Targeted regression coverage also remains green for agriculture, compost/water/workers, physical markets, household shopping/food, physical core/commands and renderer/PlayCanvas checks. Full Vitest and Vite build are still blocked by missing dependencies in this workspace.
